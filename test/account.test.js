import test from 'node:test';
import assert from 'node:assert/strict';
import { problemWith } from '../src/lib/account.js';

test('sign-up needs a username, email and long enough password', () => {
  const ok = { username: 'JMo_1', email: 'a@b.co', password: 'longenough' };
  assert.equal(problemWith('signup', ok), '');
  assert.match(problemWith('signup', { ...ok, username: 'a b' }), /Username/);
  assert.match(problemWith('signup', { ...ok, email: 'nope' }), /email/);
  assert.match(problemWith('signup', { ...ok, password: 'short' }), /8/);
  assert.equal(problemWith('login', { email: 'a@b.co', password: 'x' }), '');
  assert.equal(problemWith('forgot', { email: 'a@b.co' }), '');
});
