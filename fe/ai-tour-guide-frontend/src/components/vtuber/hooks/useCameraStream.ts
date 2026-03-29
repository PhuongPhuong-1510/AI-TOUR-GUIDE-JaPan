import { useCallback, useRef } from 'react';

type StartCameraArgs = {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onBeforeStart?: () => void;
  onStarted?: () => void;
  onError?: (error: unknown) => void;
};

type StopCameraArgs = {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onStopped?: () => void;
};

export function useCameraStream() {
  const isStartingCameraRef = useRef(false);

  const startCamera = useCallback(
    async ({ videoRef, onBeforeStart, onStarted, onError }: StartCameraArgs) => {
      if (isStartingCameraRef.current) return false;

      isStartingCameraRef.current = true;

      try {
        onBeforeStart?.();

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: 640,
            height: 480,
            frameRate: { ideal: 30, max: 30 }
          }
        });

        const video = videoRef.current;

        if (!video) {
          stream.getTracks().forEach(track => track.stop());
          return false;
        }

        video.srcObject = stream;

        await new Promise<void>((resolve) => {
          video.onloadedmetadata = async () => {
            try {
              await video.play();
            } catch {}
            resolve();
          };
        });

        video.onloadedmetadata = null;
        onStarted?.();
        return true;
      } catch (error) {
        onError?.(error);
        return false;
      } finally {
        isStartingCameraRef.current = false;
      }
    },
    []
  );

  const stopCamera = useCallback(({ videoRef, onStopped }: StopCameraArgs) => {
    const video = videoRef.current;

    if (video?.srcObject) {
      (video.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      video.srcObject = null;
    }

    if (video) {
      video.onloadedmetadata = null;
    }

    onStopped?.();
  }, []);

  return {
    startCamera,
    stopCamera,
    isStartingCameraRef
  };
}