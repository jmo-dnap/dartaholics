import { useState } from 'react';
import { applyCricketTurn, previewCricket, TARGETS } from './lib/game.js';
import Header from './Header.jsx';
import Scoreboard, { COLORS } from './Scoreboard.jsx';

const SYM = ['', '╱', '✕', 'Ⓧ'];

export default function ScoreCricket({ match, commit, undo, quit }) {
  const [darts, setDarts] = useState([]);
  const now = previewCricket(match, darts);
  const full = darts.length === 3 || now.winner !== null;
  const add = (n, m, label) => !full && setDarts([...darts, { n, m, label }]);
  const split = Math.ceil(now.sides.length / 2);
  const cols = (from, to, i) => (
    <div className="marks">
      {now.sides.slice(from, to).map((s, j) => <span key={j} style={{ color: COLORS[from + j] }}>{SYM[s.marks[i]]}</span>)}
    </div>
  );

  return (
    <>
      <Header match={match} quit={quit} />
      <div className="tv"><Scoreboard match={match} sides={now.sides} /></div>
      <div className="play">
      <div className="middle targets">
        {TARGETS.map((n, i) => {
          const bull = n === 25;
          const label = bull ? 'B' : String(n);
          const dead = now.sides.every((s) => s.marks[i] === 3);
          return (
            <div key={n} className={dead ? 'row dead' : 'row'}>
              {cols(0, split, i)}
              <button className="mod" onClick={() => add(n, 2, `D${label}`)} aria-label={`Double ${label}`}>D</button>
              <button className="num" onClick={() => add(n, 1, label)}>{label}</button>
              {bull ? <span /> : <button className="mod" onClick={() => add(n, 3, `T${label}`)} aria-label={`Triple ${label}`}>T</button>}
              {cols(split, now.sides.length, i)}
            </div>
          );
        })}
      </div>
      <div className="strip"><span>{match.names[match.thrower]} TO THROW</span></div>
      <div className="controls">
        <button className="gold" onClick={() => (darts.length ? setDarts(darts.slice(0, -1)) : undo())}>BACK</button>
        <div className="readout" aria-live="polite"><span>{darts.length ? darts.map((d) => d.label).join('  ') : '–  –  –'}</span></div>
        <button className="darkred" onClick={() => add(0, 0, 'MISS')}>MISS</button>
      </div>
      <div className="pad"><button className="gold wide" onClick={() => commit(applyCricketTurn(match, darts))}>ENTER TURN</button></div>
      </div>
    </>
  );
}
