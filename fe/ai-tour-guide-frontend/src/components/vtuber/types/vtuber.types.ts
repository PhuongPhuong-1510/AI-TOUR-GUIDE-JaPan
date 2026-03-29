export type FramingMode = 'full' | 'half' | 'close';

export type FramingPreset = {
  zoom: number;
  offsetY: number;
};

export type FramingOverrideMap = Partial<
  Record<FramingMode, Partial<FramingPreset>>
>;

export type RuntimeFramingOverrides = Record<string, FramingOverrideMap>;

export type PoseFraming = {
  mode: FramingMode;
  zoom: number;
  offsetY: number;
  hasPose: boolean;
};

export type MotionLabelRule = {
  group: string;
  index: number;
  label: string;
};

export type ResetParamDef = {
  id: string;
  value: number;
};

export type ModelConfig = {
  modelKey: string;
  name: string;
  path: string;
  scaleFix?: number;
  yFix?: number;

  framing: Record<FramingMode, FramingPreset>;

  motionResetMs?: number;
  resetParams?: ResetParamDef[];

  motionLabelRules?: MotionLabelRule[];
};