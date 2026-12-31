import { sideOf } from './lib/game.js';
import { COLORS } from './Scoreboard.jsx';
import Header from './Header.jsx';

export default function BullUp({ match, choose, quit }) {
  return (
    <>
      <Header match={match} quit={quit} />
      <div className="bullup">
        <h2>BULL UP</h2>
        <p>Each player throws one dart at the bull. Tap whoever was closest, and they go first.</p>
        {match.names.map((name, i) => (
          <button key={i} className="pick" style={{ borderLeftColor: COLORS[sideOf(match, i)] }} onClick={() => choose(i)}>{name}</button>
        ))}
        <button className="ghost skip" onClick={() => choose(null)}>Skip bull up</button>
      </div>
    </>
  );
}
