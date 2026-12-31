import test from 'node:test';
import assert from 'node:assert/strict';
import { newMatch, startFrom, nextLeg, applyCricketTurn, apply01Turn } from '../src/lib/game.js';
import { botTurn, newBot, cricketTarget, landed, CREW } from '../src/lib/bot.js';
import { line, reaction } from '../src/lib/talk.js';

let seed = 3;
const rng = () => { seed = (seed * 48271) % 2147483647; return (seed - 1) / 2147483646; };
const vs = (id, game = 'cricket') => ({ ...startFrom(newMatch({ game, names: ['A', 'B'], bots: [newBot(id, rng), null] }), 0), history: [] });

test('board positions score correctly', () => {
  assert.equal(landed(0, 0).label, 'BULL');
  assert.equal(landed(0, -103).label, 'T20');
  assert.equal(landed(0, 166).label, 'D3');
  assert.equal(landed(0, -200).label, 'MISS');
});

test('every bot can finish cricket and 501 legs', () => {
  for (const id of [...Object.keys(CREW), 'L1', 'L12']) {
    for (const game of ['cricket', 'cutthroat', '501']) {
      let m = startFrom(newMatch({ game, names: ['A', 'B'], bots: [newBot(id, rng), newBot(id, rng)] }), 0);
      for (let t = 0; t < 300 && m.legWinner === null; t++) {
        const darts = botTurn(m, rng);
        m = game === '501' ? apply01Turn(m, { darts }) : applyCricketTurn(m, darts);
      }
      assert.notEqual(m.legWinner, null, `${id} ${game}`);
    }
  }
});

test('Seve defends when 50 or less behind, and scores when further back', () => {
  const m = vs('seve');
  const sides = [{ score: 0, marks: [3, 0, 0, 0, 0, 0, 0] }, { score: 50, marks: [0, 3, 0, 0, 0, 0, 0] }];
  assert.equal(cricketTarget(m, sides, 'seve').n, 19);
  sides[1].score = 57;
  assert.equal(cricketTarget(m, sides, 'seve').n, 20);
});

test('Paulie keeps piling on points, others close the next number', () => {
  const m = vs('paulie');
  const sides = [{ score: 20, marks: [3, 0, 0, 0, 0, 0, 0] }, { score: 0, marks: [0, 0, 0, 0, 0, 0, 0] }];
  assert.equal(cricketTarget(m, sides, 'paulie').n, 20);
  assert.equal(cricketTarget(m, sides, 'jemeaux').n, 19);
});

test('JeMeaux opens a new number to score when behind', () => {
  const sides = [{ score: 0, marks: [0, 0, 0, 0, 0, 0, 0] }, { score: 40, marks: [3, 0, 0, 0, 0, 0, 0] }];
  assert.equal(cricketTarget(vs('jemeaux'), sides, 'jemeaux').n, 19);
});

test('every leg starts with a bull up, and skipping keeps the alternating order', () => {
  let m = startFrom(newMatch({ game: '301', names: ['A', 'B'], legsToWin: 2 }), 0);
  m = nextLeg(m);
  assert.equal(m.bullUp, true);
  assert.equal(startFrom(m).thrower, 1);
});

test('trash talk has lines for everyone and can be turned off', () => {
  for (const id of Object.keys(CREW)) {
    for (const level of ['Friendly', 'Spicy']) {
      for (const event of ['start', 'good', 'bad', 'theyBad', 'win', 'lose']) assert.ok(line(id, event, level).text, `${id} ${level} ${event}`);
    }
  }
  const m = { ...vs('jemeaux'), talkLevel: 'Off' };
  assert.equal(reaction(m, applyCricketTurn(m, [])), null);
});
