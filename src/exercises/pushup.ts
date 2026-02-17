import { calculateAngle } from "../lib/poseDetection";
import type { Landmark } from "../types/exercises";
import type {
  ExerciseDefinition,
  BaseExerciseState,
  DetectionResult,
  MetricDrawOptions,
} from "./types";

// Push-up specific state
export interface PushupState extends BaseExerciseState {
  isDown: boolean;
  lastRepTime: number;
  detectedVariation: string;
}

const pushupExercise: ExerciseDefinition<PushupState> = {
  id: "pushup",
  name: "Push-ups",
  icon: "\u{1F4AA}",
  description: "Upper body strength",
  colors: {
    primary: "#00ff88",
    secondary: "#00ccff",
    accent: "#0066ff",
    text: "#00ff88",
  },
  cardGradient: "from-blue-500 to-cyan-400",

  variations: [
    {
      id: "regular",
      name: "Regular",
      description: "Shoulder-width apart",
      icon: "\u{1F4CF}",
    },
    {
      id: "wide",
      name: "Wide Grip",
      description: "Wider than shoulders",
      icon: "\u2194\uFE0F",
    },
    {
      id: "diamond",
      name: "Diamond",
      description: "Hands close together",
      icon: "\u{1F48E}",
    },
  ],

  createInitialState: (): PushupState => ({
    primaryMetric: 0,
    formScore: 100,
    feedback: "",
    isDown: false,
    lastRepTime: 0,
    detectedVariation: "regular",
  }),

  detect: (
    landmarks: Landmark[],
    state: PushupState,
    variation: string,
  ): DetectionResult<PushupState> => {
    const leftShoulder = landmarks[11];
    const rightShoulder = landmarks[12];
    const leftElbow = landmarks[13];
    const rightElbow = landmarks[14];
    const leftWrist = landmarks[15];
    const rightWrist = landmarks[16];
    const leftHip = landmarks[23];

    // Calculate shoulder width for variation detection
    const shoulderWidth = Math.abs(leftShoulder.x - rightShoulder.x);

    // Detect variation based on hand placement
    let detectedVariation = "regular";
    const elbowToShoulderRatio =
      Math.abs(leftElbow.x - leftShoulder.x) / shoulderWidth;

    if (elbowToShoulderRatio > 1.5) detectedVariation = "wide";
    else if (elbowToShoulderRatio < 0.7) detectedVariation = "diamond";

    // Calculate elbow angles
    const leftElbowAngle = calculateAngle(leftShoulder, leftElbow, leftWrist);
    const rightElbowAngle = calculateAngle(
      rightShoulder,
      rightElbow,
      rightWrist,
    );
    const avgElbowAngle = (leftElbowAngle + rightElbowAngle) / 2;

    // Check body alignment
    const shoulderToHipDiff = Math.abs(leftShoulder.y - leftHip.y);
    const isBodyStraight = shoulderToHipDiff < 0.15;

    // Push-up detection logic
    const now = Date.now();
    const repCooldown = 1000;
    let newReps = state.primaryMetric;
    let newIsDown = state.isDown;
    let feedback = "";
    let formScore = 100;
    let shouldLog = false;

    if (avgElbowAngle < 90 && !state.isDown) {
      newIsDown = true;
      feedback = "Down position \u2713";
    } else if (avgElbowAngle > 160 && state.isDown) {
      if (now - state.lastRepTime > repCooldown) {
        newIsDown = false;

        if (!isBodyStraight) {
          formScore -= 30;
          feedback = "Keep your body straight!";
        }
        if (avgElbowAngle < 150) {
          formScore -= 20;
          feedback = "Extend arms fully!";
        }

        if (formScore === 100) {
          feedback = "Perfect rep!";
        }

        formScore = Math.max(60, formScore);
        newReps = state.primaryMetric + 1;
        shouldLog = newReps % 5 === 0;
      }
    }

    const newState: PushupState = {
      primaryMetric: newReps,
      formScore,
      feedback,
      isDown: newIsDown,
      lastRepTime: newReps !== state.primaryMetric ? now : state.lastRepTime,
      detectedVariation,
    };

    return {
      state: newState,
      shouldLog,
      logData: shouldLog
        ? {
            exercise: "pushup",
            variation: detectedVariation,
            reps: newReps,
            formScore,
            notes: feedback,
          }
        : undefined,
    };
  },

  getTips: (variation: string): string[] => [
    "\u2022 Keep body straight like a plank",
    "\u2022 Lower until elbows at 90\u00B0",
    "\u2022 Push through your palms",
    variation === "wide"
      ? "\u2022 Targets chest more"
      : variation === "diamond"
        ? "\u2022 Targets triceps more"
        : "\u2022 Balanced muscle work",
  ],

  metricLabel: "Reps",
  formatMetric: (value: number) => `${value}`,

  getOverlayTitle: (variation: string) =>
    `${variation.charAt(0).toUpperCase() + variation.slice(1)} Push-ups`,
  getOverlayHeight: (isMobile: boolean) => (isMobile ? 120 : 140),

  drawOverlayMetrics: (
    ctx: CanvasRenderingContext2D,
    state: PushupState,
    options: MetricDrawOptions,
  ) => {
    const { textX, overlayY, isMobile, metricFontSize, feedbackFontSize, colors } = options;

    // Reps counter
    ctx.font = `bold ${metricFontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = state.primaryMetric > 0 ? colors.text : "#cccccc";
    ctx.fillText(
      `Reps: ${state.primaryMetric}`,
      textX,
      overlayY + (isMobile ? 55 : 70),
    );

    // Form score
    ctx.font = `${feedbackFontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle =
      state.formScore > 80
        ? "#00ff88"
        : state.formScore > 60
          ? "#ffaa00"
          : "#ff4444";
    ctx.fillText(
      `Form: ${state.formScore}/100`,
      textX,
      overlayY + (isMobile ? 80 : 100),
    );

    // Feedback
    ctx.fillStyle = "#ffffff";
    const feedback =
      state.feedback.length > (isMobile ? 30 : 50)
        ? state.feedback.substring(0, isMobile ? 28 : 48) + "..."
        : state.feedback;
    ctx.fillText(feedback, textX, overlayY + (isMobile ? 100 : 125));
  },

  landmarkRadius: 3,
  connectionLineWidth: 2,

  statConfig: {
    label: "TOTAL PUSH-UPS",
    icon: "\u{1F4AA}",
    textColor: "text-cyan-400",
    borderColor: "border-cyan-500/20 hover:border-cyan-500/40",
    barGradient: "from-cyan-500 to-blue-500",
    format: (value: number) => value.toLocaleString(),
    goal: 1000,
  },

  getMetricFromLog: (log) => log.reps || 0,

  modeName: "Push-up Mode",
  modeDescription: "push-ups",
};

export default pushupExercise;
