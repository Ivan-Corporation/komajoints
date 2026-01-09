import { useState, useEffect, useRef } from "react";
import ExerciseDashboard from "./components/ExerciseDashboard";
import PoseCamera from "./components/PoseCamera";
import ExerciseLogger from "./components/ExerciseLogger";
import ExerciseCard from "./components/ExerciseCard";
import type { ExerciseLog, ExerciseType, GlobalStats } from "./types/exercises";

export default function App() {
  const [currentExercise, setCurrentExercise] = useState<ExerciseType>("pushup");
  const [variation, setVariation] = useState("regular");
  const [isExercising, setIsExercising] = useState(false);
  const [logs, setLogs] = useState<ExerciseLog[]>(() => {
    const saved = localStorage.getItem("exercise-logs");
    return saved ? JSON.parse(saved) : [];
  });
  const [globalStats, setGlobalStats] = useState<GlobalStats>(() => {
    const saved = localStorage.getItem("global-stats");
    return saved ? JSON.parse(saved) : {
      totalPushups: 0,
      totalHandstandTime: 0,
      totalSessions: 0,
      bestHandstandTime: 0,
      bestFormScore: 0
    };
  });
  const [exerciseScreenshot, setExerciseScreenshot] = useState<string | null>(null);
  
  // Refs for scrolling
  const cameraContainerRef = useRef<HTMLDivElement>(null);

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
        // Draw video frame
        ctx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);
        
        // Draw pose landmarks overlay
        const poseCtx = canvas.getContext("2d");
        if (poseCtx) {
          const poseImage = poseCtx.getImageData(0, 0, canvas.width, canvas.height);
          ctx.putImageData(poseImage, 0, 0);
        }
        
        // Add exercise info overlay
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(10, 10, 200, 60);
        ctx.fillStyle = '#ffffff';
        ctx.font = '16px Arial';
        ctx.fillText(`Exercise: ${currentExercise}`, 20, 30);
        ctx.fillText(`Variation: ${variation}`, 20, 50);
        ctx.fillText('Started!', 20, 70);
        
        const screenshot = tempCanvas.toDataURL("image/png");
        setExerciseScreenshot(screenshot);
        
        // Auto remove screenshot after 3 seconds
        setTimeout(() => setExerciseScreenshot(null), 3000);
      }
    }
  };

  const scrollToCamera = () => {
    if (cameraContainerRef.current) {
      // Add a class for the highlight animation
      cameraContainerRef.current.classList.add('camera-highlight');
      
      // Scroll to the camera container
      cameraContainerRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
        inline: 'nearest'
      });
      
      // Remove the highlight class after animation completes
      setTimeout(() => {
        if (cameraContainerRef.current) {
          cameraContainerRef.current.classList.remove('camera-highlight');
        }
      }, 2000);
    }
  };

  const handleStartExercise = () => {
    setIsExercising(true);
    captureExerciseScreenshot();
    
    // Small delay to ensure state updates before scrolling
    setTimeout(() => {
      scrollToCamera();
    }, 100);
  };

  const handleStopExercise = () => {
    setIsExercising(false);
  };

  const updateGlobalStats = (log: ExerciseLog) => {
    setGlobalStats(prev => {
      const newStats = { ...prev };
      newStats.totalSessions += 1;
      
      if (log.exercise === "pushup") {
        newStats.totalPushups += log.reps || 0;
      } else if (log.exercise === "handstand") {
        newStats.totalHandstandTime += log.holdTime || 0;
        if (log.holdTime && log.holdTime > newStats.bestHandstandTime) {
          newStats.bestHandstandTime = log.holdTime;
        }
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
    setLogs(prev => [newLog, ...prev].slice(0, 100)); // Keep last 100 logs
    updateGlobalStats(newLog);
  };

  const clearAllData = () => {
    if (confirm("Are you sure you want to clear all exercise data?")) {
      setLogs([]);
      setGlobalStats({
        totalPushups: 0,
        totalHandstandTime: 0,
        totalSessions: 0,
        bestHandstandTime: 0,
        bestFormScore: 0
      });
      localStorage.removeItem("exercise-logs");
      localStorage.removeItem("global-stats");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-black text-white p-4 md:p-8 overflow-x-hidden">
      {/* Header with beautiful design */}
      <header className="mb-12 text-center relative">
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-purple-500/10 to-pink-500/10 blur-3xl -z-10"></div>
        <div className="relative">
          {/* Logo/Title with creative design */}
          <div className="inline-flex flex-col items-center">
            <div className="relative">
              {/* Background glow effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 rounded-full blur-xl opacity-30 -z-10"></div>
              
              {/* Main title with gradient and 3D effect */}
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-black tracking-tighter">
                <span className="bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent animate-gradient">
                  KomaJoints
                </span>
              </h1>
              
              {/* Decorative dots */}
              <div className="flex justify-center gap-3 mt-4">
                <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                <div className="w-2 h-2 bg-pink-400 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
                <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" style={{animationDelay: '0.6s'}}></div>
              </div>
            </div>
            
            {/* Subtitle */}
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
                <span className="text-sm">📸</span>
              </div>
              <div>
                <div className="text-sm font-semibold text-cyan-400">Exercise Started!</div>
                <div className="text-xs text-gray-400">Ready for tracking</div>
              </div>
            </div>
            <img 
              src={exerciseScreenshot} 
              alt="Exercise Screenshot"
              className="w-56 rounded-lg border border-gray-700 shadow-lg"
            />
            <div className="text-xs text-gray-400 mt-2 text-center animate-pulse">
              Screenshot captured • Auto-dismiss in 3s
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Camera & Controls */}
        <div className="lg:col-span-2 space-y-8">
          {/* Camera Container with ref for scrolling */}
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
                <div className={`px-3 py-1 rounded-full text-xs font-medium ${isExercising 
                  ? 'bg-gradient-to-r from-green-900/40 to-emerald-900/40 text-green-400 border border-green-500/30' 
                  : 'bg-gray-800/50 text-gray-400 border border-gray-700/50'}`}>
                  {isExercising ? '● LIVE TRACKING' : '○ READY'}
                </div>
              </div>
              <PoseCamera
                exercise={currentExercise}
                variation={variation}
                isActive={isExercising}
                onRepCount={(count) => console.log("Reps:", count)}
                onHoldTime={(time) => console.log("Hold:", time)}
                onExerciseComplete={(data) => addLog(data)}
              />
            </div>
          </div>

          {/* Exercise Card */}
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
          {/* Global Stats */}
          <div className="bg-gradient-to-br from-gray-800/80 via-gray-900/80 to-black/80 rounded-3xl p-1 shadow-2xl border border-gray-700/30 backdrop-blur-sm hover:border-purple-500/30 transition-all duration-500">
            <div className="bg-gradient-to-br from-gray-900 to-black rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent">
                  📊 Global Stats
                </h2>
                <div className="text-xs px-3 py-1 bg-gradient-to-r from-purple-900/30 to-pink-900/30 rounded-full border border-purple-500/30">
                  LIFETIME
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                {/* Total Push-ups */}
                <div className="bg-gradient-to-br from-gray-900/80 to-black/80 rounded-2xl p-4 border border-cyan-500/20 hover:border-cyan-500/40 transition-all duration-300 group">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs text-gray-400 font-medium">TOTAL PUSH-UPS</div>
                    <div className="text-lg">💪</div>
                  </div>
                  <div className="text-3xl font-bold text-cyan-400 group-hover:scale-105 transition-transform duration-300">
                    {globalStats.totalPushups.toLocaleString()}
                  </div>
                  <div className="h-1 w-full bg-gray-800 rounded-full mt-3 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min((globalStats.totalPushups / 1000) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>

                {/* Total Handstand Time */}
                <div className="bg-gradient-to-br from-gray-900/80 to-black/80 rounded-2xl p-4 border border-purple-500/20 hover:border-purple-500/40 transition-all duration-300 group">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs text-gray-400 font-medium">HANDSTAND TIME</div>
                    <div className="text-lg">🤸</div>
                  </div>
                  <div className="text-3xl font-bold text-purple-400 group-hover:scale-105 transition-transform duration-300">
                    {Math.floor(globalStats.totalHandstandTime / 60)}:{String(globalStats.totalHandstandTime % 60).padStart(2, '0')}
                  </div>
                  <div className="h-1 w-full bg-gray-800 rounded-full mt-3 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min((globalStats.totalHandstandTime / 3600) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>

                {/* Total Sessions */}
                <div className="bg-gradient-to-br from-gray-900/80 to-black/80 rounded-2xl p-4 border border-green-500/20 hover:border-green-500/40 transition-all duration-300 group">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs text-gray-400 font-medium">TOTAL SESSIONS</div>
                    <div className="text-lg">📈</div>
                  </div>
                  <div className="text-3xl font-bold text-green-400 group-hover:scale-105 transition-transform duration-300">
                    {globalStats.totalSessions}
                  </div>
                  <div className="h-1 w-full bg-gray-800 rounded-full mt-3 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min((globalStats.totalSessions / 100) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>

                {/* Best Form Score */}
                <div className="bg-gradient-to-br from-gray-900/80 to-black/80 rounded-2xl p-4 border border-yellow-500/20 hover:border-yellow-500/40 transition-all duration-300 group">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs text-gray-400 font-medium">BEST FORM</div>
                    <div className="text-lg">⭐</div>
                  </div>
                  <div className="text-3xl font-bold text-yellow-400 group-hover:scale-105 transition-transform duration-300">
                    {globalStats.bestFormScore}%
                  </div>
                  <div className="h-1 w-full bg-gray-800 rounded-full mt-3 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-yellow-500 to-amber-500 rounded-full transition-all duration-500"
                      style={{ width: `${globalStats.bestFormScore}%` }}
                    ></div>
                  </div>
                </div>

                {/* Best Handstand Hold */}
                <div className="col-span-2 bg-gradient-to-br from-gray-900/80 to-black/80 rounded-2xl p-5 border border-pink-500/20 hover:border-pink-500/40 transition-all duration-300 group">
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-sm font-medium text-gray-300">🏆 BEST HANDSTAND HOLD</div>
                    <div className="text-xs px-3 py-1 bg-gradient-to-r from-pink-900/30 to-purple-900/30 rounded-full border border-pink-500/30">
                      PERSONAL BEST
                    </div>
                  </div>
                  <div className="text-4xl font-bold bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent group-hover:scale-105 transition-transform duration-300">
                    {globalStats.bestHandstandTime}s
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min((globalStats.bestHandstandTime / 180) * 100, 100)}%` }}
                      ></div>
                    </div>
                    <div className="text-xs text-gray-400">
                      Goal: 180s
                    </div>
                  </div>
                </div>
              </div>
              
              <button
                onClick={clearAllData}
                className="mt-6 w-full py-3 bg-gradient-to-r from-gray-800 to-gray-900 hover:from-red-900/30 hover:to-red-800/30 hover:text-red-300 rounded-xl transition-all duration-300 text-sm font-medium border border-gray-700/50 hover:border-red-500/30 flex items-center justify-center gap-2"
              >
                <span className="text-lg">🗑️</span>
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
          <p className="mb-2">KomaJoints • AI-Powered Fitness Tracking System</p>
          <p className="text-xs text-gray-600">Real-time pose detection with MediaPipe • Made with React & TypeScript</p>
        </div>
      </footer>
    </div>
  );
}