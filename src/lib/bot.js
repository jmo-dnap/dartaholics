// Computer players. Every dart is aimed at a spot on a real-size board and lands with random
// scatter, so a level is defined by how tight it groups (sigma, in millimetres).
import { TARGETS, sideOf, isCricket, checkout } from './game.js';

export const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

export function landed(x, y) {
  const r = Math.hypot(x, y);
  if (r <= 6.35) return { n: 25, m: 2, label: 'BULL' };
  if (r <= 15.9) return { n: 25, m: 1, label: '25' };
  if (r > 170) return { n: 0, m: 0, label: 'MISS' };
  const n = ORDER[Math.floor((((Math.atan2(x, -y) * 180) / Math.PI + 369) % 360) / 18)];
  const m = r >= 99 && r <= 107 ? 3 : r >= 162 ? 2 : 1;
  return { n, m, label: `${['', 'S', 'D', 'T'][m]}${n}` };
}

// y points down, like the screen.
function aimPoint({ n, ring }) {
  if (n === 25) return [0, 0];
  const a = (ORDER.indexOf(n) * 18 * Math.PI) / 180;
  const r = ring === 'T' ? 103 : ring === 'D' ? 166 : 135;
  return [r * Math.sin(a), -r * Math.cos(a)];
}

const gauss = (rng) => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());

function throwAt(target, sigma, rng) {
  const [x, y] = aimPoint(target);
  const s = rng() < 0.04 ? sigma * 2.5 : sigma; // the odd stray dart
  const px = x + gauss(rng) * s;
  const py = y + gauss(rng) * s;
  return { ...landed(px, py), x: px, y: py };
}

export const LEVEL_MPR = [0.8, 1.0, 1.3, 1.5, 1.8, 2.2, 2.5, 2.8, 3.3, 3.9, 4.4, 4.9];
export const LEVEL_AVG = [18.4, 23.0, 29.1, 32.4, 39.1, 46.7, 52.2, 57.6, 66.9, 76.2, 82.2, 87.3];
// Found by simulating thousands of legs until each level matched its marks per round and average.
const LEVEL_SIGMA = [37.6, 31.6, 25, 22.1, 18.8, 15.9, 13.9, 12.5, 10.5, 8.4, 6.9, 5.8];
const LEVEL_SIGMA501 = [37, 31.3, 24.7, 22.8, 18.8, 15.6, 13.9, 12.5, 10.3, 8.6, 7.6, 6.9];

export const CREW = {
  seve: { name: 'Short Fuse Seve', initials: 'SS', color: '#FF5A36', mpr: 2.2, avg: 46.7, sigma: 14.9, sigma501: 14.3, form: 0.07, chatty: 0.5, pick: '501',
    style: 'Triple machine. Rattles easily, locks in on bulls.' },
  zookie: { name: 'Zookie Monster', initials: 'ZM', color: '#7FD36B', mpr: 2.0, avg: 42.7, sigma: 17.3, sigma501: 17, form: 0.02, chatty: 0.25, pick: 'cricket',
    style: 'Very steady. Loves 17s and bulls.' },
  jemeaux: { name: 'JeMeaux', initials: 'JM', color: '#FFD200', mpr: 1.8, avg: 39.1, sigma: 19.6, sigma501: 19.7, form: 0.06, chatty: 0.8, pick: 'cricket',
    style: 'Cajun. Starts slow, gets hot, finishes strong.' },
  paulie: { name: 'Point Up Paulie', initials: 'PP', color: '#7FB0FF', mpr: 1.8, avg: 39.1, sigma: 18.9, sigma501: 18.7, form: 0.07, chatty: 0.65, pick: 'cricket',
    style: 'Piles on points. Brags the most.' },
  kos: { name: 'Kaptain K-OS', initials: 'KK', color: '#D89BFF', mpr: 1.6, avg: 34.6, sigma: 25.1, sigma501: 24.7, form: 0.2, chatty: 0.55, pick: '501',
    style: 'Very streaky. When he’s off, he’s WAY off.' },
};

export const profile = (id) => CREW[id] ?? {
  name: `Level ${id.slice(1)}`, initials: id, color: '#C5CDE0', mpr: LEVEL_MPR[id.slice(1) - 1],
  avg: LEVEL_AVG[id.slice(1) - 1], sigma: LEVEL_SIGMA[id.slice(1) - 1], sigma501: LEVEL_SIGMA501[id.slice(1) - 1], form: 0.06, chatty: 0, pick: 'cricket',
};

export const newBot = (id, rng = Math.random) => ({ id, form: Math.exp(gauss(rng) * profile(id).form) });

// This player's turn values so far this leg (marks in cricket, points in 301/501).
function ownTurns(match) {
  const n = match.names.length;
  return match.history.filter((_, i) => (match.legStarter + i) % n === match.thrower).map((h) => h.value);
}

// How wild this turn is: 1 is normal, bigger is worse.
function mood(match, id, rng) {
  const turns = ownTurns(match);
  let f = Math.exp(gauss(rng) * 0.1); // streaks within a turn
  if (id === 'zookie') f = Math.exp(gauss(rng) * 0.03);
  if (id === 'jemeaux') f *= turns.length < 3 ? 1.2 : turns.length < 6 ? 1 : 0.88;
  if (id === 'kos') { const roll = rng(); f *= roll < 0.3 ? 1.8 : roll < 0.6 ? 0.7 : 1; }
  if (id === 'seve') {
    const bad = (v) => (isCricket(match.game) ? v <= 1 : v <= 30);
    if (turns.length >= 2 && turns.slice(-2).every(bad)) f *= 1.5;
  }
  return f;
}

export function cricketTarget(match, sides, id) {
  const me = sideOf(match, match.thrower);
  const mine = sides[me];
  const others = sides.filter((_, i) => i !== me);
  // Positive means ahead. In cut-throat, fewer points is better.
  const lead = !others.length ? 0 : match.game === 'cutthroat'
    ? Math.min(...others.map((o) => o.score)) - mine.score
    : mine.score - Math.max(...others.map((o) => o.score));
  const idx = TARGETS.map((_, i) => i);
  const scoring = idx.filter((i) => mine.marks[i] === 3 && others.some((o) => o.marks[i] < 3));
  let open = idx.filter((i) => mine.marks[i] < 3);
  if (id === 'zookie') open = [...open].sort((a, b) => (TARGETS[b] === 17) - (TARGETS[a] === 17));
  const fresh = open.filter((i) => others.some((o) => o.marks[i] < 3));
  const threats = open.filter((i) => others.some((o) => o.marks[i] === 3));
  const scoreOn = id === 'zookie' && scoring.includes(3) ? 3 : scoring[0];

  let i;
  if (id === 'seve' && lead < 0 && lead >= -50 && threats.length) i = threats[0]; // defense first
  else if (id === 'paulie' && scoring.length && lead < 75) i = scoreOn;
  else if (lead < 0) i = scoring.length ? scoreOn : fresh[0] ?? open[0];
  else i = threats[0] ?? open[0] ?? scoreOn;
  i ??= open[0] ?? 6;
  return { n: TARGETS[i], ring: TARGETS[i] === 25 ? 'S' : 'T' };
}

export function x01Target(left, dartsLeft) {
  const first = checkout(left, dartsLeft)?.split(' ')[0];
  if (first === 'BULL' || first === '25') return { n: 25, ring: 'S' };
  if (first) return { n: Number(first.slice(1)), ring: first[0] };
  if (left > 60) return { n: 20, ring: 'T' };
  if (left > 40) return { n: Math.min(20, left - 40), ring: 'S' };
  if (left % 2) return { n: 1, ring: 'S' };
  return { n: left / 2, ring: 'D' };
}

// Returns up to three darts for the player whose turn it is. Stops at a win or a bust.
export function botTurn(match, rng = Math.random) {
  const bot = match.bots[match.thrower];
  const who = profile(bot.id);
  const sigma = isCricket(match.game) ? who.sigma : who.sigma501;
  const me = sideOf(match, match.thrower);
  const base = sigma * bot.form * mood(match, bot.id, rng);
  // K-OS "accidentally" throws a bull in his first turn about 2 games in 7.
  const fluke = bot.id === 'kos' && !ownTurns(match).length && rng() < 2 / 7 ? Math.floor(rng() * 3) : -1;
  const darts = [];
  let sides = match.sides.map((s) => ({ score: s.score, marks: [...s.marks] }));
  let left = sides[me].score;
  for (let k = 0; k < 3; k++) {
    let s = base;
    let target;
    if (isCricket(match.game)) {
      target = cricketTarget(match, sides, bot.id);
      const bullOnly = sides.every((x) => x.marks.slice(0, 6).every((m) => m === 3));
      const behind = Math.max(0, ...sides.map((o) => (match.game === 'cutthroat' ? sides[me].score - o.score : o.score - sides[me].score)));
      if (bot.id === 'seve' && bullOnly && 3 - sides[me].marks[6] + Math.ceil(behind / 25) >= 5) s *= 0.6; // locks in
    } else target = x01Target(left, 3 - k);
    const dart = k === fluke
      ? { n: 25, m: 1, label: '25', x: 8 * (rng() - 0.5), y: -11 }
      : throwAt(target, s, rng);
    darts.push(dart);
    if (isCricket(match.game)) {
      const i = TARGETS.indexOf(dart.n);
      for (let j = 0; i >= 0 && j < Math.min(dart.m, dart.n === 25 ? 2 : 3); j++) {
        if (sides[me].marks[i] < 3) sides[me].marks[i] += 1;
        else if (sides.some((o, x) => x !== me && o.marks[i] < 3)) {
          if (match.game === 'cutthroat') sides.forEach((o, x) => { if (x !== me && o.marks[i] < 3) o.score += dart.n; });
          else sides[me].score += dart.n;
        }
      }
      const s0 = sides[me];
      const won = s0.marks.every((m) => m === 3) && sides.every((o, x) => x === me || (match.game === 'cutthroat' ? s0.score <= o.score : s0.score >= o.score));
      if (won) break;
    } else {
      left -= dart.n * dart.m;
      if (left <= 1) break;
    }
  }
  return darts;
}

// Bull up: how far from the centre the bot's dart lands, in inches.
export function bullDistance(bot, rng = Math.random) {
  const s = profile(bot.id).sigma * bot.form;
  return Math.hypot(gauss(rng) * s, gauss(rng) * s) / 25.4;
}

