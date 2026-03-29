import { FramingMode, FramingPreset, ModelConfig } from '../types/vtuber.types';

export const DEFAULT_FRAMING: Record<FramingMode, FramingPreset> = {
  full: { zoom: 0.88, offsetY: 0 },
  half: { zoom: 1.35, offsetY: 150 },
  close: { zoom: 1.78, offsetY: 250 }
};

export const MODEL_REGISTRY: ModelConfig[] = [
  {
  modelKey: 'asuka',
  name: 'Asuka',
  path: '/assets/vtuber/ASUKA/Asuka.model3.json',
  scaleFix: 1,
  yFix: 0,
  motionResetMs: 2850,
  resetParams: [
    { id: 'Param54', value: 0 },
    { id: 'Param55', value: 0 }
  ],
  framing: {
    full: { zoom: 0.9, offsetY: 0 },
    half: { zoom: 1.68, offsetY: 268 },
    close: { zoom: 1.72, offsetY: 240 }
  }
},
  {
  modelKey: 'march7th',
  name: 'March 7th',
  path: '/assets/vtuber/March_7th/march_7th.model3.json',
  scaleFix: 1,
  yFix: 0,
  motionResetMs: 3200,
  motionLabelRules: [
    { group: 'Action', index: 0, label: '🙈 Che mắt' },
    { group: 'Action', index: 1, label: '📸 Chụp ảnh' }
  ],
  framing: {
    full: { zoom: 0.9, offsetY: 0 },
    half: { zoom: 1.57, offsetY: 247 },
    close: { zoom: 1.92, offsetY: 285 }
  }
},
  {
    modelKey: 'huohuo',
    name: 'Huohuo (Honkai)',
    path: '/assets/vtuber/huohuo/huohuo.model3.json',
    scaleFix: 1,
    yFix: 0,
    motionResetMs: 3200,
    framing: {
      full: { zoom: 0.9, offsetY: 0 },
      half: { zoom: 1.68, offsetY: 200 },
      close: { zoom: 1.78, offsetY: 255 }
    }
  },
  {
  modelKey: 'ice',
  name: 'Ice',
  path: '/assets/vtuber/IceGIrl Live2D/IceGirl.model3.json',
  scaleFix: 1.8,
  yFix: 100,
  motionResetMs: 6900,
  resetParams: [
    { id: 'Param59', value: 0 },
    { id: 'Param58', value: -1 }
  ],
  framing: {
    full: { zoom: 0.86, offsetY: 0 },
    half: { zoom: 1.22, offsetY: 194 },
    close: { zoom: 1.62, offsetY: 220 }
  }
},
  {
    modelKey: 'cute',
    name: 'cute',
    path: '/assets/vtuber/cute/165 204.model3.json',
    scaleFix: 1.8,
    yFix: 100,
    motionResetMs: 3200,
    framing: {
      full: { zoom: 0.86, offsetY: 0 },
      half: { zoom: 1.22, offsetY: 194 },
      close: { zoom: 1.62, offsetY: 220 }
    }
  },
  {
    modelKey: 'aniya',
    name: 'ANIYA',
    path: '/assets/vtuber/ANIYA/ANIYA.model3.json',
    scaleFix: 1.8,
    yFix: 100,
    motionResetMs: 3200,
    framing: {
      full: { zoom: 0.86, offsetY: 0 },
      half: { zoom: 1.22, offsetY: 194 },
      close: { zoom: 1.62, offsetY: 220 }
    }
  }
];