// lib/poseDetection.ts
import { PoseLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import type { Landmark, ExerciseType } from "../types/exercises";

// Initialize Pose Landmarker once
let poseLandmarker: PoseLandmarker | null = null;

export const initializePoseLandmarker = async () => {
  if (poseLandmarker) return poseLandmarker;

  try {
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
    );

    poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
        delegate: "GPU",
      },
      runningMode: "VIDEO",
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    return poseLandmarker;
  } catch (error) {
    console.error("Failed to initialize pose landmarker:", error);
    throw error;
  }
};

// Exercise detection utilities
export const calculateAngle = (
  a: Landmark,
  b: Landmark,
  c: Landmark
): number => {
  const ab = Math.sqrt(Math.pow(b.x - a.x, 2) + Math.pow(b.y - a.y, 2));
  const bc = Math.sqrt(Math.pow(b.x - c.x, 2) + Math.pow(b.y - c.y, 2));
  const ac = Math.sqrt(Math.pow(c.x - a.x, 2) + Math.pow(c.y - a.y, 2));
  return (
    Math.acos((ab * ab + bc * bc - ac * ac) / (2 * ab * bc)) * (180 / Math.PI)
  );
};

export const getDistance = (a: Landmark, b: Landmark): number => {
  return Math.sqrt(Math.pow(b.x - a.x, 2) + Math.pow(b.y - a.y, 2));
};

// Push-up detection
export interface PushupDetectionResult {
  reps: number;
  formScore: number;
  feedback: string;
  variation: string;
  isDown: boolean;
}

export const detectPushup = (
  landmarks: Landmark[],
  currentReps: number,
  isCurrentlyDown: boolean,
  lastRepTime: number,
  variation: string = "regular"
): PushupDetectionResult => {
  // Landmarks indices
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];
  const leftElbow = landmarks[13];
  const rightElbow = landmarks[14];
  const leftWrist = landmarks[15];
  const rightWrist = landmarks[16];
  const leftHip = landmarks[23];
  const rightHip = landmarks[24];

  // Calculate shoulder width for variation detection
  const shoulderWidth = Math.abs(leftShoulder.x - rightShoulder.x);

  // Detect variation based on hand placement
  let detectedVariation = "regular";
  const elbowToShoulderRatio =
    Math.abs(leftElbow.x - leftShoulder.x) / shoulderWidth;

  if (elbowToShoulderRatio > 1.5) detectedVariation = "wide";
  else if (elbowToShoulderRatio < 0.7) detectedVariation = "diamond";

  // Calculate elbow angles
  const leftElbowAngle = calculateAngle(leftShoulder, leftElbow, leftWrist);
  const rightElbowAngle = calculateAngle(rightShoulder, rightElbow, rightWrist);
  const avgElbowAngle = (leftElbowAngle + rightElbowAngle) / 2;

  // Check body alignment
  const shoulderToHipDiff = Math.abs(leftShoulder.y - leftHip.y);
  const isBodyStraight = shoulderToHipDiff < 0.15;

  // Push-up detection logic
  const now = Date.now();
  const repCooldown = 1000; // 1 second between reps
  let newReps = currentReps;
  let newIsDown = isCurrentlyDown;
  let feedback = "";
  let formScore = 100;

  if (avgElbowAngle < 90 && !isCurrentlyDown) {
    newIsDown = true;
    feedback = "Down position ✓";
  } else if (avgElbowAngle > 160 && isCurrentlyDown) {
    if (now - lastRepTime > repCooldown) {
      newIsDown = false;

      // Check form
      if (!isBodyStraight) {
        formScore -= 30;
        feedback = "Keep your body straight!";
      }
      if (avgElbowAngle < 150) {
        formScore -= 20;
        feedback = "Extend arms fully!";
      }

      if (formScore === 100) {
        feedback = "Perfect rep!";
      }

      formScore = Math.max(60, formScore);
      newReps = currentReps + 1;
    }
  }

  return {
    reps: newReps,
    formScore,
    feedback,
    variation: detectedVariation,
    isDown: newIsDown,
  };
};

// Handstand detection
export interface HandstandDetectionResult {
  holdTime: number;
  isHolding: boolean;
  holdStartTime: number | null;
  feedback: string;
  formScore: number;
}

export const detectHandstand = (
  landmarks: Landmark[],
  holdStartTime: number | null
): HandstandDetectionResult => {
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];
  const leftHip = landmarks[23];
  const rightHip = landmarks[24];
  const leftAnkle = landmarks[27];
  const rightAnkle = landmarks[28];

  // Midpoints
  const shoulderY = (leftShoulder.y + rightShoulder.y) / 2;
  const hipY = (leftHip.y + rightHip.y) / 2;

  const shoulderX = (leftShoulder.x + rightShoulder.x) / 2;
  const hipX = (leftHip.x + rightHip.x) / 2;

  // Inversion check (MediaPipe y-axis is inverted)
  const isInverted = hipY < shoulderY - 0.03;
  const isAligned = Math.abs(shoulderX - hipX) < 0.05;

  // Angle points
  const hip = {
    x: (leftHip.x + rightHip.x) / 2,
    y: (leftHip.y + rightHip.y) / 2,
  };

  const ankle = {
    x: (leftAnkle.x + rightAnkle.x) / 2,
    y: (leftAnkle.y + rightAnkle.y) / 2,
  };

  const angle = calculateAngle({ x: shoulderX, y: shoulderY }, hip, ankle);

  const straightnessError = Math.abs(180 - angle);

  let newHoldStartTime = holdStartTime;
  let feedback = "Get inverted to start timer";
  let formScore = 85;

  // ───────────── FALL DETECTION ─────────────
  if (!isInverted) {
    if (holdStartTime) {
      feedback = "You fell – timer stopped";
    }
    newHoldStartTime = null;
  }

  // ───────────── HOLD DETECTION ─────────────
  if (isInverted) {
    if (!holdStartTime) {
      newHoldStartTime = Date.now();
      feedback = "Handstand detected! Timer started";
    } else {
      feedback = "Holding handstand...";
    }

    // Vertical alignment bonus
    if (isAligned) {
      formScore = 95;
    }

    const angleScore = Math.max(0, 100 - straightnessError * 2);
    formScore = Math.min(formScore, angleScore);

    // 🍌 Banana feedback
    if (straightnessError > 15) {
      feedback = "🍌 Banana shape – straighten your body";
    } else if (straightnessError > 8) {
      feedback = "Slight arch – tighten core";
    } else {
      feedback = "Perfect handstand form! 🔥";
    }
  }

  const holdTime = newHoldStartTime
    ? Math.floor((Date.now() - newHoldStartTime) / 1000)
    : 0;

  return {
    holdTime,
    isHolding: !!newHoldStartTime,
    holdStartTime: newHoldStartTime,
    feedback,
    formScore,
  };
};

// Get exercise-specific colors
export const getExerciseColors = (exercise: ExerciseType) => {
  switch (exercise) {
    case "pushup":
      return {
        primary: "#00ff88",
        secondary: "#00ccff",
        accent: "#0066ff",
        text: "#00ff88",
      };
    case "handstand":
      return {
        primary: "#ff6b9d",
        secondary: "#ff99cc",
        accent: "#ff3366",
        text: "#ff6b9d",
      };
    default:
      return {
        primary: "#00ff88",
        secondary: "#00ccff",
        accent: "#0066ff",
        text: "#00ff88",
      };
  }
};

// Get exercise icon
export const getExerciseIcon = (exercise: ExerciseType) => {
  switch (exercise) {
    case "pushup":
      return "💪";
    case "handstand":
      return "🤸";
    default:
      return "🏋️";
  }
};
