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

describe('Fish Royale: abilities', () => {
  // A quiet field: towers do not shoot, so only the cards act.
  const quiet = () => { const g = newMatch(); g.towers.forEach((t) => { t.dmg = 0; }); return g; };
  const dummy = (g, id, x, y) => { const us = F.spawn(g, 1, id, x, y, F.laneAt(x, y)); us.forEach((u) => { u.speed = 0; u.dmg = 0; }); return us; };

  it('lets the swordfish hit harder after a run-up', () => {
    const blow = (y) => {
      const g = quiet();
      const [wall] = dummy(g, 'turtle', F.CX, 240);
      F.spawn(g, 0, 'sword', F.CX, y);
      for (let i = 0; i < 600 && wall.hp === wall.max; i++) F.step(g);
      return Math.round(wall.max - wall.hp);
    };
    assert.strictEqual(blow(275), F.CARDS.sword.dmg);
    assert.strictEqual(blow(400), Math.round(F.CARDS.sword.dmg * F.CARDS.sword.heavy));
  });

  it('lets the cleaner wrasse heal friends but never attack or overheal', () => {
    const g = quiet();
    const [friend] = F.spawn(g, 0, 'turtle', F.CX, 380);
    friend.speed = 0; friend.hp -= 100;
    const [foe] = dummy(g, 'puffer', F.CX, 330);
    F.spawn(g, 0, 'cleaner', F.CX, 410);
    friend.dmg = 0;
    run(g, 12);
    assert.strictEqual(friend.hp, friend.max);
    assert.strictEqual(foe.hp, foe.max);
  });

  it('gives extra tide from an oyster bed, which then disappears', () => {
    const plain = quiet(), rich = quiet();
    for (const g of [plain, rich]) g.sides[0].tide = 0;
    const [bed] = F.spawn(rich, 0, 'oyster', F.CX, 400);
    run(plain, 14); run(rich, 14);
    assert.strictEqual(rich.sides[0].gifts, 2);
    assert.ok(Math.abs(rich.sides[0].tide - plain.sides[0].tide - 2) < 0.01);
    run(rich, F.CARDS.oyster.life);
    assert.strictEqual(bed.dead, true);
  });

  it('lets the octopus hit everyone around, and jellyfish stun', () => {
    const g = quiet();
    const crowd = dummy(g, 'fiddler', 60, 300);
    F.spawn(g, 0, 'octopus', 60, 318, 0);
    for (let i = 0; i < 150 && crowd.every((u) => u.hp === u.max); i++) F.step(g);
    assert.strictEqual(crowd.filter((u) => u.hp < u.max).length, 3, 'one whirl hits all three');
    const h = quiet();
    const [slow] = dummy(h, 'turtle', F.CX, 300);
    F.spawn(h, 0, 'jelly', F.CX, 330);
    let stunned = false;
    for (let i = 0; i < 300; i++) { F.step(h); stunned ||= slow.stun > 0; }
    assert.ok(stunned);
  });

  it('drops coconuts on flyers, while a wave leaves them dry', () => {
    for (const [id, hit] of [['rain', true], ['wave', false]]) {
      const g = quiet();
      const birds = dummy(g, 'gull', 60, 300);
      g.sides[0].hand[0] = id; g.sides[0].tide = 10;
      assert.ok(F.play(g, 0, 0, 60, 300));
      run(g, 1.5);
      assert.strictEqual(birds.some((b) => b.hp < b.max), hit, id);
    }
  });

  it('lets units slip past their own buildings', () => {
    for (const id of ['otter', 'turtle', 'archer', 'skipper']) {
      const g = quiet();
      const at = F.snap(g, 0, 'urchin', F.CX, 330);
      F.spawn(g, 0, 'urchin', at.x, at.y);
      const us = F.spawn(g, 0, id, F.CX, 360);
      run(g, 9);
      assert.ok(us.every((u) => u.y < 300), `${id} must not stand behind the sea urchin`);
    }
  });
});

describe('Fish Royale: storm surge, Open Sea and daily tide', () => {
  it('gnaws at all lane towers in the storm surge, so an even match gets decided', () => {
    const g = newMatch();
    run(g, F.RULES.match + 10);
    assert.strictEqual(g.phase, 'storm');
    const lanes = g.towers.filter((t) => t.tower !== 'clam');
    for (const t of lanes) assert.ok(Math.abs(t.max - t.hp - 10 * F.RULES.erode) < 3);
    F.laneTower(g, 1, 2).hp = 40;
    run(g, 5);
    assert.deepStrictEqual([g.over, g.winner, g.reason], [true, 0, 'storm']);
    const even = newMatch();
    run(even, F.RULES.match + F.RULES.storm + 1);
    assert.deepStrictEqual([even.winner, even.reason], [-1, 'storm'], 'two untouched sides draw');
  });

  it('makes opponents on the Open Sea stronger with every mile and only uses cards from reached waters', () => {
    let last = Infinity;
    for (const miles of [0, 200, 450, 700, 900, 2000]) {
      const R = F.seaRival(miles, 5);
      assert.ok(R.err <= last); last = R.err;
      assert.strictEqual(new Set(R.deck).size, F.RULES.deck);
      const known = F.HARBOUR_CARDS.slice(0, Math.floor(miles / F.HARBOUR) + 1);
      for (const id of R.deck) assert.ok(!F.HARBOUR_CARDS.includes(id) || known.includes(id), `${id} at ${miles}`);
    }
    assert.deepStrictEqual(F.seaRival(300, 9), F.seaRival(300, 9), 'the next opponent stays the same until you play');
  });

  it('has a fair daily tide: same day, same rule, same deck for both sides', () => {
    const seen = new Set();
    for (let day = 20000; day < 20060; day++) {
      const D = F.dayTide(day);
      seen.add(D.id);
      assert.deepStrictEqual(D, F.dayTide(day));
      assert.deepStrictEqual(D.deck, D.rival.deck);
      assert.strictEqual(new Set(D.deck).size, F.RULES.deck);
      if (D.id === 'small') assert.ok(D.deck.every((id) => F.CARDS[id].cost <= 3));
      if (D.id === 'big') assert.ok(D.deck.every((id) => F.CARDS[id].cost >= 4));
      assert.ok(D.deck.some((id) => F.CARDS[id].hits === 'all'), 'flyers must be reachable');
    }
    assert.strictEqual(seen.size, F.TIDES.length);
  });

  it('plays every daily rule to the end', () => {
    for (let day = 0; day < F.TIDES.length; day++) {
      const D = F.dayTide(day);
      const g = F.create({ seed: D.seed, decks: [D.deck, D.deck], rules: D.rules });
      const bots = [F.makeBot(PRO), F.makeBot(D.rival)];
      for (let i = 0; i < 9000 && !g.over; i++) { F.botStep(g, 0, bots[0]); F.botStep(g, 1, bots[1]); F.step(g); }
      assert.ok(g.over, D.id);
    }
  });

  it('opens the sea lane without letting anyone deploy at the clam when the gates are gone', () => {
    const g = F.create({ seed: 1, decks: [F.STARTER, F.STARTER], rules: { openGates: true } });
    assert.strictEqual(F.clamOf(g, 1).awake, true);
    assert.deepStrictEqual(g.sides.map((s) => s.pearls), [0, 0]);
    assert.ok(F.snap(g, 0, 'herring', F.CX, 100).y > F.MID);
  });
});

describe('Fish Royale: advice', () => {
  it('says what a deck lacks', () => {
    assert.deepStrictEqual(F.deckGaps(F.STARTER), []);
    assert.deepStrictEqual(F.deckGaps(['fiddler', 'hermit', 'coconut', 'hopper', 'otter', 'heron', 'wave', 'skipper']), ['air', 'sea']);
    assert.ok(F.deckGaps(['coconut', 'turtle', 'pelican', 'octopus', 'ray', 'sword', 'oyster', 'skipper']).includes('cost'));
  });

  it('names the card that hurt the towers most and one of your own that helps', () => {
    const g = newMatch();
    F.spawn(g, 1, 'gull', 60, 350, 0);
    run(g, 20);
    const own = [...F.STARTER, 'urchin'];
    const r = F.review(g, 0, own);
    assert.deepStrictEqual([r.worst, r.threat, r.help, r.inDeck], ['gull', 'air', 'urchin', false]);
    assert.ok(Math.abs(g.sides[1].marks.gull - (F.TOWERS.castle.hp - F.laneTower(g, 0, 0).hp)) < 0.01, 'the damage adds up');
    const w = F.review(g, 1, own);
    assert.strictEqual(w.best, 'gull');
    assert.ok(w.full > 5, 'nobody placed a card, so the tide was full');
  });

  it('knows an answer to every threatening card, and the answer reaches the same lane', () => {
    for (const id of F.CARD_IDS) {
      const g = newMatch();
      g.sides[1].marks[id] = 100;
      const r = F.review(g, 0, F.CARD_IDS);
      if (!r.threat) continue;
      assert.ok(r.help, id);
      const [a, b] = [F.CARDS[id].terrain, F.CARDS[r.help].terrain];
      assert.ok(!(a === 'sea' && b === 'land') && !(a === 'land' && b === 'sea'), `${r.help} cannot reach ${id}`);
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
    const earned = [...F.STARTER, ...F.RIVALS.flatMap((r) => r.gives), ...F.HARBOUR_CARDS];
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
    const TIDE = new Function(`return ${html.match(/var TIDE = (\{[\s\S]*?\n {4}\});/)[1]}`)();
    assert.deepStrictEqual(Object.keys(TIDE).sort(), F.TIDES.map((t) => t.id).sort());
    for (const [, key] of html.matchAll(/data-(?:t|label)="(\w+)"/g)) assert.ok(T.de[key], `missing text ${key}`);
  });

  it('loads nothing from outside and keeps names of other games out', () => {
    assert.doesNotMatch(html, /(?:src|href)="(?:https?:)?\/\//);
    assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|@import/);
    assert.doesNotMatch(html, /clash|supercell|elixi?e?r|hog rider/i);
  });
});

describe('Fish Royale: Flaschenpost', () => {
  const Quiz = new Function(`${html.match(/<script id="quizlogic">([\s\S]*?)<\/script>/)[1]}; return FishQuiz;`)();
  const ASK = JSON.parse(html.match(/<script type="application\/json" id="questions">([\s\S]*?)<\/script>/)[1]);

  it('has complete questions in both languages that fit a phone', () => {
    assert.ok(ASK.q.length >= 300, `${ASK.q.length} questions`);
    assert.strictEqual(new Set(ASK.q.map((q) => q.id)).size, ASK.q.length);
    for (const q of ASK.q) {
      assert.ok(q.level >= 1 && q.level <= 5, q.id);
      for (const lang of ['de', 'en']) {
        assert.ok(ASK.cats[q.cat][lang], `${q.cat} needs a name`);
        const { q: text, a, why } = q[lang];
        assert.ok(text.length <= 110 && why.length <= 160, q.id);
        assert.strictEqual(new Set(a).size, 4, q.id);
        for (const x of a) assert.ok(x.length <= 32, `${q.id}: ${x}`);
      }
    }
    for (const cat of new Set(ASK.q.map((q) => q.cat))) assert.ok(ASK.q.filter((q) => q.cat === cat).length >= 9, `${cat} needs enough for three rounds`);
  });

  it('never repeats a question before the category is used up, then brings back the wrong ones first', () => {
    const s = Quiz.clean(), rnd = F.makeRng(3), cat = ASK.q[0].cat, all = ASK.q.filter((q) => q.cat === cat), seen = new Set();
    for (let i = 0; i < Math.floor(all.length / 3); i++) for (const q of Quiz.draw(ASK.q, s, cat, rnd)) {
      assert.ok(!seen.has(q.id), q.id);
      seen.add(q.id);
      Quiz.answer(s, q, seen.size !== 5);
    }
    const wrong = s.miss[0];
    for (const q of all) if (!seen.has(q.id)) Quiz.answer(s, q, true);
    assert.ok(Quiz.draw(ASK.q, s, cat, rnd).some((q) => q.id === wrong));
  });

  it('gets harder after right answers and easier after wrong ones', () => {
    const q = ASK.q[0], up = Quiz.clean(), down = Quiz.clean();
    for (let i = 0; i < 20; i++) { Quiz.answer(up, q, true); Quiz.answer(down, q, false); }
    assert.deepStrictEqual([up.lvl[q.cat], down.lvl[q.cat]], [5, 1]);
    assert.deepStrictEqual([up.right, down.right, down.miss], [20, 0, [q.id]]);
  });

  it('offers three different categories and mixes the answers', () => {
    const rnd = F.makeRng(8), firsts = new Set();
    for (let i = 0; i < 40; i++) {
      assert.strictEqual(new Set(Quiz.offer(ASK.q, Quiz.clean(), rnd)).size, 3);
      const o = Quiz.order(rnd);
      assert.deepStrictEqual([...o].sort(), [0, 1, 2, 3]);
      firsts.add(o[0]);
    }
    assert.strictEqual(firsts.size, 4);
  });

  it('gives tide for the start of the next duel, never more than three, and survives damaged saves', () => {
    const s = Quiz.clean();
    Quiz.reward(s, 2); Quiz.reward(s, 1);
    assert.strictEqual(s.wind, 2, 'bottles do not add up, the better one counts');
    assert.strictEqual(Quiz.reward(s, 3), Quiz.MAX_WIND);
    const g = F.create({ seed: 1, decks: [F.STARTER, F.STARTER], wind: [s.wind, 0] });
    assert.deepStrictEqual(g.sides.map((x) => x.tide), [F.RULES.tideStart + 3, F.RULES.tideStart]);
    assert.deepStrictEqual(Quiz.clean({ wind: 99, right: 'x', lvl: { a: 40 }, seen: [1, 'b'], miss: null }), { wind: 3, right: 0, asked: 0, lvl: { a: 5 }, seen: ['b'], miss: [] });
  });
});
