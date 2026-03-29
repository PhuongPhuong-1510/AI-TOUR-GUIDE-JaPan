export type CallAvatarMode = 'real' | 'vtuber';

export type CallSetup = {
  mode: CallAvatarMode;
  selectedModelPath?: string;
};

export const DEFAULT_CALL_SETUP: CallSetup = {
  mode: 'real'
};