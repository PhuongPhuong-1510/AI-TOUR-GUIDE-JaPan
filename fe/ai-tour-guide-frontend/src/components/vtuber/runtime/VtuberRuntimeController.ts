// src/components/vtuber/runtime/VtuberRuntimeController.ts

import type { ModelConfig, PoseFraming } from '../types/vtuber.types';
import { resolveTrackingFrame } from '../tracking/TrackingEngine';
import { getModelFramingPreset } from './FramingController';
import {
  updateSmoothedParams,
  applyTrackingToCore,
  applyFramingToModel
} from './TrackingParamController';
import { getIdleMotion } from '../tracking/TrackingEngine';

export function createInitialPoseFraming(model: ModelConfig): PoseFraming {
  const preset = getModelFramingPreset(model, 'full');

  return {
    mode: 'full',
    zoom: preset.zoom,
    offsetY: preset.offsetY,
    hasPose: false
  };
}

export function resetTrackingParams(
  model: ModelConfig,
  targetParamsRef: React.MutableRefObject<any>,
  currentParamsRef: React.MutableRefObject<any>
) {
  const preset = getModelFramingPreset(model, 'full');

  const initial = {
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
    zoom: preset.zoom,
    offsetY: preset.offsetY
  };

  targetParamsRef.current = { ...initial };
  currentParamsRef.current = { ...initial };
}

export function processTrackingFrame(args: {
  now: number;
  faceResults: any;
  poseResults: any;
  idle: ReturnType<typeof getIdleMotion>;
  autoBlinkOpen: number;
  targetParamsRef: React.MutableRefObject<any>;
  poseFramingRef: React.MutableRefObject<PoseFraming>;
  lostTrackingRef: React.MutableRefObject<{ lostAt: number; isLost: boolean }>;
  lastFaceSuccessTimeRef: React.MutableRefObject<number>;
  lastPoseSuccessTimeRef: React.MutableRefObject<number>;
  activeModel: ModelConfig;
  framingOverrides?: any;
}) {
  const {
    now,
    faceResults,
    poseResults,
    idle,
    autoBlinkOpen,
    targetParamsRef,
    poseFramingRef,
    lostTrackingRef,
    lastFaceSuccessTimeRef,
    lastPoseSuccessTimeRef,
    activeModel,
    framingOverrides
  } = args;

  const result = resolveTrackingFrame({
    now,
    faceResults,
    poseResults,
    idle,
    autoBlinkOpen,
    currentTarget: targetParamsRef.current,
    currentPoseFraming: poseFramingRef.current,
    activeModel,
    lostTrackingState: lostTrackingRef.current,
    lastFaceSuccessAt: lastFaceSuccessTimeRef.current,
    lastPoseSuccessAt: lastPoseSuccessTimeRef.current,
    framingOverrides
  });

  targetParamsRef.current = result.nextTarget;
  poseFramingRef.current = result.nextFraming;
  lastPoseSuccessTimeRef.current = result.nextLastPoseSuccessAt;

  return result;
}

export function runBeforeModelUpdate(args: {
  core: any;
  model: any;
  now: number;
  idle: any;
  currentParamsRef: React.MutableRefObject<any>;
  targetParamsRef: React.MutableRefObject<any>;
  baseScale: number;
  baseY: number;
  hasActiveMotion: boolean;
}) {
  const {
    core,
    model,
    now,
    idle,
    currentParamsRef,
    targetParamsRef,
    baseScale,
    baseY,
    hasActiveMotion
  } = args;

  updateSmoothedParams(currentParamsRef.current, targetParamsRef.current, 1);

  const mouthNoise = Math.sin(now * 0.013) * 0.008;

  applyTrackingToCore(core, currentParamsRef.current, {
    hasActiveMotion,
    allowSafeParamsDuringMotion: true,
    mouthNoise
  });

  applyFramingToModel(
    model,
    {
      zoom: currentParamsRef.current.zoom,
      offsetY:
        currentParamsRef.current.offsetY +
        (hasActiveMotion ? 0 : idle.breathY * 0.18)
    },
    1,
    baseScale,
    baseY
  );
}