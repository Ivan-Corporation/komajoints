// hooks/useExerciseDetection.ts
// Generic exercise detection hook - uses the exercise registry
// instead of hard-coded exercise logic. Plays sound effects on state changes.

import { useEffect, useRef, useState, useCallback } from "react";
import { initializePoseLandmarker } from "../lib/poseDetection";
import { getExercise } from "../exercises";
import type { BaseExerciseState } from "../exercises";
import {
  playRepBeep,
  playMilestoneChime,
  playHoldTick,
  playFallSound,
} from "../utils/sounds";

interface UseExerciseDetectionProps {
  exercise: string;
  variation: string;
  isActive: boolean;
  onMetricUpdate: (metric: number) => void;
  onExerciseComplete: (data: any) => void;
}

export const useExerciseDetection = ({
  exercise,
  variation,
  isActive,
  onMetricUpdate,
  onExerciseComplete,
}: UseExerciseDetectionProps) => {
  const [poseLandmarker, setPoseLandmarker] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const exerciseDef = getExercise(exercise);
  const [exerciseState, setExerciseState] = useState<BaseExerciseState>(
    () =>
      exerciseDef?.createInitialState() ?? {
        primaryMetric: 0,
        formScore: 100,
        feedback: "",
      },
  );
  const stateRef = useRef<BaseExerciseState>(exerciseState);
  const lastHoldSecondRef = useRef<number>(0);

  useEffect(() => {
    stateRef.current = exerciseState;
  }, [exerciseState]);

  // Initialize pose landmarker
  useEffect(() => {
    let mounted = true;

    const initPoseDetection = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const landmarker = await initializePoseLandmarker();
        if (mounted) {
          setPoseLandmarker(landmarker);
          setIsLoading(false);
        }
      } catch (err) {
        console.error("Failed to initialize pose detection:", err);
        if (mounted) {
          setError(
            "Failed to load pose detection model. Please refresh the page.",
          );
          setIsLoading(false);
        }
      }
    };

    initPoseDetection();
    return () => {
      mounted = false;
    };
  }, []);

  // Reset when exercise changes or tracking stops
  useEffect(() => {
    const def = getExercise(exercise);
    if (def) {
      const initial = def.createInitialState();
      setExerciseState(initial);
      stateRef.current = initial;
      lastHoldSecondRef.current = 0;
    }
  }, [exercise, variation, isActive]);

  const detectExercise = useCallback(
    (landmarks: any[]) => {
      if (!landmarks || landmarks.length === 0) {
        setExerciseState((prev) => ({
          ...prev,
          feedback: "No person detected - move into frame",
        }));
        return;
      }

      const def = getExercise(exercise);
      if (!def) return;

      const prevState = stateRef.current;
      const result = def.detect(landmarks[0], prevState, variation);
      const nextState = result.state;

      // --- Sound effects (generic: works for any exercise type) ---
      const metricChanged = nextState.primaryMetric !== prevState.primaryMetric;
      const isHoldExercise = def.metricLabel === "Hold Time";

      if (!isHoldExercise && metricChanged && nextState.primaryMetric > 0) {
        // Rep-based exercise: beep on each rep, chime on milestones
        if (nextState.primaryMetric % 5 === 0) {
          playMilestoneChime();
        } else {
          playRepBeep();
        }
      }

      if (isHoldExercise) {
        const prev = prevState as any;
        const next = nextState as any;

        // Hold tick every second
        if (next.isHolding && next.primaryMetric > lastHoldSecondRef.current) {
          lastHoldSecondRef.current = next.primaryMetric;
          if (next.primaryMetric % 10 === 0 && next.primaryMetric > 0) {
            playMilestoneChime();
          } else {
            playHoldTick();
          }
        }

        // Fall/release detection: was holding, now not
        if (prev.isHolding && !next.isHolding && prev.primaryMetric > 0) {
          playFallSound();
          lastHoldSecondRef.current = 0;
        }
      }

      // Update state
      stateRef.current = nextState;
      setExerciseState(nextState);

      if (metricChanged) {
        onMetricUpdate(nextState.primaryMetric);
      }

      if (result.shouldLog && result.logData) {
        onExerciseComplete(result.logData);
      }
    },
    [exercise, variation, onMetricUpdate, onExerciseComplete],
  );

  const resetDetection = useCallback(() => {
    const def = getExercise(exercise);
    if (def) {
      const initial = def.createInitialState();
      setExerciseState(initial);
      stateRef.current = initial;
      lastHoldSecondRef.current = 0;
    }
  }, [exercise]);

  return {
    poseLandmarker,
    exerciseState,
    isLoading,
    error,
    detectExercise,
    resetDetection,
  };
};
