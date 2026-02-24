import { calculateAngle } from "../lib/poseDetection";
import type { Landmark } from "../types/exercises";
import type {
  ExerciseDefinition,
  BaseExerciseState,
  DetectionResult,
  MetricDrawOptions,
} from "./types";

export interface OneArmHangState extends BaseExerciseState {
  holdStartTime: number | null;
  previousHoldTime: number;
  completedHoldTime: number;
  isHolding: boolean;
  holdEndedAt: number | null;
  activeArm: "left" | "right" | null;
}

const oneArmHangExercise: ExerciseDefinition<OneArmHangState> = {
  id: "onearmhang",
  name: "One-Arm Hang",
  icon: "\u{1FAA2}",
  description: "Grip & shoulder strength",
  colors: {
    primary: "#22d3ee",
    secondary: "#06b6d4",
    accent: "#0891b2",
    text: "#22d3ee",
  },
  cardGradient: "from-cyan-500 to-teal-400",

  variations: [
    {
      id: "passive",
      name: "Passive",
      description: "Dead hang, arm relaxed",
      icon: "\u{1F9B6}",
    },
    {
      id: "active",
      name: "Active",
      description: "Shoulder packed & engaged",
      icon: "\u{1F4AA}",
    },
  ],

  createInitialState: (): OneArmHangState => ({
    primaryMetric: 0,
    formScore: 85,
    feedback: "",
    holdStartTime: null,
    previousHoldTime: 0,
    completedHoldTime: 0,
    isHolding: false,
    holdEndedAt: null,
    activeArm: null,
  }),

  detect: (
    landmarks: Landmark[],
    state: OneArmHangState,
    variation: string,
  ): DetectionResult<OneArmHangState> => {
    const leftShoulder = landmarks[11];
    const rightShoulder = landmarks[12];
    const leftElbow = landmarks[13];
    const rightElbow = landmarks[14];
    const leftWrist = landmarks[15];
    const rightWrist = landmarks[16];
    const leftHip = landmarks[23];
    const rightHip = landmarks[24];

    // In MediaPipe coords y=0 is top, y=1 is bottom.
    // A raised arm has wrist.y < shoulder.y (wrist is higher in frame).
    const HANG_THRESHOLD = 0.08; // wrist must be this far above the shoulder
    const leftArmRaised = leftShoulder.y - leftWrist.y > HANG_THRESHOLD;
    const rightArmRaised = rightShoulder.y - rightWrist.y > HANG_THRESHOLD;

    // Exactly one arm raised → one-arm hang
    const isOneArmHang =
      (leftArmRaised && !rightArmRaised) ||
      (!leftArmRaised && rightArmRaised);
    const activeArm: "left" | "right" | null = leftArmRaised
      ? "left"
      : rightArmRaised
        ? "right"
        : null;

    // Arm straightness of the hanging arm
    let armAngle = 0;
    if (activeArm === "left") {
      armAngle = calculateAngle(leftShoulder, leftElbow, leftWrist);
    } else if (activeArm === "right") {
      armAngle = calculateAngle(rightShoulder, rightElbow, rightWrist);
    }
    const armStraight = armAngle > 140;

    // Body verticality: shoulders and hips should be roughly aligned horizontally
    const avgShoulderY = (leftShoulder.y + rightShoulder.y) / 2;
    const avgHipY = (leftHip.y + rightHip.y) / 2;
    const bodyVertical = avgHipY > avgShoulderY + 0.1;

    // Form scoring
    let formScore = 85;
    if (isOneArmHang) {
      if (armStraight) formScore += 5;
      else formScore -= 10;
      if (bodyVertical) formScore += 5;
      else formScore -= 5;
      if (variation === "active" && armStraight) formScore = Math.min(formScore + 5, 100);
    }
    formScore = Math.max(0, Math.min(100, formScore));

    const now = Date.now();
    let newHoldStartTime = state.holdStartTime;
    let feedback = "";
    let shouldLog = false;
    let logData = undefined;
    let completedHoldTime = state.completedHoldTime;
    let holdEndedAt = state.holdEndedAt;
    let isHolding = state.isHolding;
    let previousHoldTime = state.previousHoldTime;

    // Clear the "completed" banner after 3 seconds
    if (holdEndedAt && now - holdEndedAt > 3000) {
      holdEndedAt = null;
      previousHoldTime = 0;
      completedHoldTime = 0;
    }

    if (isOneArmHang) {
      if (!newHoldStartTime) {
        newHoldStartTime = now;
        const side = activeArm === "left" ? "Left" : "Right";
        feedback = `${side} arm hang detected! Hold it!`;
      } else {
        const t = Math.floor((now - newHoldStartTime) / 1000);
        feedback = `${activeArm === "left" ? "L" : "R"} arm hold! ${t}s`;
      }

      if (variation === "active" && armStraight) {
        feedback = "Active shoulder! " + feedback;
      } else if (!armStraight) {
        feedback = "Straighten arm! " + feedback;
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
          exercise: "onearmhang",
          holdTime: finalHold,
          formScore,
          notes: feedback,
        };
      } else {
        feedback = holdEndedAt
          ? `Hold completed: ${completedHoldTime}s`
          : "Raise one arm overhead to start timer";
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
        activeArm: activeArm ?? state.activeArm,
      },
      shouldLog,
      logData,
    };
  },

  getTips: (variation: string): string[] => {
    const base = [
      "\u2022 Hang from a bar or rings",
      "\u2022 Keep body still, avoid swinging",
      "\u2022 Breathe steadily throughout",
    ];
    if (variation === "active") {
      return [
        ...base,
        "\u2022 Depress and pack the shoulder",
        "\u2022 Engage lats for stability",
      ];
    }
    return [
      ...base,
      "\u2022 Relax the arm completely",
      "\u2022 Build grip endurance gradually",
    ];
  },

  metricLabel: "Hold Time",
  formatMetric: (value: number) => `${value}s`,

  getOverlayTitle: (variation: string) =>
    `One-Arm Hang${variation === "active" ? " (Active)" : " (Passive)"}`,
  getOverlayHeight: (isMobile: boolean) => (isMobile ? 130 : 150),

  drawOverlayMetrics: (
    ctx: CanvasRenderingContext2D,
    state: OneArmHangState,
    options: MetricDrawOptions,
  ) => {
    const { textX, overlayY, isMobile, metricFontSize, feedbackFontSize, colors } = options;
    const isCompleted = !state.holdStartTime && state.primaryMetric > 0;

    ctx.font = `bold ${metricFontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = isCompleted ? "#ffd700" : state.primaryMetric > 0 ? colors.text : "#cccccc";
    const timerText = isCompleted
      ? `Completed: ${state.primaryMetric}s`
      : `${state.primaryMetric}s`;
    ctx.fillText(timerText, textX, overlayY + (isMobile ? 60 : 75));

    ctx.font = `${feedbackFontSize}px 'Segoe UI', Arial, sans-serif`;
    if (isCompleted) {
      ctx.fillStyle = "#00ff88";
      ctx.fillText("Great job! \u{1F389}", textX, overlayY + (isMobile ? 85 : 110));
    } else {
      ctx.fillStyle = state.holdStartTime ? "#00ff88" : "#ffaa00";
      ctx.fillText(
        state.holdStartTime ? "Holding! Keep it up!" : "Raise one arm to start",
        textX,
        overlayY + (isMobile ? 85 : 110),
      );
    }

    ctx.fillStyle = "#ffffff";
    const fb =
      state.feedback.length > (isMobile ? 25 : 40)
        ? state.feedback.substring(0, isMobile ? 23 : 38) + "..."
        : state.feedback;
    ctx.fillText(fb, textX, overlayY + (isMobile ? 105 : 135));
  },

  landmarkRadius: 2.5,
  connectionLineWidth: 1.5,

  statConfig: {
    label: "ONE-ARM HANG TIME",
    icon: "\u{1FAA2}",
    textColor: "text-cyan-400",
    borderColor: "border-cyan-500/20 hover:border-cyan-500/40",
    barGradient: "from-cyan-500 to-teal-500",
    format: (value: number) => {
      const mins = Math.floor(value / 60);
      const secs = value % 60;
      return `${mins}:${String(secs).padStart(2, "0")}`;
    },
    goal: 1800,
    goalLabel: "Goal: 30min",
  },

  getMetricFromLog: (log) => log.holdTime || 0,

  modeName: "One-Arm Hang Mode",
  modeDescription: "one-arm hang hold",
};

export default oneArmHangExercise;
