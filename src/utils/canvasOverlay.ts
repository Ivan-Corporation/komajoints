// utils/canvasOverlay.ts
import type { ExerciseType } from "../types/exercises";

export interface OverlayOptions {
  width: number;
  height: number;
  isMobile: boolean;
  exercise: ExerciseType;
  variation: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    text: string;
  };
  stats: {
    repCount: number;
    holdTime: number;
    holdStartTime: number | null;
    formScore: number;
    formFeedback: string;
  };
  poseLandmarker?: any;
}

export const drawUIOverlay = (
  ctx: CanvasRenderingContext2D,
  options: OverlayOptions
) => {
  const {
    width,
    height,
    isMobile,
    exercise,
    variation,
    colors,
    stats,
    poseLandmarker,
  } = options;

  const overlayWidth = isMobile ? 280 : 320;
  const overlayHeight =
    exercise === "pushup" ? (isMobile ? 120 : 140) : isMobile ? 130 : 150;
  const overlayX = isMobile ? 10 : 20;
  const overlayY = isMobile ? 10 : 20;

  const titleFontSize = isMobile ? 14 : 18;
  const metricFontSize = isMobile ? 24 : exercise === "pushup" ? 32 : 36;
  const feedbackFontSize = isMobile ? 12 : 16;

  // Draw overlay background with gradient
  const gradient = ctx.createLinearGradient(
    overlayX,
    overlayY,
    overlayX,
    overlayY + overlayHeight
  );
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

  const title =
    exercise === "pushup"
      ? `${variation.charAt(0).toUpperCase() + variation.slice(1)} Push-ups`
      : "Handstand Hold";

  ctx.fillText(title, overlayX + 12, overlayY + 25);

  // Draw exercise-specific metrics
  const textX = overlayX + 12;

  if (exercise === "pushup") {
    // Reps counter
    ctx.font = `bold ${metricFontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = stats.repCount > 0 ? colors.text : "#cccccc";
    ctx.fillText(
      `Reps: ${stats.repCount}`,
      textX,
      overlayY + (isMobile ? 55 : 70)
    );

    // Form score
    ctx.font = `${feedbackFontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle =
      stats.formScore > 80
        ? "#00ff88"
        : stats.formScore > 60
        ? "#ffaa00"
        : "#ff4444";
    ctx.fillText(
      `Form: ${stats.formScore}/100`,
      textX,
      overlayY + (isMobile ? 80 : 100)
    );

    // Feedback
    ctx.fillStyle = "#ffffff";
    const feedback =
      stats.formFeedback.length > (isMobile ? 30 : 50)
        ? stats.formFeedback.substring(0, isMobile ? 28 : 48) + "..."
        : stats.formFeedback;
    ctx.fillText(feedback, textX, overlayY + (isMobile ? 100 : 125));
  } else {
    // HANDSTAND MODE

    // Check if this is a completed hold (no current hold, but we have hold time)
    const isCompletedHold = !stats.holdStartTime && stats.holdTime > 0;

    // Timer - show with different style for completed holds
    ctx.font = `bold ${metricFontSize}px 'Segoe UI', Arial, sans-serif`;
    if (isCompletedHold) {
      // Completed hold - show in gold/bronze color
      ctx.fillStyle = "#ffd700"; // Gold color for completed holds
    } else {
      ctx.fillStyle = stats.holdTime > 0 ? colors.text : "#cccccc";
    }

    // Add "Completed: " prefix for completed holds
    const timerText = isCompletedHold
      ? `Completed: ${stats.holdTime}s`
      : `${stats.holdTime}s`;
    ctx.fillText(timerText, textX, overlayY + (isMobile ? 60 : 75));

    // Status message
    ctx.font = `${feedbackFontSize}px 'Segoe UI', Arial, sans-serif`;
    if (isCompletedHold) {
      // Show "Great job!" for completed holds
      ctx.fillStyle = "#00ff88";
      ctx.fillText("Great job! 🎉", textX, overlayY + (isMobile ? 85 : 110));
    } else {
      ctx.fillStyle = stats.holdStartTime ? "#00ff88" : "#ffaa00";
      const statusText = stats.holdStartTime
        ? "Hold started! Keep going!"
        : "Get inverted to start timer";
      ctx.fillText(statusText, textX, overlayY + (isMobile ? 85 : 110));
    }

    // Feedback
    ctx.fillStyle = "#ffffff";
    const feedback =
      stats.formFeedback.length > (isMobile ? 25 : 40)
        ? stats.formFeedback.substring(0, isMobile ? 23 : 38) + "..."
        : stats.formFeedback;
    ctx.fillText(feedback, textX, overlayY + (isMobile ? 105 : 135));

    // Add a subtle indicator if this is a personal best
    if (isCompletedHold) {
      ctx.fillStyle = "rgba(255, 215, 0, 0.2)";
      ctx.fillRect(overlayX, overlayY, overlayWidth, 5);
    }
  }

  // Draw "No person detected" message if no landmarks
  drawNoPersonMessage(ctx, width, height, poseLandmarker);
};

const drawNoPersonMessage = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  poseLandmarker?: any
) => {
  // Check if we have poseLandmarker with recent detection
  const hasRecentDetection = poseLandmarker?.lastResult?.landmarks?.length;

  if (!hasRecentDetection) {
    const isMobile = width < 768;
    const messageWidth = isMobile ? 160 : 180;
    const messageHeight = isMobile ? 50 : 60;
    const messageX = width - messageWidth - 20;
    const messageY = 20;

    // Draw message background
    ctx.fillStyle = "rgba(239, 68, 68, 0.7)";
    ctx.fillRect(messageX, messageY, messageWidth, messageHeight);

    // Draw message text
    ctx.fillStyle = "#ffffff";
    ctx.font = isMobile
      ? "12px 'Segoe UI', Arial, sans-serif"
      : "14px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("No person detected", messageX + 10, messageY + 20);
    ctx.fillText(
      "Move into frame",
      messageX + 10,
      messageY + (isMobile ? 35 : 40)
    );
  }
};

// Helper function to draw connection quality indicator
export const drawConnectionQuality = (
  ctx: CanvasRenderingContext2D,
  quality: number, // 0-100
  width: number,
  height: number
) => {
  const indicatorSize = 30;
  const indicatorX = width - indicatorSize - 10;
  const indicatorY = height - indicatorSize - 10;

  // Determine color based on quality
  let color;
  if (quality > 70) color = "#10b981"; // Green
  else if (quality > 40) color = "#f59e0b"; // Yellow
  else color = "#ef4444"; // Red

  // Draw indicator circle
  ctx.beginPath();
  ctx.arc(
    indicatorX + indicatorSize / 2,
    indicatorY + indicatorSize / 2,
    indicatorSize / 2,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = color + "40"; // With transparency
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Draw connection lines based on quality
  const lines = Math.floor(quality / 25);
  const lineHeight = 6;
  const lineSpacing = 4;
  const startX = indicatorX + 8;
  const startY = indicatorY + indicatorSize - 8;

  for (let i = 0; i < 4; i++) {
    const lineY = startY - i * (lineHeight + lineSpacing);
    const lineWidth = i < lines ? 14 : 6;
    const lineAlpha = i < lines ? 1 : 0.3;

    ctx.fillStyle =
      color +
      Math.floor(lineAlpha * 255)
        .toString(16)
        .padStart(2, "0");
    ctx.fillRect(startX, lineY, lineWidth, lineHeight);
  }
};
