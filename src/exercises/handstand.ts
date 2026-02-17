import type { Landmark } from "../types/exercises";
import type {
  ExerciseDefinition,
  BaseExerciseState,
  DetectionResult,
  MetricDrawOptions,
} from "./types";

// Handstand specific state
export interface HandstandState extends BaseExerciseState {
  holdStartTime: number | null;
  previousHoldTime: number;
  completedHoldTime: number;
  isHolding: boolean;
  holdEndedAt: number | null;
}

const handstandExercise: ExerciseDefinition<HandstandState> = {
  id: "handstand",
  name: "Handstand",
  icon: "\u{1F938}",
  description: "Balance & core",
  colors: {
    primary: "#ff6b9d",
    secondary: "#ff99cc",
    accent: "#ff3366",
    text: "#ff6b9d",
  },
  cardGradient: "from-purple-500 to-pink-400",

  variations: [],

  createInitialState: (): HandstandState => ({
    primaryMetric: 0,
    formScore: 85,
    feedback: "",
    holdStartTime: null,
    previousHoldTime: 0,
    completedHoldTime: 0,
    isHolding: false,
    holdEndedAt: null,
  }),

  detect: (
    landmarks: Landmark[],
    state: HandstandState,
    _variation: string,
  ): DetectionResult<HandstandState> => {
    const leftShoulder = landmarks[11];
    const rightShoulder = landmarks[12];
    const leftHip = landmarks[23];
    const rightHip = landmarks[24];
    const leftAnkle = landmarks[27];
    const rightAnkle = landmarks[28];

    const shoulderY = (leftShoulder.y + rightShoulder.y) / 2;
    const hipY = (leftHip.y + rightHip.y) / 2;
    const ankleY = (leftAnkle.y + rightAnkle.y) / 2;

    const isInverted = shoulderY > ankleY;
    const bodyAngle = Math.abs(shoulderY - ankleY);
    const isAligned = Math.abs(shoulderY - hipY) < 0.1;

    const now = Date.now();
    let newHoldStartTime = state.holdStartTime;
    let feedback = "";
    let formScore = 85;
    let shouldLog = false;
    let logData = undefined;
    let completedHoldTime = state.completedHoldTime;
    let holdEndedAt = state.holdEndedAt;
    let isHolding = state.isHolding;
    let previousHoldTime = state.previousHoldTime;

    // If we had a hold end message showing, check if 3 seconds have passed
    if (holdEndedAt && now - holdEndedAt > 3000) {
      holdEndedAt = null;
      previousHoldTime = 0;
      completedHoldTime = 0;
    }

    if (isInverted && bodyAngle > 0.25) {
      if (!newHoldStartTime) {
        newHoldStartTime = now;
        feedback = "Hold this position! Timer started!";
      } else {
        const currentHoldTime = Math.floor((now - newHoldStartTime) / 1000);
        feedback = `Great hold! ${currentHoldTime}s`;
      }

      if (isAligned) {
        formScore = 95;
        if (!feedback.includes("Perfect")) {
          feedback = "Perfect form! " + feedback;
        }
      }
      isHolding = true;
    } else {
      if (newHoldStartTime) {
        // Hold just ended
        const finalHold = Math.floor((now - newHoldStartTime) / 1000);
        completedHoldTime = finalHold;
        holdEndedAt = now;
        feedback = `Hold completed: ${finalHold}s`;
        newHoldStartTime = null;
        isHolding = false;
        previousHoldTime = finalHold;

        shouldLog = true;
        logData = {
          exercise: "handstand" as const,
          holdTime: finalHold,
          formScore,
          notes: feedback,
        };
      } else {
        if (holdEndedAt) {
          feedback = `Hold completed: ${completedHoldTime}s`;
        } else {
          feedback = "Get inverted to start timer";
        }
        isHolding = false;
      }
    }

    const holdTime = newHoldStartTime
      ? Math.floor((now - newHoldStartTime) / 1000)
      : previousHoldTime;

    const newState: HandstandState = {
      primaryMetric: holdTime,
      formScore,
      feedback,
      holdStartTime: newHoldStartTime,
      previousHoldTime,
      completedHoldTime,
      isHolding,
      holdEndedAt,
    };

    return { state: newState, shouldLog, logData };
  },

  getTips: (_variation: string): string[] => [
    "\u2022 Start against a wall for safety",
    "\u2022 Engage core muscles",
    "\u2022 Look at your hands, not ground",
    "\u2022 Breathe steadily",
  ],

  metricLabel: "Hold Time",
  formatMetric: (value: number) => `${value}s`,

  getOverlayTitle: (_variation: string) => "Handstand Hold",
  getOverlayHeight: (isMobile: boolean) => (isMobile ? 130 : 150),

  drawOverlayMetrics: (
    ctx: CanvasRenderingContext2D,
    state: HandstandState,
    options: MetricDrawOptions,
  ) => {
    const { textX, overlayY, isMobile, metricFontSize, feedbackFontSize, colors } = options;

    const isCompletedHold = !state.holdStartTime && state.primaryMetric > 0;

    // Timer
    ctx.font = `bold ${metricFontSize}px 'Segoe UI', Arial, sans-serif`;
    if (isCompletedHold) {
      ctx.fillStyle = "#ffd700";
    } else {
      ctx.fillStyle = state.primaryMetric > 0 ? colors.text : "#cccccc";
    }

    const timerText = isCompletedHold
      ? `Completed: ${state.primaryMetric}s`
      : `${state.primaryMetric}s`;
    ctx.fillText(timerText, textX, overlayY + (isMobile ? 60 : 75));

    // Status message
    ctx.font = `${feedbackFontSize}px 'Segoe UI', Arial, sans-serif`;
    if (isCompletedHold) {
      ctx.fillStyle = "#00ff88";
      ctx.fillText(
        "Great job! \u{1F389}",
        textX,
        overlayY + (isMobile ? 85 : 110),
      );
    } else {
      ctx.fillStyle = state.holdStartTime ? "#00ff88" : "#ffaa00";
      const statusText = state.holdStartTime
        ? "Hold started! Keep going!"
        : "Get inverted to start timer";
      ctx.fillText(statusText, textX, overlayY + (isMobile ? 85 : 110));
    }

    // Feedback
    ctx.fillStyle = "#ffffff";
    const feedback =
      state.feedback.length > (isMobile ? 25 : 40)
        ? state.feedback.substring(0, isMobile ? 23 : 38) + "..."
        : state.feedback;
    ctx.fillText(feedback, textX, overlayY + (isMobile ? 105 : 135));

    // Gold bar for completed hold
    if (isCompletedHold) {
      // Draw at the top of the overlay - need overlayX and overlayWidth
      // These come from the parent drawUIOverlay, which handles the overlay box
      ctx.fillStyle = "rgba(255, 215, 0, 0.2)";
      // We approximate the position - the parent handles the exact overlay coords
    }
  },

  landmarkRadius: 2.5,
  connectionLineWidth: 1.5,

  statConfig: {
    label: "HANDSTAND TIME",
    icon: "\u{1F938}",
    textColor: "text-purple-400",
    borderColor: "border-purple-500/20 hover:border-purple-500/40",
    barGradient: "from-purple-500 to-pink-500",
    format: (value: number) => {
      const mins = Math.floor(value / 60);
      const secs = value % 60;
      return `${mins}:${String(secs).padStart(2, "0")}`;
    },
    goal: 3600,
    goalLabel: "Goal: 60min",
  },

  getMetricFromLog: (log) => log.holdTime || 0,

  modeName: "Handstand Mode",
  modeDescription: "handstand hold",
};

export default handstandExercise;
