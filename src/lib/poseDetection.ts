// lib/poseDetection.ts
// MediaPipe initialization and shared utility functions.
// Exercise-specific detection logic lives in src/exercises/*.ts

import { PoseLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import type { Landmark } from "../types/exercises";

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

// Shared geometry utilities used by exercise detection modules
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
