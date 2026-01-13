// hooks/useExerciseDetection.ts - Updated version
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
  const [completedHoldTime, setCompletedHoldTime] = useState<number>(0); // NEW: Store completed hold time
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Exercise state refs
  const lastRepTime = useRef<number>(0);
  const isDownPosition = useRef<boolean>(false);
  const formScore = useRef<number>(100);
  const lastHoldTimeRef = useRef<number>(0); // Track last hold time for persistence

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

  // Reset exercise states when exercise changes or stops
  useEffect(() => {
    if (!isActive) {
      setRepCount(0);
      setHoldTime(0);
      setHoldStartTime(null);
      setFormFeedback("");
      setCompletedHoldTime(0); // Reset completed hold time
      lastRepTime.current = 0;
      isDownPosition.current = false;
      formScore.current = 100;
      lastHoldTimeRef.current = 0;
    }
  }, [exercise, variation, isActive]);

  const detectExercise = useCallback(
    (landmarks: any[]) => {
      if (!landmarks || landmarks.length === 0) {
        // Show no person message in overlay
        setFormFeedback("No person detected - move into frame");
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
        
        if (result.feedback !== formFeedback) {
          setFormFeedback(result.feedback);
        }
      } else if (exercise === "handstand") {
        const result = detectHandstand(
          landmarks[0],
          holdStartTime,
          lastHoldTimeRef.current // Pass last hold time for persistence
        );

        // Update hold start time
        if (result.holdStartTime !== holdStartTime) {
          setHoldStartTime(result.holdStartTime);
        }

        // Update hold time - keep showing it even after hold ends
        if (result.holdTime !== holdTime) {
          setHoldTime(result.holdTime);
          lastHoldTimeRef.current = result.holdTime;
          
          // Update parent with current hold time if still holding
          if (result.isHolding) {
            onHoldTime(result.holdTime);
          }
        }

        // Handle completed hold
        if (result.holdEnded && result.finalHoldTime) {
          setCompletedHoldTime(result.finalHoldTime);
          
          // Log the completed hold
          onExerciseComplete({
            exercise: "handstand",
            holdTime: result.finalHoldTime,
            formScore: result.formScore,
            notes: result.feedback,
          });
          
          // Show completion message for a few seconds
          setFormFeedback(`Hold completed: ${result.finalHoldTime}s`);
          
          // Reset after showing completion for 3 seconds
          setTimeout(() => {
            if (!isActive) return;
            setFormFeedback("Get inverted for next attempt");
            lastHoldTimeRef.current = 0; // Reset for next attempt
          }, 3000);
        } else if (result.feedback !== formFeedback) {
          setFormFeedback(result.feedback);
        }
      }
    },
    [
      exercise,
      repCount,
      holdStartTime,
      holdTime,
      isActive,
      variation,
      formFeedback,
      onRepCount,
      onHoldTime,
      onExerciseComplete,
    ]
  );

  return {
    poseLandmarker,
    repCount,
    holdTime: completedHoldTime > 0 ? completedHoldTime : holdTime, // Show completed time if available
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
      setCompletedHoldTime(0);
      setFormFeedback("");
      lastRepTime.current = 0;
      isDownPosition.current = false;
      formScore.current = 100;
      lastHoldTimeRef.current = 0;
    },
  };
};