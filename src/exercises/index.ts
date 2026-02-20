// Exercise registry barrel export
//
// To add a new exercise:
// 1. Create a new file in src/exercises/ (e.g. plank.ts)
// 2. Implement ExerciseDefinition<YourState> (see pushup.ts as example)
// 3. Import and register it below

import { registerExercise, getExercise, getAllExercises, getExerciseIds } from "./registry";
import pushupExercise from "./pushup";
import handstandExercise from "./handstand";
import plankExercise from "./plank";
import hspuExercise from "./hspu";
import frontLeverExercise from "./frontlever";
import backLeverExercise from "./backlever";
import plancheExercise from "./planche";

// Register all exercises
registerExercise(pushupExercise);
registerExercise(handstandExercise);
registerExercise(plankExercise);
registerExercise(hspuExercise);
registerExercise(frontLeverExercise);
registerExercise(backLeverExercise);
registerExercise(plancheExercise);

// Re-export registry functions
export { getExercise, getAllExercises, getExerciseIds };

// Re-export types
export type {
  ExerciseDefinition,
  ExerciseColors,
  VariationDef,
  BaseExerciseState,
  DetectionResult,
  MetricDrawOptions,
  ExerciseStatConfig,
} from "./types";
