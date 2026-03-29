// src/components/vtuber/tracking/faceSignals.ts
import { clamp, applyDeadzone } from '../utils/math';
import { FACE_SIGNAL_THRESHOLDS } from './thresholds';

export type FaceSignals = {
  hasFace: boolean;
  mouthOpen: number;
  eyeOpenLeft: number;
  eyeOpenRight: number;
  blink: number;
  headYaw: number;
  headPitch: number;
  smileScore: number;
};

function getBlendshapeScore(
  categories: any[] | undefined,
  name: string
): number {
  if (!categories) return 0;
  const found = categories.find(item => item.categoryName === name);
  return typeof found?.score === 'number' ? found.score : 0;
}

function safePoint(list: any[], index: number) {
  const p = list?.[index];
  if (!p) return null;
  if (typeof p.x !== 'number' || typeof p.y !== 'number') return null;
  return p;
}

export function extractFaceSignals(faceResults: any): FaceSignals {
  const landmarks = faceResults?.faceLandmarks?.[0];
  const hasFace = !!(landmarks && landmarks.length > 0);

  if (!hasFace) {
    return {
      hasFace: false,
      mouthOpen: 0,
      eyeOpenLeft: 1,
      eyeOpenRight: 1,
      blink: 0,
      headYaw: 0,
      headPitch: 0,
      smileScore: 0
    };
  }

  const blendshapeCategories =
    faceResults?.faceBlendshapes?.[0]?.categories || [];

  const jawOpen = getBlendshapeScore(blendshapeCategories, 'jawOpen');
  const mouthSmileLeft = getBlendshapeScore(blendshapeCategories, 'mouthSmileLeft');
  const mouthSmileRight = getBlendshapeScore(blendshapeCategories, 'mouthSmileRight');
  const eyeBlinkLeft = getBlendshapeScore(blendshapeCategories, 'eyeBlinkLeft');
  const eyeBlinkRight = getBlendshapeScore(blendshapeCategories, 'eyeBlinkRight');

  const mouthOpen = clamp(jawOpen, 0, 1);
  const eyeOpenLeft = clamp(1 - eyeBlinkLeft, 0, 1);
  const eyeOpenRight = clamp(1 - eyeBlinkRight, 0, 1);
  const blink = clamp(1 - (eyeOpenLeft + eyeOpenRight) * 0.5, 0, 1);
  const smileScore = clamp((mouthSmileLeft + mouthSmileRight) * 0.5, 0, 1);

  // MediaPipe FaceMesh indices
  const nose = safePoint(landmarks, 1);
  const leftCheek = safePoint(landmarks, 234);
  const rightCheek = safePoint(landmarks, 454);
  const forehead = safePoint(landmarks, 10);
  const chin = safePoint(landmarks, 152);

  let headYaw = 0;
  let headPitch = 0;

  if (nose && leftCheek && rightCheek) {
    const faceCenterX = (leftCheek.x + rightCheek.x) * 0.5;
    const faceWidth = Math.max(Math.abs(rightCheek.x - leftCheek.x), 0.001);

    // yaw: mũi lệch khỏi tâm mặt bao nhiêu
    const yawNorm = (nose.x - faceCenterX) / faceWidth;
    headYaw = clamp(yawNorm * 220, -30, 30);
  }

  if (nose && forehead && chin) {
    const faceCenterY = (forehead.y + chin.y) * 0.5;
    const faceHeight = Math.max(Math.abs(chin.y - forehead.y), 0.001);

    // pitch: mũi lệch khỏi tâm theo trục dọc
    const pitchNorm = (nose.y - faceCenterY) / faceHeight;

    // đảo dấu để ngẩng đầu = dương, cúi đầu = âm hoặc ngược lại tùy model
    headPitch = clamp(-pitchNorm * 260, -30, 30);
  }

  headYaw = applyDeadzone(headYaw, FACE_SIGNAL_THRESHOLDS.headYawDeadzone);
  headPitch = applyDeadzone(headPitch, FACE_SIGNAL_THRESHOLDS.headPitchDeadzone);

  return {
    hasFace: true,
    mouthOpen,
    eyeOpenLeft,
    eyeOpenRight,
    blink,
    headYaw,
    headPitch,
    smileScore
  };
}
