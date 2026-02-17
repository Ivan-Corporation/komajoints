import { useState, useEffect, useRef } from "react";
import ExerciseDashboard from "./components/ExerciseDashboard";
import PoseCamera from "./components/PoseCamera";
import ExerciseLogger from "./components/ExerciseLogger";
import ExerciseCard from "./components/ExerciseCard";
import { getAllExercises, getExercise } from "./exercises";
import type { ExerciseLog, GlobalStats } from "./types/exercises";

// Migrate old GlobalStats format (totalPushups, totalHandstandTime, etc.)
// to the new generic format (exercises: Record<string, { totalMetric, bestMetric }>)
function migrateGlobalStats(raw: any): GlobalStats {
  if (raw && raw.exercises) {
    // Already new format
    return raw as GlobalStats;
  }
  // Old format migration
  const exercises: GlobalStats["exercises"] = {};
  if (raw?.totalPushups !== undefined) {
    exercises["pushup"] = {
      totalMetric: raw.totalPushups || 0,
      bestMetric: 0,
    };
  }
  if (raw?.totalHandstandTime !== undefined) {
    exercises["handstand"] = {
      totalMetric: raw.totalHandstandTime || 0,
      bestMetric: raw.bestHandstandTime || 0,
    };
  }
  return {
    totalSessions: raw?.totalSessions || 0,
    bestFormScore: raw?.bestFormScore || 0,
    exercises,
  };
}

const defaultGlobalStats: GlobalStats = {
  totalSessions: 0,
  bestFormScore: 0,
  exercises: {},
};

export default function App() {
  const [currentExercise, setCurrentExercise] = useState("pushup");
  const [variation, setVariation] = useState("regular");
  const [isExercising, setIsExercising] = useState(false);
  const [logs, setLogs] = useState<ExerciseLog[]>(() => {
    const saved = localStorage.getItem("exercise-logs");
    return saved ? JSON.parse(saved) : [];
  });
  const [globalStats, setGlobalStats] = useState<GlobalStats>(() => {
    const saved = localStorage.getItem("global-stats");
    return saved ? migrateGlobalStats(JSON.parse(saved)) : defaultGlobalStats;
  });
  const [exerciseScreenshot, setExerciseScreenshot] = useState<string | null>(
    null,
  );

  const cameraContainerRef = useRef<HTMLDivElement>(null);
  const allExercises = getAllExercises();

  useEffect(() => {
    localStorage.setItem("exercise-logs", JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem("global-stats", JSON.stringify(globalStats));
  }, [globalStats]);

  const captureExerciseScreenshot = () => {
    const video = document.querySelector("video");
    const canvas = document.querySelector("canvas");

    if (canvas) {
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      const ctx = tempCanvas.getContext("2d");

      if (ctx && video) {
        ctx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);

        const poseCtx = canvas.getContext("2d");
        if (poseCtx) {
          const poseImage = poseCtx.getImageData(
            0,
            0,
            canvas.width,
            canvas.height,
          );
          ctx.putImageData(poseImage, 0, 0);
        }

        ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
        ctx.fillRect(10, 10, 200, 60);
        ctx.fillStyle = "#ffffff";
        ctx.font = "16px Arial";
        ctx.fillText(`Exercise: ${currentExercise}`, 20, 30);
        ctx.fillText(`Variation: ${variation}`, 20, 50);
        ctx.fillText("Started!", 20, 70);

        const screenshot = tempCanvas.toDataURL("image/png");
        setExerciseScreenshot(screenshot);

        setTimeout(() => setExerciseScreenshot(null), 3000);
      }
    }
  };

  const scrollToCamera = () => {
    if (cameraContainerRef.current) {
      cameraContainerRef.current.classList.add("camera-highlight");

      cameraContainerRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
        inline: "nearest",
      });

      setTimeout(() => {
        if (cameraContainerRef.current) {
          cameraContainerRef.current.classList.remove("camera-highlight");
        }
      }, 2000);
    }
  };

  const handleStartExercise = () => {
    setIsExercising(true);
    captureExerciseScreenshot();

    setTimeout(() => {
      scrollToCamera();
    }, 100);
  };

  const handleStopExercise = () => {
    setIsExercising(false);
  };

  const updateGlobalStats = (log: ExerciseLog) => {
    setGlobalStats((prev) => {
      const newStats = { ...prev, exercises: { ...prev.exercises } };
      newStats.totalSessions += 1;

      // Use the exercise definition to extract the metric
      const def = getExercise(log.exercise);
      if (def) {
        const metric = def.getMetricFromLog(log);
        const existing = newStats.exercises[log.exercise] || {
          totalMetric: 0,
          bestMetric: 0,
        };
        newStats.exercises[log.exercise] = {
          totalMetric: existing.totalMetric + metric,
          bestMetric: Math.max(existing.bestMetric, metric),
        };
      }

      if (log.formScore > newStats.bestFormScore) {
        newStats.bestFormScore = log.formScore;
      }

      return newStats;
    });
  };

  const addLog = (log: Omit<ExerciseLog, "id" | "timestamp">) => {
    const newLog: ExerciseLog = {
      ...log,
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
    };
    setLogs((prev) => [newLog, ...prev].slice(0, 100));
    updateGlobalStats(newLog);
  };

  const clearAllData = () => {
    if (confirm("Are you sure you want to clear all exercise data?")) {
      setLogs([]);
      setGlobalStats(defaultGlobalStats);
      localStorage.removeItem("exercise-logs");
      localStorage.removeItem("global-stats");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-black text-white p-4 md:p-8 overflow-x-hidden">
      {/* Header */}
      <header className="mb-12 text-center relative">
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-purple-500/10 to-pink-500/10 blur-3xl -z-10"></div>
        <div className="relative">
          <div className="inline-flex flex-col items-center">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 rounded-full blur-xl opacity-30 -z-10"></div>
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-black tracking-tighter">
                <span className="bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent animate-gradient">
                  KomaJoints
                </span>
              </h1>
              <div className="flex justify-center gap-3 mt-4">
                <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
                <div
                  className="w-2 h-2 bg-purple-400 rounded-full animate-pulse"
                  style={{ animationDelay: "0.2s" }}
                ></div>
                <div
                  className="w-2 h-2 bg-pink-400 rounded-full animate-pulse"
                  style={{ animationDelay: "0.4s" }}
                ></div>
                <div
                  className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"
                  style={{ animationDelay: "0.6s" }}
                ></div>
              </div>
            </div>
            <div className="mt-6">
              <p className="text-gray-300 text-sm md:text-base tracking-wider font-medium uppercase">
                AI-Powered Fitness Companion
              </p>
              <div className="mt-2 flex justify-center items-center gap-4">
                <span className="text-xs px-3 py-1 bg-gradient-to-r from-cyan-900/30 to-cyan-900/10 rounded-full border border-cyan-500/30">
                  Real-time Tracking
                </span>
                <span className="text-xs px-3 py-1 bg-gradient-to-r from-purple-900/30 to-purple-900/10 rounded-full border border-purple-500/30">
                  Form Analysis
                </span>
                <span className="text-xs px-3 py-1 bg-gradient-to-r from-pink-900/30 to-pink-900/10 rounded-full border border-pink-500/30">
                  Progress Dashboard
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Screenshot Preview */}
      {exerciseScreenshot && (
        <div className="fixed top-6 right-6 z-50 animate-in fade-in slide-in-from-right-5 duration-300">
          <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-4 shadow-2xl border border-cyan-500/30 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 flex items-center justify-center animate-pulse">
                <span className="text-sm">{"\u{1F4F8}"}</span>
              </div>
              <div>
                <div className="text-sm font-semibold text-cyan-400">
                  Exercise Started!
                </div>
                <div className="text-xs text-gray-400">
                  Ready for tracking
                </div>
              </div>
            </div>
            <img
              src={exerciseScreenshot}
              alt="Exercise Screenshot"
              className="w-56 rounded-lg border border-gray-700 shadow-lg"
            />
            <div className="text-xs text-gray-400 mt-2 text-center animate-pulse">
              Screenshot captured
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Camera & Controls */}
        <div className="lg:col-span-2 space-y-8">
          <div
            ref={cameraContainerRef}
            id="camera-container"
            className="camera-container bg-gradient-to-br from-gray-800/80 via-gray-900/80 to-black/80 rounded-3xl p-1 shadow-2xl border border-gray-700/30 backdrop-blur-sm transition-all duration-500 hover:border-cyan-500/30"
          >
            <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-gradient-to-r from-cyan-500 to-green-500 animate-pulse"></div>
                  <h2 className="text-xl font-bold bg-gradient-to-r from-cyan-300 to-gray-300 bg-clip-text text-transparent">
                    Live Camera Feed
                  </h2>
                </div>
                <div
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    isExercising
                      ? "bg-gradient-to-r from-green-900/40 to-emerald-900/40 text-green-400 border border-green-500/30"
                      : "bg-gray-800/50 text-gray-400 border border-gray-700/50"
                  }`}
                >
                  {isExercising
                    ? "\u25CF LIVE TRACKING"
                    : "\u25CB READY"}
                </div>
              </div>
              <PoseCamera
                exercise={currentExercise}
                variation={variation}
                isActive={isExercising}
                onMetricUpdate={(metric) =>
                  console.log("Metric:", metric)
                }
                onExerciseComplete={(data) => addLog(data)}
              />
            </div>
          </div>

          <div className="bg-gradient-to-br from-gray-800/80 via-gray-900/80 to-black/80 rounded-3xl p-1 shadow-2xl border border-gray-700/30 backdrop-blur-sm">
            <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl p-6">
              <ExerciseCard
                exercise={currentExercise}
                variation={variation}
                isActive={isExercising}
                onStart={handleStartExercise}
                onStop={handleStopExercise}
                onExerciseChange={setCurrentExercise}
                onVariationChange={setVariation}
              />
            </div>
          </div>
        </div>

        {/* Right Column - Dashboard, Stats & Logs */}
        <div className="space-y-8">
          {/* Global Stats - driven by exercise registry */}
          <div className="bg-gradient-to-br from-gray-800/80 via-gray-900/80 to-black/80 rounded-3xl p-1 shadow-2xl border border-gray-700/30 backdrop-blur-sm hover:border-purple-500/30 transition-all duration-500">
            <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent">
                  {"\u{1F4CA}"} Global Stats
                </h2>
                <div className="text-xs px-3 py-1 bg-gradient-to-r from-purple-900/30 to-pink-900/30 rounded-full border border-purple-500/30">
                  LIFETIME
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Per-exercise stats */}
                {allExercises.map((ex) => {
                  const stats = globalStats.exercises[ex.id] || {
                    totalMetric: 0,
                    bestMetric: 0,
                  };
                  return (
                    <div
                      key={ex.id}
                      className={`bg-gradient-to-br from-gray-900/80 to-black/80 rounded-2xl p-4 border ${ex.statConfig.borderColor} transition-all duration-300 group`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-xs text-gray-400 font-medium">
                          {ex.statConfig.label}
                        </div>
                        <div className="text-lg">{ex.statConfig.icon}</div>
                      </div>
                      <div
                        className={`text-3xl font-bold ${ex.statConfig.textColor} group-hover:scale-105 transition-transform duration-300`}
                      >
                        {ex.statConfig.format(stats.totalMetric)}
                      </div>
                      <div className="h-1 w-full bg-gray-800 rounded-full mt-3 overflow-hidden">
                        <div
                          className={`h-full bg-gradient-to-r ${ex.statConfig.barGradient} rounded-full transition-all duration-500`}
                          style={{
                            width: `${Math.min((stats.totalMetric / (ex.statConfig.goal || 1000)) * 100, 100)}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  );
                })}

                {/* Total Sessions */}
                <div className="bg-gradient-to-br from-gray-900/80 to-black/80 rounded-2xl p-4 border border-green-500/20 hover:border-green-500/40 transition-all duration-300 group">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs text-gray-400 font-medium">
                      TOTAL SESSIONS
                    </div>
                    <div className="text-lg">{"\u{1F4C8}"}</div>
                  </div>
                  <div className="text-3xl font-bold text-green-400 group-hover:scale-105 transition-transform duration-300">
                    {globalStats.totalSessions}
                  </div>
                  <div className="h-1 w-full bg-gray-800 rounded-full mt-3 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min((globalStats.totalSessions / 100) * 100, 100)}%`,
                      }}
                    ></div>
                  </div>
                </div>

                {/* Best Form Score */}
                <div className="bg-gradient-to-br from-gray-900/80 to-black/80 rounded-2xl p-4 border border-yellow-500/20 hover:border-yellow-500/40 transition-all duration-300 group">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs text-gray-400 font-medium">
                      BEST FORM
                    </div>
                    <div className="text-lg">{"\u2B50"}</div>
                  </div>
                  <div className="text-3xl font-bold text-yellow-400 group-hover:scale-105 transition-transform duration-300">
                    {globalStats.bestFormScore}%
                  </div>
                  <div className="h-1 w-full bg-gray-800 rounded-full mt-3 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-yellow-500 to-amber-500 rounded-full transition-all duration-500"
                      style={{
                        width: `${globalStats.bestFormScore}%`,
                      }}
                    ></div>
                  </div>
                </div>

                {/* Best metric per exercise */}
                {allExercises
                  .filter(
                    (ex) =>
                      (globalStats.exercises[ex.id]?.bestMetric ?? 0) > 0,
                  )
                  .map((ex) => {
                    const stats = globalStats.exercises[ex.id];
                    return (
                      <div
                        key={`best-${ex.id}`}
                        className="col-span-2 bg-gradient-to-br from-gray-900/80 to-black/80 rounded-2xl p-5 border border-pink-500/20 hover:border-pink-500/40 transition-all duration-300 group"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="text-sm font-medium text-gray-300">
                            {"\u{1F3C6}"} BEST {ex.name.toUpperCase()}
                          </div>
                          <div className="text-xs px-3 py-1 bg-gradient-to-r from-pink-900/30 to-purple-900/30 rounded-full border border-pink-500/30">
                            PERSONAL BEST
                          </div>
                        </div>
                        <div className="text-4xl font-bold bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent group-hover:scale-105 transition-transform duration-300">
                          {ex.statConfig.format(stats.bestMetric)}
                        </div>
                        {ex.statConfig.goal && (
                          <div className="flex items-center gap-2 mt-3">
                            <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 rounded-full transition-all duration-500"
                                style={{
                                  width: `${Math.min((stats.bestMetric / ex.statConfig.goal) * 100, 100)}%`,
                                }}
                              ></div>
                            </div>
                            {ex.statConfig.goalLabel && (
                              <div className="text-xs text-gray-400">
                                {ex.statConfig.goalLabel}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>

              <button
                onClick={clearAllData}
                className="mt-6 w-full py-3 bg-gradient-to-r from-gray-800 to-gray-900 hover:from-red-900/30 hover:to-red-800/30 hover:text-red-300 rounded-xl transition-all duration-300 text-sm font-medium border border-gray-700/50 hover:border-red-500/30 flex items-center justify-center gap-2"
              >
                <span className="text-lg">{"\u{1F5D1}\uFE0F"}</span>
                Clear All Data
              </button>
            </div>
          </div>

          {/* Today's Dashboard */}
          <div className="bg-gradient-to-br from-gray-800/80 via-gray-900/80 to-black/80 rounded-3xl p-1 shadow-2xl border border-gray-700/30 backdrop-blur-sm hover:border-cyan-500/30 transition-all duration-500">
            <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl p-6">
              <ExerciseDashboard
                currentExercise={currentExercise}
                variation={variation}
                logs={logs}
              />
            </div>
          </div>

          {/* Exercise Logger */}
          <div className="bg-gradient-to-br from-gray-800/80 via-gray-900/80 to-black/80 rounded-3xl p-1 shadow-2xl border border-gray-700/30 backdrop-blur-sm hover:border-green-500/30 transition-all duration-500">
            <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl p-6">
              <ExerciseLogger logs={logs} />
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-12 pt-6 border-t border-gray-800/30 text-center">
        <div className="text-gray-500 text-sm">
          <p className="mb-2">
            KomaJoints &bull; AI-Powered Fitness Tracking System
          </p>
          <p className="text-xs text-gray-600">
            Real-time pose detection with MediaPipe &bull; Made with React &
            TypeScript
          </p>
        </div>
      </footer>
    </div>
  );
}
