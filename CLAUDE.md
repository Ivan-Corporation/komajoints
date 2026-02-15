# CLAUDE.md - KomaJoints

## Project Overview

KomaJoints is an AI-powered fitness tracking web application that uses real-time pose detection via MediaPipe to track exercises (push-ups, handstands, planks). It provides rep counting, form scoring (0-100), real-time feedback, and workout history — all running client-side with localStorage persistence.

## Tech Stack

- **Framework**: React 19 with TypeScript (~5.9)
- **Build Tool**: Vite 7
- **Styling**: Tailwind CSS 4 (via `@tailwindcss/vite` plugin)
- **AI/Vision**: MediaPipe Tasks Vision (`@mediapipe/tasks-vision`)
- **Module System**: ESM (`"type": "module"` in package.json)

## Commands

```bash
npm run dev       # Start dev server at 127.0.0.1:5173 (strict port)
npm run build     # TypeScript compile + Vite production build (tsc -b && vite build)
npm run lint      # ESLint (flat config, TS/TSX files only)
npm run preview   # Preview production build locally
```

**Build check**: Always run `npm run build` to validate changes. This runs `tsc -b` first, which catches type errors, then `vite build` for the production bundle.

**Lint check**: Run `npm run lint` to check for linting issues. There is no auto-fix script configured; use `npx eslint . --fix` if needed.

## Project Structure

```
src/
├── components/
│   ├── PoseCamera.tsx           # Camera feed + pose detection rendering loop
│   ├── ExerciseCard.tsx         # Exercise type selector and session controls
│   ├── ExerciseDashboard.tsx    # Today's workout progress summary
│   └── ExerciseLogger.tsx       # Workout history viewer
├── hooks/
│   ├── useCamera.ts             # Camera stream init, permissions, cleanup
│   └── useExerciseDetection.ts  # Exercise state machine, rep counting, form scoring
├── lib/
│   └── poseDetection.ts         # MediaPipe landmark analysis, angle calc, form evaluation
├── types/
│   └── exercises.ts             # Shared TypeScript interfaces (ExerciseLog, GlobalStats, Landmark)
├── utils/
│   └── canvasOverlay.ts         # Canvas drawing for HUD overlay (metrics, skeleton, feedback)
├── assets/                      # Static image assets
├── App.tsx                      # Root component, state management, localStorage persistence
├── main.tsx                     # React entry point (createRoot)
└── index.css                    # Global styles, Tailwind imports, custom animations, responsive rules
```

## Architecture & Data Flow

```
App.tsx (state owner: exercise type, logs, globalStats)
├── PoseCamera        ← useCamera (video stream) + useExerciseDetection (detection logic)
├── ExerciseCard      ← exercise selection, start/stop controls
├── ExerciseDashboard ← today's filtered stats
└── ExerciseLogger    ← full history display
```

- **State management**: React hooks only (useState, useRef, useCallback, useEffect). No external state library.
- **Persistence**: `localStorage` with keys `exercise-logs` and `global-stats`. No backend/API.
- **Detection loop**: `requestAnimationFrame` drives the pose detection → canvas overlay pipeline in `PoseCamera.tsx`.

## TypeScript Configuration

- **Target**: ES2022 (app), ES2023 (node configs)
- **Strict mode**: Enabled
- **`noUnusedLocals`/`noUnusedParameters`**: Disabled (set to `false`)
- **`noEmitOnError`**: Disabled — build continues even with type errors in dev
- **Module resolution**: `bundler` mode
- **JSX**: `react-jsx` transform

## Code Conventions

### General

- TypeScript strict mode. Use explicit interfaces for data shapes — define them in `src/types/`.
- Functional components only. No class components.
- Custom hooks in `src/hooks/` encapsulate complex stateful logic (camera management, exercise detection).
- Pure utility/computation functions go in `src/lib/` (e.g., pose math) or `src/utils/` (e.g., canvas drawing).

### Naming

- Components: PascalCase filenames matching the export (`ExerciseCard.tsx` → `ExerciseCard`).
- Hooks: `use` prefix, camelCase (`useCamera.ts` → `useCamera`).
- Types/Interfaces: PascalCase, defined in `src/types/exercises.ts`.
- Files: camelCase for non-component files (`poseDetection.ts`, `canvasOverlay.ts`).

### Styling

- Tailwind CSS 4 utility classes as the primary styling method.
- Custom CSS classes defined in `src/index.css` with `@utility` blocks for reusable patterns (`.glass`, `.card-beautiful`, `.btn-beautiful`).
- Dark theme throughout — background gradients from `gray-950` to `black`.
- Accent colors: cyan, purple, pink.
- Custom animations defined via Tailwind `@theme` block in `index.css`.

### Performance Patterns

- `requestAnimationFrame` for the detection/render loop.
- `useRef` for values that change frequently but shouldn't trigger re-renders (e.g., `lastRepTime`, `isDownPosition`).
- `useCallback` for functions passed as dependencies or to child components.
- MediaPipe configured with GPU delegate for hardware acceleration.

### State & Data

- Exercise logs capped at 100 entries in `App.tsx`.
- Form scores range 0-100 with penalties for misalignment (defined in `poseDetection.ts`).
- Rep cooldown of 1 second between counted reps to prevent double-counting.

## Linting

ESLint flat config (`eslint.config.js`):
- Applies to `**/*.{ts,tsx}` files only.
- Extends: `@eslint/js` recommended, `typescript-eslint` recommended, `react-hooks` recommended, `react-refresh` vite config.
- Ignores: `dist/` directory.
- No Prettier configured.

## Testing

No test framework is currently configured. There are no unit or integration tests.

## Key Domain Concepts

- **Landmark**: A 3D point (x, y, z, visibility) from MediaPipe pose detection representing a body joint.
- **Form Score**: 0-100 rating based on body alignment during exercise. Penalties applied for misalignment (e.g., -30 for non-straight body, -20 for incomplete extension).
- **Exercise Types**: `pushup` (with variations: regular/wide/diamond), `handstand` (hold-time based), `plank` (planned).
- **Detection state machine**: Tracks up/down positions for push-ups; inversion state for handstands. Uses angle calculations between landmarks.

## Environment & Deployment

- Dev server: `127.0.0.1:5173` (strict port, no fallback).
- Build output: `dist/` directory.
- No Docker, CI/CD, or deployment configuration present.
- No environment variables or `.env` files used.
- Camera requires HTTPS in production (browser security requirement for `getUserMedia`).
