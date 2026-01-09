import { useEffect, useRef } from "react";
import { DrawingUtils, PoseLandmarker } from "@mediapipe/tasks-vision";
import { useCamera } from "../hooks/useCamera";
import { useExerciseDetection } from "../hooks/useExerciseDetection";
import { getExerciseColors, getExerciseIcon } from "../lib/poseDetection";
import type { ExerciseType } from "../types/exercises";

interface PoseCameraProps {
  exercise: ExerciseType;
  variation: string;
  isActive: boolean;
  onRepCount: (count: number) => void;
  onHoldTime: (time: number) => void;
  onExerciseComplete: (data: any) => void;
}

export default function PoseCamera({
  exercise,
  variation,
  isActive,
  onRepCount,
  onHoldTime,
  onExerciseComplete,
}: PoseCameraProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  
  // Use custom hooks
  const { videoRef, cameraError, isCameraReady, retryCamera } = useCamera();
  const {
    poseLandmarker,
    repCount,
    holdTime,
    holdStartTime,
    formFeedback,
    formScore,
    isLoading,
    error,
    detectExercise,
    resetDetection,
  } = useExerciseDetection({
    exercise,
    variation,
    isActive,
    onRepCount,
    onHoldTime,
    onExerciseComplete,
  });

  // Get exercise-specific styling
  const colors = getExerciseColors(exercise);
  const exerciseIcon = getExerciseIcon(exercise);

  // Main detection loop
  useEffect(() => {
    if (!poseLandmarker || !isActive || !isCameraReady) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      return;
    }

    const detect = async () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (!video || !canvas || video.readyState < 2) {
        animationRef.current = requestAnimationFrame(detect);
        return;
      }

      // Sync canvas dimensions with video
      if (
        canvas.width !== video.videoWidth ||
        canvas.height !== video.videoHeight
      ) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        animationRef.current = requestAnimationFrame(detect);
        return;
      }

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw video frame with enhancement
      ctx.save();
      ctx.filter = "brightness(1.1) contrast(1.1) saturate(1.2)";
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      ctx.restore();

      // Apply subtle overlay for better landmark visibility
      ctx.fillStyle = "rgba(0, 0, 0, 0.15)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Detect poses
      try {
        const result = poseLandmarker.detectForVideo(video, performance.now());

        if (result.landmarks && result.landmarks.length > 0) {
          const drawingUtils = new DrawingUtils(ctx);

          // Draw landmarks with exercise-specific colors
          drawingUtils.drawLandmarks(result.landmarks[0], {
            radius: exercise === "handstand" ? 2.5 : 3,
            color: colors.primary,
            fillColor: colors.primary,
          });

          // Draw connections - FIXED: Use PoseLandmarker.POSE_CONNECTIONS
          drawingUtils.drawConnectors(
            result.landmarks[0],
            PoseLandmarker.POSE_CONNECTIONS,
            {
              color: colors.secondary,
              lineWidth: exercise === "handstand" ? 1.5 : 2,
            }
          );

          // Run exercise detection
          detectExercise(result.landmarks);
        } else {
          // We'll handle this in the UI overlay instead
          // Don't setFormFeedback here since it's not available
        }

        // Draw UI overlay
        drawUIOverlay(ctx, canvas.width, canvas.height);
      } catch (detectionError) {
        console.error("Detection error:", detectionError);
      }

      animationRef.current = requestAnimationFrame(detect);
    };

    detect();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [poseLandmarker, isActive, isCameraReady, exercise, variation, colors, detectExercise]);

  // Draw UI overlay function - with mobile responsiveness
  const drawUIOverlay = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    // Calculate responsive sizes based on screen width
    const isMobile = width < 768;
    const scaleFactor = isMobile ? 0.8 : 1;
    
    const overlayWidth = isMobile ? 280 : 320;
    const overlayHeight = exercise === "pushup" 
      ? (isMobile ? 120 : 140) 
      : (isMobile ? 130 : 150);
    const overlayX = isMobile ? 10 : 20;
    const overlayY = isMobile ? 10 : 20;
    
    const titleFontSize = isMobile ? 14 : 18;
    const metricFontSize = isMobile ? 24 : (exercise === "pushup" ? 32 : 36);
    const feedbackFontSize = isMobile ? 12 : 16;

    // Draw overlay background with gradient
    const gradient = ctx.createLinearGradient(overlayX, overlayY, overlayX, overlayY + overlayHeight);
    gradient.addColorStop(0, "rgba(0, 0, 0, 0.85)");
    gradient.addColorStop(1, "rgba(0, 0, 0, 0.95)");
    
    ctx.fillStyle = gradient;
    ctx.fillRect(overlayX, overlayY, overlayWidth, overlayHeight);
    
    // Draw border
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(overlayX, overlayY, overlayWidth, overlayHeight);

    // Draw exercise title
    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${titleFontSize}px 'Segoe UI', Arial, sans-serif`;
    
    const title = exercise === "pushup" 
      ? `${variation.charAt(0).toUpperCase() + variation.slice(1)} Push-ups`
      : "Handstand Hold";
    
    ctx.fillText(title, overlayX + 12, overlayY + 25);

    // Draw exercise-specific metrics
    const textX = overlayX + 12;
    
    if (exercise === "pushup") {
      // Reps counter
      ctx.font = `bold ${metricFontSize}px 'Segoe UI', Arial, sans-serif`;
      ctx.fillStyle = repCount > 0 ? colors.text : "#cccccc";
      ctx.fillText(`Reps: ${repCount}`, textX, overlayY + (isMobile ? 55 : 70));
      
      // Form score
      ctx.font = `${feedbackFontSize}px 'Segoe UI', Arial, sans-serif`;
      ctx.fillStyle = formScore > 80 ? "#00ff88" : formScore > 60 ? "#ffaa00" : "#ff4444";
      ctx.fillText(`Form: ${formScore}/100`, textX, overlayY + (isMobile ? 80 : 100));
      
      // Feedback - truncate if too long on mobile
      ctx.fillStyle = "#ffffff";
      const feedback = formFeedback.length > (isMobile ? 30 : 50) 
        ? formFeedback.substring(0, isMobile ? 28 : 48) + "..." 
        : formFeedback;
      ctx.fillText(feedback, textX, overlayY + (isMobile ? 100 : 125));
    } else {
      // Handstand timer
      ctx.font = `bold ${metricFontSize}px 'Segoe UI', Arial, sans-serif`;
      ctx.fillStyle = holdTime > 0 ? colors.text : "#cccccc";
      ctx.fillText(`${holdTime}s`, textX, overlayY + (isMobile ? 60 : 75));
      
      // Status
      ctx.font = `${feedbackFontSize}px 'Segoe UI', Arial, sans-serif`;
      ctx.fillStyle = holdStartTime ? "#00ff88" : "#ffaa00";
      const statusText = holdStartTime 
        ? "Hold started!" 
        : "Get inverted";
      ctx.fillText(statusText, textX, overlayY + (isMobile ? 85 : 110));
      
      // Feedback
      ctx.fillStyle = "#ffffff";
      const feedback = formFeedback.length > (isMobile ? 25 : 40)
        ? formFeedback.substring(0, isMobile ? 23 : 38) + "..."
        : formFeedback;
      ctx.fillText(feedback, textX, overlayY + (isMobile ? 105 : 135));
    }
    
    // Draw "No person detected" message if no landmarks
    if (!poseLandmarker?.lastResult?.landmarks?.length) {
      ctx.fillStyle = "rgba(255, 0, 0, 0.7)";
      ctx.fillRect(width - 200, 20, 180, 60);
      ctx.fillStyle = "#ffffff";
      ctx.font = "14px 'Segoe UI', Arial, sans-serif";
      ctx.fillText("No person detected", width - 190, 40);
      ctx.fillText("Move into frame", width - 190, 60);
    }
  };

  // Handle camera retry
  const handleRetry = () => {
    resetDetection();
    retryCamera();
  };

  // Get responsive class for video container
  const getVideoContainerClass = () => {
    return "relative rounded-2xl overflow-hidden shadow-2xl bg-black w-full max-w-6xl mx-auto";
  };

  // Get responsive text sizes for status overlay
  const getStatusTextSize = () => {
    return "text-xs sm:text-sm";
  };

  return (
    <div className={getVideoContainerClass()}>
      {/* Video element with responsive aspect ratio */}
      <div className="relative pt-[56.25%] bg-black"> {/* 16:9 aspect ratio */}
        <video
          ref={videoRef}
          className="absolute top-0 left-0 w-full h-full object-cover"
          playsInline
          muted
          autoPlay
        />
        
        {/* Canvas overlay */}
        <canvas
          ref={canvasRef}
          className="absolute top-0 left-0 w-full h-full pointer-events-none"
        />

        {/* Loading overlay */}
        {(isLoading || (!isCameraReady && !cameraError)) && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <div className="text-center p-4 sm:p-6">
              <div className="w-12 h-12 sm:w-16 sm:h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-3 sm:mb-4"></div>
              <p className="text-cyan-300 font-medium text-sm sm:text-base">
                {isLoading ? "Loading pose detection model..." : "Initializing camera..."}
              </p>
              <p className="text-gray-400 text-xs sm:text-sm mt-2">
                {isLoading ? "This may take a few seconds" : "Please wait..."}
              </p>
            </div>
          </div>
        )}

        {/* Error overlay */}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="text-center max-w-md bg-black/60 rounded-xl p-4 sm:p-6 border border-white/10">
              <div className="text-3xl sm:text-4xl mb-3 sm:mb-4">⚠️</div>
              <h3 className="text-lg sm:text-xl font-bold text-red-400 mb-2">Detection Error</h3>
              <p className="text-gray-300 text-sm sm:text-base mb-4">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-4 sm:px-6 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 rounded-lg font-medium text-sm sm:text-base transition-all w-full sm:w-auto"
              >
                Refresh Page
              </button>
            </div>
          </div>
        )}

        {/* Camera error overlay */}
        {cameraError && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="text-center max-w-md bg-black/60 rounded-xl p-4 sm:p-6 border border-white/10">
              <div className="text-3xl sm:text-4xl mb-3 sm:mb-4">📷</div>
              <h3 className="text-lg sm:text-xl font-bold text-yellow-400 mb-2">Camera Issue</h3>
              <p className="text-gray-300 text-sm sm:text-base mb-4">{cameraError}</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  onClick={handleRetry}
                  className="px-4 sm:px-6 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 rounded-lg font-medium text-sm sm:text-base transition-all"
                >
                  Retry Camera
                </button>
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 sm:px-6 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg font-medium text-sm sm:text-base transition-all"
                >
                  Refresh Page
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Status overlay - responsive positioning */}
        <div className="absolute top-3 sm:top-4 right-3 sm:right-4 bg-black/70 backdrop-blur-sm rounded-lg p-2 sm:p-3 border border-white/10 max-w-[180px] sm:max-w-none">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isActive ? 'animate-pulse bg-green-400' : 'bg-gray-500'}`} />
            <span className={`font-medium ${getStatusTextSize()}`}>
              {isActive ? (
                <span className="text-green-400">Live</span>
              ) : (
                <span className="text-gray-400">Ready</span>
              )}
            </span>
          </div>
          <div className={`text-gray-300 mt-1 capitalize ${getStatusTextSize()}`}>
            <span className="hidden sm:inline">{exerciseIcon} </span>
            {exercise} • {variation}
          </div>
        </div>

        {/* Instructions overlay when not active - mobile responsive */}
        {!isActive && !isLoading && !cameraError && !error && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-4">
            <div className="text-center max-w-md w-full">
              <div className="inline-block bg-black/60 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white/10 w-full">
                <div className="text-sm sm:text-base mb-2 sm:mb-3">{exerciseIcon}</div>
                <div className="text-sm sm:text-sm font-bold mb-2">
                  {exercise === "pushup" ? "Push-up Mode" : "Handstand Mode"}
                </div>
                <p className="text-gray-300 text-xs sm:text-base">
                  Click "Start Exercise" to begin tracking your {exercise === "pushup" ? "push-ups" : "handstand hold"}
                </p>
                <div className="mt-3 sm:mt-4 text-xs sm:text-sm text-gray-400">
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-1 h-1 bg-cyan-400 rounded-full"></div>
                    <span>Make sure you are in frame</span>
                  </div>
                  <div className="flex items-center justify-center gap-2 mt-1">
                    <div className="w-1 h-1 bg-cyan-400 rounded-full"></div>
                    <span>Good lighting helps detection</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Performance indicator - hide on very small screens */}
        {isActive && (
          <div className="absolute bottom-3 sm:bottom-4 left-3 sm:left-4 text-xs text-gray-400 bg-black/50 backdrop-blur-sm px-2 py-1 rounded hidden sm:block">
            {isCameraReady ? "Camera: ✓" : "Camera: ..."}
          </div>
        )}

        {/* Mobile exercise info overlay - visible only on mobile when active */}
        {isActive && (
          <div className="absolute bottom-3 left-3 right-3 sm:hidden bg-black/60 backdrop-blur-sm rounded-lg p-2 border border-white/10">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full animate-pulse bg-green-400"></div>
                <span className="text-xs font-medium text-green-400">Active</span>
              </div>
              <div className="text-xs text-gray-300 capitalize">
                {exercise === "pushup" ? `${repCount} reps` : `${holdTime}s`}
              </div>
            </div>
            <div className="text-xs text-gray-400 mt-1 truncate">
              {formFeedback}
            </div>
          </div>
        )}

  
      </div>

      {/* Mobile controls overlay - outside video container */}
      <div className="mt-4 sm:hidden bg-gray-800/50 rounded-xl p-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="text-center p-2 bg-gray-900/50 rounded-lg">
            <div className="text-lg font-bold">
              {exercise === "pushup" ? repCount : `${holdTime}s`}
            </div>
            <div className="text-xs text-gray-400">
              {exercise === "pushup" ? "Reps" : "Hold Time"}
            </div>
          </div>
          <div className="text-center p-2 bg-gray-900/50 rounded-lg">
            <div className={`text-lg font-bold ${
              formScore > 80 ? "text-green-400" : 
              formScore > 60 ? "text-yellow-400" : "text-red-400"
            }`}>
              {formScore}%
            </div>
            <div className="text-xs text-gray-400">Form Score</div>
          </div>
        </div>
        <div className="mt-2 text-xs text-gray-300 text-center">
          {formFeedback}
        </div>
      </div>
    </div>
  );
}