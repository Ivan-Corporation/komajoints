import type { ExerciseLog } from "../types/exercises";

interface ExerciseLoggerProps {
  logs: ExerciseLog[];
}

export default function ExerciseLogger({ logs }: ExerciseLoggerProps) {
  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const getExerciseIcon = (exercise: string) => {
    switch (exercise) {
      case "pushup":
        return "💪";
      case "handstand":
        return "🤸";
      case "plank":
        return "🛡️";
      default:
        return "🏋️";
    }
  };

  const getVariationColor = (variation?: string) => {
    switch (variation) {
      case "wide":
        return "text-blue-400";
      case "diamond":
        return "text-purple-400";
      default:
        return "text-green-400";
    }
  };

  return (
    <div className=" rounded-2xl p-6 shadow-xl h-[400px] flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold">Exercise History</h2>
        <div className="text-sm text-gray-400">{logs.length} activities</div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-2">
        {logs.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <div className="text-4xl mb-2">📊</div>
            <div>No exercises logged yet</div>
            <div className="text-sm mt-1">Start your first workout!</div>
          </div>
        ) : (
          logs.map((log) => (
            <div
              key={log.id}
              className="bg-gray-900/50 rounded-xl p-4 hover:bg-gray-900 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl">
                    {getExerciseIcon(log.exercise)}
                  </span>
                  <span className="font-medium capitalize">{log.exercise}</span>
                  {log.variation && (
                    <span
                      className={`text-xs px-2 py-1 rounded-full  ${getVariationColor(
                        log.variation
                      )}`}
                    >
                      {log.variation}
                    </span>
                  )}
                </div>
                <div className="text-sm text-gray-400">
                  {formatDate(log.timestamp)}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-2">
                {log.reps && (
                  <div className="text-center">
                    <div className="text-2xl font-bold text-cyan-400">
                      {log.reps}
                    </div>
                    <div className="text-xs text-gray-400">Reps</div>
                  </div>
                )}
                {log.holdTime && (
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-400">
                      {log.holdTime}s
                    </div>
                    <div className="text-xs text-gray-400">Hold Time</div>
                  </div>
                )}
                <div className="text-center">
                  <div
                    className="text-2xl font-bold"
                    style={{
                      color:
                        log.formScore > 80
                          ? "#10b981"
                          : log.formScore > 60
                          ? "#f59e0b"
                          : "#ef4444",
                    }}
                  >
                    {log.formScore}%
                  </div>
                  <div className="text-xs text-gray-400">Form</div>
                </div>
              </div>

              {log.notes && (
                <div className="text-sm text-gray-300 /50 rounded p-2">
                  {log.notes}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="flex gap-2 mt-4">
        <button
          onClick={() => {
            const dataStr = JSON.stringify(logs, null, 2);
            const dataBlob = new Blob([dataStr], { type: "application/json" });
            const url = URL.createObjectURL(dataBlob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `exercise-logs-${
              new Date().toISOString().split("T")[0]
            }.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }}
          className="flex-1 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors text-sm flex items-center justify-center gap-2"
        >
          📥 Export JSON
        </button>

        <button
          onClick={() => {
            const csv = logs
              .map(
                (log) =>
                  `${log.timestamp},${log.exercise},${log.variation || ""},${
                    log.reps || ""
                  },${log.holdTime || ""},${log.formScore}`
              )
              .join("\n");
            const csvContent =
              "timestamp,exercise,variation,reps,holdTime,formScore\n" + csv;
            const blob = new Blob([csvContent], { type: "text/csv" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `exercise-logs-${
              new Date().toISOString().split("T")[0]
            }.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }}
          className="flex-1 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors text-sm flex items-center justify-center gap-2"
        >
          📊 Export CSV
        </button>
      </div>
    </div>
  );
}
