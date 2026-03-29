import { clamp } from '../utils/math';
import { TRACKING_LIMITS } from './trackingConstants';
import type { TrackingRuntimeParams } from './smoothTrackingParams';

type ApplyTrackingParamsArgs = {
  core: any;
  model: any;
  current: TrackingRuntimeParams;
  baseScale: number;
  baseY: number;
  now: number;
  idle: {
    breathY: number;
  };
  hasActiveMotion: boolean;
};

export function applyTrackingParamsToModel({
  core,
  model,
  current,
  baseScale,
  baseY,
  now,
  idle,
  hasActiveMotion
}: ApplyTrackingParamsArgs) {
  const mouthNoise =
    Math.sin(now * TRACKING_LIMITS.mouthNoiseFreq) * TRACKING_LIMITS.mouthNoiseAmp;

  const safeZoom = Math.max(
    TRACKING_LIMITS.zoomMin,
    Math.min(TRACKING_LIMITS.zoomMax, current.zoom)
  );

  const breathOffset = hasActiveMotion ? 0 : idle.breathY * 0.18;

  if (!hasActiveMotion && core) {
    core.setParameterValueById(
      'ParamMouthOpenY',
      clamp(current.mouthOpen + mouthNoise, 0, 1)
    );

    try {
      core.setParameterValueById(
        'ParamMouthForm',
        clamp(current.mouthSmile * 2 - 1, -1, 1)
      );
    } catch {
      // Một số model không có ParamMouthForm
    }

    core.setParameterValueById('ParamEyeLOpen', clamp(current.blinkL, 0, 1));
    core.setParameterValueById('ParamEyeROpen', clamp(current.blinkR, 0, 1));

    core.setParameterValueById('ParamAngleX', clamp(current.rotY, -30, 30));
    core.setParameterValueById('ParamAngleY', clamp(current.rotX, -30, 30));

    core.setParameterValueById('ParamEyeBallX', clamp(current.eyeX, -1, 1));
    core.setParameterValueById('ParamEyeBallY', clamp(current.eyeY, -1, 1));

    core.setParameterValueById('ParamBodyAngleX', clamp(current.bodyX, -10, 10));
    core.setParameterValueById('ParamBodyAngleY', clamp(current.bodyY, -10, 10));
  }

  if (model) {
    model.scale.set(baseScale * safeZoom);
    model.y = baseY + current.offsetY + breathOffset;
  }
}