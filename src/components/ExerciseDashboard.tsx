import type { ExerciseLog, ExerciseType } from "../types/exercises";

interface ExerciseDashboardProps {
  currentExercise: ExerciseType;
  variation: string;
  logs: ExerciseLog[];
}

export default function ExerciseDashboard({
  currentExercise,
  variation,
  logs,
}: ExerciseDashboardProps) {
  const todayLogs = logs.filter((log) => {
    const logDate = new Date(log.timestamp).toDateString();
    const today = new Date().toDateString();
    return logDate === today;
  });

  const todayStats = todayLogs.reduce(
    (stats, log) => {
      if (log.exercise === "pushup") {
        stats.pushups += log.reps || 0;
      } else if (log.exercise === "handstand") {
        stats.handstandTime += log.holdTime || 0;
      }
      return stats;
    },
    { pushups: 0, handstandTime: 0 }
  );

  return (
    <div className=" rounded-2xl p-6 shadow-xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Today's Progress</h2>
        <div className="text-sm text-gray-400">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "short",
            day: "numeric",
          })}
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-900/50 rounded-xl p-4">
            <div className="text-2xl font-bold text-cyan-400">
              {todayStats.pushups}
            </div>
            <div className="text-sm text-gray-400">Push-ups Today</div>
          </div>
          <div className="bg-gray-900/50 rounded-xl p-4">
            <div className="text-2xl font-bold text-purple-400">
              {todayStats.handstandTime}s
            </div>
            <div className="text-sm text-gray-400">Handstand Time</div>
          </div>
        </div>

        <div className="bg-gray-900/50 rounded-xl p-4">
          <div className="text-sm text-gray-400 mb-2">Current Session</div>
          <div className="text-lg font-bold capitalize">
            {currentExercise === "pushup" ? (
              <span className="text-cyan-400">{variation} Push-ups</span>
            ) : (
              <span className="text-purple-400">Handstand Hold</span>
            )}
          </div>
          <div className="text-sm text-gray-300 mt-1">
            {currentExercise === "pushup"
              ? "Focus on full range of motion"
              : "Keep your body straight and core engaged"}
          </div>
        </div>

        <div className="bg-gray-900/50 rounded-xl p-4">
          <div className="text-sm text-gray-400 mb-2">Quick Tips</div>
          <ul className="text-sm text-gray-300 space-y-1">
            {currentExercise === "pushup" ? (
              <>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  Lower chest to ground
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  Keep elbows at 45°
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  Engage core muscles
                </li>
              </>
            ) : (
              <>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  Start against wall for safety
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  Look at your hands
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-green-400">✓</span>
                  Breathe steadily
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
