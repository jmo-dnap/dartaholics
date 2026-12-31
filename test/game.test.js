import test from 'node:test';
import assert from 'node:assert/strict';
import { newMatch, apply01Turn, applyCricketTurn, nextLeg, startFrom, bullsNeeded, checkout } from '../src/lib/game.js';

const d = (n, m = 1) => ({ n, m });
const two = (game, extra) => newMatch({ game, names: ['A', 'B'], ...extra });

test('501 subtracts and passes the turn', () => {
  const m = apply01Turn(two('501'), { total: 100 });
  assert.equal(m.sides[0].score, 401);
  assert.equal(m.thrower, 1);
});
test('bust on overshoot, on 1 left, and on a non-double finish', () => {
  const at = (score) => { const m = two('301'); m.sides[0].score = score; return m; };
  assert.equal(apply01Turn(at(40), { total: 60 }).sides[0].score, 40);
  assert.equal(apply01Turn(at(40), { total: 39 }).sides[0].score, 40);
  assert.equal(apply01Turn(at(20), { darts: [d(20)] }).message, 'Bust');
  assert.equal(apply01Turn(at(40), { darts: [d(20, 2)] }).matchWinner, 0);
});
test('impossible totals are refused without using the turn', () => {
  const m = apply01Turn(two('501'), { total: 179 });
  assert.equal(m.thrower, 0);
  assert.match(m.message, /not possible/);
});
test('a bogey number cannot be finished by total', () => {
  const m = two('501'); m.sides[0].score = 169;
  assert.equal(apply01Turn(m, { total: 169 }).thrower, 0);
  m.sides[0].score = 159;
  assert.equal(apply01Turn(m, { total: 159 }).message, 'Bust');
});
test('cricket scores extra marks only while an opponent is open', () => {
  let m = applyCricketTurn(two('cricket'), [d(20, 3), d(20, 3)]);
  assert.equal(m.sides[0].score, 60);
  assert.equal(m.stats[0].marks, 6);
  m = applyCricketTurn(m, [d(20, 3)]);
  m = applyCricketTurn(m, [d(20, 3)]);
  assert.equal(m.sides[0].score, 60);
});
test('cut-throat gives points to open opponents', () => {
  const m = applyCricketTurn(newMatch({ game: 'cutthroat', names: ['A', 'B', 'C'] }), [d(19, 3), d(19, 1)]);
  assert.deepEqual(m.sides.map((s) => s.score), [0, 19, 19]);
});
test('closing everything only wins when not behind on points', () => {
  const m = two('cricket');
  m.sides[0].marks = [3, 3, 3, 3, 3, 3, 1];
  m.sides[1].score = 30;
  assert.equal(applyCricketTurn(m, [d(25, 2)]).legWinner, null);
  m.sides[1].score = 0;
  assert.equal(applyCricketTurn(m, [d(25, 2)]).legWinner, 0);
});
test('teams share a score and legs rotate the starter', () => {
  let m = newMatch({ game: '301', names: ['A', 'B', 'C', 'D'], teams: true, legsToWin: 2 });
  for (const total of [60, 0, 41]) m = apply01Turn(m, { total });
  assert.equal(m.sides[0].score, 200);
  m.thrower = 0; m.sides[0].score = 40;
  m = apply01Turn(m, { total: 40 });
  assert.equal(m.matchWinner, null);
  assert.equal(nextLeg(m).thrower, 1);
});
test('checkout suggestions', () => {
  assert.equal(checkout(141), 'T20 T19 D12');
  assert.equal(checkout(40), 'D20');
  assert.equal(checkout(169), null);
  assert.equal(checkout(100, 1), null);
});
test('bull up picks who throws first', () => {
  const m = two('501');
  assert.equal(m.bullUp, true);
  assert.equal(startFrom(m, 1).thrower, 1);
  assert.equal(nextLeg(startFrom(m, 1)).thrower, 0);
  assert.equal(startFrom(m).thrower, 0);
  assert.equal(newMatch({ game: '501', names: ['A'] }).bullUp, false);
});
test('best of 3 ends as soon as one side has 2 legs', () => {
  const win = (m) => { m.sides[m.thrower].score = 40; return apply01Turn(m, { total: 40 }); };
  let m = win(startFrom(two('301', { legsToWin: 2 }), 0));
  m = win(nextLeg(m));
  m = nextLeg(m);
  m.thrower = 0;
  assert.equal(win(m).matchWinner, 0);
});
test('bulls needed counts closing and catching up', () => {
  const m = two('cricket');
  assert.equal(bullsNeeded(m), null);
  m.sides.forEach((s) => { s.marks = [3, 3, 3, 3, 3, 3, 0]; });
  m.sides[0].marks[6] = 1;
  m.sides[1].score = 60;
  assert.deepEqual(bullsNeeded(m), [5, 3]);
  const c = two('cutthroat');
  c.sides.forEach((s) => { s.marks = [3, 3, 3, 3, 3, 3, 0]; });
  c.sides[0].score = 60;
  assert.deepEqual(bullsNeeded(c), [6, 3]);
});
test('cricket tracks marks per round for the game and the match', () => {
  let m = applyCricketTurn(two('cricket', { legsToWin: 2 }), [d(20, 3)]);
  assert.deepEqual([m.stats[0].legMarks, m.stats[0].marks], [3, 3]);
  m = nextLeg(m);
  assert.deepEqual([m.stats[0].legMarks, m.stats[0].legTurns, m.stats[0].marks], [0, 0, 3]);
});
test('01 tracks average per round for the game and the match', () => {
  let m = apply01Turn(two('501', { legsToWin: 2 }), { total: 100 });
  assert.deepEqual([m.stats[0].legPoints, m.stats[0].points], [100, 100]);
  m = nextLeg(m);
  assert.deepEqual([m.stats[0].legPoints, m.stats[0].legTurns, m.stats[0].points], [0, 0, 100]);
});
test('Chicago goes cricket, 501, then the bull winner picks', () => {
  const win501 = (m) => { m.sides[m.thrower].score = 40; return apply01Turn(m, { total: 40 }); };
  const winCricket = (m) => { m.sides[m.thrower].marks = [3, 3, 3, 3, 3, 3, 1]; m.sides[m.thrower].score = 500; return applyCricketTurn(m, [d(25, 2)]); };
  let m = startFrom(newMatch({ game: 'chicago', names: ['A', 'B'] }), 0);
  assert.equal(m.game, 'cricket');
  m = nextLeg(winCricket(m));
  assert.deepEqual([m.game, m.sides[0].score, m.thrower], ['501', 501, 1]);
  m = nextLeg(win501(m));
  assert.deepEqual([m.bullUp, m.pickGame], [true, true]);
  m = startFrom(m, 1, 'cricket');
  assert.deepEqual([m.game, m.sides[0].score, m.thrower, m.bullUp], ['cricket', 0, 1, false]);
  assert.equal(winCricket(m).matchWinner, 1);
  assert.deepEqual([m.stats[0].markTurns, m.stats[1].pointTurns], [1, 1]);
  assert.throws(() => newMatch({ game: 'chicago', names: ['A', 'B', 'C'] }));
});
