// types/exercises.ts
export type ExerciseType = "pushup" | "handstand" | "plank";
export type PushupVariation = "regular" | "wide" | "diamond";

export interface ExerciseLog {
  id: string;
  exercise: ExerciseType;
  variation?: string;
  reps?: number;
  duration?: number; // in seconds
  holdTime?: number; // for handstands
  formScore: number; // 0-100
  timestamp: string;
  notes?: string;
}

export interface GlobalStats {
  totalPushups: number;
  totalHandstandTime: number; // in seconds
  totalSessions: number;
  bestHandstandTime: number; // in seconds
  bestFormScore: number; // 0-100
}

export interface Landmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}