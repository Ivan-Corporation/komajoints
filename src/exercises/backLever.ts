import { calculateAngle } from "../lib/poseDetection";
import type { Landmark } from "../types/exercises";
import type {
  ExerciseDefinition,
  BaseExerciseState,
  DetectionResult,
  MetricDrawOptions,
} from "./types";

export interface BackLeverState extends BaseExerciseState {
  holdStartTime: number | null;
  previousHoldTime: number;
  completedHoldTime: number;
  isHolding: boolean;
  holdEndedAt: number | null;
}

const backLeverExercise: ExerciseDefinition<BackLeverState> = {
  id: "backlever",
  name: "Back Lever",
  icon: "\u{1F9D7}",
  description: "Shoulder & core",
  colors: {
    primary: "#10b981",
    secondary: "#059669",
    accent: "#047857",
    text: "#10b981",
  },
  cardGradient: "from-emerald-500 to-teal-400",

  variations: [
    { id: "tuck", name: "Tuck", description: "Knees to chest", icon: "\u{1F504}" },
    { id: "advanced-tuck", name: "Adv. Tuck", description: "Hips extended slightly", icon: "\u{1F4D0}" },
    { id: "straddle", name: "Straddle", description: "Legs spread apart", icon: "\u{1F9B5}" },
    { id: "full", name: "Full", description: "Body fully extended", icon: "\u{1F525}" },
  ],

  createInitialState: (): BackLeverState => ({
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
    state: BackLeverState,
    _variation: string,
  ): DetectionResult<BackLeverState> => {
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

    // Back lever: body horizontal, hanging from bar (arms above), face down
    const isBodyHorizontal =
      Math.abs(avgShoulderY - avgAnkleY) < 0.2 &&
      Math.abs(avgShoulderY - avgHipY) < 0.15;
    const isHanging = avgWristY < avgShoulderY - 0.03;
    // Face down: nose is below shoulder line
    const isFaceDown = nose.y > avgShoulderY - 0.03;
    const isInPosition = isBodyHorizontal && isHanging && isFaceDown;

    // Form scoring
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
        feedback = "Back lever detected! Hold it!";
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
          exercise: "backlever",
          holdTime: finalHold,
          formScore,
          notes: feedback,
        };
      } else {
        feedback = holdEndedAt
          ? `Hold completed: ${completedHoldTime}s`
          : "Hang from bar, body horizontal, face down";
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
    "\u2022 Retract and depress shoulders",
    "\u2022 Keep arms straight, grip firm",
    "\u2022 Engage core and glutes",
    "\u2022 Progress from tuck to full slowly",
  ],

  metricLabel: "Hold Time",
  formatMetric: (value: number) => `${value}s`,

  getOverlayTitle: (variation: string) =>
    `Back Lever${variation !== "full" ? ` - ${variation.charAt(0).toUpperCase() + variation.slice(1)}` : ""}`,
  getOverlayHeight: (isMobile: boolean) => (isMobile ? 130 : 150),

  drawOverlayMetrics: (
    ctx: CanvasRenderingContext2D,
    state: BackLeverState,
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
    label: "BACK LEVER TIME",
    icon: "\u{1F9D7}",
    textColor: "text-emerald-400",
    borderColor: "border-emerald-500/20 hover:border-emerald-500/40",
    barGradient: "from-emerald-500 to-teal-500",
    format: (value: number) => {
      const mins = Math.floor(value / 60);
      const secs = value % 60;
      return `${mins}:${String(secs).padStart(2, "0")}`;
    },
    goal: 1800,
    goalLabel: "Goal: 30min",
  },

  getMetricFromLog: (log) => log.holdTime || 0,

  modeName: "Back Lever Mode",
  modeDescription: "back lever hold",
};

export default backLeverExercise;
