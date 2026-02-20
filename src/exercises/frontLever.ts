import { calculateAngle } from "../lib/poseDetection";
import type { Landmark } from "../types/exercises";
import type {
  ExerciseDefinition,
  BaseExerciseState,
  DetectionResult,
  MetricDrawOptions,
} from "./types";

export interface FrontLeverState extends BaseExerciseState {
  holdStartTime: number | null;
  previousHoldTime: number;
  completedHoldTime: number;
  isHolding: boolean;
  holdEndedAt: number | null;
}

const frontLeverExercise: ExerciseDefinition<FrontLeverState> = {
  id: "frontlever",
  name: "Front Lever",
  icon: "\u{1F3D7}\uFE0F",
  description: "Back & core strength",
  colors: {
    primary: "#f59e0b",
    secondary: "#d97706",
    accent: "#b45309",
    text: "#f59e0b",
  },
  cardGradient: "from-amber-500 to-orange-400",

  variations: [
    { id: "tuck", name: "Tuck", description: "Knees to chest", icon: "\u{1F504}" },
    { id: "advanced-tuck", name: "Adv. Tuck", description: "Hips extended slightly", icon: "\u{1F4D0}" },
    { id: "straddle", name: "Straddle", description: "Legs spread apart", icon: "\u{1F9B5}" },
    { id: "full", name: "Full", description: "Body fully extended", icon: "\u{1F525}" },
  ],

  createInitialState: (): FrontLeverState => ({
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
    state: FrontLeverState,
    _variation: string,
  ): DetectionResult<FrontLeverState> => {
    const nose = landmarks[0];
    const leftShoulder = landmarks[11];
    const rightShoulder = landmarks[12];
    const leftElbow = landmarks[13];
    const rightElbow = landmarks[14];
    const leftWrist = landmarks[15];
    const rightWrist = landmarks[16];
    const leftHip = landmarks[23];
    const rightHip = landmarks[24];
    const leftAnkle = landmarks[27];
    const rightAnkle = landmarks[28];

    const avgShoulderY = (leftShoulder.y + rightShoulder.y) / 2;
    const avgHipY = (leftHip.y + rightHip.y) / 2;
    const avgAnkleY = (leftAnkle.y + rightAnkle.y) / 2;
    const avgWristY = (leftWrist.y + rightWrist.y) / 2;

    // Front lever: body horizontal, hanging from bar (arms above), face up
    const isBodyHorizontal =
      Math.abs(avgShoulderY - avgAnkleY) < 0.2 &&
      Math.abs(avgShoulderY - avgHipY) < 0.15;
    const isHanging = avgWristY < avgShoulderY - 0.03;
    const isFaceUp = nose.y <= avgShoulderY + 0.05;
    const isInPosition = isBodyHorizontal && isHanging && isFaceUp;

    // Form: arm extension + body straightness
    const leftArmAngle = calculateAngle(leftShoulder, leftElbow, leftWrist);
    const rightArmAngle = calculateAngle(rightShoulder, rightElbow, rightWrist);
    const armsExtended = (leftArmAngle + rightArmAngle) / 2 > 150;
    const bodyDeviation = Math.abs(avgShoulderY - avgHipY) + Math.abs(avgHipY - avgAnkleY);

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

    if (holdEndedAt && now - holdEndedAt > 3000) {
      holdEndedAt = null;
      previousHoldTime = 0;
      completedHoldTime = 0;
    }

    if (isInPosition) {
      if (!newHoldStartTime) {
        newHoldStartTime = now;
        feedback = "Front lever detected! Hold it!";
      } else {
        const t = Math.floor((now - newHoldStartTime) / 1000);
        feedback = `Great hold! ${t}s`;
      }
      if (armsExtended && bodyDeviation < 0.1) {
        formScore = 95;
        feedback = "Perfect form! " + feedback;
      } else if (!armsExtended) {
        formScore = 75;
      }
      isHolding = true;
    } else {
      if (newHoldStartTime) {
        const finalHold = Math.floor((now - newHoldStartTime) / 1000);
        completedHoldTime = finalHold;
        holdEndedAt = now;
        feedback = `Hold completed: ${finalHold}s`;
        newHoldStartTime = null;
        isHolding = false;
        previousHoldTime = finalHold;
        shouldLog = true;
        logData = {
          exercise: "frontlever",
          holdTime: finalHold,
          formScore,
          notes: feedback,
        };
      } else {
        feedback = holdEndedAt
          ? `Hold completed: ${completedHoldTime}s`
          : "Hang from bar, body horizontal, face up";
        isHolding = false;
      }
    }

    const holdTime = newHoldStartTime
      ? Math.floor((now - newHoldStartTime) / 1000)
      : previousHoldTime;

    return {
      state: {
        primaryMetric: holdTime,
        formScore,
        feedback,
        holdStartTime: newHoldStartTime,
        previousHoldTime,
        completedHoldTime,
        isHolding,
        holdEndedAt,
      },
      shouldLog,
      logData,
    };
  },

  getTips: (_variation: string): string[] => [
    "\u2022 Engage lats and depress shoulders",
    "\u2022 Keep body straight like a plank",
    "\u2022 Start with tuck progression",
    "\u2022 Squeeze glutes for alignment",
  ],

  metricLabel: "Hold Time",
  formatMetric: (value: number) => `${value}s`,

  getOverlayTitle: (variation: string) =>
    `Front Lever${variation !== "full" ? ` - ${variation.charAt(0).toUpperCase() + variation.slice(1)}` : ""}`,
  getOverlayHeight: (isMobile: boolean) => (isMobile ? 130 : 150),

  drawOverlayMetrics: (
    ctx: CanvasRenderingContext2D,
    state: FrontLeverState,
    options: MetricDrawOptions,
  ) => {
    const { textX, overlayY, isMobile, metricFontSize, feedbackFontSize, colors } = options;
    const isCompleted = !state.holdStartTime && state.primaryMetric > 0;

    ctx.font = `bold ${metricFontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = isCompleted ? "#ffd700" : state.primaryMetric > 0 ? colors.text : "#cccccc";
    const timerText = isCompleted ? `Completed: ${state.primaryMetric}s` : `${state.primaryMetric}s`;
    ctx.fillText(timerText, textX, overlayY + (isMobile ? 60 : 75));

    ctx.font = `${feedbackFontSize}px 'Segoe UI', Arial, sans-serif`;
    if (isCompleted) {
      ctx.fillStyle = "#00ff88";
      ctx.fillText("Great job! \u{1F389}", textX, overlayY + (isMobile ? 85 : 110));
    } else {
      ctx.fillStyle = state.holdStartTime ? "#00ff88" : "#ffaa00";
      ctx.fillText(
        state.holdStartTime ? "Holding! Keep going!" : "Get into position",
        textX,
        overlayY + (isMobile ? 85 : 110),
      );
    }

    ctx.fillStyle = "#ffffff";
    const fb = state.feedback.length > (isMobile ? 25 : 40)
      ? state.feedback.substring(0, isMobile ? 23 : 38) + "..."
      : state.feedback;
    ctx.fillText(fb, textX, overlayY + (isMobile ? 105 : 135));
  },

  landmarkRadius: 2.5,
  connectionLineWidth: 1.5,

  statConfig: {
    label: "FRONT LEVER TIME",
    icon: "\u{1F3D7}\uFE0F",
    textColor: "text-amber-400",
    borderColor: "border-amber-500/20 hover:border-amber-500/40",
    barGradient: "from-amber-500 to-orange-500",
    format: (value: number) => {
      const mins = Math.floor(value / 60);
      const secs = value % 60;
      return `${mins}:${String(secs).padStart(2, "0")}`;
    },
    goal: 1800,
    goalLabel: "Goal: 30min",
  },

  getMetricFromLog: (log) => log.holdTime || 0,

  modeName: "Front Lever Mode",
  modeDescription: "front lever hold",
};

export default frontLeverExercise;
