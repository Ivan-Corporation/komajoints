import { calculateAngle } from "../lib/poseDetection";
import type { Landmark } from "../types/exercises";
import type {
  ExerciseDefinition,
  BaseExerciseState,
  DetectionResult,
  MetricDrawOptions,
} from "./types";

export interface PlankState extends BaseExerciseState {
  holdStartTime: number | null;
  previousHoldTime: number;
  completedHoldTime: number;
  isHolding: boolean;
  holdEndedAt: number | null;
}

const plankExercise: ExerciseDefinition<PlankState> = {
  id: "plank",
  name: "Plank",
  icon: "\u{1F3AF}",
  description: "Core isometric hold",
  colors: {
    primary: "#3b82f6",
    secondary: "#60a5fa",
    accent: "#1d4ed8",
    text: "#3b82f6",
  },
  cardGradient: "from-blue-600 to-indigo-500",

  variations: [
    {
      id: "forearm",
      name: "Forearm",
      description: "Elbows on ground",
      icon: "\u{1F4AA}",
    },
    {
      id: "high",
      name: "High",
      description: "Arms fully extended",
      icon: "\u2B06\uFE0F",
    },
    {
      id: "side",
      name: "Side",
      description: "One arm, side-facing",
      icon: "\u2194\uFE0F",
    },
  ],

  createInitialState: (): PlankState => ({
    primaryMetric: 0,
    formScore: 90,
    feedback: "",
    holdStartTime: null,
    previousHoldTime: 0,
    completedHoldTime: 0,
    isHolding: false,
    holdEndedAt: null,
  }),

  detect: (
    landmarks: Landmark[],
    state: PlankState,
    variation: string,
  ): DetectionResult<PlankState> => {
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

    // Body horizontal: shoulders, hips, ankles at same Y level
    const isBodyHorizontal =
      Math.abs(shoulderY - ankleY) < 0.14 &&
      Math.abs(shoulderY - hipY) < 0.08;

    // Hands/elbows on ground: wrists at or below shoulder level
    const isGrounded = wristY >= shoulderY - 0.08;

    // Elbow angle (forearm plank = bent, high plank = straight)
    const leftElbowAngle = calculateAngle(leftShoulder, leftElbow, leftWrist);
    const rightElbowAngle = calculateAngle(rightShoulder, rightElbow, rightWrist);
    const avgElbowAngle = (leftElbowAngle + rightElbowAngle) / 2;

    const isHighPlank = avgElbowAngle > 150;
    const isForearmPlank = avgElbowAngle < 110;

    // Hips not raised or sagging
    const hipDeviation = Math.abs(shoulderY - hipY);
    const isHipAligned = hipDeviation < 0.06;

    // For side plank: allow one shoulder to be visible
    const isSidePlank = variation === "side";
    const isInPosition = isBodyHorizontal && isGrounded;

    const now = Date.now();
    let newHoldStartTime = state.holdStartTime;
    let feedback = "";
    let formScore = 90;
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
        feedback = "Plank hold started!";
      } else {
        const currentHoldTime = Math.floor((now - newHoldStartTime) / 1000);
        feedback = `Holding: ${currentHoldTime}s — stay rigid!`;
      }

      formScore = 90;
      if (isHipAligned) formScore += 10;
      if (
        !isSidePlank &&
        variation === "forearm" &&
        isForearmPlank
      ) {
        // correct elbow position for forearm plank
      } else if (!isSidePlank && variation === "high" && !isHighPlank) {
        formScore -= 10;
        feedback += " Straighten arms!";
      }
      formScore = Math.min(100, formScore);

      if (!isHipAligned) feedback += " Keep hips flat!";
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
          exercise: "plank",
          variation,
          holdTime: finalHold,
          formScore,
          notes: feedback,
        };
      } else {
        if (holdEndedAt) {
          feedback = `Hold completed: ${completedHoldTime}s`;
        } else if (!isGrounded) {
          feedback = "Get into plank position on the floor";
        } else if (!isBodyHorizontal) {
          feedback = "Straighten body — head to heels in line";
        } else {
          feedback = "Hold a plank position";
        }
        isHolding = false;
      }
    }

    const holdTime = newHoldStartTime
      ? Math.floor((now - newHoldStartTime) / 1000)
      : previousHoldTime;

    const newState: PlankState = {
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
      variation === "forearm"
        ? "\u2022 Forearm plank: elbows directly under shoulders"
        : variation === "side"
          ? "\u2022 Side plank: stack feet and keep hips up"
          : "\u2022 High plank: arms locked, wrists under shoulders";
    return [
      "\u2022 Keep body in a straight line head to heels",
      "\u2022 Squeeze abs, glutes, and quads throughout",
      variationTip,
      "\u2022 Look at the floor, not forward — neutral neck",
      "\u2022 Breathe steadily; don\u2019t hold your breath",
    ];
  },

  metricLabel: "Hold Time",
  formatMetric: (value: number) => `${value}s`,

  getOverlayTitle: (variation: string) => {
    const label =
      variation === "forearm"
        ? "Forearm"
        : variation === "side"
          ? "Side"
          : "High";
    return `${label} Plank`;
  },
  getOverlayHeight: (isMobile: boolean) => (isMobile ? 130 : 150),

  drawOverlayMetrics: (
    ctx: CanvasRenderingContext2D,
    state: PlankState,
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
    ctx.fillStyle =
      state.formScore > 85
        ? "#00ff88"
        : state.formScore > 70
          ? "#ffaa00"
          : "#ff4444";
    ctx.fillText(
      `Form: ${state.formScore}/100`,
      textX,
      overlayY + (isMobile ? 85 : 110),
    );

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
    label: "PLANK TIME",
    icon: "\u{1F3AF}",
    textColor: "text-blue-400",
    borderColor: "border-blue-500/20 hover:border-blue-500/40",
    barGradient: "from-blue-500 to-indigo-500",
    format: (value: number) => {
      const mins = Math.floor(value / 60);
      const secs = value % 60;
      return `${mins}:${String(secs).padStart(2, "0")}`;
    },
    goal: 7200,
    goalLabel: "Goal: 2hr total",
  },

  getMetricFromLog: (log) => log.holdTime || 0,

  modeName: "Plank Mode",
  modeDescription: "plank hold",
};

export default plankExercise;
