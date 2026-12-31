// Turns a finished match into one stats row per logged-in player, and totals rows for the profile page.
import { sideOf } from './game.js';

export function resultRows(match) {
  if (match.matchWinner === null || !match.id) return [];
  return (match.users ?? []).flatMap((userId, player) => {
    if (!userId) return [];
    const side = sideOf(match, player);
    const s = match.by?.[player] ?? {};
    const opponents = match.names
      .map((name, i) => ({ name, bot: match.bots?.[i]?.id ?? null, side: sideOf(match, i) }))
      .filter((o) => o.side !== side)
      .map(({ name, bot }) => ({ name, bot }));
    return [{
      user_id: userId,
      match_id: match.id,
      played_at: match.endedAt ?? new Date().toISOString(),
      game: match.format === 'chicago' ? 'chicago' : match.game,
      won: match.matchWinner === side,
      legs_for: match.legs[side],
      legs_against: Math.max(0, ...match.legs.filter((_, i) => i !== side)),
      marks: s.marks ?? 0, mark_turns: s.markTurns ?? 0, best_marks: s.bestMarks ?? 0,
      points: s.points ?? 0, point_turns: s.pointTurns ?? 0, best_points: s.bestPoints ?? 0,
      opponents,
    }];
  });
}

const per = (total, turns) => (turns ? (total / turns).toFixed(1) : '-');

export function summarize(rows) {
  const total = (list, field) => list.reduce((n, r) => n + r[field], 0);
  const record = (list) => {
    const contested = list.filter((r) => r.opponents.length); // solo practice has no winner
    const wins = contested.filter((r) => r.won).length;
    return { wins, losses: contested.length - wins };
  };
  const block = (list) => ({
    played: list.length,
    ...record(list),
    mpr: per(total(list, 'marks'), total(list, 'mark_turns')),
    avg: per(total(list, 'points'), total(list, 'point_turns')),
    bestMarks: Math.max(0, ...list.map((r) => r.best_marks)),
    bestPoints: Math.max(0, ...list.map((r) => r.best_points)),
  });
  const games = [...new Set(rows.map((r) => r.game))].map((game) => ({ game, ...block(rows.filter((r) => r.game === game)) }));
  const names = [...new Set(rows.flatMap((r) => r.opponents.map((o) => o.name)))];
  const rivals = names
    .map((name) => {
      const list = rows.filter((r) => r.opponents.some((o) => o.name === name));
      return { name, ...record(list) };
    })
    .sort((a, b) => b.wins + b.losses - a.wins - a.losses)
    .slice(0, 8);
  return { ...block(rows), games, rivals };
}
