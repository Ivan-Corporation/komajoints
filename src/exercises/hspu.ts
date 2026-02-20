import { calculateAngle } from "../lib/poseDetection";
import type { Landmark } from "../types/exercises";
import type {
  ExerciseDefinition,
  BaseExerciseState,
  DetectionResult,
  MetricDrawOptions,
} from "./types";

export interface HspuState extends BaseExerciseState {
  isDown: boolean;
  lastRepTime: number;
}

const hspuExercise: ExerciseDefinition<HspuState> = {
  id: "hspu",
  name: "HSPU",
  icon: "\u{1F643}",
  description: "Handstand push-ups",
  colors: {
    primary: "#10b981",
    secondary: "#34d399",
    accent: "#059669",
    text: "#10b981",
  },
  cardGradient: "from-emerald-500 to-teal-400",

  variations: [
    {
      id: "wall",
      name: "Wall",
      description: "Feet against wall",
      icon: "\u{1F9F1}",
    },
    {
      id: "freestanding",
      name: "Free",
      description: "Freestanding handstand",
      icon: "\u2B50",
    },
  ],

  createInitialState: (): HspuState => ({
    primaryMetric: 0,
    formScore: 100,
    feedback: "",
    isDown: false,
    lastRepTime: 0,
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

    const shoulderY = (leftShoulder.y + rightShoulder.y) / 2;
    const hipY = (leftHip.y + rightHip.y) / 2;
    const ankleY = (leftAnkle.y + rightAnkle.y) / 2;

    // Inverted: shoulders have a higher Y value than ankles in screen coords
    const isInverted = shoulderY > ankleY;
    const inversionDepth = Math.abs(shoulderY - ankleY);

    if (!isInverted || inversionDepth < 0.20) {
      return {
        state: {
          ...state,
          feedback:
            state.primaryMetric > 0
              ? `${state.primaryMetric} reps — kick back up!`
              : "Kick into handstand to start",
          formScore: 100,
        },
        shouldLog: false,
      };
    }

    // Elbow angles (same geometry as push-ups, works when inverted)
    const leftElbowAngle = calculateAngle(leftShoulder, leftElbow, leftWrist);
    const rightElbowAngle = calculateAngle(
      rightShoulder,
      rightElbow,
      rightWrist,
    );
    const avgElbowAngle = (leftElbowAngle + rightElbowAngle) / 2;

    // Body alignment: shoulder→hip and hip→ankle should be collinear
    const shoulderHipDist = Math.abs(shoulderY - hipY);
    const hipAnkleDist = Math.abs(hipY - ankleY);
    const isBodyStraight =
      shoulderHipDist > 0 && Math.abs(shoulderHipDist - hipAnkleDist) < 0.08;

    const now = Date.now();
    const repCooldown = 1000;
    let newReps = state.primaryMetric;
    let newIsDown = state.isDown;
    let feedback = "";
    let formScore = 100;
    let shouldLog = false;

    if (avgElbowAngle < 90 && !state.isDown) {
      // Reached bottom (head near floor)
      newIsDown = true;
      feedback = "Down \u2713 — push!";
    } else if (avgElbowAngle > 155 && state.isDown) {
      if (now - state.lastRepTime > repCooldown) {
        newIsDown = false;

        if (!isBodyStraight) {
          formScore -= 20;
          feedback = "Keep body straight!";
        }
        if (avgElbowAngle < 145) {
          formScore -= 15;
          feedback = "Extend arms fully!";
        }
        if (formScore === 100) {
          feedback = "Perfect HSPU!";
        }

        formScore = Math.max(60, formScore);
        newReps = state.primaryMetric + 1;
        shouldLog = newReps % 5 === 0;
      }
    } else {
      feedback = state.isDown
        ? "Push hard — extend arms!"
        : `${newReps > 0 ? `Reps: ${newReps} — ` : ""}Lower head toward floor`;
    }

    const newState: HspuState = {
      primaryMetric: newReps,
      formScore,
      feedback,
      isDown: newIsDown,
      lastRepTime: newReps !== state.primaryMetric ? now : state.lastRepTime,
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
    "\u2022 Kick up into handstand against a wall for support",
    "\u2022 Lower head slowly and controlled toward the floor",
    "\u2022 Push explosively back to full lockout",
    "\u2022 Keep elbows pointed slightly forward, not flared",
    "\u2022 Brace core and glutes throughout every rep",
  ],

  metricLabel: "Reps",
  formatMetric: (value: number) => `${value}`,

  getOverlayTitle: (_variation: string) => "Handstand Push-ups",
  getOverlayHeight: (isMobile: boolean) => (isMobile ? 120 : 140),

  drawOverlayMetrics: (
    ctx: CanvasRenderingContext2D,
    state: HspuState,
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

    ctx.font = `bold ${metricFontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = state.primaryMetric > 0 ? colors.text : "#cccccc";
    ctx.fillText(
      `Reps: ${state.primaryMetric}`,
      textX,
      overlayY + (isMobile ? 55 : 70),
    );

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
    label: "TOTAL HSPU",
    icon: "\u{1F643}",
    textColor: "text-emerald-400",
    borderColor: "border-emerald-500/20 hover:border-emerald-500/40",
    barGradient: "from-emerald-500 to-teal-500",
    format: (value: number) => value.toLocaleString(),
    goal: 500,
    goalLabel: "Goal: 500 reps",
  },

  getMetricFromLog: (log) => log.reps || 0,

  modeName: "HSPU Mode",
  modeDescription: "handstand push-ups",
};

export default hspuExercise;
