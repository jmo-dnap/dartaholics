// Pure scoring rules. No UI code here, so it can be tested and later reused by a server.
export const TARGETS = [20, 19, 18, 17, 16, 15, 25];
export const IMPOSSIBLE_TOTALS = new Set([163, 166, 169, 172, 173, 175, 176, 178, 179]);
const BOGEY = new Set([159, 162, 163, 165, 166, 168, 169]);

export const isCricket = (game) => game === 'cricket' || game === 'cutthroat';
export const sideOf = (match, player) => (match.teams ? player % 2 : player);
export const sideCount = (match) => (match.teams ? 2 : match.names.length);
export const sidePlayers = (match, side) => match.names.filter((_, i) => sideOf(match, i) === side);
export const canCheckout = (score) => score >= 2 && score <= 170 && !BOGEY.has(score);

function freshSides(count, game) {
  return Array.from({ length: count }, () => ({
    score: isCricket(game) ? 0 : Number(game),
    marks: TARGETS.map(() => 0),
  }));
}

export function newMatch({ game, names, teams = false, legsToWin = 1, bots, talk, fast, users, id }) {
  if (names.length < 1 || names.length > 4) throw new Error('1 to 4 players');
  if (teams && names.length !== 4) throw new Error('Teams need 4 players');
  const chicago = game === 'chicago';
  if (chicago && !(names.length === 2 || teams)) throw new Error('Chicago is 2 players or 2 teams');
  if (chicago) { game = 'cricket'; legsToWin = 2; } // leg 1 cricket, leg 2 501, leg 3 picked at the bull
  const count = teams ? 2 : names.length;
  return {
    ...(chicago && { format: 'chicago' }),
    game, names, teams, legsToWin,
    id, users: users ?? names.map(() => null), // who is logged in on each spot, for stats
    bots: bots ?? names.map(() => null), talkLevel: talk ?? 'Friendly', fast: Boolean(fast),
    sides: freshSides(count, game),
    stats: Array.from({ length: count }, () => ({ turns: 0, points: 0, marks: 0, last: null, legTurns: 0, legMarks: 0, legPoints: 0, markTurns: 0, pointTurns: 0 })),
    legs: Array(count).fill(0),
    bullUp: names.length > 1, // waiting to hear who was closest to the bull
    legStarter: 0, thrower: 0, history: [], legWinner: null, matchWinner: null, message: '',
  };
}

// Each player's own numbers, so partners in a team game keep separate stats.
function credit(match, stat, entry) {
  const cricket = isCricket(match.game);
  return match.names.map((_, i) => {
    const p = match.by?.[i] ?? { marks: 0, markTurns: 0, bestMarks: 0, points: 0, pointTurns: 0, bestPoints: 0 };
    if (i !== match.thrower) return p;
    return cricket
      ? { ...p, marks: p.marks + entry, markTurns: p.markTurns + 1, bestMarks: Math.max(p.bestMarks, entry) }
      : { ...p, points: p.points + entry, pointTurns: p.pointTurns + 1, bestPoints: Math.max(p.bestPoints, entry) };
  });
}

function finishTurn(match, side, sides, stat, { winner = null, message = '', entry }) {
  const by = credit(match, stat, entry);
  const stats = match.stats.map((s, i) => (i === side ? { ...s, ...stat } : s));
  const history = [...match.history, { side, value: entry }];
  if (winner === null) {
    return { ...match, sides, stats, by, history, message, legWinner: null, thrower: (match.thrower + 1) % match.names.length };
  }
  const legs = match.legs.map((n, i) => (i === winner ? n + 1 : n));
  return { ...match, sides, stats, by, history, message, legs, legWinner: winner, matchWinner: legs[winner] >= match.legsToWin ? winner : null };
}

// The player closest to the bull throws first. Pass null to skip and keep the setup order.
// In the third leg of Chicago the winner of the bull also names the game.
export function startFrom(match, player = null, game = null) {
  const first = player ?? match.legStarter;
  const picked = match.pickGame && game ? { game, sides: freshSides(match.sides.length, game), pickGame: false } : {};
  return { ...match, ...picked, talk: null, bullUp: false, legStarter: first, thrower: first };
}

export function nextLeg(match) {
  const legStarter = (match.legStarter + 1) % match.names.length;
  const stats = match.stats.map((s) => ({ ...s, legTurns: 0, legMarks: 0, legPoints: 0 }));
  let { game } = match;
  let decider = { bullUp: match.names.length > 1 };
  if (match.format === 'chicago') {
    if (match.legs[0] + match.legs[1] === 1) game = '501';
    else decider = { bullUp: true, pickGame: true };
  }
  return { ...match, ...decider, game, stats, sides: freshSides(match.sides.length, game), history: [], legStarter, thrower: legStarter, legWinner: null, message: '' };
}

// Once 20 to 15 are closed by everyone, how many bull marks each side needs to win.
// Returns null before that. A side's entry is null if bulls can no longer win it.
export function bullsNeeded(match, sides = match.sides) {
  const bull = TARGETS.indexOf(25);
  if (!isCricket(match.game) || !sides.every((s) => s.marks.every((m, i) => i === bull || m === 3))) return null;
  const cut = match.game === 'cutthroat';
  return sides.map((side, i) => {
    let extra = 0;
    for (const [j, other] of sides.entries()) {
      const behind = i === j ? 0 : cut ? side.score - other.score : other.score - side.score;
      if (behind <= 0) continue;
      // Points need someone who has not closed the bull: the one being caught in cut-throat, anyone otherwise.
      const canScore = cut ? other.marks[bull] < 3 : sides.some((o, k) => k !== i && o.marks[bull] < 3);
      if (!canScore) return null;
      extra = Math.max(extra, Math.ceil(behind / 25));
    }
    return 3 - side.marks[bull] + extra;
  });
}

function cricketWinner(match, sides) {
  const cut = match.game === 'cutthroat';
  const found = sides.findIndex((s, i) =>
    s.marks.every((m) => m === 3) &&
    sides.every((o, j) => i === j || (cut ? s.score <= o.score : s.score >= o.score)));
  return found < 0 ? null : found;
}

// darts: [{ n: 20|19|18|17|16|15|25|0, m: 1|2|3 }]. Stops counting once the leg is won.
export function previewCricket(match, darts) {
  const side = sideOf(match, match.thrower);
  const sides = match.sides.map((s) => ({ score: s.score, marks: [...s.marks] }));
  let marks = 0;
  let winner = null;
  for (const { n, m } of darts) {
    const i = TARGETS.indexOf(n);
    if (i < 0 || winner !== null) continue;
    for (let k = 0; k < Math.min(m, n === 25 ? 2 : 3); k++) {
      const open = sides.filter((o, j) => j !== side && o.marks[i] < 3);
      if (sides[side].marks[i] < 3) {
        sides[side].marks[i] += 1;
        marks += 1;
      } else if (open.length) {
        if (match.game === 'cutthroat') open.forEach((o) => { o.score += n; });
        else sides[side].score += n;
        marks += 1;
      }
    }
    winner = cricketWinner(match, sides);
  }
  return { sides, marks, winner };
}

export function applyCricketTurn(match, darts) {
  if (match.legWinner !== null) return match;
  const side = sideOf(match, match.thrower);
  const { sides, marks, winner } = previewCricket(match, darts);
  const s = match.stats[side];
  return finishTurn(match, side, sides, { turns: s.turns + 1, markTurns: (s.markTurns ?? s.turns) + 1, marks: s.marks + marks, last: marks, legTurns: (s.legTurns ?? 0) + 1, legMarks: (s.legMarks ?? 0) + marks }, { winner, entry: marks });
}

// Straight in, double out. Pass { darts: [{ n, m }] } or { total }.
export function apply01Turn(match, { darts, total }) {
  if (match.legWinner !== null) return match;
  const side = sideOf(match, match.thrower);
  const start = match.sides[side].score;
  let left = start;
  let bust = false;
  if (darts) {
    for (const { n, m } of darts) {
      left -= n * m;
      if (left < 0 || left === 1 || (left === 0 && m !== 2)) { bust = true; break; }
      if (left === 0) break;
    }
  } else {
    if (!Number.isInteger(total) || total < 0 || total > 180 || IMPOSSIBLE_TOTALS.has(total)) {
      return { ...match, message: `${total} is not possible with 3 darts` };
    }
    left = start - total;
    bust = left < 0 || left === 1 || (left === 0 && !canCheckout(start));
  }
  if (bust) left = start;
  const scored = start - left;
  const s = match.stats[side];
  const sides = match.sides.map((x, i) => (i === side ? { ...x, score: left } : x));
  return finishTurn(match, side, sides, { turns: s.turns + 1, pointTurns: (s.pointTurns ?? s.turns) + 1, points: s.points + scored, last: scored, legTurns: (s.legTurns ?? 0) + 1, legPoints: (s.legPoints ?? 0) + scored },
    { winner: left === 0 ? side : null, message: bust ? 'Bust' : '', entry: scored });
}

// Shortest double-out finish for `score` using at most `dartsLeft` darts, or null.
export function checkout(score, dartsLeft = 3) {
  if (!canCheckout(score) || dartsLeft < 1) return null;
  const all = [];
  for (let i = 20; i > 0; i--) all.push({ l: `T${i}`, v: i * 3 });
  all.push({ l: 'BULL', v: 50, d: true }, { l: '25', v: 25 });
  for (let i = 20; i > 0; i--) all.push({ l: `S${i}`, v: i }, { l: `D${i}`, v: i * 2, d: true });
  const find = (rest, k) => {
    if (k === 1) {
      const d = all.find((x) => x.d && x.v === rest);
      return d ? [d.l] : null;
    }
    for (const x of all) {
      if (x.v < rest) {
        const tail = find(rest - x.v, k - 1);
        if (tail) return [x.l, ...tail];
      }
    }
    return null;
  };
  for (let k = 1; k <= dartsLeft; k++) {
    const r = find(score, k);
    if (r) return r.join(' ');
  }
  return null;
}
