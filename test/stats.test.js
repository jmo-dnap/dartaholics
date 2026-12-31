import test from 'node:test';
import assert from 'node:assert/strict';
import { newMatch, startFrom, apply01Turn, applyCricketTurn } from '../src/lib/game.js';
import { resultRows, summarize } from '../src/lib/stats.js';

test('partners keep their own numbers and only logged-in players get a row', () => {
  let m = startFrom(newMatch({ game: '301', names: ['A', 'B', 'C', 'D'], teams: true, users: ['u1', null, 'u3', null], id: 'm1' }));
  for (const total of [100, 40, 60, 40, 100, 40, 41]) m = apply01Turn(m, { total });
  assert.equal(m.matchWinner, 0);
  const rows = resultRows(m);
  assert.deepEqual(rows.map((r) => [r.user_id, r.points, r.point_turns, r.best_points, r.won]), [['u1', 200, 2, 100, true], ['u3', 101, 2, 60, true]]);
  assert.deepEqual(rows[0].opponents.map((o) => o.name), ['B', 'D']);
});

test('nothing is saved for an unfinished match', () => {
  const m = startFrom(newMatch({ game: 'cricket', names: ['A', 'B'], users: ['u1', null], id: 'm2' }));
  assert.deepEqual(resultRows(applyCricketTurn(m, [{ n: 20, m: 3 }])), []);
});

test('profile totals skip solo practice in the win-loss record', () => {
  const row = (extra) => ({ game: 'cricket', won: true, marks: 20, mark_turns: 10, best_marks: 5, points: 0, point_turns: 0, best_points: 0, opponents: [{ name: 'JeMeaux' }], ...extra });
  const s = summarize([row(), row({ won: false, best_marks: 7 }), row({ opponents: [] })]);
  assert.deepEqual([s.played, s.wins, s.losses, s.mpr, s.avg, s.bestMarks], [3, 1, 1, '2.0', '-', 7]);
  assert.deepEqual(s.rivals, [{ name: 'JeMeaux', wins: 1, losses: 1 }]);
});
