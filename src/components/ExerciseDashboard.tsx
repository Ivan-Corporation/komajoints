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

  const todayStats = allExercises.map((ex) => {
    const total = todayLogs
      .filter((log) => log.exercise === ex.id)
      .reduce((sum, log) => sum + ex.getMetricFromLog(log), 0);
    return { exercise: ex, total };
  });

  const currentTips = currentDef?.getTips(variation) ?? [];

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold">Today</h2>
        <div className="text-xs text-gray-500">
          {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        {todayStats.map(({ exercise: ex, total }) => (
          <div key={ex.id} className="bg-gray-900/50 rounded-lg p-3">
            <div className={`text-xl font-bold ${ex.statConfig.textColor}`}>
              {ex.statConfig.format(total)}
            </div>
            <div className="text-[10px] text-gray-500">{ex.name}</div>
          </div>
        ))}
      </div>

      <div className="bg-gray-900/50 rounded-lg p-3 mb-3">
        <div className="text-[10px] text-gray-500 mb-1">Current</div>
        <div className="text-sm font-bold capitalize">
          <span className={currentDef?.statConfig.textColor ?? "text-gray-300"}>
            {currentDef?.variations.length
              ? `${variation} ${currentDef.name}`
              : currentDef?.name ?? currentExercise}
          </span>
        </div>
      </div>

      {currentTips.length > 0 && (
        <div className="bg-gray-900/50 rounded-lg p-3">
          <div className="text-[10px] text-gray-500 mb-2">Tips</div>
          <ul className="text-xs text-gray-400 space-y-1">
            {currentTips.slice(0, 3).map((tip, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="text-green-500 mt-0.5 text-[10px]">{"\u2713"}</span>
                <span>{tip.replace(/^[^\s]+\s/, "")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
