import { useEffect, useState } from 'react';
import { botTurn } from './lib/bot.js';
import { applyCricketTurn, apply01Turn, previewCricket, isCricket, sideOf, TARGETS } from './lib/game.js';
import Header from './Header.jsx';
import Scoreboard, { COLORS } from './Scoreboard.jsx';
import Dartboard from './Dartboard.jsx';

const SYM = ['·', '╱', '✕', 'Ⓧ'];

export default function BotTurn({ match, commit, undo, quit }) {
  const [darts] = useState(() => botTurn(match));
  const [shown, setShown] = useState(0);
  const cricket = isCricket(match.game);
  const seen = darts.slice(0, shown);
  const done = shown === darts.length;

  useEffect(() => {
    const wait = match.fast ? (done ? 900 : 120) : done ? 1500 : 800;
    const timer = setTimeout(() => {
      if (!done) setShown(shown + 1);
      else commit(cricket ? applyCricketTurn(match, darts) : apply01Turn(match, { darts }));
    }, wait);
    return () => clearTimeout(timer);
  }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps

  const side = sideOf(match, match.thrower);
  const thrown = seen.reduce((a, d) => a + d.n * d.m, 0);
  const left = match.sides[side].score - thrown;
  const bust = !cricket && (left < 0 || left === 1 || (left === 0 && seen.at(-1)?.m !== 2));
  const sides = cricket
    ? previewCricket(match, seen).sides
    : match.sides.map((s, i) => (i === side && !bust ? { ...s, score: left } : s));

  return (
    <>
      <Header match={match} quit={quit} />
      <div className="tv"><Scoreboard match={match} sides={sides} /></div>
      <div className="play">
      <div className="middle"><Dartboard marks={seen} /></div>
      {cricket && (
        <table className="marktable">
          <thead><tr>{TARGETS.map((n) => <th key={n}>{n === 25 ? 'B' : n}</th>)}</tr></thead>
          <tbody>{sides.map((s, i) => <tr key={i} style={{ color: COLORS[i] }}>{s.marks.map((m, k) => <td key={k}>{SYM[m]}</td>)}</tr>)}</tbody>
        </table>
      )}
      <div className="strip"><span>{match.names[match.thrower]} IS THROWING</span></div>
      <div className="controls">
        <button className="gold" onClick={undo}>BACK</button>
        <div className="readout" aria-live="polite">
          <span>{seen.length ? seen.map((d) => d.label).join('  ') : '–  –  –'}</span>
          {bust && <small>BUST</small>}
        </div>
        <span />
      </div>
      </div>
    </>
  );
}
