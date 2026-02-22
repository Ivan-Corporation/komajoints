import { getAllExercises } from "../exercises";
import type { GlobalStats as GlobalStatsType } from "../types/exercises";

interface GlobalStatsProps {
  globalStats: GlobalStatsType;
  onClearData: () => void;
}

export default function GlobalStats({ globalStats, onClearData }: GlobalStatsProps) {
  const allExercises = getAllExercises();

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent">
          Lifetime Stats
        </h2>
        <div className="text-[10px] px-2 py-0.5 bg-purple-900/20 rounded-full border border-purple-500/20 text-gray-500">
          ALL TIME
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {allExercises.map((ex) => {
          const stats = globalStats.exercises[ex.id] || { totalMetric: 0, bestMetric: 0 };
          return (
            <div
              key={ex.id}
              className={`bg-gray-900/60 rounded-xl p-3 border ${ex.statConfig.borderColor} transition-all duration-300 group`}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="text-[10px] text-gray-500 font-medium uppercase">{ex.statConfig.label}</div>
                <div className="text-sm">{ex.statConfig.icon}</div>
              </div>
              <div className={`text-2xl font-bold ${ex.statConfig.textColor}`}>
                {ex.statConfig.format(stats.totalMetric)}
              </div>
              <div className="h-0.5 w-full bg-gray-800 rounded-full mt-2 overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${ex.statConfig.barGradient} rounded-full transition-all duration-500`}
                  style={{ width: `${Math.min((stats.totalMetric / (ex.statConfig.goal || 1000)) * 100, 100)}%` }}
                ></div>
              </div>
            </div>
          );
        })}

        <div className="bg-gray-900/60 rounded-xl p-3 border border-green-500/20 hover:border-green-500/40 transition-all group">
          <div className="flex items-center justify-between mb-1">
            <div className="text-[10px] text-gray-500 font-medium">SESSIONS</div>
            <div className="text-sm">{"\u{1F4C8}"}</div>
          </div>
          <div className="text-2xl font-bold text-green-400">{globalStats.totalSessions}</div>
          <div className="h-0.5 w-full bg-gray-800 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min((globalStats.totalSessions / 100) * 100, 100)}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-gray-900/60 rounded-xl p-3 border border-yellow-500/20 hover:border-yellow-500/40 transition-all group">
          <div className="flex items-center justify-between mb-1">
            <div className="text-[10px] text-gray-500 font-medium">BEST FORM</div>
            <div className="text-sm">{"\u2B50"}</div>
          </div>
          <div className="text-2xl font-bold text-yellow-400">{globalStats.bestFormScore}%</div>
          <div className="h-0.5 w-full bg-gray-800 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-yellow-500 to-amber-500 rounded-full transition-all duration-500"
              style={{ width: `${globalStats.bestFormScore}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Personal bests */}
      {allExercises
        .filter((ex) => (globalStats.exercises[ex.id]?.bestMetric ?? 0) > 0)
        .map((ex) => {
          const stats = globalStats.exercises[ex.id];
          return (
            <div
              key={`best-${ex.id}`}
              className="mt-2 bg-gray-900/60 rounded-xl p-3 border border-pink-500/20 hover:border-pink-500/40 transition-all group"
            >
              <div className="flex items-center justify-between mb-1">
                <div className="text-xs text-gray-400">{"\u{1F3C6}"} Best {ex.name}</div>
                <div className="text-[10px] px-2 py-0.5 bg-pink-900/20 rounded-full border border-pink-500/20 text-gray-500">
                  PB
                </div>
              </div>
              <div className="text-2xl font-bold bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
                {ex.statConfig.format(stats.bestMetric)}
              </div>
            </div>
          );
        })}

      <button
        onClick={onClearData}
        className="mt-3 w-full py-2 bg-gray-800/50 hover:bg-red-900/20 hover:text-red-300 rounded-lg transition-all text-xs font-medium border border-gray-700/30 hover:border-red-500/20 flex items-center justify-center gap-1.5"
      >
        <span className="text-sm">{"\u{1F5D1}\uFE0F"}</span>
        Clear Data
      </button>
    </div>
  );
}
