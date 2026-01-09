import type { ExerciseType } from "../types/exercises";


interface ExerciseCardProps {
  exercise: ExerciseType;
  variation: string;
  isActive: boolean;
  onStart: () => void;
  onStop: () => void;
  onExerciseChange: (exercise: ExerciseType) => void;
  onVariationChange: (variation: string) => void;
}

export default function ExerciseCard({
  exercise,
  variation,
  isActive,
  onStart,
  onStop,
  onExerciseChange,
  onVariationChange
}: ExerciseCardProps) {
  const exercises = [
    { 
      id: "pushup" as ExerciseType, 
      name: "Push-ups", 
      icon: "💪", 
      color: "from-blue-500 to-cyan-400",
      desc: "Upper body strength"
    },
    { 
      id: "handstand" as ExerciseType, 
      name: "Handstand", 
      icon: "🤸", 
      color: "from-purple-500 to-pink-400",
      desc: "Balance & core"
    }
  ];

  const pushupVariations = [
    { id: "regular", name: "Regular", desc: "Shoulder-width apart", icon: "📏" },
    { id: "wide", name: "Wide Grip", desc: "Wider than shoulders", icon: "↔️" },
    { id: "diamond", name: "Diamond", desc: "Hands close together", icon: "💎" }
  ];

  const getExerciseTips = () => {
    if (exercise === "pushup") {
      return [
        "• Keep body straight like a plank",
        "• Lower until elbows at 90°",
        "• Push through your palms",
        variation === "wide" ? "• Targets chest more" : 
        variation === "diamond" ? "• Targets triceps more" : 
        "• Balanced muscle work"
      ];
    } else {
      return [
        "• Start against a wall for safety",
        "• Engage core muscles",
        "• Look at your hands, not ground",
        "• Breathe steadily"
      ];
    }
  };

  return (
    <div className=" rounded-2xl p-6 shadow-xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Exercise Control</h2>
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${isActive ? 'bg-green-900/30 text-green-400 animate-pulse' : 'bg-gray-700 text-gray-400'}`}>
          <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
          {isActive ? 'Live Tracking' : 'Ready to Start'}
        </div>
      </div>

      {/* Exercise Selection */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <span>🏋️</span> Select Exercise
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {exercises.map((ex) => (
            <button
              key={ex.id}
              onClick={() => onExerciseChange(ex.id)}
              className={`p-4 rounded-xl transition-all duration-200 flex flex-col items-center justify-center ${exercise === ex.id
                  ? `bg-gradient-to-br ${ex.color} text-white shadow-lg scale-[1.02] border-2 border-white/20`
                  : 'bg-gray-700 hover:bg-gray-600 border-2 border-transparent'
                }`}
            >
              <div className="text-2xl mb-1">{ex.icon}</div>
              <div className="font-medium">{ex.name}</div>
              <div className="text-xs opacity-80 mt-1">{ex.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Variation Selection (for push-ups) */}
      {exercise === "pushup" && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <span>🎯</span> Push-up Variation
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {pushupVariations.map((varItem) => (
              <button
                key={varItem.id}
                onClick={() => onVariationChange(varItem.id)}
                className={`p-3 rounded-lg transition-all duration-200 flex flex-col items-center justify-center ${variation === varItem.id
                    ? 'bg-cyan-900/30 border-2 border-cyan-500'
                    : 'bg-gray-700 hover:bg-gray-600 border-2 border-transparent'
                  }`}
              >
                <div className="text-lg mb-1">{varItem.icon}</div>
                <div className="font-medium text-sm">{varItem.name}</div>
                <div className="text-xs text-gray-300 mt-1">{varItem.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex sm:flex-row flex-col gap-4 mb-6">
        <button
          onClick={onStart}
          disabled={isActive}
          className={`flex-1 py-3 px-6 rounded-xl font-bold transition-all duration-200 flex items-center justify-center gap-3 ${isActive
              ? 'bg-gray-700 cursor-not-allowed opacity-70'
              : 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 shadow-lg hover:shadow-green-500/25'
            }`}
        >
          {isActive ? (
            <>
              <div className="w-3 h-3 rounded-full bg-green-400 animate-pulse" />
              <span>Exercise Active</span>
            </>
          ) : (
            <>
              <span className="text-xl">▶</span>
              <span>Start Exercise</span>
            </>
          )}
        </button>

        <button
          onClick={onStop}
          disabled={!isActive}
          className={`py-3 px-6 rounded-xl font-bold transition-all duration-200 flex items-center justify-center ${!isActive
              ? 'bg-gray-700 cursor-not-allowed opacity-70'
              : 'bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 shadow-lg hover:shadow-red-500/25'
            }`}
        >
          <span className="text-xl">⏹</span>
          <span className="ml-2">Stop</span>
        </button>
      </div>

      {/* Exercise Tips */}
      <div className="bg-gray-900/50 rounded-xl p-4 border border-gray-700/50">
        <h4 className="font-semibold text-lg mb-3 flex items-center gap-2">
          <span className="text-cyan-300">💡</span>
          <span className="text-cyan-300">Tips for {exercise === "pushup" ? pushupVariations.find(v => v.id === variation)?.name + " Push-ups" : "Handstand Hold"}</span>
        </h4>
        <ul className="space-y-2">
          {getExerciseTips().map((tip, index) => (
            <li key={index} className="flex items-start gap-2 text-sm text-gray-300">
              <span className="text-green-400 mt-0.5">✓</span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Current Exercise Info */}
      <div className="mt-4 p-3 bg-gradient-to-r from-gray-900 to-gray-800 rounded-lg border border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">
              {exercise === "pushup" ? "💪" : "🤸"}
            </span>
            <div>
              <div className="font-medium capitalize">
                {exercise === "pushup" ? `${variation} ${exercise}` : exercise}
              </div>
              <div className="text-xs text-gray-400">
                {exercise === "pushup" ? "Counts reps & form" : "Measures hold time"}
              </div>
            </div>
          </div>
          <div className="text-xs px-2 py-1 bg-gray-700 rounded">
            {isActive ? "LIVE" : "READY"}
          </div>
        </div>
      </div>
    </div>
  );
}