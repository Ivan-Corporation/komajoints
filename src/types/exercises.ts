// types/exercises.ts

// ExerciseType is now a string - the registry defines which IDs are valid.
// This allows adding new exercises without modifying this file.
export type ExerciseType = string;

export interface ExerciseLog {
  id: string;
  exercise: ExerciseType;
  variation?: string;
  reps?: number;
  duration?: number; // in seconds
  holdTime?: number; // for hold-based exercises
  formScore: number; // 0-100
  timestamp: string;
  notes?: string;
}

// Per-exercise aggregated stats
export interface ExerciseMetricStats {
  totalMetric: number;
  bestMetric: number;
}

export interface GlobalStats {
  totalSessions: number;
  bestFormScore: number;
  exercises: Record<string, ExerciseMetricStats>;
}

export interface Landmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}
