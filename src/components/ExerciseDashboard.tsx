import type { ExerciseLog } from "../types/exercises";
import { getAllExercises, getExercise } from "../exercises";

interface ExerciseDashboardProps {
  currentExercise: string;
  variation: string;
  logs: ExerciseLog[];
}

export default function ExerciseDashboard({
  currentExercise,
  variation,
  logs,
}: ExerciseDashboardProps) {
  const allExercises = getAllExercises();
  const currentDef = getExercise(currentExercise);

  const todayLogs = logs.filter((log) => {
    const logDate = new Date(log.timestamp).toDateString();
    const today = new Date().toDateString();
    return logDate === today;
  });

  // Build today's stats dynamically from registry
  const todayStats = allExercises.map((ex) => {
    const total = todayLogs
      .filter((log) => log.exercise === ex.id)
      .reduce((sum, log) => sum + ex.getMetricFromLog(log), 0);
    return { exercise: ex, total };
  });

  const currentTips = currentDef?.getTips(variation) ?? [];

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
          {todayStats.map(({ exercise: ex, total }) => (
            <div key={ex.id} className="bg-gray-900/50 rounded-xl p-4">
              <div className={`text-2xl font-bold ${ex.statConfig.textColor}`}>
                {ex.statConfig.format(total)}
              </div>
              <div className="text-sm text-gray-400">
                {ex.name} Today
              </div>
            </div>
          ))}
        </div>

        <div className="bg-gray-900/50 rounded-xl p-4">
          <div className="text-sm text-gray-400 mb-2">Current Session</div>
          <div className="text-lg font-bold capitalize">
            <span className={currentDef?.statConfig.textColor ?? "text-gray-300"}>
              {currentDef?.variations.length
                ? `${variation} ${currentDef.name}`
                : currentDef?.name ?? currentExercise}
            </span>
          </div>
          <div className="text-sm text-gray-300 mt-1">
            {currentDef?.description ?? ""}
          </div>
        </div>

        <div className="bg-gray-900/50 rounded-xl p-4">
          <div className="text-sm text-gray-400 mb-2">Quick Tips</div>
          <ul className="text-sm text-gray-300 space-y-1">
            {currentTips.slice(0, 3).map((tip, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="text-green-400">{"\u2713"}</span>
                {tip.replace(/^[^\s]+\s/, "")}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
