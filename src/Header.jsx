const LABEL = { cricket: 'CRICKET', cutthroat: 'CUT-THROAT', 501: '501 · SIDO', 301: '301 · SIDO' };

export default function Header({ match, quit }) {
  return (
    <header className="bar">
      <h1>DARTAHOLICS</h1>
      <span className="tag">{match.format === 'chicago' ? (match.pickGame ? 'CHICAGO' : `CHICAGO · ${match.game === 'cricket' ? 'CRICKET' : match.game}`) : LABEL[match.game]}</span>
      <button className="x" onClick={quit} aria-label="End match">✕</button>
    </header>
  );
}
