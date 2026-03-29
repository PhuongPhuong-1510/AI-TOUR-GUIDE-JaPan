import { useRef, useState, useEffect, useCallback } from 'react';
import VtuberCanvas from '../components/vtuber/VtuberCanvas';
import { useVtuberAI } from '../components/vtuber/hooks/useVtuberAI';
import {
  FramingMode,
  FramingPreset,
  ModelConfig,
  PoseFraming,
  RuntimeFramingOverrides
} from '../components/vtuber/types/vtuber.types';
import { MODEL_REGISTRY } from '../components/vtuber/config/modelRegistry';
import {
  getModelFramingPreset,
  resolveModelFramingValues
} from '../components/vtuber/runtime/FramingController';
import { applyExpression } from '../components/vtuber/runtime/ExpressionController';
import { setMotionPlaying, playMotion } from '../components/vtuber/runtime/MotionController';
import { useCameraStream } from '../components/vtuber/hooks/useCameraStream';
import {
  getIdleMotion,
  updateAutoBlink,
  resolveTrackingFrame
} from '../components/vtuber/tracking/TrackingEngine';

import BackgroundPanel from '../components/vtuber/panels/BackgroundPanel';
import ExpressionControlPanel from '../components/vtuber/panels/ExpressionControlPanel';
import MotionControlPanel from '../components/vtuber/panels/MotionControlPanel';
import FramingControlPanel from '../components/vtuber/panels/FramingControlPanel';
import CameraPanel from '../components/vtuber/panels/CameraPanel';
import ModelSelectorPanel from '../components/vtuber/panels/ModelSelectorPanel';

import { TRACKING_INTERVALS, AUTO_BLINK } from '../components/vtuber/tracking/trackingConstants';
import {
  updateSmoothedParams,
  applyTrackingToCore,
  applyFramingToModel
} from '../components/vtuber/runtime/TrackingParamController';
import { useAudioLipSync } from '../components/vtuber/hooks/useAudioLipSync';
import { clamp } from '../components/vtuber/utils/math';
export default function VtuberTestPage() {
  const modelRef = useRef<any>(null);
  const coreRef = useRef<any>(null);
  const requestIdRef = useRef<number | null>(null);
  const baseModelScaleRef = useRef(1);
  const baseModelYRef = useRef(0);

  const videoRef = useRef<HTMLVideoElement>(null);

  const isCameraOnRef = useRef(false);
  const isTrackingRef = useRef(false);
  const isSwitchingModelRef = useRef(false);

  const isMotionPlayingRef = useRef(false);
  const motionReleaseTimerRef = useRef<number | null>(null);
  const motionResetTimerRef = useRef<number | null>(null);
  const motionFinishCleanupRef = useRef<(() => void) | null>(null);

  const lastVideoTimeRef = useRef(-1);
  const lastDetectTimeRef = useRef(0);
  const lastPoseDetectTimeRef = useRef(0);
  const lastPoseSuccessTimeRef = useRef(0);
  const lastFaceSuccessTimeRef = useRef(0);
  const lastFaceResultsRef = useRef<any>(null);
  const lastPoseResultsRef = useRef<any>(null);

  const poseFramingRef = useRef<PoseFraming>({
    mode: 'full',
    zoom: 1,
    offsetY: 0,
    hasPose: false
  });

  const targetParamsRef = useRef({
    jaw: 0,
    mouthOpen: 0,
    mouthSmile: 0,
    blinkL: 1,
    blinkR: 1,
    rotX: 0,
    rotY: 0,
    eyeX: 0,
    eyeY: 0,
    bodyX: 0,
    bodyY: 0,
    zoom: 1,
    offsetY: 0
  });

  const currentParamsRef = useRef({
    jaw: 0,
    mouthOpen: 0,
    mouthSmile: 0,
    blinkL: 1,
    blinkR: 1,
    rotX: 0,
    rotY: 0,
    eyeX: 0,
    eyeY: 0,
    bodyX: 0,
    bodyY: 0,
    zoom: 1,
    offsetY: 0
  });

  const models: ModelConfig[] = MODEL_REGISTRY;
  const [selectedModelPath, setSelectedModelPath] = useState<string>(MODEL_REGISTRY[0].path);
  const [framingOverrides, setFramingOverrides] = useState<RuntimeFramingOverrides>({});

  const selectedModel =
    models.find(m => m.path === selectedModelPath) || MODEL_REGISTRY[0];

  const selectedModelFramingOverrides =
    framingOverrides[selectedModel.modelKey] || {};

  const resolvedFramingValues = resolveModelFramingValues(
    selectedModel,
    selectedModelFramingOverrides
  );

  const activeModelConfigRef = useRef<ModelConfig>(selectedModel);

  const [expressions, setExpressions] = useState<{ name: string; index: number | null }[]>([]);
  const [motions, setMotions] = useState<{ name: string; group: string; index: number }[]>([]);
  const [currentExpr, setCurrentExpr] = useState<string>('');
  const [bgImage, setBgImage] = useState<string | null>(null);

  const [mouthOpen, setMouthOpen] = useState(0);
  const [headX, setHeadX] = useState(0);
  const [eyeOpen, setEyeOpen] = useState(1);
  const [isCameraOn, setIsCameraOn] = useState(false);

  const { startAudio, stopAudio, getVolume } = useAudioLipSync();

  const currentExpressionRef = useRef<{ name: string; index: number | null }>({
    name: '',
    index: null
  });

  const autoBlinkRef = useRef({
    nextBlinkAt:
      performance.now() +
      AUTO_BLINK.initialMinMs +
      Math.random() * AUTO_BLINK.initialRandomMs,
    isBlinking: false,
    blinkStartAt: 0,
    blinkDuration: AUTO_BLINK.blinkDurationMs,
    blinkValue: 1,
    hasDoubleBlink: false,
    secondBlinkAt: 0
  });

  const lostTrackingRef = useRef({
    lostAt: 0,
    isLost: false
  });

  const idleMotionRef = useRef({
    seedA: Math.random() * Math.PI * 2,
    seedB: Math.random() * Math.PI * 2
  });

  const resetTrackingRuntime = useCallback(() => {
    lastPoseResultsRef.current = null;
    isTrackingRef.current = false;

    if (requestIdRef.current !== null) {
      cancelAnimationFrame(requestIdRef.current);
      requestIdRef.current = null;
    }

    lastDetectTimeRef.current = 0;
    lastPoseDetectTimeRef.current = 0;
    lastPoseSuccessTimeRef.current = 0;
    lastFaceSuccessTimeRef.current = 0;
  }, []);

  const {
    isAiReady,
    faceLandmarkerRef,
    poseLandmarkerRef,
    cleanupAI: disposeAIResources
  } = useVtuberAI({
    onAfterCleanup: resetTrackingRuntime
  });

  const {
    startCamera: startCameraStream,
    stopCamera: stopCameraStream,
    isStartingCameraRef
  } = useCameraStream();

  const applyExpressionManually = useCallback((index: number | null, name: string) => {
    applyExpression(modelRef.current, index, activeModelConfigRef.current);
    currentExpressionRef.current = { name, index };
    setCurrentExpr(name);
  }, []);

  useEffect(() => {
    activeModelConfigRef.current = selectedModel;
  }, [selectedModel]);

  useEffect(() => {
    return () => {
      disposeAIResources();
      stopCameraStream({ videoRef });

      if (motionReleaseTimerRef.current !== null) {
        window.clearTimeout(motionReleaseTimerRef.current);
        motionReleaseTimerRef.current = null;
      }

      if (motionResetTimerRef.current !== null) {
        window.clearTimeout(motionResetTimerRef.current);
        motionResetTimerRef.current = null;
      }

      if (motionFinishCleanupRef.current) {
        motionFinishCleanupRef.current();
        motionFinishCleanupRef.current = null;
      }

      isCameraOnRef.current = false;
      isMotionPlayingRef.current = false;
    };
  }, [disposeAIResources, stopCameraStream]);

  const resetTrackingTargets = (model: ModelConfig, preset?: FramingPreset) => {
    const p = preset || getModelFramingPreset(model, 'full');

    targetParamsRef.current = {
      jaw: 0,
      mouthOpen: 0,
      mouthSmile: 0,
      blinkL: 1,
      blinkR: 1,
      rotX: 0,
      rotY: 0,
      eyeX: 0,
      eyeY: 0,
      bodyX: 0,
      bodyY: 0,
      zoom: p.zoom,
      offsetY: p.offsetY
    };

    currentParamsRef.current = {
      jaw: 0,
      mouthOpen: 0,
      mouthSmile: 0,
      blinkL: 1,
      blinkR: 1,
      rotX: 0,
      rotY: 0,
      eyeX: 0,
      eyeY: 0,
      bodyX: 0,
      bodyY: 0,
      zoom: p.zoom,
      offsetY: p.offsetY
    };
  };

  const resetPoseState = (model: ModelConfig, mode: FramingMode = 'full') => {
    const preset = getModelFramingPreset(
      model,
      mode,
      framingOverrides[model.modelKey] || {}
    );

    poseFramingRef.current = {
      mode,
      zoom: preset.zoom,
      offsetY: preset.offsetY,
      hasPose: false
    };

    lastPoseSuccessTimeRef.current = 0;
  };

  useEffect(() => {
    const preset = getModelFramingPreset(selectedModel, 'full');

    targetParamsRef.current = {
      ...targetParamsRef.current,
      zoom: preset.zoom,
      offsetY: preset.offsetY
    };

    currentParamsRef.current = {
      ...currentParamsRef.current,
      zoom: preset.zoom,
      offsetY: preset.offsetY
    };

    poseFramingRef.current = {
      mode: 'full',
      zoom: preset.zoom,
      offsetY: preset.offsetY,
      hasPose: false
    };

    const model = modelRef.current;
    if (model) {
      model.scale.set(baseModelScaleRef.current * preset.zoom);
      model.y = baseModelYRef.current + preset.offsetY;
    }
  }, [selectedModel]);

  const handleModelChangeStart = useCallback(() => {
    const activeModel = activeModelConfigRef.current;
    lastPoseResultsRef.current = null;

    isSwitchingModelRef.current = true;
    modelRef.current = null;
    coreRef.current = null;

    setMotionPlaying({
      isMotionPlayingRef,
      motionReleaseTimerRef,
      playing: false
    });

    currentExpressionRef.current = { name: '', index: null };
    setCurrentExpr('');

    resetTrackingTargets(activeModel, getModelFramingPreset(activeModel, 'full'));
    resetPoseState(activeModel, 'full');

    setMouthOpen(0);
    setEyeOpen(1);
    setHeadX(0);
  }, []);

  const predictWebcam = () => {
    if (!isTrackingRef.current) {
      requestIdRef.current = null;
      return;
    }

    requestIdRef.current = requestAnimationFrame(predictWebcam);

    const video = videoRef.current;
    const face = faceLandmarkerRef.current;
    const pose = poseLandmarkerRef.current;
    const activeModel = activeModelConfigRef.current;

    if (isSwitchingModelRef.current) return;
    if (!isCameraOnRef.current || !face || !video || video.readyState < 2) return;

    if (video.currentTime === lastVideoTimeRef.current) return;
    lastVideoTimeRef.current = video.currentTime;

    const now = performance.now();
    const autoBlinkOpen = updateAutoBlink(now, autoBlinkRef.current);
    const idle = getIdleMotion(now, idleMotionRef.current);

    let faceResults: any = null;
    let poseResults: any = null;

    try {
      if (now - lastDetectTimeRef.current >= TRACKING_INTERVALS.faceDetectMs) {
        lastDetectTimeRef.current = now;
        faceResults = face.detectForVideo(video, now);

        const hasFace = !!(faceResults.faceLandmarks && faceResults.faceLandmarks.length > 0);

        if (!hasFace) {
          if (!lostTrackingRef.current.isLost) {
            lostTrackingRef.current.isLost = true;
            lostTrackingRef.current.lostAt = now;
          }
        } else {
          lastFaceResultsRef.current = faceResults;
          lostTrackingRef.current.isLost = false;
          lastFaceSuccessTimeRef.current = now;
        }
      }

      if (pose && now - lastPoseDetectTimeRef.current >= TRACKING_INTERVALS.poseDetectMs) {
        lastPoseDetectTimeRef.current = now;
        poseResults = pose.detectForVideo(video, now);

        const hasPoseNow = !!poseResults?.landmarks?.[0]?.length;
        if (hasPoseNow) {
          lastPoseResultsRef.current = poseResults;
          lastPoseSuccessTimeRef.current = now;
        }
      }

      const faceForFrame =
        faceResults?.faceLandmarks?.length ? faceResults : lastFaceResultsRef.current;
      const poseForFrame =
        poseResults?.landmarks?.[0]?.length ? poseResults : lastPoseResultsRef.current;

      const trackingFrameResult = resolveTrackingFrame({
        now,
        faceResults: faceForFrame,
        poseResults: poseForFrame,
        idle,
        autoBlinkOpen,
        currentTarget: targetParamsRef.current,
        currentPoseFraming: poseFramingRef.current,
        activeModel,
        lostTrackingState: lostTrackingRef.current,
        lastFaceSuccessAt: lastFaceSuccessTimeRef.current,
        lastPoseSuccessAt: lastPoseSuccessTimeRef.current,
        framingOverrides: framingOverrides[activeModel.modelKey] || {}
      });

      targetParamsRef.current = trackingFrameResult.nextTarget;
      poseFramingRef.current = trackingFrameResult.nextFraming;
      lastPoseSuccessTimeRef.current = trackingFrameResult.nextLastPoseSuccessAt;

      setMouthOpen(trackingFrameResult.nextTarget.mouthOpen);
      setEyeOpen(
        (trackingFrameResult.nextTarget.blinkL + trackingFrameResult.nextTarget.blinkR) * 0.5
      );
      setHeadX(trackingFrameResult.nextTarget.rotY);
    } catch (err) {
      console.warn('predictWebcam error:', err);
    }
  };

  const startCamera = async () => {
    if (!isAiReady) return;
    if (isCameraOnRef.current || isStartingCameraRef.current) return;

    await startCameraStream({
      videoRef,
      onStarted: async () => { // Nhớ thêm async
        await startAudio(); // Bật micro cùng lúc với camera
        lastPoseResultsRef.current = null;
        resetTrackingRuntime();

        isCameraOnRef.current = true;
        isTrackingRef.current = true;
        setIsCameraOn(true);

        lastVideoTimeRef.current = -1;
        lastDetectTimeRef.current = 0;
        lastPoseDetectTimeRef.current = 0;
        lastPoseSuccessTimeRef.current = 0;
        lastFaceSuccessTimeRef.current = 0;
        lastFaceResultsRef.current = null;
        lostTrackingRef.current = { lostAt: performance.now(), isLost: false };

        if (requestIdRef.current !== null) return;
        requestIdRef.current = requestAnimationFrame(predictWebcam);
      },
      onError: error => {
        console.error('Lỗi bật camera:', error);
      }
    });
  };

  const stopCamera = () => {
    lastPoseResultsRef.current = null;
    isCameraOnRef.current = false;
    setIsCameraOn(false);
    resetTrackingRuntime();

    stopCameraStream({
      videoRef,
      onStopped: () => {
        stopAudio(); // Tắt micro
        lastVideoTimeRef.current = -1;
        lastFaceResultsRef.current = null;

        resetTrackingTargets(selectedModel, getModelFramingPreset(selectedModel, 'full'));
        resetPoseState(selectedModel, 'full');

        setMouthOpen(0);
        setEyeOpen(1);
        setHeadX(0);
      }
    });
  };

  const handleModelReady = useCallback((model: any) => {
    const activeModel = activeModelConfigRef.current;

    modelRef.current = model;
    coreRef.current = model.internalModel?.coreModel || null;
    isSwitchingModelRef.current = false;

    applyExpression(model, null);
    currentExpressionRef.current = { name: '', index: null };
    setCurrentExpr('');

    setMotionPlaying({
      isMotionPlayingRef,
      motionReleaseTimerRef,
      playing: false
    });

    baseModelScaleRef.current = model.scale?.x || 1;
    baseModelYRef.current = model.y || 0;

    const initialPreset = getModelFramingPreset(activeModel, 'full');

    resetTrackingTargets(activeModel, initialPreset);
    resetPoseState(activeModel, 'full');

    model.scale.set(baseModelScaleRef.current * initialPreset.zoom);
    model.y = baseModelYRef.current + initialPreset.offsetY;

    const internalModel = model.internalModel;

    if (internalModel) {
      if ((internalModel as any).__vtuberBeforeUpdateHandler) {
        internalModel.off?.(
          'beforeModelUpdate',
          (internalModel as any).__vtuberBeforeUpdateHandler
        );
      }

      const beforeUpdateHandler = () => {
        const currentCore = internalModel.coreModel;
        if (!currentCore) return;

        const target = targetParamsRef.current;
        const current = currentParamsRef.current;
        const now = performance.now();
        const idle = getIdleMotion(now, idleMotionRef.current);

        try {
          const mouthNoise = Math.sin(now * 0.013) * 0.008;

          updateSmoothedParams(current, target, 1);
          const audioVolume = getVolume();
          current.mouthOpen = clamp(Math.max(current.mouthOpen, audioVolume), 0, 1);

          applyTrackingToCore(currentCore, current, {
            hasActiveMotion: isMotionPlayingRef.current,
            allowSafeParamsDuringMotion: true,
            mouthNoise
          });

          applyFramingToModel(
            model,
            {
              zoom: current.zoom,
              offsetY: current.offsetY + (isMotionPlayingRef.current ? 0 : idle.breathY * 0.18)
            },
            1,
            baseModelScaleRef.current,
            baseModelYRef.current
          );
        } catch (err) {
          console.warn('beforeModelUpdate error:', err);
        }
      };

      (internalModel as any).__vtuberBeforeUpdateHandler = beforeUpdateHandler;
      internalModel.on?.('beforeModelUpdate', beforeUpdateHandler);
    }

    const expSettings = model.internalModel?.settings?.expressions || [];
    const autoExps = expSettings.map((e: any, index: number) => ({
      name: e.Name || `Expression ${index + 1}`,
      index
    }));
    setExpressions(autoExps);

    const motionDefs = model.internalModel?.settings?.motions || {};
    const loadedMotions: { name: string; group: string; index: number }[] = [];
    const activeLoadedModel = activeModelConfigRef.current;

    Object.entries(motionDefs).forEach(([groupName, items]: [string, any]) => {
      if (!Array.isArray(items)) return;

      items.forEach((_: any, index: number) => {
        let label = `${groupName} ${index + 1}`;

        const matchedRule = activeLoadedModel.motionLabelRules?.find(
          rule => rule.group === groupName && rule.index === index
        );

        if (matchedRule) {
          label = matchedRule.label;
        }

        loadedMotions.push({
          name: label,
          group: groupName,
          index
        });
      });
    });

    setMotions(loadedMotions);
  }, []);

  const handlePlayMotion = useCallback(
    async (group: string, index: number) => {
      await playMotion({
        model: modelRef.current,
        core: coreRef.current,
        modelConfig: activeModelConfigRef.current,
        group,
        index,
        isSwitchingModelRef,
        isMotionPlayingRef,
        motionReleaseTimerRef,
        motionResetTimerRef,
        motionFinishCleanupRef
      });
    },
    []
  );

  const updateSelectedModelFraming = (
    mode: FramingMode,
    field: keyof FramingPreset,
    value: number
  ) => {
    setFramingOverrides(prev => ({
      ...prev,
      [selectedModel.modelKey]: {
        ...prev[selectedModel.modelKey],
        [mode]: {
          ...prev[selectedModel.modelKey]?.[mode],
          [field]: value
        }
      }
    }));
  };

  useEffect(() => {
    const activeModel = modelRef.current;
    if (!activeModel) return;

    const currentMode = poseFramingRef.current.mode || 'full';
    const preset = getModelFramingPreset(
      selectedModel,
      currentMode,
      framingOverrides[selectedModel.modelKey] || {}
    );

    targetParamsRef.current = {
      ...targetParamsRef.current,
      zoom: preset.zoom,
      offsetY: preset.offsetY
    };

    if (!isTrackingRef.current) {
      currentParamsRef.current = {
        ...currentParamsRef.current,
        zoom: preset.zoom,
        offsetY: preset.offsetY
      };

      activeModel.scale.set(baseModelScaleRef.current * preset.zoom);
      activeModel.y = baseModelYRef.current + preset.offsetY;
    }
  }, [selectedModel, framingOverrides]);

  return (
    <div
      style={{
        display: 'flex',
        gap: '20px',
        padding: '20px',
        background: '#1a1a2e',
        color: 'white',
        minHeight: '100vh'
      }}
    >
      <div style={{ width: '400px' }}>
        <CameraPanel
          videoRef={videoRef}
          isCameraOn={isCameraOn}
          isAiReady={isAiReady}
          onStartCamera={startCamera}
          onStopCamera={stopCamera}
          btnStyle={btnStyle}
          panelStyle={panelStyle}
        />

        <ModelSelectorPanel
          models={models}
          selectedModelPath={selectedModelPath}
          onChangeModel={nextPath => {
            const nextModel =
              models.find(m => m.path === nextPath) ||
              MODEL_REGISTRY.find(m => m.path === nextPath);

            if (nextModel) {
              activeModelConfigRef.current = nextModel;
            }

            setSelectedModelPath(nextPath);
            setCurrentExpr('');
            setExpressions([]);
            setMotions([]);
          }}
          panelStyle={panelStyle}
        />

        <BackgroundPanel
          bgImage={bgImage}
          onClearBackground={() => setBgImage(null)}
          btnStyle={btnStyle}
          panelStyle={panelStyle}
        />

        <div
          style={{
            border: '2px solid #FF9EAA',
            borderRadius: '16px',
            overflow: 'hidden',
            backgroundColor: '#000000',
            backgroundImage: bgImage ? `url('${bgImage}')` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            transition: 'background-image 0.3s'
          }}
        >
          <VtuberCanvas
            key={selectedModel.path}
            width={400}
            height={600}
            modelConfig={selectedModel}
            onModelChangeStart={handleModelChangeStart}
            onModelReady={handleModelReady}
          />
        </div>

        <div style={panelStyle}>
          <h3 style={{ marginTop: 0 }}>🧠 Tracking debug</h3>
          <div style={{ fontSize: '13px', lineHeight: 1.8, opacity: 0.92 }}>
            <div>Mouth: {mouthOpen.toFixed(2)}</div>
            <div>Eye: {eyeOpen.toFixed(2)}</div>
            <div>HeadX: {headX.toFixed(2)}</div>
            <div>Motion lock: {isMotionPlayingRef.current ? 'ON' : 'OFF'}</div>
          </div>
        </div>
      </div>

      <div style={{ flex: 1, maxWidth: '700px' }}>
        <ExpressionControlPanel
          modelName={selectedModel.name}
          expressions={expressions}
          currentExpr={currentExpr}
          onApplyExpression={applyExpressionManually}
          btnStyle={btnStyle}
          panelStyle={panelStyle}
          disabled={isSwitchingModelRef.current}
        />

        <MotionControlPanel
          modelName={selectedModel.name}
          motions={motions}
          onPlayMotion={handlePlayMotion}
          btnStyle={btnStyle}
          panelStyle={panelStyle}
          disabled={isSwitchingModelRef.current || isMotionPlayingRef.current}
        />

        <FramingControlPanel
          modelName={selectedModel.name}
          framingValues={resolvedFramingValues}
          onUpdateFraming={updateSelectedModelFraming}
          panelStyle={panelStyle}
        />
      </div>
    </div>
  );
}

const panelStyle: React.CSSProperties = {
  background: '#ffffff10',
  borderRadius: '12px',
  padding: '16px',
  marginBottom: '16px'
};

const btnStyle: React.CSSProperties = {
  padding: '8px 14px',
  borderRadius: '20px',
  border: 'none',
  cursor: 'pointer',
  color: 'white',
  fontSize: '13px'
};