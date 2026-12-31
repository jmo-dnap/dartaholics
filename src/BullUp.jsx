import { useState } from 'react';
import { sideOf } from './lib/game.js';
import { COLORS } from './Scoreboard.jsx';
import Header from './Header.jsx';

export default function BullUp({ match, choose, quit }) {
  const [closest, setClosest] = useState(null);
  const tap = (i) => (match.pickGame ? setClosest(i) : choose(i));
  return (
    <>
      <Header match={match} quit={quit} />
      <div className="bullup">
        {closest === null ? (
          <>
            <h2>BULL UP</h2>
            <p>{match.pickGame ? 'One leg each. Throw at the bull; whoever is closest picks the last game and goes first.' : 'Each player throws one dart at the bull. Tap whoever was closest, and they go first.'}</p>
            {match.names.map((name, i) => (
              <button key={i} className="pick" style={{ borderLeftColor: COLORS[sideOf(match, i)] }} onClick={() => tap(i)}>{name}</button>
            ))}
            {!match.pickGame && <button className="ghost skip" onClick={() => choose(null)}>Skip bull up</button>}
          </>
        ) : (
          <>
            <h2>PICK THE GAME</h2>
            <p>{match.names[closest]} chooses the deciding leg.</p>
            {[['cricket', 'Cricket'], ['501', '501']].map(([id, label]) => (
              <button key={id} className="pick" style={{ borderLeftColor: COLORS[sideOf(match, closest)] }} onClick={() => choose(closest, id)}>{label}</button>
            ))}
            <button className="ghost skip" onClick={() => setClosest(null)}>Back</button>
          </>
        )}
      </div>
    </>
  );
}
