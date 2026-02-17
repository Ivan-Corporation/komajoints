// utils/canvasOverlay.ts
// Generic canvas overlay - delegates to the exercise's drawOverlayMetrics.

import { getExercise } from "../exercises";
import type { BaseExerciseState } from "../exercises";

export interface OverlayOptions {
  width: number;
  height: number;
  isMobile: boolean;
  exercise: string;
  variation: string;
  exerciseState: BaseExerciseState;
  poseLandmarker?: any;
}

export const drawUIOverlay = (
  ctx: CanvasRenderingContext2D,
  options: OverlayOptions,
) => {
  const {
    width,
    height,
    isMobile,
    exercise,
    variation,
    exerciseState,
    poseLandmarker,
  } = options;

  const def = getExercise(exercise);
  if (!def) return;

  const overlayWidth = isMobile ? 280 : 320;
  const overlayHeight = def.getOverlayHeight(isMobile);
  const overlayX = isMobile ? 10 : 20;
  const overlayY = isMobile ? 10 : 20;

  const titleFontSize = isMobile ? 14 : 18;
  const metricFontSize = isMobile ? 24 : 36;
  const feedbackFontSize = isMobile ? 12 : 16;

  // Draw overlay background with gradient
  const gradient = ctx.createLinearGradient(
    overlayX,
    overlayY,
    overlayX,
    overlayY + overlayHeight,
  );
  gradient.addColorStop(0, "rgba(0, 0, 0, 0.85)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0.95)");

  ctx.fillStyle = gradient;
  ctx.fillRect(overlayX, overlayY, overlayWidth, overlayHeight);

  // Draw border
  ctx.strokeStyle = def.colors.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(overlayX, overlayY, overlayWidth, overlayHeight);

  // Draw exercise title
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold ${titleFontSize}px 'Segoe UI', Arial, sans-serif`;
  ctx.fillText(def.getOverlayTitle(variation), overlayX + 12, overlayY + 25);

  // Delegate metric rendering to the exercise definition
  def.drawOverlayMetrics(ctx, exerciseState, {
    textX: overlayX + 12,
    overlayY,
    isMobile,
    metricFontSize,
    feedbackFontSize,
    colors: def.colors,
  });

  // Draw "No person detected" message if no landmarks
  drawNoPersonMessage(ctx, width, height, poseLandmarker);
};

const drawNoPersonMessage = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  poseLandmarker?: any,
) => {
  const hasRecentDetection = poseLandmarker?.lastResult?.landmarks?.length;

  if (!hasRecentDetection) {
    const isMobile = width < 768;
    const messageWidth = isMobile ? 160 : 180;
    const messageHeight = isMobile ? 50 : 60;
    const messageX = width - messageWidth - 20;
    const messageY = 20;

    ctx.fillStyle = "rgba(239, 68, 68, 0.7)";
    ctx.fillRect(messageX, messageY, messageWidth, messageHeight);

    ctx.fillStyle = "#ffffff";
    ctx.font = isMobile
      ? "12px 'Segoe UI', Arial, sans-serif"
      : "14px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("No person detected", messageX + 10, messageY + 20);
    ctx.fillText(
      "Move into frame",
      messageX + 10,
      messageY + (isMobile ? 35 : 40),
    );
  }
};

export const drawConnectionQuality = (
  ctx: CanvasRenderingContext2D,
  quality: number,
  width: number,
  height: number,
) => {
  const indicatorSize = 30;
  const indicatorX = width - indicatorSize - 10;
  const indicatorY = height - indicatorSize - 10;

  let color;
  if (quality > 70) color = "#10b981";
  else if (quality > 40) color = "#f59e0b";
  else color = "#ef4444";

  ctx.beginPath();
  ctx.arc(
    indicatorX + indicatorSize / 2,
    indicatorY + indicatorSize / 2,
    indicatorSize / 2,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = color + "40";
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();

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
