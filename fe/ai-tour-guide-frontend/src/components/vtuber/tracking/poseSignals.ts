// src/components/vtuber/tracking/poseSignals.ts
import { isVisible } from '../utils/guards';
import { POSE_SIGNAL_THRESHOLDS } from './thresholds';

const POSE = {
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24
} as const;

const HAND_RAISE_OFFSET = Math.max(POSE_SIGNAL_THRESHOLDS.handRaisedYOffset, 0.06);

export type PoseSignals = {
  hasPose: boolean;
  leftHandRaised: boolean;
  rightHandRaised: boolean;
  shouldersVisible: boolean;
  hipsVisible: boolean;
  poseStable: boolean;

 debug?: {
  leftShoulderY: number | null;
  rightShoulderY: number | null;
  leftElbowY: number | null;
  rightElbowY: number | null;
  leftWristX: number | null;
  rightWristX: number | null;
  leftWristY: number | null;
  rightWristY: number | null;
  leftShoulderVisible: boolean;
  rightShoulderVisible: boolean;
  leftElbowVisible: boolean;
  rightElbowVisible: boolean;
  leftWristVisible: boolean;
  rightWristVisible: boolean;
  handRaiseOffset: number;
};
};

export function extractPoseSignals(poseResults: any): PoseSignals {
  const landmarks = poseResults?.landmarks?.[0];

  if (!landmarks || landmarks.length < 25) {
    return {
      hasPose: false,
      leftHandRaised: false,
      rightHandRaised: false,
      shouldersVisible: false,
      hipsVisible: false,
      poseStable: false,
      debug: {
  leftShoulderY: null,
  rightShoulderY: null,
  leftElbowY: null,
  rightElbowY: null,
  leftWristX: null,
  rightWristX: null,
  leftWristY: null,
  rightWristY: null,
  leftShoulderVisible: false,
  rightShoulderVisible: false,
  leftElbowVisible: false,
  rightElbowVisible: false,
  leftWristVisible: false,
  rightWristVisible: false,
  handRaiseOffset: HAND_RAISE_OFFSET
}
    };
  }

  const ls = landmarks[POSE.LEFT_SHOULDER];
  const rs = landmarks[POSE.RIGHT_SHOULDER];
  const le = landmarks[POSE.LEFT_ELBOW];
  const re = landmarks[POSE.RIGHT_ELBOW];
  const lw = landmarks[POSE.LEFT_WRIST];
  const rw = landmarks[POSE.RIGHT_WRIST];
  const lh = landmarks[POSE.LEFT_HIP];
  const rh = landmarks[POSE.RIGHT_HIP];

  const leftShoulderVisible = isVisible(ls, POSE_SIGNAL_THRESHOLDS.visibilityMin);
  const rightShoulderVisible = isVisible(rs, POSE_SIGNAL_THRESHOLDS.visibilityMin);
  const leftHipVisible = isVisible(lh, POSE_SIGNAL_THRESHOLDS.visibilityMin);
  const rightHipVisible = isVisible(rh, POSE_SIGNAL_THRESHOLDS.visibilityMin);
  const leftElbowVisible = isVisible(le, POSE_SIGNAL_THRESHOLDS.visibilityMin);
  const rightElbowVisible = isVisible(re, POSE_SIGNAL_THRESHOLDS.visibilityMin);
  const leftWristVisible = isVisible(lw, POSE_SIGNAL_THRESHOLDS.visibilityMin);
  const rightWristVisible = isVisible(rw, POSE_SIGNAL_THRESHOLDS.visibilityMin);

  const shouldersVisible = leftShoulderVisible || rightShoulderVisible;
  const hipsVisible = leftHipVisible || rightHipVisible;

  const leftHandRaised =
    leftWristVisible &&
    leftShoulderVisible &&
    typeof lw?.y === 'number' &&
    typeof ls?.y === 'number' &&
    lw.y < ls.y - HAND_RAISE_OFFSET;

  const rightHandRaised =
    rightWristVisible &&
    rightShoulderVisible &&
    typeof rw?.y === 'number' &&
    typeof rs?.y === 'number' &&
    rw.y < rs.y - HAND_RAISE_OFFSET;

  const visibleCoreCount =
    Number(leftShoulderVisible) +
    Number(rightShoulderVisible) +
    Number(leftHipVisible) +
    Number(rightHipVisible);

  const poseStable =
    visibleCoreCount >= POSE_SIGNAL_THRESHOLDS.poseStableMinVisiblePoints;

  

  return {
    hasPose: true,
    leftHandRaised,
    rightHandRaised,
    shouldersVisible,
    hipsVisible,
    poseStable,
    debug: {
  leftShoulderY: typeof ls?.y === 'number' ? ls.y : null,
  rightShoulderY: typeof rs?.y === 'number' ? rs.y : null,
  leftElbowY: typeof le?.y === 'number' ? le.y : null,
  rightElbowY: typeof re?.y === 'number' ? re.y : null,
  leftWristX: typeof lw?.x === 'number' ? lw.x : null,
  rightWristX: typeof rw?.x === 'number' ? rw.x : null,
  leftWristY: typeof lw?.y === 'number' ? lw.y : null,
  rightWristY: typeof rw?.y === 'number' ? rw.y : null,
  leftShoulderVisible,
  rightShoulderVisible,
  leftElbowVisible,
  rightElbowVisible,
  leftWristVisible,
  rightWristVisible,
  handRaiseOffset: HAND_RAISE_OFFSET
}
  };
}