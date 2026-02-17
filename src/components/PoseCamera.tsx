// components/PoseCamera.tsx
import { useEffect, useRef } from "react";
import { DrawingUtils, PoseLandmarker } from "@mediapipe/tasks-vision";
import { useCamera } from "../hooks/useCamera";
import { useExerciseDetection } from "../hooks/useExerciseDetection";
import { getExercise } from "../exercises";
import { drawUIOverlay } from "../utils/canvasOverlay";

interface PoseCameraProps {
  exercise: string;
  variation: string;
  isActive: boolean;
  onMetricUpdate: (metric: number) => void;
  onExerciseComplete: (data: any) => void;
}

export default function PoseCamera({
  exercise,
  variation,
  isActive,
  onMetricUpdate,
  onExerciseComplete,
}: PoseCameraProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);

  const { videoRef, cameraError, isCameraReady, retryCamera } = useCamera();
  const {
    poseLandmarker,
    exerciseState,
    isLoading,
    error,
    detectExercise,
    resetDetection,
  } = useExerciseDetection({
    exercise,
    variation,
    isActive,
    onMetricUpdate,
    onExerciseComplete,
  });

  const def = getExercise(exercise);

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

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.filter = "brightness(1.1) contrast(1.1) saturate(1.2)";
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      ctx.restore();

      ctx.fillStyle = "rgba(0, 0, 0, 0.15)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      try {
        const result = poseLandmarker.detectForVideo(video, performance.now());

        if (result.landmarks && result.landmarks.length > 0 && def) {
          const drawingUtils = new DrawingUtils(ctx);

          drawingUtils.drawLandmarks(result.landmarks[0], {
            radius: def.landmarkRadius,
            color: def.colors.primary,
            fillColor: def.colors.primary,
          });

          drawingUtils.drawConnectors(
            result.landmarks[0],
            PoseLandmarker.POSE_CONNECTIONS,
            {
              color: def.colors.secondary,
              lineWidth: def.connectionLineWidth,
            },
          );

          detectExercise(result.landmarks);
        }

        drawUIOverlay(ctx, {
          width: canvas.width,
          height: canvas.height,
          isMobile: canvas.width < 768,
          exercise,
          variation,
          exerciseState,
          poseLandmarker,
        });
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
  }, [
    poseLandmarker,
    isActive,
    isCameraReady,
    exercise,
    variation,
    def,
    detectExercise,
    exerciseState,
  ]);

  const handleRetry = () => {
    resetDetection();
    retryCamera();
  };

  return (
    <div className="relative rounded-2xl overflow-hidden shadow-2xl bg-black w-full max-w-6xl mx-auto">
      <div className="relative pt-[56.25%] bg-black">
        <video
          ref={videoRef}
          className="absolute top-0 left-0 w-full h-full object-cover"
          playsInline
          muted
          autoPlay
        />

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
                {isLoading
                  ? "Loading pose detection model..."
                  : "Initializing camera..."}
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
              <div className="text-3xl sm:text-4xl mb-3 sm:mb-4">
                {"\u26A0\uFE0F"}
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-red-400 mb-2">
                Detection Error
              </h3>
              <p className="text-gray-300 text-sm sm:text-base mb-4">
                {error}
              </p>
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
              <div className="text-3xl sm:text-4xl mb-3 sm:mb-4">
                {"\u{1F4F7}"}
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-yellow-400 mb-2">
                Camera Issue
              </h3>
              <p className="text-gray-300 text-sm sm:text-base mb-4">
                {cameraError}
              </p>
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

        {/* Status overlay */}
        <div className="absolute top-3 sm:top-4 right-3 sm:right-4 bg-black/70 backdrop-blur-sm rounded-lg p-2 sm:p-3 border border-white/10 max-w-[180px] sm:max-w-none">
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${
                isActive ? "animate-pulse bg-green-400" : "bg-gray-500"
              }`}
            />
            <span className="font-medium text-xs sm:text-sm">
              {isActive ? (
                <span className="text-green-400">Live</span>
              ) : (
                <span className="text-gray-400">Ready</span>
              )}
            </span>
          </div>
          <div className="text-gray-300 mt-1 capitalize text-xs sm:text-sm">
            <span className="hidden sm:inline">{def?.icon} </span>
            {def?.name ?? exercise}{" "}
            {def?.variations.length ? `\u2022 ${variation}` : ""}
          </div>
        </div>

        {/* Instructions overlay when not active */}
        {!isActive && !isLoading && !cameraError && !error && def && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-4">
            <div className="text-center max-w-md w-full">
              <div className="inline-block bg-black/60 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white/10 w-full">
                <div className="text-sm sm:text-base mb-2 sm:mb-3">
                  {def.icon}
                </div>
                <div className="text-sm sm:text-sm font-bold mb-2">
                  {def.modeName}
                </div>
                <p className="text-gray-300 text-xs sm:text-base">
                  Click "Start Exercise" to begin tracking your{" "}
                  {def.modeDescription}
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

        {/* Performance indicator */}
        {isActive && (
          <div className="absolute bottom-3 sm:bottom-4 left-3 sm:left-4 text-xs text-gray-400 bg-black/50 backdrop-blur-sm px-2 py-1 rounded hidden sm:block">
            {isCameraReady ? "Camera: \u2713" : "Camera: ..."}
          </div>
        )}

        {/* Mobile exercise info overlay */}
        {isActive && def && (
          <div className="absolute bottom-3 left-3 right-3 sm:hidden bg-black/60 backdrop-blur-sm rounded-lg p-2 border border-white/10">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full animate-pulse bg-green-400"></div>
                <span className="text-xs font-medium text-green-400">
                  Active
                </span>
              </div>
              <div className="text-xs text-gray-300 capitalize">
                {def.formatMetric(exerciseState.primaryMetric)}{" "}
                {def.metricLabel.toLowerCase()}
              </div>
            </div>
            <div className="text-xs text-gray-400 mt-1 truncate">
              {exerciseState.feedback}
            </div>
          </div>
        )}
      </div>

      {/* Mobile controls overlay */}
      {def && (
        <div className="mt-4 sm:hidden bg-gray-800/50 rounded-xl p-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="text-center p-2 bg-gray-900/50 rounded-lg">
              <div className="text-lg font-bold">
                {def.formatMetric(exerciseState.primaryMetric)}
              </div>
              <div className="text-xs text-gray-400">{def.metricLabel}</div>
            </div>
            <div className="text-center p-2 bg-gray-900/50 rounded-lg">
              <div
                className={`text-lg font-bold ${
                  exerciseState.formScore > 80
                    ? "text-green-400"
                    : exerciseState.formScore > 60
                      ? "text-yellow-400"
                      : "text-red-400"
                }`}
              >
                {exerciseState.formScore}%
              </div>
              <div className="text-xs text-gray-400">Form Score</div>
            </div>
          </div>
          <div className="mt-2 text-xs text-gray-300 text-center">
            {exerciseState.feedback}
          </div>
        </div>
      )}
    </div>
  );
}
