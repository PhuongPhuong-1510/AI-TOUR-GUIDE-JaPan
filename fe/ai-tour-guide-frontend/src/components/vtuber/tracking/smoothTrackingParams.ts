import { TRACKING_SMOOTHING } from './trackingConstants';

export type TrackingRuntimeParams = {
  jaw: number;
  mouthOpen: number;
  mouthSmile: number;
  blinkL: number;
  blinkR: number;
  rotX: number;
  rotY: number;
  eyeX: number;
  eyeY: number;
  bodyX: number;
  bodyY: number;
  zoom: number;
  offsetY: number;
};

export function smoothTrackingParams(
  current: TrackingRuntimeParams,
  target: TrackingRuntimeParams
): TrackingRuntimeParams {
  const jawSpeed =
    target.mouthOpen > current.mouthOpen
      ? TRACKING_SMOOTHING.mouthSpeedUp
      : TRACKING_SMOOTHING.mouthSpeedDown;

  current.jaw += (target.jaw - current.jaw) * jawSpeed;
  current.mouthOpen += (target.mouthOpen - current.mouthOpen) * jawSpeed;
  current.mouthSmile +=
    (target.mouthSmile - current.mouthSmile) * TRACKING_SMOOTHING.mouthSmileSpeed;

  current.blinkL += (target.blinkL - current.blinkL) * TRACKING_SMOOTHING.eyeSpeed;
  current.blinkR += (target.blinkR - current.blinkR) * TRACKING_SMOOTHING.eyeSpeed;

  current.rotX += (target.rotX - current.rotX) * TRACKING_SMOOTHING.rotSpeed;
  current.rotY += (target.rotY - current.rotY) * TRACKING_SMOOTHING.rotSpeed;

  current.eyeX += (target.eyeX - current.eyeX) * TRACKING_SMOOTHING.eyeBallSpeed;
  current.eyeY += (target.eyeY - current.eyeY) * TRACKING_SMOOTHING.eyeBallSpeed;

  current.bodyX += (target.bodyX - current.bodyX) * TRACKING_SMOOTHING.bodySpeed;
  current.bodyY += (target.bodyY - current.bodyY) * TRACKING_SMOOTHING.bodySpeed;

  current.zoom += (target.zoom - current.zoom) * TRACKING_SMOOTHING.framingZoomSpeed;
  current.offsetY +=
    (target.offsetY - current.offsetY) * TRACKING_SMOOTHING.framingOffsetSpeed;

  return current;
}