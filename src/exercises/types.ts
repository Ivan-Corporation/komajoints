import type { Landmark, ExerciseLog } from "../types/exercises";

// Colors used for landmarks, connections, and overlay UI
export interface ExerciseColors {
  primary: string;
  secondary: string;
  accent: string;
  text: string;
}

// A variation of an exercise (e.g. wide grip push-up)
export interface VariationDef {
  id: string;
  name: string;
  description: string;
  icon: string;
}

// Base state that every exercise must include
export interface BaseExerciseState {
  primaryMetric: number; // reps for rep-based, seconds for hold-based
  formScore: number;
  feedback: string;
}

// Result returned from a detect() call
export interface DetectionResult<TState extends BaseExerciseState> {
  state: TState;
  shouldLog: boolean;
  logData?: Partial<ExerciseLog>;
}

// Options passed to drawOverlayMetrics
export interface MetricDrawOptions {
  textX: number;
  overlayY: number;
  isMobile: boolean;
  metricFontSize: number;
  feedbackFontSize: number;
  colors: ExerciseColors;
}

// How this exercise contributes to global stats
export interface ExerciseStatConfig {
  label: string;
  icon: string;
  textColor: string;
  borderColor: string;
  barGradient: string;
  format: (value: number) => string;
  goal?: number;
  goalLabel?: string;
}

// The main exercise definition - implement this to add a new exercise
export interface ExerciseDefinition<
  TState extends BaseExerciseState = BaseExerciseState,
> {
  id: string;
  name: string;
  icon: string;
  description: string;
  colors: ExerciseColors;
  cardGradient: string; // Tailwind gradient classes for the selection card

  // Variations (empty array if none)
  variations: VariationDef[];

  // Detection pipeline
  createInitialState: () => TState;
  detect: (
    landmarks: Landmark[],
    state: TState,
    variation: string,
  ) => DetectionResult<TState>;

  // Tips shown in the exercise card
  getTips: (variation: string) => string[];

  // Primary metric display
  metricLabel: string;
  formatMetric: (value: number) => string;

  // Canvas overlay rendering
  getOverlayTitle: (variation: string) => string;
  getOverlayHeight: (isMobile: boolean) => number;
  drawOverlayMetrics: (
    ctx: CanvasRenderingContext2D,
    state: TState,
    options: MetricDrawOptions,
  ) => void;

  // Pose drawing config
  landmarkRadius: number;
  connectionLineWidth: number;

  // Stats integration
  statConfig: ExerciseStatConfig;
  getMetricFromLog: (log: ExerciseLog) => number;

  // Mode label for camera overlay
  modeName: string;
  modeDescription: string;
}
