import type { MutableRefObject } from 'react';
import type { ModelConfig } from '../types/vtuber.types';
import { resetExpression } from './ExpressionController';

type SetMotionPlayingArgs = {
  isMotionPlayingRef: MutableRefObject<boolean>;
  motionReleaseTimerRef: MutableRefObject<number | null>;
  fallbackMs?: number;
  playing: boolean;
};

type ResetAfterMotionArgs = {
  model: any;
  core: any;
  modelConfig: ModelConfig;
  isMotionPlayingRef: MutableRefObject<boolean>;
  motionReleaseTimerRef: MutableRefObject<number | null>;
  motionResetTimerRef: MutableRefObject<number | null>;
  motionFinishCleanupRef: MutableRefObject<(() => void) | null>;
  onAfterReset?: () => void;
  restoreExpression?: () => void;
  preservePose?: boolean;
};

type PlayMotionArgs = {
  model: any;
  core: any;
  modelConfig: ModelConfig;
  group: string;
  index: number;
  isSwitchingModelRef: MutableRefObject<boolean>;
  isMotionPlayingRef: MutableRefObject<boolean>;
  motionReleaseTimerRef: MutableRefObject<number | null>;
  motionResetTimerRef: MutableRefObject<number | null>;
  motionFinishCleanupRef: MutableRefObject<(() => void) | null>;
  onAfterReset?: () => void;
  restoreExpression?: () => void;
};

function getMotionFileName(motionDef: any): string {
  return String(
    motionDef?.File ??
      motionDef?.file ??
      motionDef?.Name ??
      motionDef?.name ??
      ''
  ).toLowerCase();
}

function isLikelyLoopMotion(group: string, motionDef: any): boolean {
  if (motionDef?.Loop === true || motionDef?.loop === true) return true;

  const fileName = getMotionFileName(motionDef);
  const groupName = String(group || '').toLowerCase();

  return (
    fileName.includes('loop') ||
    fileName.includes('wave_loop') ||
    fileName.includes('wave-loop') ||
    groupName.includes('loop')
  );
}

export function setMotionPlaying({
  isMotionPlayingRef,
  motionReleaseTimerRef,
  fallbackMs = 4000,
  playing
}: SetMotionPlayingArgs) {
  isMotionPlayingRef.current = playing;

  if (motionReleaseTimerRef.current !== null) {
    window.clearTimeout(motionReleaseTimerRef.current);
    motionReleaseTimerRef.current = null;
  }

  if (playing) {
    motionReleaseTimerRef.current = window.setTimeout(() => {
      isMotionPlayingRef.current = false;
      motionReleaseTimerRef.current = null;
    }, fallbackMs);
  }
}

export function cleanupMotionListener(
  motionFinishCleanupRef: MutableRefObject<(() => void) | null>
) {
  if (motionFinishCleanupRef.current) {
    try {
      motionFinishCleanupRef.current();
    } catch (error) {
      console.warn('Lỗi cleanupMotionListener:', error);
    } finally {
      motionFinishCleanupRef.current = null;
    }
  }
}

export function getMotionResetDelay(modelConfig: ModelConfig) {
  return modelConfig.motionResetMs ?? 3200;
}

export function resetAfterMotion({
  model,
  core,
  modelConfig,
  isMotionPlayingRef,
  motionReleaseTimerRef,
  motionResetTimerRef,
  motionFinishCleanupRef,
  onAfterReset,
  restoreExpression,
  preservePose = false
}: ResetAfterMotionArgs) {
  setMotionPlaying({
    isMotionPlayingRef,
    motionReleaseTimerRef,
    playing: false
  });

  if (motionResetTimerRef.current !== null) {
    window.clearTimeout(motionResetTimerRef.current);
    motionResetTimerRef.current = null;
  }

  cleanupMotionListener(motionFinishCleanupRef);

  if (!preservePose) {
    resetExpression(model);

    if (core) {
      try {
        core.setParameterValueById('ParamAngleX', 0);
        core.setParameterValueById('ParamAngleY', 0);
        core.setParameterValueById('ParamBodyAngleX', 0);
        core.setParameterValueById('ParamBodyAngleY', 0);

        for (const param of modelConfig.resetParams || []) {
          core.setParameterValueById(param.id, param.value);
        }
      } catch (error) {
        console.warn('Lỗi resetAfterMotion:', error);
      }
    }

    restoreExpression?.();
    onAfterReset?.();
    return;
  }

  console.log('[PLAY_MOTION] preservePose=true, skip neutral reset');
}

export async function playMotion({
  model,
  core,
  modelConfig,
  group,
  index,
  isSwitchingModelRef,
  isMotionPlayingRef,
  motionReleaseTimerRef,
  motionResetTimerRef,
  motionFinishCleanupRef,
  onAfterReset,
  restoreExpression
}: PlayMotionArgs) {
  console.log('[PLAY_MOTION] request', {
    group,
    index,
    hasModel: !!model,
    isSwitching: isSwitchingModelRef.current,
    isMotionPlaying: isMotionPlayingRef.current
  });

  if (!model || isSwitchingModelRef.current) return;

  const internalModel = model.internalModel;
  const motionManager = internalModel?.motionManager as any;
  const motionDef = internalModel?.settings?.motions?.[group]?.[index];
  const isLoopMotion = isLikelyLoopMotion(group, motionDef);

  console.log('[PLAY_MOTION] motionDef', {
    group,
    index,
    motionDefExists: !!motionDef,
    motionDef,
    isLoopMotion
  });

  if (!motionDef) {
    console.error('[PLAY FAIL]', {
      group,
      index,
      available: internalModel?.settings?.motions
    });

    console.warn('Không tìm thấy motion', { group, index });
    return;
  }

  try {
    if (isMotionPlayingRef.current) {
      console.warn('[PLAY_MOTION] interrupt current motion to allow transition', {
        group,
        index,
        isLoopMotion
      });

      if (motionResetTimerRef.current !== null) {
        window.clearTimeout(motionResetTimerRef.current);
        motionResetTimerRef.current = null;
      }

      cleanupMotionListener(motionFinishCleanupRef);
      setMotionPlaying({
        isMotionPlayingRef,
        motionReleaseTimerRef,
        playing: false
      });
    }

    setMotionPlaying({
      isMotionPlayingRef,
      motionReleaseTimerRef,
      playing: true,
      fallbackMs: isLoopMotion ? 15000 : 8000
    });

    if (motionResetTimerRef.current !== null) {
      window.clearTimeout(motionResetTimerRef.current);
      motionResetTimerRef.current = null;
    }

    cleanupMotionListener(motionFinishCleanupRef);

    if (motionManager?.once) {
      const onFinish = () => {
        resetAfterMotion({
          model,
          core,
          modelConfig,
          isMotionPlayingRef,
          motionReleaseTimerRef,
          motionResetTimerRef,
          motionFinishCleanupRef,
          onAfterReset,
          restoreExpression,
          preservePose: isLoopMotion
        });
      };

      motionManager.once('motionFinish', onFinish);

      motionFinishCleanupRef.current = () => {
        try {
          motionManager.off?.('motionFinish', onFinish);
        } catch {}
      };
    }

    if (!isLoopMotion) {
      resetExpression(model);
    }

    if (typeof model.motion === 'function') {
      console.log('[PLAY_MOTION] starting motion', { group, index, isLoopMotion });
      await model.motion(group, index);
    } else if (motionManager?.startMotion) {
      await motionManager.startMotion(group, index, 1);
    } else {
      throw new Error('Không có API để play motion');
    }

    if (!isLoopMotion) {
      const resetDelay = getMotionResetDelay(modelConfig);

      motionResetTimerRef.current = window.setTimeout(() => {
        if (isMotionPlayingRef.current) {
          resetAfterMotion({
            model,
            core,
            modelConfig,
            isMotionPlayingRef,
            motionReleaseTimerRef,
            motionResetTimerRef,
            motionFinishCleanupRef,
            onAfterReset,
            restoreExpression
          });
        }
      }, resetDelay);
    }
  } catch (error) {
    console.error('Lỗi playMotion:', error);

    resetAfterMotion({
      model,
      core,
      modelConfig,
      isMotionPlayingRef,
      motionReleaseTimerRef,
      motionResetTimerRef,
      motionFinishCleanupRef,
      onAfterReset,
      restoreExpression,
      preservePose: isLoopMotion
    });
  }
}
