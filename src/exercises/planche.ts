import { calculateAngle } from "../lib/poseDetection";
import type { Landmark } from "../types/exercises";
import type {
  ExerciseDefinition,
  BaseExerciseState,
  DetectionResult,
  MetricDrawOptions,
} from "./types";

export interface PlancheState extends BaseExerciseState {
  holdStartTime: number | null;
  previousHoldTime: number;
  completedHoldTime: number;
  isHolding: boolean;
  holdEndedAt: number | null;
}

const plancheExercise: ExerciseDefinition<PlancheState> = {
  id: "planche",
  name: "Planche",
  icon: "\u{1F9BE}",
  description: "Arms-only horizontal hold",
  colors: {
    primary: "#a855f7",
    secondary: "#c084fc",
    accent: "#7c3aed",
    text: "#a855f7",
  },
  cardGradient: "from-violet-600 to-purple-500",

  variations: [
    {
      id: "tuck",
      name: "Tuck",
      description: "Knees tucked to chest",
      icon: "\u{1F535}",
    },
    {
      id: "straddle",
      name: "Straddle",
      description: "Legs spread wide",
      icon: "\u{1F7E1}",
    },
    {
      id: "full",
      name: "Full",
      description: "Legs together, straight",
      icon: "\u2B50",
    },
  ],

  createInitialState: (): PlancheState => ({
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
    state: PlancheState,
    variation: string,
  ): DetectionResult<PlancheState> => {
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

    const shoulderY = (leftShoulder.y + rightShoulder.y) / 2;
    const hipY = (leftHip.y + rightHip.y) / 2;
    const ankleY = (leftAnkle.y + rightAnkle.y) / 2;
    const wristY = (leftWrist.y + rightWrist.y) / 2;

    // Body horizontal: for tuck only hips need to be level with shoulders
    const isBodyHorizontal =
      variation === "tuck"
        ? Math.abs(shoulderY - hipY) < 0.10
        : Math.abs(shoulderY - ankleY) < 0.12;

    // Wrists at or below shoulder level — hands pressing into the ground
    const wristsGrounded = wristY >= shoulderY - 0.06;

    // Arms straight (elbows locked)
    const leftElbowAngle = calculateAngle(leftShoulder, leftElbow, leftWrist);
    const rightElbowAngle = calculateAngle(rightShoulder, rightElbow, rightWrist);
    const avgElbowAngle = (leftElbowAngle + rightElbowAngle) / 2;
    const armsExtended = avgElbowAngle > 150;

    // Body tight: hips not drooping
    const isHipLevel = Math.abs(shoulderY - hipY) < 0.07;

    const isInPosition = isBodyHorizontal && wristsGrounded;

    const now = Date.now();
    let newHoldStartTime = state.holdStartTime;
    let feedback = "";
    let formScore = 80;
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
        feedback = "Planche hold started!";
      } else {
        const currentHoldTime = Math.floor((now - newHoldStartTime) / 1000);
        feedback = `Hold: ${currentHoldTime}s — unreal strength!`;
      }

      formScore = 80;
      if (armsExtended) formScore += 10;
      if (isHipLevel) formScore += 10;
      formScore = Math.min(100, formScore);

      if (!armsExtended) feedback += " Lock elbows!";
      else if (!isHipLevel) feedback += " Keep hips level!";
      isHolding = true;
    } else {
      if (newHoldStartTime) {
        const finalHold = Math.floor((now - newHoldStartTime) / 1000);
        completedHoldTime = finalHold;
        holdEndedAt = now;
        feedback = `Hold: ${finalHold}s`;
        newHoldStartTime = null;
        isHolding = false;
        previousHoldTime = finalHold;

        shouldLog = true;
        logData = {
          exercise: "planche",
          variation,
          holdTime: finalHold,
          formScore,
          notes: feedback,
        };
      } else {
        if (holdEndedAt) {
          feedback = `Hold completed: ${completedHoldTime}s`;
        } else if (!wristsGrounded) {
          feedback = "Place hands on ground and lean forward";
        } else if (!isBodyHorizontal) {
          feedback = "Lift body to horizontal — full lean forward";
        } else {
          feedback = "Get into planche position";
        }
        isHolding = false;
      }
    }

    const holdTime = newHoldStartTime
      ? Math.floor((now - newHoldStartTime) / 1000)
      : previousHoldTime;

    const newState: PlancheState = {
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

  getTips: (variation: string): string[] => {
    const variationTip =
      variation === "tuck"
        ? "\u2022 Tuck knees tight — reduces lever arm significantly"
        : variation === "straddle"
          ? "\u2022 Straddle legs wide for easier balance and hold"
          : "\u2022 Full planche: legs together, perfectly straight";
    return [
      "\u2022 Lean forward on straight arms (parallettes or floor)",
      "\u2022 Shift weight onto wrists until feet lift off",
      variationTip,
      "\u2022 Protract scapula and push the ground away",
      "\u2022 Hold every muscle maximally tight",
    ];
  },

  metricLabel: "Hold Time",
  formatMetric: (value: number) => `${value}s`,

  getOverlayTitle: (variation: string) => {
    const label =
      variation === "tuck"
        ? "Tuck"
        : variation === "straddle"
          ? "Straddle"
          : "Full";
    return `${label} Planche`;
  },
  getOverlayHeight: (isMobile: boolean) => (isMobile ? 130 : 150),

  drawOverlayMetrics: (
    ctx: CanvasRenderingContext2D,
    state: PlancheState,
    options: MetricDrawOptions,
  ) => {
    const {
      textX,
      overlayY,
      isMobile,
      metricFontSize,
      feedbackFontSize,
      colors,
    } = options;
    const isCompletedHold = !state.holdStartTime && state.primaryMetric > 0;

    ctx.font = `bold ${metricFontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = isCompletedHold
      ? "#ffd700"
      : state.primaryMetric > 0
        ? colors.text
        : "#cccccc";

    const timerText = isCompletedHold
      ? `Done: ${state.primaryMetric}s`
      : `${state.primaryMetric}s`;
    ctx.fillText(timerText, textX, overlayY + (isMobile ? 60 : 75));

    ctx.font = `${feedbackFontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = state.holdStartTime
      ? "#00ff88"
      : isCompletedHold
        ? "#ffd700"
        : "#ffaa00";
    const statusText = state.holdStartTime
      ? "Holding planche!"
      : isCompletedHold
        ? "Outstanding planche!"
        : "Lean into position";
    ctx.fillText(statusText, textX, overlayY + (isMobile ? 85 : 110));

    ctx.fillStyle = "#ffffff";
    const feedback =
      state.feedback.length > (isMobile ? 30 : 45)
        ? state.feedback.substring(0, isMobile ? 28 : 43) + "..."
        : state.feedback;
    ctx.fillText(feedback, textX, overlayY + (isMobile ? 105 : 135));
  },

  landmarkRadius: 2.5,
  connectionLineWidth: 1.5,

  statConfig: {
    label: "PLANCHE TIME",
    icon: "\u{1F9BE}",
    textColor: "text-violet-400",
    borderColor: "border-violet-500/20 hover:border-violet-500/40",
    barGradient: "from-violet-500 to-purple-500",
    format: (value: number) => {
      const mins = Math.floor(value / 60);
      const secs = value % 60;
      return `${mins}:${String(secs).padStart(2, "0")}`;
    },
    goal: 1800,
    goalLabel: "Goal: 30min",
  },

  getMetricFromLog: (log) => log.holdTime || 0,

  modeName: "Planche Mode",
  modeDescription: "planche hold",
};

export default plancheExercise;
