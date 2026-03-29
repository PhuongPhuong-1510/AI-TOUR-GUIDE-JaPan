// src/components/chat/VtuberCallOverlay.tsx
import React, { useRef, useCallback, useEffect, useState } from 'react';
import VtuberCanvas from '../vtuber/VtuberCanvas';
import { ModelConfig, FramingMode, PoseFraming } from '../vtuber/types/vtuber.types';
import { applyExpression } from '../vtuber/runtime/ExpressionController';
import { playMotion, setMotionPlaying } from '../vtuber/runtime/MotionController';
import { useVtuberAI } from '../vtuber/hooks/useVtuberAI';
import { useAudioLipSync } from '../vtuber/hooks/useAudioLipSync';
import {
  getIdleMotion,
  updateAutoBlink,
  resolveTrackingFrame,
} from '../vtuber/tracking/TrackingEngine';
import {
  updateSmoothedParams,
  applyTrackingToCore,
  applyFramingToModel,
} from '../vtuber/runtime/TrackingParamController';
import { getModelFramingPreset } from '../vtuber/runtime/FramingController';
import { TRACKING_INTERVALS, AUTO_BLINK } from '../vtuber/tracking/trackingConstants';
import { clamp } from '../vtuber/utils/math';
import { useVtuberStream } from './hooks/useVtuberStream';

interface VtuberCallOverlayProps {
  selectedModel: ModelConfig;
  webcamStream: MediaStream | null;       // stream webcam thật (dùng cho tracking, audio ẩn)
  peerConnection: RTCPeerConnection | null;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
  width?: number;
  height?: number;
}

export default function VtuberCallOverlay({
  selectedModel,
  webcamStream,
  peerConnection,
  onCanvasReady,
  width = 400,
  height = 560,
}: VtuberCallOverlayProps) {
  // ---- Refs model ----
  const modelRef = useRef<any>(null);
  const coreRef = useRef<any>(null);
  const baseModelScaleRef = useRef(1);
  const baseModelYRef = useRef(0);
  const isSwitchingRef = useRef(false);

  // ---- Refs tracking ----
  const videoRef = useRef<HTMLVideoElement>(null);
  const requestIdRef = useRef<number | null>(null);
  const isTrackingRef = useRef(false);
  const lastVideoTimeRef = useRef(-1);
  const lastDetectTimeRef = useRef(0);
  const lastPoseDetectTimeRef = useRef(0);
  const lastFaceSuccessTimeRef = useRef(0);
  const lastPoseSuccessTimeRef = useRef(0);
  const lastFaceResultsRef = useRef<any>(null);
  const lastPoseResultsRef = useRef<any>(null);
  const lostTrackingRef = useRef({ lostAt: 0, isLost: false });
  const idleMotionRef = useRef({
    seedA: Math.random() * Math.PI * 2,
    seedB: Math.random() * Math.PI * 2,
  });
  const autoBlinkRef = useRef({
    nextBlinkAt: performance.now() + AUTO_BLINK.initialMinMs + Math.random() * AUTO_BLINK.initialRandomMs,
    isBlinking: false,
    blinkStartAt: 0,
    blinkDuration: AUTO_BLINK.blinkDurationMs,
    blinkValue: 1,
    hasDoubleBlink: false,
    secondBlinkAt: 0,
  });

  const targetParamsRef = useRef({
    jaw: 0, mouthOpen: 0, mouthSmile: 0,
    blinkL: 1, blinkR: 1, rotX: 0, rotY: 0,
    eyeX: 0, eyeY: 0, bodyX: 0, bodyY: 0,
    zoom: 1, offsetY: 0,
  });
  const currentParamsRef = useRef({ ...targetParamsRef.current });

  const poseFramingRef = useRef<PoseFraming>({
    mode: 'full' as FramingMode,
    zoom: 1, offsetY: 0, hasPose: false,
  });

  const isMotionPlayingRef = useRef(false);
  const motionReleaseTimerRef = useRef<number | null>(null);
  const motionResetTimerRef = useRef<number | null>(null);
  const motionFinishCleanupRef = useRef<(() => void) | null>(null);

  // ---- State UI ----
  const [expressions, setExpressions] = useState<{ name: string; index: number | null }[]>([]);
  const [motions, setMotions] = useState<{ name: string; group: string; index: number }[]>([]);
  const [currentExpr, setCurrentExpr] = useState('');
  const [showControls, setShowControls] = useState(false);
  const [isTracking, setIsTracking] = useState(false);

  // ---- Hooks ----
  const { startCapture, replaceVideoTrack } = useVtuberStream();
  const { getVolume, startAudio, stopAudio } = useAudioLipSync();
  const { isAiReady, faceLandmarkerRef, poseLandmarkerRef } = useVtuberAI({
    onAfterCleanup: () => {
      isTrackingRef.current = false;
    },
  });

  // ---- Khi webcamStream thay đổi, gắn vào video hidden để tracking ----
  useEffect(() => {
    if (webcamStream && videoRef.current) {
      videoRef.current.srcObject = webcamStream;
      videoRef.current.play().catch(() => {});
    }
  }, [webcamStream]);

  // ---- Bắt đầu tracking khi AI ready + có webcam ----
  useEffect(() => {
    if (!isAiReady || !webcamStream) return;

    isTrackingRef.current = true;
    setIsTracking(true);
    startAudio();

    lastVideoTimeRef.current = -1;
    lastDetectTimeRef.current = 0;
    lastPoseDetectTimeRef.current = 0;
    lastFaceSuccessTimeRef.current = 0;
    lastPoseSuccessTimeRef.current = 0;
    lostTrackingRef.current = { lostAt: performance.now(), isLost: false };

    if (requestIdRef.current === null) {
      requestIdRef.current = requestAnimationFrame(predictWebcam);
    }

    return () => {
      isTrackingRef.current = false;
      setIsTracking(false);
      stopAudio();
      if (requestIdRef.current !== null) {
        cancelAnimationFrame(requestIdRef.current);
        requestIdRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAiReady, webcamStream]);

  const predictWebcam = () => {
    if (!isTrackingRef.current) {
      requestIdRef.current = null;
      return;
    }

    requestIdRef.current = requestAnimationFrame(predictWebcam);

    const video = videoRef.current;
    const face = faceLandmarkerRef.current;
    const pose = poseLandmarkerRef.current;

    if (isSwitchingRef.current || !face || !video || video.readyState < 2) return;
    if (video.currentTime === lastVideoTimeRef.current) return;
    lastVideoTimeRef.current = video.currentTime;

    const now = performance.now();
    const autoBlinkOpen = updateAutoBlink(now, autoBlinkRef.current);
    const idle = getIdleMotion(now, idleMotionRef.current);

    try {
      if (now - lastDetectTimeRef.current >= TRACKING_INTERVALS.faceDetectMs) {
        lastDetectTimeRef.current = now;
        const faceResults = face.detectForVideo(video, now);
        const hasFace = !!(faceResults?.faceLandmarks?.length);
        if (!hasFace) {
          if (!lostTrackingRef.current.isLost) {
            lostTrackingRef.current = { isLost: true, lostAt: now };
          }
        } else {
          lastFaceResultsRef.current = faceResults;
          lostTrackingRef.current.isLost = false;
          lastFaceSuccessTimeRef.current = now;
        }
      }

      if (pose && now - lastPoseDetectTimeRef.current >= TRACKING_INTERVALS.poseDetectMs) {
        lastPoseDetectTimeRef.current = now;
        const poseResults = pose.detectForVideo(video, now);
        const hasPose = !!poseResults?.landmarks?.[0]?.length;
        if (hasPose) {
          lastPoseResultsRef.current = poseResults;
          lastPoseSuccessTimeRef.current = now;
        }
      }

      const trackingResult = resolveTrackingFrame({
        now,
        faceResults: lastFaceResultsRef.current,
        poseResults: lastPoseResultsRef.current,
        idle,
        autoBlinkOpen,
        currentTarget: targetParamsRef.current,
        currentPoseFraming: poseFramingRef.current,
        activeModel: selectedModel,
        lostTrackingState: lostTrackingRef.current,
        lastFaceSuccessAt: lastFaceSuccessTimeRef.current,
        lastPoseSuccessAt: lastPoseSuccessTimeRef.current,
        framingOverrides: {},
      });

      targetParamsRef.current = trackingResult.nextTarget;
      poseFramingRef.current = trackingResult.nextFraming;
      lastPoseSuccessTimeRef.current = trackingResult.nextLastPoseSuccessAt;
    } catch (err) {
      console.warn('predictWebcam error:', err);
    }
  };

  // ---- Model ready ----
  const handleModelReady = useCallback((model: any) => {
    modelRef.current = model;
    coreRef.current = model.internalModel?.coreModel || null;
    isSwitchingRef.current = false;

    baseModelScaleRef.current = model.scale?.x || 1;
    baseModelYRef.current = model.y || 0;

    const preset = getModelFramingPreset(selectedModel, 'full');
    targetParamsRef.current = { ...targetParamsRef.current, zoom: preset.zoom, offsetY: preset.offsetY };
    currentParamsRef.current = { ...currentParamsRef.current, zoom: preset.zoom, offsetY: preset.offsetY };
    poseFramingRef.current = { mode: 'full', zoom: preset.zoom, offsetY: preset.offsetY, hasPose: false };

    model.scale.set(baseModelScaleRef.current * preset.zoom);
    model.y = baseModelYRef.current + preset.offsetY;

    // ---- beforeModelUpdate loop ----
    const internalModel = model.internalModel;
    if (internalModel) {
      const beforeUpdateHandler = () => {
        const core = internalModel.coreModel;
        if (!core) return;

        const target = targetParamsRef.current;
        const current = currentParamsRef.current;
        const now = performance.now();
        const idle = getIdleMotion(now, idleMotionRef.current);

        const mouthNoise = Math.sin(now * 0.013) * 0.008;
        updateSmoothedParams(current, target, 1);
        const audioVolume = getVolume();
        current.mouthOpen = clamp(Math.max(current.mouthOpen, audioVolume), 0, 1);

        applyTrackingToCore(core, current, {
          hasActiveMotion: isMotionPlayingRef.current,
          allowSafeParamsDuringMotion: true,
          mouthNoise,
        });

        applyFramingToModel(
          model,
          { zoom: current.zoom, offsetY: current.offsetY + (isMotionPlayingRef.current ? 0 : idle.breathY * 0.18) },
          1,
          baseModelScaleRef.current,
          baseModelYRef.current
        );
      };

      (internalModel as any).__vtuberCallHandler = beforeUpdateHandler;
      internalModel.on?.('beforeModelUpdate', beforeUpdateHandler);
    }

    // ---- Load expressions ----
    const expSettings = model.internalModel?.settings?.expressions || [];
    setExpressions(expSettings.map((e: any, i: number) => ({
      name: e.Name || `Expression ${i + 1}`, index: i,
    })));

    // ---- Load motions ----
    const motionDefs = model.internalModel?.settings?.motions || {};
    const loadedMotions: { name: string; group: string; index: number }[] = [];
    Object.entries(motionDefs).forEach(([group, items]: [string, any]) => {
      if (!Array.isArray(items)) return;
      items.forEach((_: any, idx: number) => {
        const rule = selectedModel.motionLabelRules?.find(r => r.group === group && r.index === idx);
        loadedMotions.push({ name: rule?.label || `${group} ${idx + 1}`, group, index: idx });
      });
    });
    setMotions(loadedMotions);

    setMotionPlaying({ isMotionPlayingRef, motionReleaseTimerRef, playing: false });
  }, [selectedModel, getVolume]);

  // ---- Canvas ready → capture → replace track ----
  const handleCanvasReady = useCallback(async (canvas: HTMLCanvasElement) => {
    startCapture(canvas);
    onCanvasReady?.(canvas);

    // Đợi một chút để canvas render frame đầu tiên
    setTimeout(async () => {
      if (peerConnection) {
        await replaceVideoTrack(peerConnection);
      }
    }, 500);
  }, [peerConnection, startCapture, replaceVideoTrack, onCanvasReady]);

  // ---- Khi pc thay đổi (sau khi setRemoteDescription), replace lại ----
  useEffect(() => {
    if (!peerConnection) return;
    replaceVideoTrack(peerConnection);
  }, [peerConnection, replaceVideoTrack]);

  const handleApplyExpression = useCallback((index: number | null, name: string) => {
    applyExpression(modelRef.current, index, selectedModel);
    setCurrentExpr(name);
  }, [selectedModel]);

  const handlePlayMotion = useCallback(async (group: string, index: number) => {
    await playMotion({
      model: modelRef.current,
      core: coreRef.current,
      modelConfig: selectedModel,
      group,
      index,
      isSwitchingModelRef: isSwitchingRef,
      isMotionPlayingRef,
      motionReleaseTimerRef,
      motionResetTimerRef,
      motionFinishCleanupRef,
    });
  }, [selectedModel]);

  return (
    <div style={{ position: 'relative', width, height }}>
      {/* Video ẩn để feed MediaPipe tracking */}
      <video
        ref={videoRef}
        style={{ display: 'none' }}
        playsInline
        muted
      />

      {/* Canvas Live2D */}
      <div style={{
        width, height,
        borderRadius: '16px',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
      }}>
        <VtuberCanvas
          key={selectedModel.path}
          width={width}
          height={height}
          modelConfig={selectedModel}
          onCanvasReady={handleCanvasReady}
          onModelReady={handleModelReady}
          onModelChangeStart={() => {
            isSwitchingRef.current = true;
            modelRef.current = null;
            coreRef.current = null;
          }}
        />
      </div>

      {/* Tracking indicator */}
      <div style={{
        position: 'absolute',
        top: 10, left: 10,
        display: 'flex', alignItems: 'center', gap: 6,
        background: 'rgba(0,0,0,0.5)',
        borderRadius: 20, padding: '4px 10px',
        backdropFilter: 'blur(8px)',
      }}>
        <div style={{
          width: 7, height: 7, borderRadius: '50%',
          background: isTracking ? '#4ade80' : '#f59e0b',
          boxShadow: isTracking ? '0 0 6px #4ade80' : 'none',
          animation: isTracking ? 'none' : 'pulse 1.5s infinite',
        }} />
        <span style={{ color: 'white', fontSize: 11, fontWeight: 600 }}>
          {isTracking ? 'Đang tracking' : isAiReady ? 'Chờ camera...' : 'Đang tải AI...'}
        </span>
      </div>

      {/* Toggle controls button */}
      <button
        onClick={() => setShowControls(v => !v)}
        style={{
          position: 'absolute', top: 10, right: 10,
          background: showControls ? '#FF9EAA' : 'rgba(0,0,0,0.5)',
          border: 'none', borderRadius: 20,
          padding: '5px 12px',
          color: 'white', fontSize: 12, fontWeight: 700,
          cursor: 'pointer', backdropFilter: 'blur(8px)',
          transition: 'all 0.2s',
        }}
      >
        {showControls ? '✕ Đóng' : '🎭 Controls'}
      </button>

      {/* Controls panel */}
      {showControls && (
        <div style={{
          position: 'absolute',
          bottom: 0, left: 0, right: 0,
          background: 'rgba(10,10,30,0.92)',
          backdropFilter: 'blur(16px)',
          borderTop: '1px solid rgba(255,158,170,0.3)',
          borderRadius: '0 0 16px 16px',
          padding: '12px',
          maxHeight: '55%',
          overflowY: 'auto',
        }}>
          {/* Expressions */}
          {expressions.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ color: '#FF9EAA', fontSize: 11, fontWeight: 700, marginBottom: 6, letterSpacing: 1 }}>
                BIỂU CẢM
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                <button
                  onClick={() => handleApplyExpression(null, '')}
                  style={exprBtnStyle(currentExpr === '')}
                >
                  Reset
                </button>
                {expressions.map(exp => (
                  <button
                    key={exp.index}
                    onClick={() => handleApplyExpression(exp.index, exp.name)}
                    style={exprBtnStyle(currentExpr === exp.name)}
                  >
                    {exp.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Motions */}
          {motions.length > 0 && (
            <div>
              <div style={{ color: '#FFB7C5', fontSize: 11, fontWeight: 700, marginBottom: 6, letterSpacing: 1 }}>
                HÀNH ĐỘNG
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {motions.map((m, i) => (
                  <button
                    key={i}
                    onClick={() => handlePlayMotion(m.group, m.index)}
                    style={motionBtnStyle}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const exprBtnStyle = (active: boolean): React.CSSProperties => ({
  padding: '4px 10px',
  borderRadius: 12,
  border: active ? '1.5px solid #FF9EAA' : '1.5px solid rgba(255,158,170,0.3)',
  background: active ? 'rgba(255,158,170,0.25)' : 'rgba(255,255,255,0.05)',
  color: active ? '#FF9EAA' : 'rgba(255,255,255,0.7)',
  fontSize: 11, fontWeight: 600,
  cursor: 'pointer', transition: 'all 0.15s',
});

const motionBtnStyle: React.CSSProperties = {
  padding: '4px 10px',
  borderRadius: 12,
  border: '1.5px solid rgba(255,183,197,0.3)',
  background: 'rgba(255,183,197,0.08)',
  color: 'rgba(255,255,255,0.7)',
  fontSize: 11, fontWeight: 600,
  cursor: 'pointer', transition: 'all 0.15s',
};
