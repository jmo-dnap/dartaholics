import { CREW, LEVEL_MPR, LEVEL_AVG } from './lib/bot.js';

export default function CrewPicker({ taken, current, pick, talk, setTalk, fast, setFast, close }) {
  return (
    <div className="picker" role="dialog" aria-modal="true" aria-label="Pick your rival">
      <header className="bar"><h1>PICK YOUR RIVAL</h1><button type="button" className="x" onClick={close} aria-label="Close">✕</button></header>
      <div className="list">
        {Object.entries(CREW).map(([id, c]) => (
          <button type="button" key={id} className={current === id ? 'rival on' : 'rival'} disabled={taken.includes(id)} onClick={() => pick(id)}>
            <span className="face" style={{ background: c.color }} aria-hidden="true">{c.initials}</span>
            <span className="about">
              <b>{c.name}</b>
              <i style={{ color: c.color }}>{c.mpr.toFixed(1)} MPR · {c.avg.toFixed(1)} avg</i>
              <span>{c.style}</span>
            </span>
          </button>
        ))}
        <h2>Or pick a level</h2>
        <div className="levels">
          {LEVEL_MPR.map((m, i) => (
            <button type="button" key={m} className={current === `L${i + 1}` ? 'on' : ''} onClick={() => pick(`L${i + 1}`)}>
              <b>LEVEL {i + 1}</b><span>{m.toFixed(1)} MPR · {LEVEL_AVG[i].toFixed(1)} avg</span>
            </button>
          ))}
        </div>
        <h2>Trash talk</h2>
        <div className="segs">
          {['Off', 'Friendly', 'Spicy'].map((t) => <button type="button" key={t} className={talk === t ? 'seg on' : 'seg'} aria-pressed={talk === t} onClick={() => setTalk(t)}>{t}</button>)}
        </div>
        <button type="button" className={fast ? 'seg on' : 'seg'} aria-pressed={fast} onClick={() => setFast(!fast)}>Computer throws with no delay: {fast ? 'ON' : 'OFF'}</button>
        {current && <button type="button" className="ghost" onClick={() => pick(null)}>A person plays this spot</button>}
      </div>
    </div>
  );
}
