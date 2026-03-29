import type {
  ModelConfig,
  PoseFraming,
  FramingOverrideMap
} from '../types/vtuber.types';
import { clamp, lerp } from '../utils/math';
import {
  computeFramingFromFace,
  computeFramingFromPose,
  getModelFramingPreset
} from '../runtime/FramingController';
import {
  AUTO_BLINK,
  LOST_TRACKING,
  TRACKING_INTERVALS
} from './trackingConstants';
import { extractFaceSignals } from './faceSignals';
import { extractPoseSignals } from './poseSignals';

export type TrackingTargetParams = {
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

export type IdleMotionState = {
  seedA: number;
  seedB: number;
};

export type AutoBlinkState = {
  nextBlinkAt: number;
  isBlinking: boolean;
  blinkStartAt: number;
  blinkDuration: number;
  blinkValue: number;
  hasDoubleBlink: boolean;
  secondBlinkAt: number;
};

export function getIdleMotion(now: number, idleMotionState: IdleMotionState) {
  const t = now * 0.001;
  const a = idleMotionState.seedA;
  const b = idleMotionState.seedB;

  return {
    headX: Math.sin(t * 0.8 + a) * 1.4,
    headY: Math.sin(t * 1.15 + b) * 1.1,
    breathY: Math.sin(t * 1.7 + a * 0.6) * 5,
    bodyX: Math.sin(t * 0.55 + b * 0.7) * 2,
    bodyY: Math.sin(t * 0.75 + a * 0.3) * 1.5,
    eyeX: Math.sin(t * 0.62 + a) * 0.08,
    eyeY: Math.sin(t * 0.9 + b) * 0.05
  };
}

export function updateAutoBlink(now: number, blink: AutoBlinkState) {
  if (!blink.isBlinking && now >= blink.nextBlinkAt) {
    blink.isBlinking = true;
    blink.blinkStartAt = now;
    blink.blinkDuration =
      AUTO_BLINK.blinkDurationMs - 30 + Math.random() * 90;
    blink.hasDoubleBlink = Math.random() < AUTO_BLINK.doubleBlinkChance;
    blink.secondBlinkAt =
      now +
      AUTO_BLINK.secondBlinkGapMinMs +
      Math.random() * AUTO_BLINK.secondBlinkGapRandomMs;
  }

  if (blink.isBlinking) {
    const elapsed = now - blink.blinkStartAt;
    const progress = clamp(elapsed / blink.blinkDuration, 0, 1);

    if (progress < 0.5) {
      blink.blinkValue = 1 - progress / 0.5;
    } else {
      blink.blinkValue = (progress - 0.5) / 0.5;
    }

    if (progress >= 1) {
      blink.isBlinking = false;
      blink.blinkValue = 1;
      blink.nextBlinkAt =
        now +
        AUTO_BLINK.nextMinMs +
        Math.random() * AUTO_BLINK.nextRandomMs;
    }
  } else if (blink.hasDoubleBlink && now >= blink.secondBlinkAt) {
    blink.hasDoubleBlink = false;
    blink.isBlinking = true;
    blink.blinkStartAt = now;
    blink.blinkDuration = 85 + Math.random() * 55;
  } else {
    blink.blinkValue = 1;
  }

  return blink.blinkValue;
}

export function applyFaceTrackingToTargets(args: {
  faceResults: any;
  now: number;
  idle: ReturnType<typeof getIdleMotion>;
  autoBlinkOpen: number;
  currentTarget: TrackingTargetParams;
  lostTrackingState: { isLost: boolean; lostAt: number };
  activeModel: ModelConfig;
  poseFraming: PoseFraming;
  lastPoseSuccessAt: number;
  framingOverrides?: FramingOverrideMap;
}) {
  const {
    faceResults,
    now,
    idle,
    autoBlinkOpen,
    currentTarget,
    lostTrackingState,
    activeModel,
    poseFraming,
    lastPoseSuccessAt,
    framingOverrides
  } = args;

  const faceSignals = extractFaceSignals(faceResults);

  // 1. [KHUẾCH ĐẠI MIỆNG] Nhân 2.5 để mồm há to rõ ràng, nhân 1.5 cho nụ cười
  const mouthOpen = clamp(faceSignals.mouthOpen * 2.5, 0, 1);
  const mouthSmile = clamp(faceSignals.smileScore * 1.5, 0, 1);
  const jaw = mouthOpen;

  const trackedBlinkL = clamp(faceSignals.eyeOpenLeft, 0, 1);
  const trackedBlinkR = clamp(faceSignals.eyeOpenRight, 0, 1);

  const mixedBlinkL = lostTrackingState.isLost
    ? clamp(lerp(trackedBlinkL, autoBlinkOpen, 0.12), 0, 1)
    : trackedBlinkL;

  const mixedBlinkR = lostTrackingState.isLost
    ? clamp(lerp(trackedBlinkR, autoBlinkOpen, 0.12), 0, 1)
    : trackedBlinkR;

  // 2. [KHUẾCH ĐẠI GÓC QUAY] Nhân 1.5 để nhích đầu nhẹ là model quay mặt nhiều hơn
  const finalRotX = clamp(faceSignals.headPitch * 1.5, -30, 30);
  const finalRotY = clamp(faceSignals.headYaw * 1.5, -30, 30);

  // 3. [KHUẾCH ĐẠI MẮT LIẾC] Chia 15 (thay vì 24) để mắt liếc mạnh hơn theo góc quay
  const finalEyeX = clamp(finalRotY / 15, -1, 1);
  const finalEyeY = clamp(finalRotX / 15, -1, 1);

  const nextTarget: TrackingTargetParams = {
    ...currentTarget,
    jaw,
    mouthOpen,
    mouthSmile,
    blinkL: mixedBlinkL,
    blinkR: mixedBlinkR,
    // Ép idle nhỏ lại (0.1) để không làm nhiễu chuyển động thật
    rotX: finalRotX + idle.headY * 0.3,
    rotY: finalRotY + idle.headX * 0.3,
    eyeX: finalEyeX * 0.9 + idle.eyeX * 0.1,
    eyeY: finalEyeY * 0.9 + idle.eyeY * 0.1,
    // 4. [KHUẾCH ĐẠI BODY] Tăng tỉ lệ body di chuyển theo đầu (0.35 thay vì 0.22)
    bodyX: finalRotY * 0.35 + idle.bodyX * 0.1,
    bodyY: finalRotX * 0.3 + idle.bodyY * 0.1
  };

  const poseIsFresh = now - lastPoseSuccessAt < TRACKING_INTERVALS.poseFreshMs;
  const hasUsablePose = poseFraming.hasPose && poseIsFresh;

  if (!hasUsablePose) {
    const faceFallbackFraming = computeFramingFromFace(
      activeModel,
      faceResults,
      poseFraming.mode || 'half',
      framingOverrides
    );

    return {
      nextTarget: {
        ...nextTarget,
        zoom: faceFallbackFraming.zoom,
        offsetY: faceFallbackFraming.offsetY
      },
      nextFraming: {
        ...faceFallbackFraming,
        hasPose: false
      }
    };
  }

  return {
    nextTarget,
    nextFraming: poseFraming
  };
}

export function resolvePoseFraming(args: {
  activeModel: ModelConfig;
  poseResults: any;
  faceResults: any;
  currentPoseFraming: PoseFraming;
  now: number;
  lastPoseSuccessAt: number;
  currentTarget: TrackingTargetParams;
  framingOverrides?: FramingOverrideMap;
}) {
  const {
    activeModel,
    poseResults,
    faceResults,
    currentPoseFraming,
    now,
    lastPoseSuccessAt,
    currentTarget,
    framingOverrides
  } = args;

  const poseSignals = extractPoseSignals(poseResults);

  let framing: PoseFraming;

  if (poseSignals.hasPose) {
    framing = computeFramingFromPose(
      activeModel,
      poseResults,
      currentPoseFraming.mode || 'half',
      framingOverrides
    );

    if (framing.hasPose) {
      return {
        framing,
        lastPoseSuccessAt: now,
        nextTarget: {
          ...currentTarget,
          zoom: framing.zoom,
          offsetY: framing.offsetY
        }
      };
    }

    const fallbackFaceFraming = faceResults
      ? computeFramingFromFace(
          activeModel,
          faceResults,
          currentPoseFraming.mode || 'half',
          framingOverrides
        )
      : currentPoseFraming;

    framing = {
      ...fallbackFaceFraming,
      hasPose: false
    };

    return {
      framing,
      lastPoseSuccessAt,
      nextTarget: {
        ...currentTarget,
        zoom: framing.zoom,
        offsetY: framing.offsetY
      }
    };
  }

  const poseIsFresh = now - lastPoseSuccessAt < TRACKING_INTERVALS.poseFreshMs;

  if (poseIsFresh && currentPoseFraming.hasPose) {
    framing = currentPoseFraming;

    return {
      framing,
      lastPoseSuccessAt,
      nextTarget: {
        ...currentTarget,
        zoom: framing.zoom,
        offsetY: framing.offsetY
      }
    };
  }

  const fallbackFaceFraming = faceResults
    ? computeFramingFromFace(
        activeModel,
        faceResults,
        currentPoseFraming.mode || 'half',
        framingOverrides
      )
    : {
        mode: 'full' as const,
        zoom: getModelFramingPreset(activeModel, 'full', framingOverrides).zoom,
        offsetY: getModelFramingPreset(activeModel, 'full', framingOverrides).offsetY,
        hasPose: false
      };

  framing = {
    ...fallbackFaceFraming,
    hasPose: false
  };

  return {
    framing,
    lastPoseSuccessAt,
    nextTarget: {
      ...currentTarget,
      zoom: framing.zoom,
      offsetY: framing.offsetY
    }
  };
}

export function applyLostTrackingIdle(args: {
  now: number;
  idle: ReturnType<typeof getIdleMotion>;
  autoBlinkOpen: number;
  currentTarget: TrackingTargetParams;
  activeModel: ModelConfig;
  lostTrackingState: { isLost: boolean; lostAt: number };
  framingOverrides?: FramingOverrideMap;
}) {
  const {
    now,
    idle,
    autoBlinkOpen,
    currentTarget,
    activeModel,
    lostTrackingState,
    framingOverrides
  } = args;

  if (!lostTrackingState.isLost) {
    lostTrackingState.isLost = true;
    lostTrackingState.lostAt = now;
  }

  const lostDuration = now - lostTrackingState.lostAt;
  const idleBlend = clamp(
    (lostDuration - LOST_TRACKING.idleBlendDelayMs) /
      LOST_TRACKING.idleBlendDurationMs,
    0,
    1
  );

  const preset = getModelFramingPreset(activeModel, 'half', framingOverrides);

  return {
    ...currentTarget,
    jaw: lerp(currentTarget.jaw, 0.02, idleBlend),
    mouthOpen: lerp(currentTarget.mouthOpen, 0.02, idleBlend),
    mouthSmile: lerp(currentTarget.mouthSmile, 0.08, idleBlend),
    blinkL: lerp(currentTarget.blinkL, autoBlinkOpen, idleBlend),
    blinkR: lerp(currentTarget.blinkR, autoBlinkOpen, idleBlend),
    rotX: lerp(currentTarget.rotX, idle.headY, idleBlend),
    rotY: lerp(currentTarget.rotY, idle.headX, idleBlend),
    eyeX: lerp(currentTarget.eyeX, idle.eyeX, idleBlend),
    eyeY: lerp(currentTarget.eyeY, idle.eyeY, idleBlend),
    bodyX: lerp(currentTarget.bodyX, idle.bodyX, idleBlend),
    bodyY: lerp(currentTarget.bodyY, idle.bodyY, idleBlend),
    zoom: lerp(currentTarget.zoom, preset.zoom, idleBlend * 0.35),
    offsetY: lerp(currentTarget.offsetY, preset.offsetY + idle.breathY, idleBlend * 0.18)
  };
}

export function resolveTrackingFrame(args: {
  now: number;
  faceResults: any;
  poseResults: any;
  idle: ReturnType<typeof getIdleMotion>;
  autoBlinkOpen: number;
  currentTarget: TrackingTargetParams;
  currentPoseFraming: PoseFraming;
  activeModel: ModelConfig;
  lostTrackingState: { isLost: boolean; lostAt: number };
  lastFaceSuccessAt: number;
  lastPoseSuccessAt: number;
  framingOverrides?: FramingOverrideMap;
}) {
  const {
    now,
    faceResults,
    poseResults,
    idle,
    autoBlinkOpen,
    currentTarget,
    currentPoseFraming,
    activeModel,
    lostTrackingState,
    lastFaceSuccessAt,
    lastPoseSuccessAt,
    framingOverrides
  } = args;

  const faceSignals = extractFaceSignals(faceResults);
  const poseSignals = extractPoseSignals(poseResults);

  let nextTarget = currentTarget;
  let nextFraming = currentPoseFraming;
  let nextLastPoseSuccessAt = lastPoseSuccessAt;

  if (faceSignals.hasFace) {
    const faceTrackingResult = applyFaceTrackingToTargets({
      faceResults,
      now,
      idle,
      autoBlinkOpen,
      currentTarget: nextTarget,
      lostTrackingState,
      activeModel,
      poseFraming: nextFraming,
      lastPoseSuccessAt: nextLastPoseSuccessAt,
      framingOverrides
    });

    nextTarget = faceTrackingResult.nextTarget;
    nextFraming = faceTrackingResult.nextFraming;
  }

  if (poseSignals.hasPose) {
    const poseResolveResult = resolvePoseFraming({
      activeModel,
      poseResults,
      faceResults,
      currentPoseFraming: nextFraming,
      now,
      lastPoseSuccessAt: nextLastPoseSuccessAt,
      currentTarget: nextTarget,
      framingOverrides
    });

    nextFraming = poseResolveResult.framing;
    nextLastPoseSuccessAt = poseResolveResult.lastPoseSuccessAt;
    nextTarget = poseResolveResult.nextTarget;
  }

  const faceIsFresh =
    now - lastFaceSuccessAt < TRACKING_INTERVALS.faceFreshMs;

  if (!faceIsFresh) {
    nextTarget = applyLostTrackingIdle({
      now,
      idle,
      autoBlinkOpen,
      currentTarget: nextTarget,
      activeModel,
      lostTrackingState,
      framingOverrides
    });
  }

  return {
    nextTarget,
    nextFraming,
    nextLastPoseSuccessAt,
    faceSignals,
    poseSignals
  };
}