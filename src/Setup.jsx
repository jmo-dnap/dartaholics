import { useState } from 'react';
import { newBot, profile } from './lib/bot.js';
import CrewPicker from './CrewPicker.jsx';
import Account from './Account.jsx';
import Profile from './Profile.jsx';
import { useSeats } from './useAccount.js';
import { supabase } from './lib/supabase.js';

const GAMES = [['cricket', 'Cricket'], ['cutthroat', 'Cut-throat'], ['501', '501'], ['301', '301'], ['chicago', 'Chicago']];

export default function Setup({ onStart }) {
  const [game, setGame] = useState('cricket');
  const [count, setCount] = useState(2);
  const [names, setNames] = useState(['', '', '', '']);
  const [teams, setTeams] = useState(false);
  const [legs, setLegs] = useState(1);
  const [bots, setBots] = useState([null, null, null, null]); // ids; spot 1 is always a person
  const [picking, setPicking] = useState(null);
  const [talk, setTalk] = useState('Friendly');
  const [fast, setFast] = useState(false);
  const seats = useSeats();
  const [panel, setPanel] = useState(null); // { seat, view: 'login' | 'me' }
  const fallback = (i) => seats.names[i] || `Player ${i + 1}`;
  const open = (seat) => setPanel({ seat, view: seats.users[seat] ? 'me' : 'login' });
  const chicago = game === 'chicago'; // head to head: 2 players, or 4 as two teams
  const paired = count === 4 && (teams || chicago);
  const pick = (on) => (on ? 'seg on' : 'seg');

  const start = (e) => {
    e.preventDefault();
    onStart({
      game, legsToWin: legs, teams: paired,
      names: names.slice(0, count).map((n, i) => (bots[i] ? profile(bots[i]).name : seats.names[i] || n.trim() || fallback(i))),
      users: seats.users.slice(0, count).map((u, i) => (bots[i] ? null : u?.id ?? null)),
      bots: bots.slice(0, count).map((id) => (id ? newBot(id) : null)), talk, fast,
    });
  };

  return (
    <main className="screen">
      <header className="bar">
        <h1>DARTAHOLICS</h1>
        {supabase && <button type="button" className="tag" onClick={() => open(0)}>{seats.users[0] ? 'My profile' : 'Log in'}</button>}
      </header>
      <form className="setup" onSubmit={start}>
        <fieldset><legend>Game</legend><div className="segs games">
          {GAMES.map(([id, label]) => <button type="button" key={id} className={pick(game === id)} aria-pressed={game === id} onClick={() => { setGame(id); if (id === 'chicago' && count % 2) setCount(2); }}>{label}</button>)}
        </div></fieldset>
        <fieldset><legend>Players</legend><div className="segs">
          {(chicago ? [2, 4] : [1, 2, 3, 4]).map((n) => <button type="button" key={n} className={pick(count === n)} aria-pressed={count === n} onClick={() => setCount(n)}>{n}</button>)}
        </div>
          {names.slice(0, count).map((v, i) => {
            const tag = paired ? ` · Team ${i % 2 ? 'B' : 'A'}` : '';
            return (
              <div className="who-row" key={i}>
                {bots[i] ? (
                  <button type="button" className="botname" style={{ borderLeftColor: profile(bots[i]).color }} onClick={() => setPicking(i)}>{profile(bots[i]).name}{tag}</button>
                ) : seats.users[i] ? (
                  <button type="button" className="member" onClick={() => open(i)}>{seats.names[i]}{tag}<small>Stats on</small></button>
                ) : (
                  <input value={v} maxLength={14} aria-label={`Player ${i + 1} name`} placeholder={`${fallback(i)}${tag}`}
                    onChange={(e) => setNames(names.map((x, j) => (j === i ? e.target.value : x)))} />
                )}
                {supabase && !bots[i] && !seats.users[i] && <button type="button" className="cpu" onClick={() => open(i)} aria-label={`Log in player ${i + 1}`}>Log in</button>}
                {i > 0 && !seats.users[i] && <button type="button" className="cpu" onClick={() => setPicking(i)} aria-label={`Computer player for spot ${i + 1}`}>{bots[i] ? 'Change' : 'Vs CPU'}</button>}
              </div>
            );
          })}
          {count === 4 && !chicago && <button type="button" className={pick(teams)} aria-pressed={teams} onClick={() => setTeams(!teams)}>Play as 2 teams (1 & 3 vs 2 & 4)</button>}
        </fieldset>
        {!chicago && (
          <fieldset><legend>Match length</legend><div className="segs">
            {[[1, '1 leg'], [2, 'Best of 3'], [3, 'Best of 5']].map(([n, label]) => <button type="button" key={n} className={pick(legs === n)} aria-pressed={legs === n} onClick={() => setLegs(n)}>{label}</button>)}
          </div></fieldset>
        )}
        <p className="note">{chicago
          ? 'Best of 3: cricket, then 501, then whoever wins the bull up picks cricket or 501. 2 players, or 4 as two teams.'
          : '301 and 501 are straight in, double out.'}</p>
        <button className="gold big">START MATCH</button>
      </form>
      {seats.recovering ? <Account key="reset" start="reset" close={seats.doneRecovering} />
        : panel?.view === 'me' && seats.users[panel.seat] ? <Profile seat={panel.seat} user={seats.users[panel.seat]} close={() => setPanel(null)} />
          : panel && <Account key={panel.seat} start="login" seat={panel.seat} taken={seats.users.filter((u, i) => u && i !== panel.seat).map((u) => u.id)} close={() => setPanel(null)} />}
      {picking !== null && (
        <CrewPicker current={bots[picking]} taken={bots.filter((id, j) => j !== picking && id && !id.startsWith('L'))}
          pick={(id) => { setBots(bots.map((x, j) => (j === picking ? id : x))); setPicking(null); }}
          talk={talk} setTalk={setTalk} fast={fast} setFast={setFast} close={() => setPicking(null)} />
      )}
    </main>
  );
}
