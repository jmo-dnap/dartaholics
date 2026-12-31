import { useState } from 'react';

const GAMES = [['cricket', 'Cricket'], ['cutthroat', 'Cut-throat'], ['501', '501'], ['301', '301']];

export default function Setup({ onStart }) {
  const [game, setGame] = useState('cricket');
  const [count, setCount] = useState(2);
  const [names, setNames] = useState(['', '', '', '']);
  const [teams, setTeams] = useState(false);
  const [legs, setLegs] = useState(1);
  const pick = (on) => (on ? 'seg on' : 'seg');

  const start = (e) => {
    e.preventDefault();
    onStart({
      game, legsToWin: legs, teams: teams && count === 4,
      names: names.slice(0, count).map((n, i) => n.trim() || `Player ${i + 1}`),
    });
  };

  return (
    <main className="screen">
      <header className="bar"><h1>DARTAHOLICS</h1></header>
      <form className="setup" onSubmit={start}>
        <fieldset><legend>Game</legend><div className="segs">
          {GAMES.map(([id, label]) => <button type="button" key={id} className={pick(game === id)} aria-pressed={game === id} onClick={() => setGame(id)}>{label}</button>)}
        </div></fieldset>
        <fieldset><legend>Players</legend><div className="segs">
          {[1, 2, 3, 4].map((n) => <button type="button" key={n} className={pick(count === n)} aria-pressed={count === n} onClick={() => setCount(n)}>{n}</button>)}
        </div>
          {names.slice(0, count).map((v, i) => (
            <input key={i} value={v} maxLength={14} aria-label={`Player ${i + 1} name`}
              placeholder={`Player ${i + 1}${teams && count === 4 ? ` · Team ${i % 2 ? 'B' : 'A'}` : ''}`}
              onChange={(e) => setNames(names.map((x, j) => (j === i ? e.target.value : x)))} />
          ))}
          {count === 4 && <button type="button" className={pick(teams)} aria-pressed={teams} onClick={() => setTeams(!teams)}>Play as 2 teams (1 & 3 vs 2 & 4)</button>}
        </fieldset>
        <fieldset><legend>Match length</legend><div className="segs">
          {[[1, '1 leg'], [2, 'Best of 3'], [3, 'Best of 5']].map(([n, label]) => <button type="button" key={n} className={pick(legs === n)} aria-pressed={legs === n} onClick={() => setLegs(n)}>{label}</button>)}
        </div></fieldset>
        <p className="note">301 and 501 are straight in, double out.</p>
        <button className="gold big">START MATCH</button>
      </form>
    </main>
  );
}
