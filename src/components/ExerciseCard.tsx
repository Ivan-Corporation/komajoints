import { getAllExercises, getExercise } from "../exercises";

interface ExerciseCardProps {
  exercise: string;
  variation: string;
  isActive: boolean;
  onStart: () => void;
  onStop: () => void;
  onExerciseChange: (exercise: string) => void;
  onVariationChange: (variation: string) => void;
}

export default function ExerciseCard({
  exercise,
  variation,
  isActive,
  onStart,
  onStop,
  onExerciseChange,
  onVariationChange,
}: ExerciseCardProps) {
  const exercises = getAllExercises();
  const currentDef = getExercise(exercise);
  const variations = currentDef?.variations ?? [];

  return (
    <div className="space-y-3">
      {/* Row 1: Exercise tabs + Start/Stop */}
      <div className="flex items-center gap-3">
        {/* Exercise tabs */}
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          {exercises.map((ex) => (
            <button
              key={ex.id}
              onClick={() => onExerciseChange(ex.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                exercise === ex.id
                  ? `bg-gradient-to-r ${ex.cardGradient} text-white shadow-md`
                  : "bg-gray-800/60 text-gray-400 hover:bg-gray-700/60 hover:text-gray-200"
              }`}
            >
              <span>{ex.icon}</span>
              <span className="hidden sm:inline">{ex.name}</span>
            </button>
          ))}
        </div>

        {/* Start / Stop */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {!isActive ? (
            <button
              onClick={onStart}
              className="flex items-center gap-2 px-5 py-2 rounded-lg font-bold text-sm bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 shadow-lg hover:shadow-green-500/20 transition-all"
            >
              <span>{"\u25B6"}</span>
              <span>Start</span>
            </button>
          ) : (
            <button
              onClick={onStop}
              className="flex items-center gap-2 px-5 py-2 rounded-lg font-bold text-sm bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 shadow-lg hover:shadow-red-500/20 transition-all"
            >
              <span>{"\u23F9"}</span>
              <span>Stop</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Variations (only if exercise has them) */}
      {variations.length > 0 && (
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-gray-500 uppercase font-medium mr-1">Variation:</span>
          {variations.map((v) => (
            <button
              key={v.id}
              onClick={() => onVariationChange(v.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                variation === v.id
                  ? "bg-cyan-900/40 text-cyan-300 border border-cyan-500/40"
                  : "bg-gray-800/40 text-gray-400 hover:bg-gray-700/40 border border-transparent"
              }`}
            >
              <span className="mr-1">{v.icon}</span>
              {v.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
