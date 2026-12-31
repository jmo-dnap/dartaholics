// Trash talk. Friendly is banter; Spicy has more bite but stays fit for a public app.
import { CREW } from './bot.js';

const LINES = {
  seve: {
    Friendly: { start: ['Keep up if you can.'], good: ['That’s more like it.', 'Triples for days.'], bad: ['Oh, come ON.', 'These darts are broken.'], theyBad: ['Take your time. I’m not patient, but take it.'], win: ['Never in doubt.'], lose: ['Run it back. Right now.'] },
    Spicy: { start: ['Keep talking. I’ve got three darts and no patience.'], good: ['Write that one down.', 'Sit down, this is taking forever.'], bad: ['WHO moved the board?', 'Don’t. Say. A. Word.'], theyBad: ['Did you aim at that?', 'I’ve seen better from the dog.'], win: ['Get that weak stuff out of here.'], lose: ['Lucky. So, so lucky.'] },
  },
  zookie: {
    Friendly: { start: ['17s. Bulls. More 17s.'], good: ['Steady does it.', 'Seventeen is a lovely number.'], bad: ['Huh. That happens.'], theyBad: ['You’ll get it.'], win: ['Slow and steady.'], lose: ['Good game. Truly.'] },
    Spicy: { start: ['Hope you brought a chair.'], good: ['Like a metronome.'], bad: ['Still better than your last one.'], theyBad: ['Rough. Want some of my 17s?'], win: ['Boring wins. Sorry.'], lose: ['I let you have that one. Probably.'] },
  },
  jemeaux: {
    Friendly: { start: ['Cher, I ain’t even warm yet.'], good: ['Now we cookin’!', 'Mais, look at that!', 'Laissez les bons darts rouler.'], bad: ['Mais la, that one got away.'], theyBad: ['Aw, bless your heart, cher.', 'You want some Tony’s on that? It’s bland.'], win: ['That’s how we do it down the bayou.'], lose: ['You got me, cher. This time.'] },
    Spicy: { start: ['Hope you hungry, ’cause I’m servin’.'], good: ['I put a whole roux on that one!', 'Ça c’est bon! Cry about it.'], bad: ['Gator bumped my elbow.'], theyBad: ['My mawmaw throws better, and she’s asleep.', 'That dart went to Lafayette.', 'Cher, the board is over HERE.'], win: ['Stick a fork in it. You’re done.'], lose: ['Enjoy it. I let the pot cool.'] },
  },
  paulie: {
    Friendly: { start: ['Why close it when I can cash it?'], good: ['Ka-ching!', 'Point me to the bank.'], bad: ['Just keeping it interesting.'], theyBad: ['More points for Paulie.'], win: ['Did you see that? Tell your friends.'], lose: ['I had more style, though.'] },
    Spicy: { start: ['Bring a calculator. You’ll need it.'], good: ['Frame that one. I would.', 'I’m not bragging. Okay, I am.'], bad: ['That was charity.'], theyBad: ['Is that all? I’ll take the change.', 'You throw like you owe me money.'], win: ['Undefeated in my heart and on the board.'], lose: ['Scoreboard’s broke. I clearly won.'] },
  },
  kos: {
    Friendly: { start: ['So the goat says to me... wait, whose turn is it?'], good: ['I closed my eyes for that one!', 'The pigeons taught me that.'], bad: ['Was that a 9?', 'My elbow is on vacation in Ohio.'], theyBad: ['That reminds me of my canoe.'], win: ['I won? Somebody tell the lighthouse!'], lose: ['Fine. I was thinking about soup anyway.'] },
    Spicy: { start: ['I once beat a mime at this. He said nothing.'], good: ['BEHOLD. The waffle has spoken.'], bad: ['The board ducked. You all saw it.'], theyBad: ['Even my imaginary ferret winced.', 'Bold. Wrong, but bold.'], win: ['Chaos reigns! Also I need a ride.'], lose: ['I demand a rematch and a sandwich.'] },
  },
};

export function line(id, event, level, rng = Math.random) {
  const list = LINES[id]?.[level]?.[event];
  return list ? { id, text: list[Math.floor(rng() * list.length)] } : null;
}

// What, if anything, gets said after a turn. `before` threw, `after` is the result.
export function reaction(before, after, rng = Math.random) {
  const level = before.talkLevel;
  const bots = (before.bots ?? []).filter((b) => b && LINES[b.id]);
  if (!level || level === 'Off' || !bots.length) return null;
  const value = after.history[after.history.length - 1]?.value;
  const cricket = before.game === 'cricket' || before.game === 'cutthroat';
  const good = cricket ? value >= 5 : value >= 60;
  const bad = cricket ? value === 0 : value <= 15;
  const me = before.bots[before.thrower];
  const say = (id, event, odds) => (rng() < odds ? line(id, event, level, rng) : null);
  if (me) {
    if (after.legWinner !== null) return say(me.id, 'win', 1);
    return good ? say(me.id, 'good', CREW[me.id]?.chatty ?? 0) : bad ? say(me.id, 'bad', CREW[me.id]?.chatty ?? 0) : null;
  }
  const other = bots[Math.floor(rng() * bots.length)];
  if (after.legWinner !== null) return say(other.id, 'lose', 1);
  return bad ? say(other.id, 'theyBad', CREW[other.id].chatty * 0.8) : null;
}
