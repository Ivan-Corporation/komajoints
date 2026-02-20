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
  icon: "\u{1F3C4}",
  description: "Horizontal hang hold",
  colors: {
    primary: "#f97316",
    secondary: "#fb923c",
    accent: "#ea580c",
    text: "#f97316",
  },
  cardGradient: "from-orange-500 to-amber-400",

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
    variation: string,
  ): DetectionResult<FrontLeverState> => {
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

    // Body horizontal: hips and ankles at same Y as shoulders
    // For tuck, only require shoulders + hips to be horizontal (knees tucked)
    const isBodyHorizontal =
      variation === "tuck"
        ? Math.abs(shoulderY - hipY) < 0.10
        : Math.abs(shoulderY - ankleY) < 0.12;

    // Arms above body — wrists are attached to bar above the horizontal body
    const armsAbove = wristY < shoulderY - 0.08;

    // Arms should be straight (extended at shoulder)
    const leftArmAngle = calculateAngle(leftElbow, leftShoulder, leftHip);
    const rightArmAngle = calculateAngle(rightElbow, rightShoulder, rightHip);
    const armsExtended = (leftArmAngle + rightArmAngle) / 2 > 80;

    // Body alignment (hips not sagging)
    const isHipAligned = Math.abs(shoulderY - hipY) < 0.08;

    const isInPosition = isBodyHorizontal && armsAbove;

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
        feedback = "Front Lever started! Hold it!";
      } else {
        const currentHoldTime = Math.floor((now - newHoldStartTime) / 1000);
        feedback = `Holding: ${currentHoldTime}s — keep going!`;
      }

      formScore = 80;
      if (isHipAligned) formScore += 10;
      if (armsExtended) formScore += 10;
      formScore = Math.min(100, formScore);

      if (!isHipAligned) feedback += " Hips sagging!";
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
          variation,
          holdTime: finalHold,
          formScore,
          notes: feedback,
        };
      } else {
        if (holdEndedAt) {
          feedback = `Hold completed: ${completedHoldTime}s`;
        } else if (!armsAbove) {
          feedback = "Hang from a bar with arms above";
        } else if (!isBodyHorizontal) {
          feedback = "Raise body to horizontal position";
        } else {
          feedback = "Get into front lever position";
        }
        isHolding = false;
      }
    }

    const holdTime = newHoldStartTime
      ? Math.floor((now - newHoldStartTime) / 1000)
      : previousHoldTime;

    const newState: FrontLeverState = {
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
        ? "\u2022 Tuck knees tight to chest to reduce lever arm"
        : variation === "straddle"
          ? "\u2022 Straddle legs wide to make the hold easier"
          : "\u2022 Full lever: legs together and perfectly straight";
    return [
      "\u2022 Hang from a bar or rings with arms fully extended",
      "\u2022 Pull body up to horizontal — face the ceiling",
      variationTip,
      "\u2022 Retract scapula and engage lats hard",
      "\u2022 Keep core braced throughout the hold",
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
    return `${label} Front Lever`;
  },
  getOverlayHeight: (isMobile: boolean) => (isMobile ? 130 : 150),

  drawOverlayMetrics: (
    ctx: CanvasRenderingContext2D,
    state: FrontLeverState,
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
      ? "Holding! Great strength!"
      : isCompletedHold
        ? "Excellent hold!"
        : "Get into position";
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
    label: "FRONT LEVER TIME",
    icon: "\u{1F3C4}",
    textColor: "text-orange-400",
    borderColor: "border-orange-500/20 hover:border-orange-500/40",
    barGradient: "from-orange-500 to-amber-400",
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
