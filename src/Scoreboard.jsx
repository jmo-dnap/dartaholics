import { isCricket, sideOf, sidePlayers } from './lib/game.js';

export const COLORS = ['#2F7CF6', '#FF8A00', '#38C172', '#C77DFF'];

export default function Scoreboard({ match, sides = match.sides }) {
  const cricket = isCricket(match.game);
  const turn = sideOf(match, match.thrower);
  const many = sides.length > 2;
  return (
    <section className={many ? 'cards many' : 'cards'} style={{ gridTemplateColumns: `repeat(${sides.length}, minmax(0, 1fr))` }}>
      {sides.map((side, i) => {
        const s = match.stats[i];
        const rate = s.turns ? ((cricket ? s.marks : s.points) / s.turns).toFixed(1) : '0.0';
        return (
          <div key={i} className={i === turn ? 'card on' : 'card'} style={{ borderTopColor: COLORS[i] }}>
            <div className="who">{sidePlayers(match, i).join(' · ')}</div>
            <div className="score">{side.score}</div>
            <div className="sub">{cricket ? `MPR ${rate}` : `Avg ${rate}`}{match.legsToWin > 1 ? ` · Legs ${match.legs[i]}` : ''}</div>
          </div>
        );
      })}
    </section>
  );
}
