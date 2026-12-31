import { useEffect, useState } from 'react';
import { clientFor } from './lib/seats.js';
import { summarize } from './lib/stats.js';
import { saveResults } from './lib/save.js';

const GAME = { cricket: 'Cricket', cutthroat: 'Cut-throat', 501: '501', 301: '301', chicago: 'Chicago' };

export default function Profile({ seat, user, close }) {
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);
  const client = clientFor(seat);
  const name = user.user_metadata?.username;

  useEffect(() => {
    let live = true;
    saveResults()
      .then(() => client.from('match_results').select('*').eq('user_id', user.id).order('played_at', { ascending: false }).limit(1000))
      .then(({ data, error }) => {
        if (!live) return;
        if (error) setFailed(true);
        else setRows(data);
      })
      .catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [client, user.id]);

  const s = rows && summarize(rows);
  const tile = (label, value) => <div className="tile" key={label}><b>{value}</b><span>{label}</span></div>;
  return (
    <div className="picker" role="dialog" aria-modal="true" aria-label={`${name} profile`}>
      <header className="bar"><h1>{name}</h1><button type="button" className="x" onClick={close} aria-label="Close">✕</button></header>
      <div className="list profile">
        {failed && <p role="alert">Couldn’t load your stats. Check your connection and try again.</p>}
        {!failed && !s && <p className="note">Loading stats…</p>}
        {s && s.played === 0 && <p className="note">No matches yet. Finish a match while logged in and it shows up here.</p>}
        {s && s.played > 0 && (
          <>
            <div className="tiles">
              {tile('Matches', s.played)}
              {tile('Won–lost', `${s.wins}–${s.losses}`)}
              {tile('Cricket MPR', s.mpr)}
              {tile('301/501 avg', s.avg)}
              {tile('Most marks in a turn', s.bestMarks || '-')}
              {tile('Highest turn', s.bestPoints || '-')}
            </div>
            <h2>By game</h2>
            <table className="stats"><thead><tr><th>Game</th><th>W–L</th><th>MPR</th><th>Avg</th></tr></thead>
              <tbody>{s.games.map((g) => <tr key={g.game}><td>{GAME[g.game]}</td><td>{g.wins}–{g.losses}</td><td>{g.mpr}</td><td>{g.avg}</td></tr>)}</tbody></table>
            {s.rivals.length > 0 && (
              <>
                <h2>Against</h2>
                <table className="stats"><tbody>{s.rivals.map((r) => <tr key={r.name}><td>{r.name}</td><td>{r.wins}–{r.losses}</td></tr>)}</tbody></table>
              </>
            )}
            <h2>Recent matches</h2>
            <table className="stats"><tbody>{rows.slice(0, 10).map((r) => (
              <tr key={r.match_id}>
                <td>{new Date(r.played_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</td>
                <td>{GAME[r.game]}{r.opponents.length ? ` vs ${r.opponents.map((o) => o.name).join(' & ')}` : ' solo'}</td>
                <td>{r.opponents.length ? `${r.won ? 'W' : 'L'} ${r.legs_for}–${r.legs_against}` : '-'}</td>
              </tr>
            ))}</tbody></table>
          </>
        )}
        <p className="note">{user.email}</p>
        <button type="button" className="ghost" onClick={async () => { await client.auth.signOut({ scope: 'local' }); close(); }}>Log out</button>
      </div>
    </div>
  );
}
