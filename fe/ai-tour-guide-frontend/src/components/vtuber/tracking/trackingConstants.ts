// src/components/vtuber/tracking/trackingConstants.ts
export const TRACKING_INTERVALS = {
  faceDetectMs: 33,
  poseDetectMs: 140,
  faceFreshMs: 260,
  poseFreshMs: 500
} as const;

export const AUTO_BLINK = {
  initialMinMs: 1800,
  initialRandomMs: 2500,
  nextMinMs: 2200,
  nextRandomMs: 3500,
  blinkDurationMs: 140,
  doubleBlinkChance: 0.18,
  secondBlinkGapMinMs: 220,
  secondBlinkGapRandomMs: 120
} as const;

export const LOST_TRACKING = {
  idleBlendDelayMs: 120,
  idleBlendDurationMs: 900
} as const;

// Giảm thông số xuống để nội suy mượt mà hơn, triệt tiêu nhiễu của webcam
export const TRACKING_SMOOTHING = {
  mouthSpeedUp: 0.4,      // Há miệng có thể nhanh một chút
  mouthSpeedDown: 0.2,    // Ngậm miệng từ từ hơn để tự nhiên
  mouthSmileSpeed: 0.15,  // Nụ cười nên lan tỏa từ từ
  eyeSpeed: 0.6,          // Mắt chớp cần nhanh nhưng không được giật (0.6 - 0.8)
  rotSpeed: 0.15,         // Quay đầu cần quán tính lớn để mượt
  eyeBallSpeed: 0.4,      // Liếc mắt nhanh hơn quay đầu
  bodySpeed: 0.1,         // Cơ thể nặng nên chuyển động phải chậm và mượt nhất
  framingZoomSpeed: 0.05,
  framingOffsetSpeed: 0.05
} as const;

export const TRACKING_LIMITS = {
  zoomMin: 0.85,
  zoomMax: 2.5,
  mouthNoiseFreq: 0.013,
  mouthNoiseAmp: 0.008
} as const;