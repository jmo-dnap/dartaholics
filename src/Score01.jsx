import { useEffect, useState } from 'react';
import { apply01Turn, checkout, sideOf } from './lib/game.js';
import Header from './Header.jsx';
import Scoreboard from './Scoreboard.jsx';
import Dartboard from './Dartboard.jsx';

const sum = (e) => e.split('+').reduce((a, x) => a + (Number(x) || 0), 0);
const ROWS = [[26, '1', '2', '3', 45], [40, '4', '5', '6', 60], [41, '7', '8', '9', 81], [43, '+', '0', 'ENTER', 85], [57, 100, 180, 140, 95]];

export default function Score01({ match, commit, undo, quit, board, setBoard }) {
  const [darts, setDarts] = useState([]);
  const [expr, setExpr] = useState('');
  const side = sideOf(match, match.thrower);
  const thrown = darts.reduce((a, d) => a + d.n * d.m, 0);
  const rest = match.sides[side].score - (board ? thrown : 0);
  const last = darts[darts.length - 1];
  const turnOver = darts.length === 3 || rest < 2;
  const out = rest > 1 ? checkout(rest, board ? 3 - darts.length : 3) : null;
  const bustNow = board && (rest < 0 || rest === 1 || (rest === 0 && last?.m !== 2));

  const submit = (total) => { setExpr(''); commit(apply01Turn(match, { total })); };
  const addDart = (d) => !turnOver && setDarts([...darts, d]);
  const press = (k) => {
    if (typeof k === 'number') submit(k);
    else if (k === 'ENTER') expr && submit(sum(expr));
    else if (k === '+') expr && !expr.endsWith('+') && setExpr(`${expr}+`);
    else if (expr.length < 14) setExpr(expr + k);
  };
  const back = () => {
    if (board && darts.length) setDarts(darts.slice(0, -1));
    else if (!board && expr) setExpr(expr.slice(0, -1));
    else undo();
  };
  // A computer keyboard can type the score: digits, +, Enter and Backspace.
  useEffect(() => {
    const onKey = (e) => {
      if (board || match.legWinner !== null || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = /^[0-9+]$/.test(e.key) ? e.key : e.key === 'Enter' && expr ? 'ENTER' : e.key === 'Backspace' && expr ? 'BACK' : null;
      if (!k) return;
      e.preventDefault();
      if (k === 'BACK') back();
      else press(k);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const tone = (k, col) => (col === 0 || col === 4 ? 'quick' : k === 'ENTER' ? 'gold' : k === '+' ? 'blue' : k === 180 ? 'darkred' : typeof k === 'number' ? 'green' : 'digit');
  const shown = board
    ? (darts.length ? `${darts.map((d) => d.label).join('  ')} = ${thrown}` : 'TAP THE BOARD')
    : (expr ? (expr.includes('+') ? `${expr} = ${sum(expr)}` : expr) : 'ENTER SCORE');

  const rounds = [];
  const bySide = match.sides.map((_, i) => match.history.filter((h) => h.side === i).map((h) => h.value));
  for (let r = 0; r < Math.max(...bySide.map((a) => a.length)); r++) rounds.unshift(r);

  return (
    <>
      <Header match={match} quit={quit} />
      <div className="tv">
        <Scoreboard match={match} />
        {!board && (
          <div className="middle">
            <ol className="history">
              {rounds.map((r) => (
                <li key={r}><span className="round">{r + 1}</span>{bySide.map((a, i) => <span key={i}>{a[r] ?? ''}</span>)}</li>
              ))}
            </ol>
          </div>
        )}
      </div>
      <div className="play">
      {board && <div className="middle"><Dartboard onHit={addDart} /></div>}
      <div className="strip">
        <span>{match.names[match.thrower]} TO THROW</span>
        <button onClick={() => { setBoard(!board); setDarts([]); setExpr(''); }}>{board ? 'Use keypad' : 'Use dartboard'}</button>
      </div>
      <div className="controls">
        <button className="gold" onClick={back}>BACK</button>
        <div className="readout" aria-live="polite"><span>{shown}</span><small>{bustNow ? 'BUST' : match.message || (out ? `OUT: ${out}` : '')}</small></div>
        <button className="darkred" onClick={() => (board ? addDart({ n: 0, m: 0, label: 'MISS' }) : submit(0))}>MISS</button>
      </div>
      {board ? (
        <div className="pad"><button className="gold wide" onClick={() => commit(apply01Turn(match, { darts }))} disabled={!darts.length}>ENTER TURN</button></div>
      ) : (
        <div className="keys">
          {ROWS.flatMap((row, r) => row.map((k, col) => <button key={`${r}-${col}`} className={tone(k, col)} onClick={() => press(k)}>{k}</button>))}
        </div>
      )}
      </div>
    </>
  );
}
