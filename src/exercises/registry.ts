import type { ExerciseDefinition, BaseExerciseState } from "./types";

// Use `any` for the internal map to allow storing different exercise state types.
// The public API still returns ExerciseDefinition<BaseExerciseState> which is safe
// because all exercise states extend BaseExerciseState.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const exerciseRegistry = new Map<string, ExerciseDefinition<any>>();

export function registerExercise<TState extends BaseExerciseState>(
  exercise: ExerciseDefinition<TState>,
): void {
  exerciseRegistry.set(exercise.id, exercise);
}

export function getExercise(
  id: string,
): ExerciseDefinition<any> | undefined {
  return exerciseRegistry.get(id);
}

export function getAllExercises(): ExerciseDefinition<any>[] {
  return Array.from(exerciseRegistry.values());
}

export function getExerciseIds(): string[] {
  return Array.from(exerciseRegistry.keys());
}
