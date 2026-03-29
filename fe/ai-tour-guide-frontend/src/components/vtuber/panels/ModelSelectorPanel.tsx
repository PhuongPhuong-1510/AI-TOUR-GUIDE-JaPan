import React from 'react';
import type { ModelConfig } from '../types/vtuber.types';

type ModelSelectorPanelProps = {
  models: ModelConfig[];
  selectedModelPath: string;
  onChangeModel: (path: string) => void;
  panelStyle: React.CSSProperties;
};

export default function ModelSelectorPanel({
  models,
  selectedModelPath,
  onChangeModel,
  panelStyle
}: ModelSelectorPanelProps) {
  return (
    <div style={panelStyle}>
      <h3 style={{ marginBottom: '10px' }}>🎭 Chọn nhân vật</h3>

      <select
        value={selectedModelPath}
        style={{
          width: '100%',
          padding: '10px',
          borderRadius: '8px',
          background: '#333',
          color: 'white',
          border: 'none'
        }}
        onChange={e => onChangeModel(e.target.value)}
      >
        {models.map(model => (
          <option key={model.path} value={model.path}>
            {model.name}
          </option>
        ))}
      </select>
    </div>
  );
}