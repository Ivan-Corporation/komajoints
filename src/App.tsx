import { useState, useEffect, useRef } from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import GlobalStatsPanel from "./components/GlobalStats";
import ScreenshotPreview from "./components/ScreenshotPreview";
import ExerciseDashboard from "./components/ExerciseDashboard";
import PoseCamera from "./components/PoseCamera";
import ExerciseLogger from "./components/ExerciseLogger";
import ExerciseCard from "./components/ExerciseCard";
import ExerciseGallery from "./components/ExerciseGallery";
import { getExercise } from "./exercises";
import { playStartBeep } from "./utils/sounds";
import type { ExerciseLog, GlobalStats } from "./types/exercises";

function migrateGlobalStats(raw: any): GlobalStats {
  if (raw && raw.exercises) return raw as GlobalStats;
  const exercises: GlobalStats["exercises"] = {};
  if (raw?.totalPushups !== undefined) {
    exercises["pushup"] = { totalMetric: raw.totalPushups || 0, bestMetric: 0 };
  }
  if (raw?.totalHandstandTime !== undefined) {
    exercises["handstand"] = { totalMetric: raw.totalHandstandTime || 0, bestMetric: raw.bestHandstandTime || 0 };
  }
  return { totalSessions: raw?.totalSessions || 0, bestFormScore: raw?.bestFormScore || 0, exercises };
}

const defaultGlobalStats: GlobalStats = { totalSessions: 0, bestFormScore: 0, exercises: {} };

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
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const cameraRef = useRef<HTMLDivElement>(null);

  useEffect(() => { localStorage.setItem("exercise-logs", JSON.stringify(logs)); }, [logs]);
  useEffect(() => { localStorage.setItem("global-stats", JSON.stringify(globalStats)); }, [globalStats]);

  const captureScreenshot = () => {
    const video = document.querySelector("video");
    const canvas = document.querySelector("canvas");
    if (!canvas || !video) return;
    const temp = document.createElement("canvas");
    temp.width = canvas.width;
    temp.height = canvas.height;
    const ctx = temp.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, temp.width, temp.height);
    setScreenshot(temp.toDataURL("image/png"));
    setTimeout(() => setScreenshot(null), 3000);
  };

  const handleStart = () => {
    setIsExercising(true);
    playStartBeep();
    captureScreenshot();
    setTimeout(() => {
      cameraRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  const handleStop = () => setIsExercising(false);

  const updateGlobalStats = (log: ExerciseLog) => {
    setGlobalStats((prev) => {
      const newStats = { ...prev, exercises: { ...prev.exercises } };
      newStats.totalSessions += 1;
      const def = getExercise(log.exercise);
      if (def) {
        const metric = def.getMetricFromLog(log);
        const existing = newStats.exercises[log.exercise] || { totalMetric: 0, bestMetric: 0 };
        newStats.exercises[log.exercise] = {
          totalMetric: existing.totalMetric + metric,
          bestMetric: Math.max(existing.bestMetric, metric),
        };
      }
      if (log.formScore > newStats.bestFormScore) newStats.bestFormScore = log.formScore;
      return newStats;
    });
  };

  const addLog = (log: Omit<ExerciseLog, "id" | "timestamp">) => {
    const newLog: ExerciseLog = { ...log, id: Date.now().toString(), timestamp: new Date().toISOString() };
    setLogs((prev) => [newLog, ...prev].slice(0, 100));
    updateGlobalStats(newLog);
  };

  const clearAllData = () => {
    if (confirm("Clear all exercise data?")) {
      setLogs([]);
      setGlobalStats(defaultGlobalStats);
      localStorage.removeItem("exercise-logs");
      localStorage.removeItem("global-stats");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-black text-white p-3 md:p-6 overflow-x-hidden">
      <Header />

      {screenshot && <ScreenshotPreview screenshot={screenshot} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Column: Controls + Camera */}
        <div className="lg:col-span-2 space-y-3">
          {/* Exercise controls - ABOVE camera */}
          <div className="bg-gray-900/60 rounded-xl p-3 border border-gray-800/50">
            <ExerciseCard
              exercise={currentExercise}
              variation={variation}
              isActive={isExercising}
              onStart={handleStart}
              onStop={handleStop}
              onExerciseChange={setCurrentExercise}
              onVariationChange={setVariation}
            />
          </div>

          {/* Camera */}
          <div ref={cameraRef} className="bg-gray-900/40 rounded-xl border border-gray-800/50 overflow-hidden">
            <PoseCamera
              exercise={currentExercise}
              variation={variation}
              isActive={isExercising}
              onMetricUpdate={() => {}}
              onExerciseComplete={(data) => addLog(data)}
            />
          </div>

          {/* Exercise Gallery - below camera */}
          <div className="bg-gray-900/40 rounded-xl p-4 border border-gray-800/50">
            <ExerciseGallery />
          </div>
        </div>

        {/* Right Column: Stats */}
        <div className="space-y-4">
          {/* Global Stats */}
          <div className="bg-gray-900/40 rounded-xl p-4 border border-gray-800/50">
            <GlobalStatsPanel globalStats={globalStats} onClearData={clearAllData} />
          </div>

          {/* Today's Dashboard */}
          <div className="bg-gray-900/40 rounded-xl p-4 border border-gray-800/50">
            <ExerciseDashboard currentExercise={currentExercise} variation={variation} logs={logs} />
          </div>

          {/* Exercise History */}
          <div className="bg-gray-900/40 rounded-xl p-4 border border-gray-800/50">
            <ExerciseLogger logs={logs} />
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
