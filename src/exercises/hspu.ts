import { calculateAngle } from "../lib/poseDetection";
import type { Landmark } from "../types/exercises";
import type {
  ExerciseDefinition,
  BaseExerciseState,
  DetectionResult,
  MetricDrawOptions,
} from "./types";

// Handstand Push-up state
export interface HspuState extends BaseExerciseState {
  isDown: boolean;
  lastRepTime: number;
  isInverted: boolean;
}

const hspuExercise: ExerciseDefinition<HspuState> = {
  id: "hspu",
  name: "Handstand Push-ups",
  icon: "\u{1F91F}",
  description: "Overhead pressing power",
  colors: {
    primary: "#8b5cf6",
    secondary: "#7c3aed",
    accent: "#6d28d9",
    text: "#8b5cf6",
  },
  cardGradient: "from-violet-500 to-purple-400",

  variations: [
    { id: "wall", name: "Wall", description: "Feet against wall", icon: "\u{1F9F1}" },
    { id: "freestanding", name: "Freestanding", description: "No wall support", icon: "\u{1F525}" },
    { id: "deficit", name: "Deficit", description: "Hands on parallettes", icon: "\u{2B07}\uFE0F" },
  ],

  createInitialState: (): HspuState => ({
    primaryMetric: 0,
    formScore: 100,
    feedback: "",
    isDown: false,
    lastRepTime: 0,
    isInverted: false,
  }),

  detect: (
    landmarks: Landmark[],
    state: HspuState,
    _variation: string,
  ): DetectionResult<HspuState> => {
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
    const avgAnkleY = (leftAnkle.y + rightAnkle.y) / 2;
    const avgHipY = (leftHip.y + rightHip.y) / 2;

    // Must be inverted: shoulders below ankles (higher Y value in screen coords)
    const isInverted = avgShoulderY > avgAnkleY && avgHipY > avgAnkleY;

    if (!isInverted) {
      return {
        state: {
          ...state,
          feedback: "Get into handstand to start",
          isInverted: false,
        },
        shouldLog: false,
      };
    }

    // Calculate elbow angles for rep detection
    const leftElbowAngle = calculateAngle(leftShoulder, leftElbow, leftWrist);
    const rightElbowAngle = calculateAngle(rightShoulder, rightElbow, rightWrist);
    const avgElbowAngle = (leftElbowAngle + rightElbowAngle) / 2;

    // Body alignment check (should be roughly straight)
    const bodyAligned = Math.abs(avgShoulderY - avgHipY) < 0.2;

    const now = Date.now();
    const repCooldown = 1200; // slightly longer cooldown for HSPU
    let newReps = state.primaryMetric;
    let newIsDown = state.isDown;
    let feedback = "";
    let formScore = 100;
    let shouldLog = false;

    // Down position: elbows bend, head goes toward ground
    if (avgElbowAngle < 100 && !state.isDown) {
      newIsDown = true;
      feedback = "Down position \u2713";
    }
    // Up position: arms extend (rep complete)
    else if (avgElbowAngle > 150 && state.isDown) {
      if (now - state.lastRepTime > repCooldown) {
        newIsDown = false;

        if (!bodyAligned) {
          formScore -= 25;
          feedback = "Keep body straight!";
        }
        if (avgElbowAngle < 140) {
          formScore -= 20;
          feedback = "Lock out arms fully!";
        }

        if (formScore === 100) {
          feedback = "Perfect rep!";
        }

        formScore = Math.max(60, formScore);
        newReps = state.primaryMetric + 1;
        shouldLog = newReps % 3 === 0; // log every 3 reps (HSPU are harder)
      }
    } else if (state.isDown) {
      feedback = "Push up!";
    } else {
      feedback = isInverted ? "Bend elbows to start rep" : "Get inverted";
    }

    const newState: HspuState = {
      primaryMetric: newReps,
      formScore,
      feedback,
      isDown: newIsDown,
      lastRepTime: newReps !== state.primaryMetric ? now : state.lastRepTime,
      isInverted,
    };

    return {
      state: newState,
      shouldLog,
      logData: shouldLog
        ? {
            exercise: "hspu",
            reps: newReps,
            formScore,
            notes: feedback,
          }
        : undefined,
    };
  },

  getTips: (_variation: string): string[] => [
    "\u2022 Keep core tight throughout",
    "\u2022 Lower head to ground slowly",
    "\u2022 Push through palms evenly",
    "\u2022 Use wall for balance if needed",
  ],

  metricLabel: "Reps",
  formatMetric: (value: number) => `${value}`,

  getOverlayTitle: (variation: string) =>
    `HSPU - ${variation.charAt(0).toUpperCase() + variation.slice(1)}`,
  getOverlayHeight: (isMobile: boolean) => (isMobile ? 120 : 140),

  drawOverlayMetrics: (
    ctx: CanvasRenderingContext2D,
    state: HspuState,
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

    // Inverted status + feedback
    ctx.fillStyle = state.isInverted ? "#00ff88" : "#ff6666";
    const statusText = state.isInverted ? "\u2713 Inverted" : "\u2717 Not inverted";
    ctx.fillText(statusText, textX, overlayY + (isMobile ? 100 : 125));
  },

  landmarkRadius: 3,
  connectionLineWidth: 2,

  statConfig: {
    label: "TOTAL HSPU",
    icon: "\u{1F91F}",
    textColor: "text-violet-400",
    borderColor: "border-violet-500/20 hover:border-violet-500/40",
    barGradient: "from-violet-500 to-purple-500",
    format: (value: number) => value.toLocaleString(),
    goal: 500,
    goalLabel: "Goal: 500",
  },

  getMetricFromLog: (log) => log.reps || 0,

  modeName: "HSPU Mode",
  modeDescription: "handstand push-ups",
};

export default hspuExercise;
