import { DEFAULT_FRAMING } from '../config/modelRegistry';
import type {
  FramingMode,
  FramingPreset,
  ModelConfig,
  PoseFraming,
  FramingOverrideMap
} from '../types/vtuber.types';
import { isVisible } from '../utils/guards';

const POSE = {
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_HIP: 23,
  RIGHT_HIP: 24
} as const;

export function getBaseModelFramingPreset(
  model: ModelConfig,
  mode: FramingMode
): FramingPreset {
  return model?.framing?.[mode] || DEFAULT_FRAMING[mode];
}

export function getModelFramingPreset(
  model: ModelConfig,
  mode: FramingMode,
  overrides?: FramingOverrideMap
): FramingPreset {
  const base = getBaseModelFramingPreset(model, mode);
  const override = overrides?.[mode];

  return {
    zoom: override?.zoom ?? base.zoom,
    offsetY: override?.offsetY ?? base.offsetY
  };
}

export function resolveModelFramingValues(
  model: ModelConfig,
  overrides?: FramingOverrideMap
): Record<FramingMode, FramingPreset> {
  return {
    full: getModelFramingPreset(model, 'full', overrides),
    half: getModelFramingPreset(model, 'half', overrides),
    close: getModelFramingPreset(model, 'close', overrides)
  };
}

export function chooseFramingModeByFace(
  prevMode: FramingMode,
  faceSize: number
): FramingMode {
  if (prevMode === 'full') {
    if (faceSize > 0.3) return 'half';
    return 'full';
  }

  if (prevMode === 'half') {
    if (faceSize < 0.23) return 'full';
    if (faceSize > 0.65) return 'close';
    return 'half';
  }

  if (faceSize < 0.56) return 'half';
  return 'close';
}

export function chooseFramingModeByPose(
  prevMode: FramingMode,
  shoulderCount: number,
  hipCount: number,
  avgHipY: number
): FramingMode {
  const fullDetected = shoulderCount === 2 && hipCount === 2 && avgHipY < 1.2;
  const halfDetected = shoulderCount >= 1;

  if (prevMode === 'full') {
    if (!fullDetected && halfDetected) return 'half';
    return 'full';
  }

  if (prevMode === 'half') {
    if (fullDetected) return 'full';
    if (!halfDetected) return 'close';
    return 'half';
  }

  if (halfDetected) return 'half';
  return 'close';
}

export function computeFramingFromFace(
  model: ModelConfig,
  results: any,
  prevMode: FramingMode,
  overrides?: FramingOverrideMap
): PoseFraming {
  const landmarks = results?.faceLandmarks?.[0];

  if (!landmarks || landmarks.length === 0) {
    const preset = getModelFramingPreset(model, 'close', overrides);
    return {
      mode: 'close',
      zoom: preset.zoom,
      offsetY: preset.offsetY,
      hasPose: false
    };
  }

  const xs = landmarks.map((p: any) => p.x);
  const ys = landmarks.map((p: any) => p.y);

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const faceWidth = maxX - minX;
  const faceHeight = maxY - minY;
  const faceSize = (faceWidth + faceHeight) * 0.5;

  const mode = chooseFramingModeByFace(prevMode, faceSize);
  const preset = getModelFramingPreset(model, mode, overrides);

  return {
    mode,
    zoom: preset.zoom,
    offsetY: preset.offsetY,
    hasPose: false
  };
}

export function computeFramingFromPose(
  model: ModelConfig,
  poseResults: any,
  prevMode: FramingMode,
  overrides?: FramingOverrideMap
): PoseFraming {
  const landmarks = poseResults?.landmarks?.[0];

  if (!landmarks || landmarks.length < 25) {
    const preset = getModelFramingPreset(model, 'close', overrides);
    return {
      mode: 'close',
      zoom: preset.zoom,
      offsetY: preset.offsetY,
      hasPose: false
    };
  }

  const ls = landmarks[POSE.LEFT_SHOULDER];
  const rs = landmarks[POSE.RIGHT_SHOULDER];
  const lh = landmarks[POSE.LEFT_HIP];
  const rh = landmarks[POSE.RIGHT_HIP];

  const leftShoulderVisible = isVisible(ls, 0.35);
  const rightShoulderVisible = isVisible(rs, 0.35);
  const leftHipVisible = isVisible(lh, 0.35);
  const rightHipVisible = isVisible(rh, 0.35);

  const shoulderCount = Number(leftShoulderVisible) + Number(rightShoulderVisible);
  const hipCount = Number(leftHipVisible) + Number(rightHipVisible);

  const avgHipY =
    ((typeof lh?.y === 'number' ? lh.y : 0) +
      (typeof rh?.y === 'number' ? rh.y : 0)) / 2;

  const mode = chooseFramingModeByPose(prevMode, shoulderCount, hipCount, avgHipY);
  const preset = getModelFramingPreset(model, mode, overrides);

  return {
    mode,
    zoom: preset.zoom,
    offsetY: preset.offsetY,
    hasPose: shoulderCount > 0
  };
}