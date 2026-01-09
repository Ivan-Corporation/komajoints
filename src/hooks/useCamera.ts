// hooks/useCamera.ts
import { useEffect, useRef, useState } from "react";

export const useCamera = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);

  useEffect(() => {
    let stream: MediaStream;

    const startCamera = async () => {
      try {
        // Request camera with constraints
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: "user",
            frameRate: { ideal: 30 }
          },
          audio: false,
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          
          // Wait for video to be ready
          await videoRef.current.play();
          
          // Check if video dimensions are valid
          const checkVideoReady = () => {
            if (
              videoRef.current &&
              videoRef.current.videoWidth > 0 &&
              videoRef.current.videoHeight > 0
            ) {
              setIsCameraReady(true);
              setCameraError(null);
            } else {
              setTimeout(checkVideoReady, 100);
            }
          };
          
          checkVideoReady();
        }
      } catch (err: any) {
        console.error("Camera error:", err);
        
        // User-friendly error messages
        if (err.name === "NotAllowedError") {
          setCameraError("Camera access denied. Please allow camera permissions.");
        } else if (err.name === "NotFoundError") {
          setCameraError("No camera found. Please connect a camera.");
        } else if (err.name === "NotReadableError") {
          setCameraError("Camera is already in use by another application.");
        } else {
          setCameraError("Failed to access camera. Please check your camera settings.");
        }
        
        setIsCameraReady(false);
      }
    };

    startCamera();

    return () => {
      // Cleanup camera stream
      if (stream) {
        stream.getTracks().forEach(track => {
          track.stop();
        });
      }
      setIsCameraReady(false);
    };
  }, []);

  const retryCamera = async () => {
    setCameraError(null);
    setIsCameraReady(false);
    
    // Force re-initialization by reloading
    const videoElement = videoRef.current;
    if (videoElement && videoElement.srcObject) {
      const stream = videoElement.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoElement.srcObject = null;
    }
  };

  return {
    videoRef,
    cameraError,
    isCameraReady,
    retryCamera
  };
};