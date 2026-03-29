import type { ModelConfig } from '../types/vtuber.types';

export function applyExpression(model: any, index: number | null, modelConfig?: ModelConfig) {
  if (!model) {
    console.warn('Chưa có model');
    return;
  }

  try {
    if (index === null) {
      resetExpression(model, modelConfig);
      return;
    }

    if (typeof model.expression === 'function') {
      model.expression(index);
    } else {
      console.warn('model.expression không tồn tại');
    }
  } catch (error) {
    console.warn('Lỗi applyExpression:', error);
  }
}

export function resetExpression(model: any, modelConfig?: ModelConfig) {
  if (!model) return;

  try {
    const internalModel = model.internalModel;

    // 1. Dừng Expression đang chạy của thư viện
    if (internalModel?.motionManager?.expressionManager) {
      // Truyền index -1 để ép Live2D không tìm thấy expression và "nhả" trọng số cũ ra
      internalModel.motionManager.expressionManager.setExpression(-1);
    }

    // 2. Khôi phục các thông số cứng (ví dụ Param54, Param55 của Asuka/Ice)
    const core = internalModel?.coreModel;
    if (core && modelConfig?.resetParams) {
      for (const param of modelConfig.resetParams) {
        core.setParameterValueById(param.id, param.value);
      }
    }
  } catch (error) {
    console.warn('Lỗi resetExpression:', error);
  }
}