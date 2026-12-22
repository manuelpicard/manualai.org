import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

// Fish Royale: one sea lane between two land lanes, played in real time.
// The rules live in <script id="engine"> without any DOM access, so whole matches run here.
const html = fs.readFileSync(path.join(process.cwd(), 'apps', 'fishroyale', 'index.html'), 'utf8');
const engine = html.match(/<script id="engine">([\s\S]*?)<\/script>/);
assert.ok(engine, 'index.html must contain <script id="engine">');
const F = new Function(`${engine[1]}; return FishRoyale;`)();

const PRO = { think: 0.7, react: 0.4, err: 0.03, attackAt: 8 };
const newMatch = (seed = 1, a = F.STARTER, b = F.STARTER) => F.create({ seed, decks: [a, b] });

function playMatch(seed, a, b, levels = [PRO, PRO], each = () => {}) {
  const g = newMatch(seed, a, b);
  const bots = levels.map((l) => F.makeBot(l));
  for (let i = 0; i < 9000 && !g.over; i++) {
    F.botStep(g, 0, bots[0]);
    F.botStep(g, 1, bots[1]);
    F.step(g);
    each(g);
    g.events.length = 0;
  }
  return g;
}
const run = (g, seconds) => { for (let i = 0; i < seconds * 30 && !g.over; i++) F.step(g); };

describe('Fish Royale: three lanes', () => {
  it('has a sea lane in the middle and land on both sides', () => {
    for (let y = 0; y <= F.H; y += 20) {
      assert.strictEqual(F.laneAt(F.CX, y), 1);
      assert.strictEqual(F.laneAt(20, y), 0);
      assert.strictEqual(F.laneAt(F.W - 20, y), 2);
    }
  });

  it('gives each side one tower per lane and a clam at the end of the sea lane', () => {
    const g = newMatch();
    for (const side of [0, 1]) {
      const own = g.towers.filter((t) => t.side === side);
      assert.deepStrictEqual(own.map((t) => [t.tower, t.lane]), [['castle', 0], ['gate', 1], ['castle', 2], ['clam', 1]]);
      for (const t of own) assert.strictEqual(F.laneAt(t.x, t.y), t.lane);
    }
  });

  it('puts sea cards in the middle, land cards outside, and the rest wherever the player points', () => {
    const g = newMatch();
    for (const id of F.CARD_IDS) {
      for (const x of [30, F.CX - 5, F.CX + 5, F.W - 30]) {
        const lane = F.snap(g, 0, id, x, 400).lane;
        const terrain = F.CARDS[id].terrain;
        if (terrain === 'sea') assert.strictEqual(lane, 1, id);
        else if (terrain === 'land') assert.notStrictEqual(lane, 1, id);
        else assert.strictEqual(lane, F.laneAt(x, 400), id);
      }
    }
  });

  it('keeps units on the own half until the tower of that lane has fallen', () => {
    const g = newMatch();
    assert.ok(F.snap(g, 0, 'otter', 60, 100).y > F.MID);
    assert.ok(F.snap(g, 1, 'otter', 60, 500).y < F.MID);
    F.laneTower(g, 1, 0).dead = true;
    assert.ok(F.snap(g, 0, 'otter', 60, 100).y < F.MID, 'the lane opens');
    assert.ok(F.snap(g, 0, 'otter', F.W - 60, 100).y > F.MID, 'the other lanes stay closed');
    assert.ok(F.snap(g, 0, 'wave', 60, 100).y === 100, 'spells work anywhere');
  });

  it('never lets a swimmer on land or a walker into the water', () => {
    playMatch(5, F.RIVALS[3].deck, F.RIVALS[0].deck, [PRO, PRO], (g) => {
      for (const u of g.units) {
        assert.ok(Number.isFinite(u.x) && Number.isFinite(u.y));
        const off = Math.abs(u.x - F.CX) - F.waterHalf(u.y);
        if (u.terrain === 'sea') assert.ok(off < 0, `${u.card} left the water`);
        if (u.terrain === 'land') assert.ok(off > 0, `${u.card} went into the water`);
      }
    });
  });

  it('lets every kind of unit reach the clam once its lane tower is gone', () => {
    for (const [id, x, lane] of [['fiddler', 60, 0], ['hermit', F.W - 60, 2], ['coconut', 60, 0], ['herring', F.CX, 1], ['turtle', F.CX, 1], ['otter', 60, 0], ['gull', F.W - 60, 2]]) {
      const g = newMatch();
      g.towers.forEach((t) => { if (t.side === 1) t.dmg = 0; });
      F.laneTower(g, 1, lane).dead = true;
      F.spawn(g, 0, id, x, 300, lane);
      run(g, 45);
      assert.ok(F.clamOf(g, 1).hp < F.TOWERS.clam.hp, `${id} must hit the clam`);
    }
  });
});

describe('Fish Royale: rules', () => {
  it('fills the tide, never above the maximum, and doubles it in the spring tide', () => {
    const g = newMatch();
    run(g, 5);
    assert.ok(Math.abs(g.sides[0].tide - (F.RULES.tideStart + 5 / F.RULES.tideEvery)) < 0.05);
    run(g, 60);
    assert.strictEqual(g.sides[0].tide, F.RULES.tideMax);
    run(g, F.RULES.match - F.RULES.spring - 64);
    assert.strictEqual(g.phase, 'spring');
    g.sides[0].tide = 0;
    run(g, 5);
    assert.ok(Math.abs(g.sides[0].tide - 10 / F.RULES.tideEvery) < 0.05);
  });

  it('takes the cost, moves the card to the end and refuses cards that are too expensive', () => {
    const g = newMatch(3);
    const id = g.sides[0].hand[0];
    g.sides[0].tide = F.CARDS[id].cost - 0.1;
    assert.strictEqual(F.play(g, 0, 0, 60, 400), false);
    g.sides[0].tide = 10;
    const next = g.sides[0].queue[0];
    assert.strictEqual(F.play(g, 0, 0, 60, 400), true);
    assert.strictEqual(g.sides[0].tide, 10 - F.CARDS[id].cost);
    assert.strictEqual(g.sides[0].hand[0], next);
    assert.strictEqual(g.sides[0].queue.at(-1), id);
  });

  it('gives the computer exactly the same tide as the player', () => {
    for (const R of F.RIVALS) {
      const g = playMatch(11, F.STARTER, R.deck, [PRO, R]);
      const calm = Math.min(g.t, F.RULES.match - F.RULES.spring);
      const income = F.RULES.tideStart + (calm + (g.t - calm) * F.RULES.springFactor) / F.RULES.tideEvery;
      for (const s of g.sides) assert.ok(s.spent + s.tide <= income + 0.1, `${R.id} must not cheat`);
    }
  });

  it('only lets cards marked for it hit flyers', () => {
    const g = newMatch();
    const [bird] = F.spawn(g, 1, 'pelican', 60, 330, 0);
    bird.dmg = 0; bird.speed = 0;
    g.towers.forEach((t) => { t.dmg = 0; });
    F.spawn(g, 0, 'hermit', 60, 340, 0);
    run(g, 6);
    assert.strictEqual(bird.hp, bird.max, 'a walker cannot reach it');
    F.spawn(g, 0, 'shrimp', 60, 370, 0);
    run(g, 6);
    assert.ok(bird.hp < bird.max, 'a shooter can');
  });

  it('opens the clam when a tower falls and ends the match when the clam breaks', () => {
    const g = newMatch();
    assert.strictEqual(F.clamOf(g, 1).awake, false);
    F.laneTower(g, 1, 0).hp = 1;
    F.spawn(g, 0, 'skipper', 58, 170, 0);
    run(g, 4);
    assert.strictEqual(F.laneTower(g, 1, 0).dead, true);
    assert.strictEqual(F.clamOf(g, 1).awake, true);
    assert.strictEqual(g.sides[0].pearls, 1);
    F.clamOf(g, 1).hp = 1;
    F.spawn(g, 0, 'shrimp', 100, 110, 0);
    run(g, 8);
    assert.deepStrictEqual([g.over, g.winner, g.reason], [true, 0, 'clam']);
  });

  it('plays the same match again for the same seed', () => {
    const [a, b] = [1, 2].map(() => playMatch(42));
    assert.deepStrictEqual([a.t, a.winner, a.sides[0].spent, a.sides[1].spent], [b.t, b.winner, b.sides[0].spent, b.sides[1].spent]);
  });

  it('always finishes in time with a matching result', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const g = playMatch(seed, F.STARTER, F.RIVALS[seed % 5].deck, [PRO, F.RIVALS[seed % 5]]);
      assert.ok(g.over && g.t <= F.RULES.match + F.RULES.storm + 0.1);
      const [p, q] = g.sides.map((s) => s.pearls);
      if (g.reason === 'time') assert.strictEqual(g.winner, p > q ? 0 : 1);
      if (g.reason === 'weakest') assert.strictEqual(p, q);
    }
  });

  it('makes the first rival easier than the last one', () => {
    const casual = { think: 2, react: 1.4, err: 0.3, attackAt: 8 };
    const wins = [0, 4].map((r) => {
      let n = 0;
      for (let seed = 1; seed <= 30; seed++) if (playMatch(seed * 7, F.STARTER, F.RIVALS[r].deck, [casual, F.RIVALS[r]]).winner === 0) n++;
      return n;
    });
    assert.ok(wins[0] >= 18, `a casual player should usually beat the first rival, won ${wins[0]} of 30`);
    assert.ok(wins[0] > wins[1], `first ${wins[0]}, last ${wins[1]}`);
  });
});

describe('Fish Royale: cards and page', () => {
  it('has valid decks and every card can be earned', () => {
    const earned = [...F.STARTER, ...F.RIVALS.flatMap((r) => r.gives)];
    assert.deepStrictEqual([...earned].sort(), [...F.CARD_IDS].sort());
    for (const deck of [F.STARTER, ...F.RIVALS.map((r) => r.deck)]) {
      assert.strictEqual(new Set(deck).size, F.RULES.deck);
      for (const id of deck) assert.ok(F.CARDS[id], id);
      for (const terrain of ['sea', 'land']) {
        const usable = deck.filter((id) => ['both', 'air', terrain].includes(F.CARDS[id].terrain));
        assert.ok(usable.length >= 3, `deck must be playable on ${terrain}`);
      }
    }
    for (const r of F.RIVALS) for (const id of r.gives) assert.ok(r.deck.includes(id), `${r.id} must play what they give`);
  });

  it('names, explains and draws every card in both languages', () => {
    for (const id of F.CARD_IDS) {
      const entry = html.match(new RegExp(`^\\s*${id}: \\{ de: (\\[.*\\]), en: (\\[.*\\]) \\}`, 'm'));
      assert.ok(entry, `${id} needs texts`);
      for (const list of entry.slice(1)) assert.strictEqual(new Function(`return ${list}`)().length, 3, id);
      assert.match(html, new RegExp(`^\\s*${id}: function \\(c`, 'm'), `${id} needs a drawing`);
    }
  });

  it('has the same text keys in German and English', () => {
    const T = new Function(`return ${html.match(/var T = (\{[\s\S]*?\n {4}\});/)[1]}`)();
    assert.deepStrictEqual(Object.keys(T.de), Object.keys(T.en));
    for (const [, key] of html.matchAll(/data-(?:t|label)="(\w+)"/g)) assert.ok(T.de[key], `missing text ${key}`);
  });

  it('loads nothing from outside and keeps names of other games out', () => {
    assert.doesNotMatch(html, /(?:src|href)="(?:https?:)?\/\//);
    assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|@import/);
    assert.doesNotMatch(html, /clash|supercell|elixi?e?r|hog rider/i);
  });
});
