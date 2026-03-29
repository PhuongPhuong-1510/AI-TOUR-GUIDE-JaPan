import type {
  FramingMode,
  FramingPreset
} from '../types/vtuber.types';

type Props = {
  modelName: string;
  framingValues: Record<FramingMode, FramingPreset>;
  onUpdateFraming: (mode: FramingMode, field: 'zoom' | 'offsetY', value: number) => void;
  panelStyle: React.CSSProperties;
};

export default function FramingControlPanel({
  modelName,
  framingValues,
  onUpdateFraming,
  panelStyle
}: Props) {
  return (
    <div style={panelStyle}>
      <h3 style={{ marginBottom: '12px' }}>🎯 Chỉnh framing live: {modelName}</h3>

      {(['full', 'half', 'close'] as FramingMode[]).map(mode => (
        <div
          key={mode}
          style={{
            marginBottom: 16,
            padding: 12,
            background: '#ffffff10',
            borderRadius: 10,
            border: '1px solid #ffffff18'
          }}
        >
          <div style={{ marginBottom: 10, fontWeight: 700, textTransform: 'uppercase' }}>
            {mode}
          </div>

          <div style={{ marginBottom: 10 }}>
            <label style={{ fontSize: '13px' }}>
              🔍 Zoom: {framingValues[mode].zoom.toFixed(2)}
            </label>
            <input
              type="range"
              min={0.5}
              max={2.5}
              step={0.01}
              value={framingValues[mode].zoom}
              style={{ width: '100%' }}
              onChange={e => onUpdateFraming(mode, 'zoom', parseFloat(e.target.value))}
            />
          </div>

          <div>
            <label style={{ fontSize: '13px' }}>
              ↕️ OffsetY: {framingValues[mode].offsetY.toFixed(0)}
            </label>
            <input
              type="range"
              min={-100}
              max={400}
              step={1}
              value={framingValues[mode].offsetY}
              style={{ width: '100%' }}
              onChange={e => onUpdateFraming(mode, 'offsetY', parseFloat(e.target.value))}
            />
          </div>
        </div>
      ))}
    </div>
  );
}