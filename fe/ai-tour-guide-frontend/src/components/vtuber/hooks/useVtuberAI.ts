import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FaceLandmarker,
  FilesetResolver,
  PoseLandmarker
} from '@mediapipe/tasks-vision';

type UseVtuberAIArgs = {
  onBeforeInit?: () => void;
  onAfterCleanup?: () => void;
};

export function useVtuberAI(args?: UseVtuberAIArgs) {
  const faceLandmarkerRef = useRef<FaceLandmarker | null>(null);
  const poseLandmarkerRef = useRef<PoseLandmarker | null>(null);
  const [isAiReady, setIsAiReady] = useState(false);

  const onBeforeInitRef = useRef(args?.onBeforeInit);
  const onAfterCleanupRef = useRef(args?.onAfterCleanup);

  useEffect(() => {
    onBeforeInitRef.current = args?.onBeforeInit;
    onAfterCleanupRef.current = args?.onAfterCleanup;
  }, [args?.onBeforeInit, args?.onAfterCleanup]);

 const disposeAIResources = useCallback(() => {
  try {
    faceLandmarkerRef.current?.close?.();
  } catch {}

  try {
    poseLandmarkerRef.current?.close?.();
  } catch {}

  faceLandmarkerRef.current = null;
  poseLandmarkerRef.current = null;
  setIsAiReady(false);
}, []);

const cleanupAI = useCallback(() => {
  disposeAIResources();
  onAfterCleanupRef.current?.();
}, [disposeAIResources]);
  useEffect(() => {
    let mounted = true;

    const initAI = async () => {
      try {
        onBeforeInitRef.current?.();
        cleanupAI();

        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm'
        );

        const face = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/models/face_landmarker.task',
            delegate: 'CPU'
          },
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: true,
          runningMode: 'VIDEO',
          numFaces: 1
        });

        const pose = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/models/pose_landmarker_full.task',
            delegate: 'CPU'
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
          outputSegmentationMasks: false
        });

        if (!mounted) {
          face.close?.();
          pose.close?.();
          return;
        }

        faceLandmarkerRef.current = face;
        poseLandmarkerRef.current = pose;
        setIsAiReady(true);
      } catch (error) {
        console.error('❌ Lỗi khởi tạo AI:', error);
        setIsAiReady(false);
      }
    };

    initAI();

    return () => {
      mounted = false;
      cleanupAI();

      try {
        faceLandmarkerRef.current?.close?.();
      } catch {}

      try {
        poseLandmarkerRef.current?.close?.();
      } catch {}

      faceLandmarkerRef.current = null;
      poseLandmarkerRef.current = null;
      setIsAiReady(false);
    };
  }, [cleanupAI]);

  return {
    isAiReady,
    faceLandmarkerRef,
    poseLandmarkerRef,
    cleanupAI
  };
}