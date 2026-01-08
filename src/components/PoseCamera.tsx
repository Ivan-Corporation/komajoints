import { useEffect, useRef, useState } from "react"
import {
  PoseLandmarker,
  FilesetResolver,
  DrawingUtils
} from "@mediapipe/tasks-vision"

export default function PoseCamera() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const [poseLandmarker, setPoseLandmarker] =
    useState<PoseLandmarker | null>(null)

  const animationRef = useRef<number | null>(null)

  // 1️⃣ Initialize Pose Landmarker
  useEffect(() => {
    let cancelled = false

    const init = async () => {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
      )

      const landmarker = await PoseLandmarker.createFromOptions(
        vision,
        {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task"
          },
          runningMode: "VIDEO",
          numPoses: 1
        }
      )

      if (!cancelled) setPoseLandmarker(landmarker)
    }

    init()

    return () => {
      cancelled = true
    }
  }, [])

  // 2️⃣ Start camera
  useEffect(() => {
    let stream: MediaStream

    const startCamera = async () => {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 }
      })

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
    }

    startCamera()

    return () => {
      stream?.getTracks().forEach(t => t.stop())
    }
  }, [])

  // 3️⃣ Detection loop (SAFE VERSION)
  useEffect(() => {
    if (!poseLandmarker) return

    const detect = async () => {
      const video = videoRef.current
      const canvas = canvasRef.current

      if (!video || !canvas) {
        animationRef.current = requestAnimationFrame(detect)
        return
      }

      // 🔒 CRITICAL GUARD (prevents your crash)
      if (
        video.readyState < 2 ||
        video.videoWidth === 0 ||
        video.videoHeight === 0
      ) {
        animationRef.current = requestAnimationFrame(detect)
        return
      }

      // Sync canvas size once
      if (
        canvas.width !== video.videoWidth ||
        canvas.height !== video.videoHeight
      ) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
      }

      const ctx = canvas.getContext("2d")!
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      const result = poseLandmarker.detectForVideo(
        video,
        performance.now()
      )

      if (result.landmarks.length > 0) {
        const drawingUtils = new DrawingUtils(ctx)
        drawingUtils.drawLandmarks(result.landmarks[0], {
          radius: 4,
          color: "lime"
        })
        drawingUtils.drawConnectors(
          result.landmarks[0],
          PoseLandmarker.POSE_CONNECTIONS,
          { color: "#00ffcc" }
        )
      }

      animationRef.current = requestAnimationFrame(detect)
    }

    detect()

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [poseLandmarker])

  return (
    <div className="relative">
      <video
        ref={videoRef}
        className="rounded-xl"
        playsInline
        muted
      />
      <canvas
        ref={canvasRef}
        className="absolute top-0 left-0"
      />
    </div>
  )
}
