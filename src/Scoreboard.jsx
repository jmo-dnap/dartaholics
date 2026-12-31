import { isCricket, sideOf, sidePlayers, bullsNeeded } from './lib/game.js';
import { profile } from './lib/bot.js';

export const COLORS = ['#2F7CF6', '#FF8A00', '#38C172', '#C77DFF'];

export default function Scoreboard({ match, sides = match.sides }) {
  const cricket = isCricket(match.game);
  const turn = sideOf(match, match.thrower);
  const many = sides.length > 2;
  const bulls = match.legWinner === null ? bullsNeeded(match, sides) : null;
  return (
    <>
    <section className={many ? 'cards many' : 'cards'} style={{ gridTemplateColumns: `repeat(${sides.length}, minmax(0, 1fr))` }}>
      {sides.map((side, i) => {
        const s = match.stats[i];
        const per = (total, turns) => (turns ? (total / turns).toFixed(1) : '0.0');
        const legs = match.legsToWin > 1 ? ` · Legs ${match.legs[i]}` : '';
        const label = cricket ? 'MPR' : 'Avg';
        const game = per((cricket ? s.legMarks : s.legPoints) ?? 0, s.legTurns ?? 0);
        const whole = per(cricket ? s.marks : s.points, (cricket ? s.markTurns : s.pointTurns) ?? s.turns);
        const line = match.legsToWin > 1 ? `Game ${label} ${game} · Match ${whole}${legs}` : `${label} ${game}`;
        return (
          <div key={i} className={i === turn ? 'card on' : 'card'} style={{ borderTopColor: COLORS[i] }}>
            <div className="who">{sidePlayers(match, i).join(' · ')}</div>
            <div className="score">{side.score}</div>
            {bulls && <div className="need">{bulls[i] === null ? 'Can’t win on bulls' : `Needs ${bulls[i]} ${bulls[i] === 1 ? 'bull' : 'bulls'}`}</div>}
            <div className="sub">{line}</div>
          </div>
        );
      })}
    </section>
    {match.talk && <p className="talk" aria-live="polite"><b style={{ color: profile(match.talk.id).color }}>{profile(match.talk.id).name}:</b> “{match.talk.text}”</p>}
    </>
  );
}
