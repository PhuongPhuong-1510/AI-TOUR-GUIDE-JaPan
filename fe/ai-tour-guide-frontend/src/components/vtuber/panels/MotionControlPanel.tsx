type MotionItem = {
  name: string;
  group: string;
  index: number;
};

type Props = {
  modelName: string;
  motions: MotionItem[];
  onPlayMotion: (group: string, index: number) => void;
  btnStyle: React.CSSProperties;
  panelStyle: React.CSSProperties;
  disabled?: boolean;
};

export default function MotionControlPanel({
  modelName,
  motions,
  onPlayMotion,
  btnStyle,
  panelStyle,
  disabled = false
}: Props) {
  return (
    <div style={panelStyle}>
      <h3>🎬 Động tác của {modelName}</h3>

      {motions.length === 0 ? (
        <div style={{ opacity: 0.7, fontSize: '13px' }}>Model này chưa có motion.</div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
          {motions.map(motion => (
            <button
              key={`${motion.group}-${motion.index}`}
              disabled={disabled}
              onClick={() => onPlayMotion(motion.group, motion.index)}
              style={{
                ...btnStyle,
                background: '#ffffff20',
                opacity: disabled ? 0.6 : 1,
                cursor: disabled ? 'not-allowed' : 'pointer'
              }}
            >
              {motion.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}