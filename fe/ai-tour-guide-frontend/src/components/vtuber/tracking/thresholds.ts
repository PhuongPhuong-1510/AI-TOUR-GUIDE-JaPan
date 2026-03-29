// src/components/vtuber/tracking/thresholds.ts
export const FACE_SIGNAL_THRESHOLDS = {
  eyeClosedMax: 0.2,
  blinkClosedMax: 0.18,
  smileMin: 0.45,
  mouthOpenMin: 0.15,
  headYawDeadzone: 0.6,
  headPitchDeadzone: 0.8
} as const;

export const POSE_SIGNAL_THRESHOLDS = {
  visibilityMin: 0.2,
  handRaisedYOffset: 0.01,
  poseStableMinVisiblePoints: 2
} as const;

export const EMOTION_DETECTOR_THRESHOLDS = {
  happySmileMin: 0.45,
  happyMouthOpenMin: 0.18,

  surprisedMouthOpenMin: 0.42,
  surprisedEyeOpenMin: 0.72,

  sleepyEyeOpenMax: 0.32,
  sleepyMouthOpenMax: 0.18,

  neutralMaxSmile: 0.22,
  neutralMaxMouthOpen: 0.2,

  minAcceptConfidence: 0.42,
  switchMargin: 0.1,
  holdFrames: 5
} as const;

export const ACTION_DETECTOR_THRESHOLDS = {
  waveHandRaisedMinFrames: 4,
  photoPoseSmileMin: 0.45,
  photoPoseHandRaised: true,
  lookAwayHeadYawMin: 12,
  lookAwayHeadPitchMin: 8,
  idleMaxMotionMouthOpen: 0.2,
  idleMaxSmile: 0.3,
  minAcceptConfidence: 0.35,
  switchMargin: 0.08,
  holdFrames: 2
} as const;