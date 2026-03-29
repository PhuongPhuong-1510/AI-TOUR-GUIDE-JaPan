type ExpressionItem = {
  name: string;
  index: number | null;
};

type Props = {
  modelName: string;
  expressions: ExpressionItem[];
  currentExpr: string;
  onApplyExpression: (index: number | null, name: string) => void;
  btnStyle: React.CSSProperties;
  panelStyle: React.CSSProperties;
  disabled?: boolean;
};

export default function ExpressionControlPanel({
  modelName,
  expressions,
  currentExpr,
  onApplyExpression,
  btnStyle,
  panelStyle,
  disabled = false
}: Props) {
  return (
    <div style={panelStyle}>
      <h3>😊 Biểu cảm của {modelName}</h3>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
        {expressions.map(expr => (
          <button
            key={`${expr.name}-${expr.index ?? 'reset'}`}
            disabled={disabled}
            onClick={() => onApplyExpression(expr.index, expr.name)}
            style={{
              ...btnStyle,
              background: currentExpr === expr.name ? '#FF9EAA' : '#ffffff20',
              opacity: disabled ? 0.6 : 1,
              cursor: disabled ? 'not-allowed' : 'pointer'
            }}
          >
            {expr.name}
          </button>
        ))}
      </div>
    </div>
  );
}