// src/components/vtuber/runtime/TrackingParamController.ts
import { TRACKING_SMOOTHING } from '../tracking/trackingConstants';
import { clamp } from '../utils/math';
import type { TrackingRuntimeParams } from '../tracking/smoothTrackingParams';

export type ApplyTrackingToCoreOptions = {
  hasActiveMotion: boolean;
  allowSafeParamsDuringMotion?: boolean;
  mouthNoise?: number;
};

export type ApplyFramingToModelArgs = {
  model: any;
  framing: {
    zoom: number;
    offsetY: number;
  };
  baseScale: number;
  baseY: number;
};

export function getLockedParamsDuringMotion() {
  return [
    'ParamAngleX',
    'ParamAngleY',
    'ParamAngleZ',
    'ParamEyeBallX',
    'ParamEyeBallY',
    'ParamBodyAngleX',
    'ParamBodyAngleY',
    'ParamBodyAngleZ'
  ];
}

export function updateSmoothedParams(
  current: TrackingRuntimeParams,
  target: TrackingRuntimeParams,
  dt = 1
): TrackingRuntimeParams {
  const frameScale = Math.max(dt, 0.001);

  const mouthSpeedUp = clamp(TRACKING_SMOOTHING.mouthSpeedUp * frameScale, 0, 1);
  const mouthSpeedDown = clamp(TRACKING_SMOOTHING.mouthSpeedDown * frameScale, 0, 1);
  const mouthSmileSpeed = clamp(TRACKING_SMOOTHING.mouthSmileSpeed * frameScale, 0, 1);
  const eyeSpeed = clamp(TRACKING_SMOOTHING.eyeSpeed * frameScale, 0, 1);
  const rotSpeed = clamp(TRACKING_SMOOTHING.rotSpeed * frameScale, 0, 1);
  const eyeBallSpeed = clamp(TRACKING_SMOOTHING.eyeBallSpeed * frameScale, 0, 1);
  const bodySpeed = clamp(TRACKING_SMOOTHING.bodySpeed * frameScale, 0, 1);
  const framingZoomSpeed = clamp(TRACKING_SMOOTHING.framingZoomSpeed * frameScale, 0, 1);
  const framingOffsetSpeed = clamp(TRACKING_SMOOTHING.framingOffsetSpeed * frameScale, 0, 1);

  const jawSpeed = target.mouthOpen > current.mouthOpen ? mouthSpeedUp : mouthSpeedDown;

  current.jaw += (target.jaw - current.jaw) * jawSpeed;
  current.mouthOpen += (target.mouthOpen - current.mouthOpen) * jawSpeed;
  current.mouthSmile += (target.mouthSmile - current.mouthSmile) * mouthSmileSpeed;

  current.blinkL += (target.blinkL - current.blinkL) * eyeSpeed;
  current.blinkR += (target.blinkR - current.blinkR) * eyeSpeed;

  current.rotX += (target.rotX - current.rotX) * rotSpeed;
  current.rotY += (target.rotY - current.rotY) * rotSpeed;

  current.eyeX += (target.eyeX - current.eyeX) * eyeBallSpeed;
  current.eyeY += (target.eyeY - current.eyeY) * eyeBallSpeed;

  current.bodyX += (target.bodyX - current.bodyX) * bodySpeed;
  current.bodyY += (target.bodyY - current.bodyY) * bodySpeed;

  current.zoom += (target.zoom - current.zoom) * framingZoomSpeed;
  current.offsetY += (target.offsetY - current.offsetY) * framingOffsetSpeed;

  return current;
}

export function applyTrackingToCore(
  core: any,
  params: TrackingRuntimeParams,
  options: ApplyTrackingToCoreOptions
) {
  if (!core) return;

  const {
    hasActiveMotion,
    allowSafeParamsDuringMotion = true,
    mouthNoise = 0
  } = options;

  const shouldLockMainTracking = hasActiveMotion;
  const allowTrackingDuringMotion = hasActiveMotion && allowSafeParamsDuringMotion;

  if (!shouldLockMainTracking || allowTrackingDuringMotion) {
    core.setParameterValueById('ParamMouthOpenY', clamp(params.mouthOpen + mouthNoise, 0, 1));

    try {
      core.setParameterValueById(
        'ParamMouthForm',
        clamp(params.mouthSmile * 2 - 1, -1, 1)
      );
    } catch {
      // model có thể không có ParamMouthForm
    }

    core.setParameterValueById('ParamEyeLOpen', clamp(params.blinkL, 0, 1));
    core.setParameterValueById('ParamEyeROpen', clamp(params.blinkR, 0, 1));

    // Hotfix: khi motion chạy vẫn cho head/eye/body follow
    const trackingScale = hasActiveMotion ? 0.45 : 1;

    core.setParameterValueById('ParamAngleX', clamp(params.rotY * trackingScale, -30, 30));
    core.setParameterValueById('ParamAngleY', clamp(params.rotX * trackingScale, -30, 30));

    core.setParameterValueById('ParamEyeBallX', clamp(params.eyeX * trackingScale, -1, 1));
    core.setParameterValueById('ParamEyeBallY', clamp(params.eyeY * trackingScale, -1, 1));

    core.setParameterValueById('ParamBodyAngleX', clamp(params.bodyX * trackingScale, -10, 10));
    core.setParameterValueById('ParamBodyAngleY', clamp(params.bodyY * trackingScale, -10, 10));
    return;
  }

  if (allowSafeParamsDuringMotion) {
    core.setParameterValueById('ParamEyeLOpen', clamp(params.blinkL, 0, 1));
    core.setParameterValueById('ParamEyeROpen', clamp(params.blinkR, 0, 1));
  }
}

export function applyFramingToModel(
  model: any,
  framing: { zoom: number; offsetY: number },
  dt = 1,
  baseScale = 1,
  baseY = 0
) {
  if (!model) return;

  const safeDt = Math.max(dt, 0.001);
  const nextZoom = framing.zoom;
  const nextOffsetY = framing.offsetY;

  model.scale.set(baseScale * nextZoom);
  model.y = baseY + nextOffsetY * safeDt + (1 - safeDt) * (model.y - baseY);
}