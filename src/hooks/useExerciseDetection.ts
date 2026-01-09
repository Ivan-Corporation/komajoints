// hooks/useExerciseDetection.ts
import { useEffect, useRef, useState, useCallback } from "react";
import {
  initializePoseLandmarker,
  detectPushup,
  detectHandstand,
} from "../lib/poseDetection";
import type { ExerciseType } from "../types/exercises";

interface UseExerciseDetectionProps {
  exercise: ExerciseType;
  variation: string;
  isActive: boolean;
  onRepCount: (count: number) => void;
  onHoldTime: (time: number) => void;
  onExerciseComplete: (data: any) => void;
}

export const useExerciseDetection = ({
  exercise,
  variation,
  isActive,
  onRepCount,
  onHoldTime,
  onExerciseComplete,
}: UseExerciseDetectionProps) => {
  const [poseLandmarker, setPoseLandmarker] = useState<any>(null);
  const [repCount, setRepCount] = useState(0);
  const [holdTime, setHoldTime] = useState(0);
  const [holdStartTime, setHoldStartTime] = useState<number | null>(null);
  const [formFeedback, setFormFeedback] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Exercise state refs
  const lastRepTime = useRef<number>(0);
  const isDownPosition = useRef<boolean>(false);
  const formScore = useRef<number>(100);
  const detectionActive = useRef<boolean>(false);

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
            "Failed to load pose detection model. Please refresh the page."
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

  // Reset exercise states when exercise changes
  useEffect(() => {
    if (!isActive) {
      setRepCount(0);
      setHoldTime(0);
      setHoldStartTime(null);
      setFormFeedback("");
      lastRepTime.current = 0;
      isDownPosition.current = false;
      formScore.current = 100;
    }
  }, [exercise, variation, isActive]);

  const detectExercise = useCallback(
    (landmarks: any[]) => {
      if (!landmarks || landmarks.length === 0) {
        // Instead of trying to setFormFeedback, we'll handle this in the UI
        return;
      }

      if (exercise === "pushup") {
        const result = detectPushup(
          landmarks[0],
          repCount,
          isDownPosition.current,
          lastRepTime.current,
          variation
        );

        // Update state
        if (result.reps !== repCount) {
          const newRepCount = result.reps;
          setRepCount(newRepCount);
          onRepCount(newRepCount);
          lastRepTime.current = Date.now();

          // Log every 5 reps
          if (newRepCount % 5 === 0) {
            onExerciseComplete({
              exercise: "pushup",
              variation: result.variation,
              reps: newRepCount,
              formScore: result.formScore,
              notes: result.feedback,
            });
          }
        }

        isDownPosition.current = result.isDown;
        formScore.current = result.formScore;
        // Update feedback state through a callback
        if (result.feedback !== formFeedback) {
          setFormFeedback(result.feedback);
        }
      } else if (exercise === "handstand") {
        const result = detectHandstand(landmarks[0], holdStartTime);

        // Update hold state
        if (result.isHolding && !holdStartTime) {
          setHoldStartTime(Date.now());
        } else if (!result.isHolding && holdStartTime) {
          // Hold ended, log the result
          onExerciseComplete({
            exercise: "handstand",
            holdTime: result.holdTime,
            formScore: result.formScore,
            notes: result.feedback,
          });
          setHoldStartTime(null);
        }

        setHoldTime(result.holdTime);
        // Update feedback
        if (result.feedback !== formFeedback) {
          setFormFeedback(result.feedback);
        }

        // Update parent with current hold time
        if (result.isHolding) {
          onHoldTime(result.holdTime);
        }
      }
    },
    [
      exercise,
      variation,
      repCount,
      holdStartTime,
      formFeedback,
      onRepCount,
      onHoldTime,
      onExerciseComplete,
    ]
  );

  return {
    poseLandmarker,
    repCount,
    holdTime,
    holdStartTime,
    formFeedback,
    formScore: formScore.current,
    isLoading,
    error,
    detectExercise,
    resetDetection: () => {
      setRepCount(0);
      setHoldTime(0);
      setHoldStartTime(null);
      setFormFeedback("");
      lastRepTime.current = 0;
      isDownPosition.current = false;
      formScore.current = 100;
    },
  };
};
