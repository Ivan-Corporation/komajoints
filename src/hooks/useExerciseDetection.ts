// hooks/useExerciseDetection.ts
// Generic exercise detection hook - uses the exercise registry
// instead of hard-coded exercise logic.

import { useEffect, useRef, useState, useCallback } from "react";
import { initializePoseLandmarker } from "../lib/poseDetection";
import { getExercise } from "../exercises";
import type { BaseExerciseState } from "../exercises";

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

  // Exercise state stored as a ref to avoid re-render loops in the detection callback,
  // with a separate React state for UI updates.
  const exerciseDef = getExercise(exercise);
  const [exerciseState, setExerciseState] = useState<BaseExerciseState>(
    () => exerciseDef?.createInitialState() ?? { primaryMetric: 0, formScore: 100, feedback: "" },
  );
  const stateRef = useRef<BaseExerciseState>(exerciseState);

  // Keep ref in sync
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

      const result = def.detect(landmarks[0], stateRef.current, variation);

      // Update state
      stateRef.current = result.state;
      setExerciseState(result.state);

      // Notify parent of metric changes
      if (result.state.primaryMetric !== stateRef.current.primaryMetric) {
        onMetricUpdate(result.state.primaryMetric);
      }

      // Log if needed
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
