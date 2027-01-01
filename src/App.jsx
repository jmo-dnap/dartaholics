import { useEffect, useState } from 'react';
import { newMatch, nextLeg, startFrom, isCricket } from './lib/game.js';
import Setup from './Setup.jsx';
import BullUp from './BullUp.jsx';
import BotTurn from './BotTurn.jsx';
import { reaction, line } from './lib/talk.js';
import Scoreboard from './Scoreboard.jsx';
import Score01 from './Score01.jsx';
import ScoreCricket from './ScoreCricket.jsx';
import { resultRows } from './lib/stats.js';
import { saveResults } from './lib/save.js';
import { supabase } from './lib/supabase.js';

const KEY = 'dartaholics.v1';
const isBotTurn = (m) => m.legWinner === null && !m.bullUp && Boolean(m.bots?.[m.thrower]);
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

  useEffect(() => { saveResults(); }, []); // anything that could not be saved last time

  const start = (options) => {
    const next = newMatch({ ...options, id: crypto.randomUUID() });
    const rival = next.bots.find((b) => b && !b.id.startsWith('L'));
    setStack([{ ...next, talk: rival && next.talkLevel !== 'Off' ? line(rival.id, 'start', next.talkLevel) : null }]);
  };
  if (!match) return <Setup onStart={start} />;

  const commit = (next) => {
    // A refused entry only changes the message, so don't add an undo step for it.
    if (next.history.length === match.history.length && next.legWinner === null) setStack([...stack.slice(0, -1), next]);
    else setStack([...stack, { ...next, talk: reaction(match, next) }]);
  };
  // Undo goes back to the last turn a person took, so the computer doesn't just throw again.
  const undo = () => {
    if (stack.length < 2) return;
    const back = stack.slice(0, -1);
    while (back.length > 1 && isBotTurn(back[back.length - 1])) back.pop();
    setStack(back);
  };
  const quit = () => window.confirm('End this match?') && setStack([]);
  // Stats are saved on leaving the winner screen, after any last undo.
  const done = () => {
    saveResults(resultRows({ ...match, endedAt: new Date().toISOString() }));
    setStack([]);
  };
  const saving = match.names.filter((_, i) => match.users?.[i]);
  const guests = match.names.some((_, i) => !match.users?.[i] && !match.bots?.[i]);
  if (match.bullUp) {
    return (
      <main className="screen">
        <BullUp key={stack.length} match={match} quit={quit} choose={(player, game) => setStack([...stack, startFrom(match, player, game)])} />
      </main>
    );
  }
  const Entry = isBotTurn(match) ? BotTurn : isCricket(match.game) ? ScoreCricket : Score01;

  return (
    <main className="screen match">
      <Entry key={stack.length} match={match} commit={commit} undo={undo} quit={quit} board={board} setBoard={setBoard} />
      {match.legWinner !== null && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Leg finished">
          <Scoreboard match={match} />
          <h2>{match.matchWinner !== null ? 'MATCH WINNER' : 'GAME SHOT!'}</h2>
          <p>{match.names.filter((_, i) => (match.teams ? i % 2 : i) === match.legWinner).join(' · ')}</p>
          {match.matchWinner !== null && supabase && (
            <p className="note">
              {saving.length > 0 && `Saving stats for ${saving.join(' and ')}. `}
              {guests && 'Log in on a player spot before the next match to keep stats.'}
            </p>
          )}
          {match.matchWinner !== null
            ? <button className="gold" onClick={done}>NEW MATCH</button>
            : <button className="gold" onClick={() => setStack([...stack, { ...nextLeg(match), talk: null }])}>{match.format !== 'chicago' ? 'NEXT LEG' : match.legs[0] + match.legs[1] === 1 ? 'NEXT LEG: 501' : 'BULL UP FOR LEG 3'}</button>}
          {match.matchWinner === null && <button className="ghost" onClick={quit}>End match</button>}
          <button className="ghost" onClick={undo}>Undo last turn</button>
        </div>
      )}
    </main>
  );
}
