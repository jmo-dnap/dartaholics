import { useState } from 'react';
import { sideOf } from './lib/game.js';
import { bullDistance, profile } from './lib/bot.js';
import { COLORS } from './Scoreboard.jsx';
import Header from './Header.jsx';

export default function BullUp({ match, choose, quit }) {
  const [closest, setClosest] = useState(null);
  const tap = (i) => (match.pickGame ? setClosest(i) : choose(i));
  // The computer throws its bull dart here; you throw yours at the real board and compare.
  const [throws] = useState(() => match.names.map((_, i) => (match.bots?.[i] ? bullDistance(match.bots[i]) : null)));
  const picker = closest === null ? null : match.bots?.[closest];
  const botChoice = picker && profile(picker.id).pick;
  return (
    <>
      <Header match={match} quit={quit} />
      <div className="bullup">
        {match.talk && <p className="talk"><b style={{ color: profile(match.talk.id).color }}>{profile(match.talk.id).name}:</b> “{match.talk.text}”</p>}
        {closest === null ? (
          <>
            <h2>BULL UP</h2>
            <p>{match.pickGame ? 'One leg each. Throw at the bull; whoever is closest picks the last game and goes first.' : 'Each player throws one dart at the bull. Tap whoever was closest, and they go first.'}</p>
            {match.names.map((name, i) => (
              <button key={i} className="pick" style={{ borderLeftColor: COLORS[sideOf(match, i)] }} onClick={() => tap(i)}>
                {name}
                {throws[i] !== null && <small>threw {throws[i] < 0.25 ? 'a bull!' : `${throws[i].toFixed(1)} in. from center`}</small>}
              </button>
            ))}
            {!match.pickGame && <button className="ghost skip" onClick={() => choose(null)}>Skip bull up</button>}
          </>
        ) : (
          <>
            <h2>PICK THE GAME</h2>
            <p>{match.names[closest]} {picker ? 'won the bull and takes' : 'chooses the deciding leg.'} {picker ? `${botChoice === 'cricket' ? 'cricket' : '501'}.` : ''}</p>
            {[['cricket', 'Cricket'], ['501', '501']].filter(([id]) => !picker || id === botChoice).map(([id, label]) => (
              <button key={id} className="pick" style={{ borderLeftColor: COLORS[sideOf(match, closest)] }} onClick={() => choose(closest, id)}>{label}</button>
            ))}
            <button className="ghost skip" onClick={() => setClosest(null)}>Back</button>
          </>
        )}
      </div>
    </>
  );
}
