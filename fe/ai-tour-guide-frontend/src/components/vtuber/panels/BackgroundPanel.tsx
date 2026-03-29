type Props = {
  bgImage: string | null;
  onClearBackground: () => void;
  btnStyle: React.CSSProperties;
  panelStyle: React.CSSProperties;
};

export default function BackgroundPanel({
  bgImage,
  onClearBackground,
  btnStyle,
  panelStyle
}: Props) {
  return (

    
    <div style={panelStyle}>
        
      <h3 style={{ marginBottom: '12px' }}>🖼️ Phông nền (Background)</h3>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        <button
          style={{ ...btnStyle, background: bgImage === null ? '#FF9EAA' : '#ffffff20' }}
          onClick={onClearBackground}
        >
          ⬛ Trong suốt
        </button>
      </div>
    </div>
  );
}