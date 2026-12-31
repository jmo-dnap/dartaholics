const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const RINGS = [[22, 95, 1, 'S'], [95, 112, 3, 'T'], [112, 148, 1, 'S'], [148, 166, 2, 'D']];
const pt = (r, a) => {
  const x = ((a - 90) * Math.PI) / 180;
  return `${(r * Math.cos(x)).toFixed(2)} ${(r * Math.sin(x)).toFixed(2)}`;
};

// Real millimetres to drawn radius: the rings are drawn wider than life so they can be tapped.
const MM = [[0, 0], [6.35, 10], [15.9, 22], [99, 95], [107, 112], [162, 148], [170, 166], [260, 196]];
const drawn = ({ x, y }) => {
  const r = Math.hypot(x, y);
  const k = MM.findIndex(([mm]) => mm >= r);
  if (r === 0) return [0, 0];
  const [a0, d0] = MM[k < 0 ? MM.length - 2 : k - 1];
  const [a1, d1] = MM[k < 0 ? MM.length - 1 : k];
  const d = Math.min(196, d0 + ((r - a0) / (a1 - a0)) * (d1 - d0));
  return [(x * d) / r, (y * d) / r];
};

export default function Dartboard({ onHit = () => {}, marks = [] }) {
  return (
    <svg className="board" viewBox="-200 -200 400 400" role="group" aria-label="Dartboard. Tap where each dart landed">
      <circle r="198" fill="#05080F" />
      {ORDER.map((n, i) => RINGS.map(([r0, r1, m, p]) => (
        <path key={`${p}${n}${r0}`} aria-label={`${p}${n}`} onClick={() => onHit({ n, m, label: `${p}${n}` })}
          d={`M${pt(r0, i * 18 - 9)}L${pt(r1, i * 18 - 9)}A${r1} ${r1} 0 0 1 ${pt(r1, i * 18 + 9)}L${pt(r0, i * 18 + 9)}A${r0} ${r0} 0 0 0 ${pt(r0, i * 18 - 9)}Z`}
          fill={m === 1 ? (i % 2 ? '#E9E4D4' : '#151A26') : i % 2 ? '#0E7A45' : '#C8102E'} stroke="#8A93A8" strokeWidth="0.8" />
      )))}
      {ORDER.map((n, i) => {
        const [x, y] = pt(182, i * 18).split(' ');
        return <text key={n} x={x} y={Number(y) + 8} fill="#fff" fontSize="23" fontWeight="800" textAnchor="middle">{n}</text>;
      })}
      <circle r="22" fill="#0E7A45" aria-label="Outer bull" onClick={() => onHit({ n: 25, m: 1, label: '25' })} />
      <circle r="10" fill="#C8102E" aria-label="Bull" onClick={() => onHit({ n: 25, m: 2, label: 'BULL' })} />
      {marks.map((dart, i) => {
        const [x, y] = drawn(dart);
        return <circle key={i} cx={x} cy={y} r="8" fill="#FFD200" stroke="#05080F" strokeWidth="3" />;
      })}
    </svg>
  );
}
