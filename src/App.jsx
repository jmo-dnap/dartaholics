import { useEffect, useState } from 'react';
import { newMatch, nextLeg, startFrom, isCricket } from './lib/game.js';
import Setup from './Setup.jsx';
import BullUp from './BullUp.jsx';
import Scoreboard from './Scoreboard.jsx';
import Score01 from './Score01.jsx';
import ScoreCricket from './ScoreCricket.jsx';

const KEY = 'dartaholics.v1';
const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
};

export default function App() {
  const [stack, setStack] = useState(load); // one snapshot per turn, newest last
  const match = stack[stack.length - 1];
  const [board, setBoard] = useState(false); // stays put from turn to turn

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(stack.slice(-200))); } catch { /* storage full or blocked */ }
  }, [stack]);

  if (!match) return <Setup onStart={(options) => setStack([newMatch(options)])} />;

  const commit = (next) => {
    // A refused entry only changes the message, so don't add an undo step for it.
    if (next.history.length === match.history.length && next.legWinner === null) setStack([...stack.slice(0, -1), next]);
    else setStack([...stack, next]);
  };
  const undo = () => stack.length > 1 && setStack(stack.slice(0, -1));
  const quit = () => window.confirm('End this match?') && setStack([]);
  if (match.bullUp) {
    return (
      <main className="screen">
        <BullUp key={stack.length} match={match} quit={quit} choose={(player, game) => setStack([...stack, startFrom(match, player, game)])} />
      </main>
    );
  }
  const Entry = isCricket(match.game) ? ScoreCricket : Score01;

  return (
    <main className="screen">
      <Entry key={stack.length} match={match} commit={commit} undo={undo} quit={quit} board={board} setBoard={setBoard} />
      {match.legWinner !== null && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Leg finished">
          <Scoreboard match={match} />
          <h2>{match.matchWinner !== null ? 'MATCH WINNER' : 'GAME SHOT!'}</h2>
          <p>{match.names.filter((_, i) => (match.teams ? i % 2 : i) === match.legWinner).join(' · ')}</p>
          {match.matchWinner !== null
            ? <button className="gold" onClick={() => setStack([])}>NEW MATCH</button>
            : <button className="gold" onClick={() => setStack([...stack, nextLeg(match)])}>{match.format !== 'chicago' ? 'NEXT LEG' : match.legs[0] + match.legs[1] === 1 ? 'NEXT LEG: 501' : 'BULL UP FOR LEG 3'}</button>}
          {match.matchWinner === null && <button className="ghost" onClick={quit}>End match</button>}
          <button className="ghost" onClick={undo}>Undo last turn</button>
        </div>
      )}
    </main>
  );
}
