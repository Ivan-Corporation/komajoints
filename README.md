# KomaJoints - AI Fitness Tracker

Real-time exercise tracking using your webcam and AI pose detection. Built with React, TypeScript, and MediaPipe.

Currently supports **push-ups** (with rep counting and form scoring) and **handstands** (with hold timing and alignment feedback). New exercises can be added with a single file.

## Features

- Real-time pose detection with 33 body landmarks
- Rep counting (push-ups) and hold timing (handstands)
- Form scoring with visual feedback on the camera overlay
- Multiple exercise variations (wide, diamond, decline push-ups; wall, freestanding handstands)
- Sound effects: beeps on reps, ticking during holds, chime on milestones
- Session logging with localStorage persistence
- Screenshot capture on exercise start
- Exercise gallery with position guides

## Tech Stack

- **React 18** + **TypeScript** — UI and type safety
- **Vite** — Build tooling
- **MediaPipe Tasks Vision** — Pose landmark detection
- **Tailwind CSS** — Styling
- **Web Audio API** — Programmatic sound effects (no audio files)

## Project Structure

```
src/
├── App.tsx                        # Main app layout and state
├── main.tsx                       # Entry point
├── index.css                      # Global styles
│
├── exercises/                     # Exercise pipeline (registry pattern)
│   ├── types.ts                   # ExerciseDefinition interface
│   ├── registry.ts                # Central registry (Map-based)
│   ├── index.ts                   # Barrel exports + exercise registration
│   ├── pushup.ts                  # Push-up exercise module
│   └── handstand.ts               # Handstand exercise module
│
├── components/
│   ├── PoseCamera.tsx             # Webcam + pose detection + canvas overlay
│   ├── ExerciseCard.tsx           # Exercise selector toolbar (tabs + variations)
│   ├── ExerciseDashboard.tsx      # Today's stats panel
│   ├── ExerciseLogger.tsx         # Session history log
│   ├── ExerciseGallery.tsx        # Exercise position guides with illustrations
│   ├── GlobalStats.tsx            # All-time stats panel
│   ├── Header.tsx                 # App header
│   ├── Footer.tsx                 # App footer
│   └── ScreenshotPreview.tsx      # Screenshot toast on exercise start
│
├── hooks/
│   ├── useExerciseDetection.ts    # Generic detection loop (drives any exercise)
│   └── useCamera.ts               # Webcam access hook
│
├── lib/
│   └── poseDetection.ts           # MediaPipe init + geometry utilities
│
├── types/
│   └── exercises.ts               # Shared types (ExerciseType, GlobalStats, etc.)
│
└── utils/
    ├── canvasOverlay.ts           # Canvas overlay rendering (delegates to exercises)
    └── sounds.ts                  # Web Audio API sound effects
```

## How It Works

1. **PoseCamera** captures webcam frames and runs MediaPipe pose detection
2. **useExerciseDetection** calls the active exercise's `detect()` function each frame
3. The exercise module returns updated state (rep count, hold time, form score, etc.)
4. **canvasOverlay** draws landmarks, connections, and exercise-specific metrics
5. Sound effects trigger on state changes (new rep, hold milestone, fall)

## Adding a New Exercise

The registry pattern makes adding exercises straightforward. You only need to:

1. **Create one file** in `src/exercises/`
2. **Add two lines** in `src/exercises/index.ts`

### Step 1: Create the Exercise Module

Create `src/exercises/your-exercise.ts`:

```typescript
import { ExerciseDefinition, BaseExerciseState, DetectionResult } from "./types";
import { Landmark } from "../types/exercises";
import { calculateAngle, getDistance } from "../lib/poseDetection";

// 1. Define your state (extends BaseExerciseState)
interface YourExerciseState extends BaseExerciseState {
  // Add exercise-specific fields
  // BaseExerciseState already has: repCount, holdTime, formScore, feedback
  customField: number;
}

// 2. Define variations (if any)
const VARIATIONS = ["standard", "advanced"];

// 3. Create and export the exercise definition
const yourExercise: ExerciseDefinition<YourExerciseState> = {
  // --- Identity ---
  id: "your-exercise",           // Unique ID (used as ExerciseType)
  name: "Your Exercise",         // Display name
  icon: "🏋️",                    // Emoji icon
  description: "Short description",

  // --- Styling ---
  colors: {
    primary: "#22c55e",          // Main color
    secondary: "#16a34a",        // Darker shade
    glow: "rgba(34,197,94,0.4)", // Glow effect
  },
  cardGradient: "from-green-500/20 to-emerald-500/10",

  // --- Variations ---
  variations: [
    { id: "standard", label: "Standard", icon: "💪" },
    { id: "advanced", label: "Advanced", icon: "🔥" },
  ],

  // --- State ---
  createInitialState: (): YourExerciseState => ({
    repCount: 0,
    holdTime: 0,
    formScore: 0,
    feedback: "Get ready...",
    customField: 0,
  }),

  // --- Core Detection (called every frame) ---
  detect: (
    landmarks: Landmark[],
    state: YourExerciseState,
    variation: string
  ): DetectionResult<YourExerciseState> => {
    // landmarks[0..32] are MediaPipe pose landmarks
    // Each has: x, y, z, visibility
    //
    // Use calculateAngle() and getDistance() from poseDetection.ts
    // Return { state: updatedState, autoLog?: { ... } }

    const newState = { ...state };

    // Your detection logic here...
    // Example: calculate an angle
    // const elbowAngle = calculateAngle(
    //   landmarks[11], landmarks[13], landmarks[15]  // shoulder, elbow, wrist
    // );

    newState.formScore = 85;
    newState.feedback = "Good form!";

    return {
      state: newState,
      // Optional: auto-log after milestones
      // autoLog: { exerciseType: "your-exercise", ... }
    };
  },

  // --- Tips ---
  getTips: (variation: string): string[] => [
    "Tip 1 for proper form",
    "Tip 2 for better results",
  ],

  // --- Metrics Display ---
  metricLabel: "Reps",                           // "Reps" or "Hold Time" etc.
  formatMetric: (value: number) => `${value}`,   // Format for display

  // --- Overlay ---
  getOverlayTitle: (variation: string) => `Your Exercise - ${variation}`,
  getOverlayHeight: (isMobile: boolean) => (isMobile ? 90 : 110),
  drawOverlayMetrics: (ctx, state, { startX, startY, isMobile }) => {
    const fontSize = isMobile ? 13 : 16;
    ctx.font = `bold ${fontSize}px monospace`;
    ctx.fillStyle = "#22c55e";
    ctx.fillText(`Reps: ${state.repCount}`, startX, startY);
    ctx.fillText(`Form: ${state.formScore}%`, startX, startY + fontSize + 4);
  },

  // --- Landmark rendering ---
  landmarkRadius: 4,
  connectionLineWidth: 2,

  // --- Stats config ---
  statConfig: {
    metricLabel: "Total Reps",
    metricIcon: "💪",
    bestLabel: "Best Session",
    bestIcon: "🏆",
  },
  getMetricFromLog: (log) => log.repCount ?? 0,

  // --- Mode info ---
  modeName: "Your Exercise Mode",
  modeDescription: "Track your exercise with AI",
};

export default yourExercise;
```

### Step 2: Register It

Edit `src/exercises/index.ts`:

```typescript
import { registerExercise } from "./registry";
import pushupExercise from "./pushup";
import handstandExercise from "./handstand";
import yourExercise from "./your-exercise";  // Add import

registerExercise(pushupExercise);
registerExercise(handstandExercise);
registerExercise(yourExercise);               // Add registration
```

That's it. The exercise will automatically appear in the UI — toolbar tabs, dashboard stats, logger, overlay, and gallery all adapt dynamically.

### Optional: Add Gallery Content

To add illustrations for the ExerciseGallery, edit `src/components/ExerciseGallery.tsx` and add an entry to `exerciseGuides`:

```typescript
"your-exercise": {
  positions: [
    { label: "Standard", art: "...", desc: "Description of the position" },
  ],
},
```

## MediaPipe Landmark Reference

Key body landmarks (index → body part):

| Index | Landmark         | Index | Landmark        |
|-------|------------------|-------|-----------------|
| 0     | Nose             | 15    | Left wrist      |
| 11    | Left shoulder    | 16    | Right wrist     |
| 12    | Right shoulder   | 23    | Left hip        |
| 13    | Left elbow       | 24    | Right hip       |
| 14    | Right elbow      | 25    | Left knee       |
| 15    | Left wrist       | 26    | Right knee      |
| 16    | Right wrist      | 27    | Left ankle      |
|       |                  | 28    | Right ankle     |

Full list: [MediaPipe Pose Landmarks](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker)

## Development

```bash
npm install
npm run dev       # Start dev server
npm run build     # Production build
```

## License

MIT
