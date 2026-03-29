export function isVisible(p: any, min = 0.35) {
  if (!p) return false;

  if (typeof p.visibility === 'number') {
    return p.visibility >= min;
  }

  return (
    typeof p.x === 'number' &&
    typeof p.y === 'number' &&
    !Number.isNaN(p.x) &&
    !Number.isNaN(p.y)
  );
}