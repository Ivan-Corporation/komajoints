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
  icon: "\u{1F30A}",
  description: "Inverted horizontal hold",
  colors: {
    primary: "#06b6d4",
    secondary: "#22d3ee",
    accent: "#0891b2",
    text: "#06b6d4",
  },
  cardGradient: "from-cyan-500 to-sky-400",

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
    variation: string,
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

    const shoulderY = (leftShoulder.y + rightShoulder.y) / 2;
    const hipY = (leftHip.y + rightHip.y) / 2;
    const ankleY = (leftAnkle.y + rightAnkle.y) / 2;
    const wristY = (leftWrist.y + rightWrist.y) / 2;

    // Body horizontal: for tuck, only shoulders+hips need to be level
    const isBodyHorizontal =
      variation === "tuck"
        ? Math.abs(shoulderY - hipY) < 0.10
        : Math.abs(shoulderY - ankleY) < 0.12;

    // Arms above body (hands gripping bar overhead)
    const armsAbove = wristY < shoulderY - 0.08;

    // Face down: nose is below the shoulder line (facing the floor)
    const faceDown = nose.y > shoulderY + 0.02;

    // Arms should be straight at shoulder
    const leftArmAngle = calculateAngle(leftElbow, leftShoulder, leftHip);
    const rightArmAngle = calculateAngle(rightElbow, rightShoulder, rightHip);
    const armsExtended = (leftArmAngle + rightArmAngle) / 2 > 80;

    // Hips not sagging
    const isHipAligned = Math.abs(shoulderY - hipY) < 0.08;

    const isInPosition = isBodyHorizontal && armsAbove && faceDown;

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
        feedback = "Back Lever started! Hold steady!";
      } else {
        const currentHoldTime = Math.floor((now - newHoldStartTime) / 1000);
        feedback = `Holding: ${currentHoldTime}s — incredible!`;
      }

      formScore = 80;
      if (isHipAligned) formScore += 10;
      if (armsExtended) formScore += 10;
      formScore = Math.min(100, formScore);

      if (!isHipAligned) feedback += " Keep hips level!";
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
        } else if (!faceDown) {
          feedback = "Rotate body so face points down";
        } else if (!isBodyHorizontal) {
          feedback = "Lower body to horizontal";
        } else {
          feedback = "Get into back lever position";
        }
        isHolding = false;
      }
    }

    const holdTime = newHoldStartTime
      ? Math.floor((now - newHoldStartTime) / 1000)
      : previousHoldTime;

    const newState: BackLeverState = {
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
          ? "\u2022 Straddle legs wide for an easier progression"
          : "\u2022 Full lever: legs together and perfectly straight";
    return [
      "\u2022 Hang from rings or bar, rotate until face points down",
      "\u2022 Lower body to horizontal — back faces the ceiling",
      variationTip,
      "\u2022 Engage glutes and lower back to hold position",
      "\u2022 Keep arms fully extended throughout",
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
    return `${label} Back Lever`;
  },
  getOverlayHeight: (isMobile: boolean) => (isMobile ? 130 : 150),

  drawOverlayMetrics: (
    ctx: CanvasRenderingContext2D,
    state: BackLeverState,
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
      ? "Holding! Pure strength!"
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
    label: "BACK LEVER TIME",
    icon: "\u{1F30A}",
    textColor: "text-cyan-400",
    borderColor: "border-cyan-500/20 hover:border-cyan-500/40",
    barGradient: "from-cyan-500 to-sky-400",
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
