import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

// pwnd: build a village in a pond, train animals, attack computer villages.
// The rules live in <script id="pwnd-engine"> without any DOM access, so whole battles run here.
const dir = path.join(process.cwd(), 'apps', 'pwnd');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const block = (id) => {
  const found = html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`));
  assert.ok(found, `index.html must contain <script id="${id}">`);
  return found[1];
};
const root = {};
new Function('globalThis', 'window', block('pwnd-engine'))(root, root);
new Function('globalThis', 'window', block('pwnd-text'))(root, root);
const E = root.PwndEngine;
const T = root.PwndText;

const T0 = 1_800_000_000_000;
const HOUR = 3_600_000;
const fresh = (seed = 7) => E.newVillage(T0, seed);
const rich = (s) => { for (const k of E.RESOURCES) s.res[k] = 1e6; return s; };
const freeSpot = (s, type) => {
  for (let y = 0; y < E.GRID; y++) for (let x = 0; x < E.GRID; x++) if (!E.placeError(s, type, x, y)) return [x, y];
  throw new Error(`no room for ${type}`);
};
const put = (s, type, now) => E.build(s, type, ...freeSpot(s, type), now);
const finish = (s) => { const at = s.last + 48 * HOUR; E.advance(s, at); return at; };
const levels = (n) => Object.fromEntries(E.TROOP_TYPES.map((t) => [t, n]));

// A village as a careful player could have built it at this core level.
function grown(core, seed = 5) {
  const s = fresh(seed);
  s.obstacles = [];
  s.buildings = E.makeBase({ core, fill: 1, walls: 1, seed }).buildings
    .map((b, i) => ({ id: i + 1, type: b.type, x: b.x, y: b.y, lv: b.lv, acc: 0, t0: T0 }));
  s.nextId = s.buildings.length + 1;
  const cap = E.capacity(s);
  for (const k of E.STORED) s.res[k] = Math.floor(cap[k] / 2);
  return s;
}
function attack(s, base, army, seed = 3) {
  const B = E.simulate({ base, army, troopLv: s.troopLv, seed }, E.foxPlan(base, army, seed));
  return { B, out: E.finishAttack(s, base, B, s.last) };
}

describe('pwnd: the village', () => {
  it('starts small, with four stored resources and love, and nothing overlaps', () => {
    const s = fresh();
    assert.deepStrictEqual(E.RESOURCES, ['energy', 'water', 'air', 'honey', 'love']);
    assert.strictEqual(E.coreLevel(s), 1);
    assert.strictEqual(E.builders(s), 2);
    for (const b of s.buildings) assert.strictEqual(E.placeError(s, b.type, b.x, b.y, b.id), null, b.type);
  });

  it('builds with cost, time and a free builder', () => {
    const s = fresh();
    const water = s.res.water;
    const r = put(s, 'spawn_pool', T0);
    assert.ok(r.ok);
    assert.strictEqual(s.res.water, water - 150);
    assert.strictEqual(E.poolLevel(s), 0, 'not ready yet');
    assert.strictEqual(E.freeBuilders(s), 1);
    E.advance(s, T0 + 9_000);
    assert.strictEqual(E.poolLevel(s), 0);
    E.advance(s, T0 + 10_000);
    assert.strictEqual(E.poolLevel(s), 1);
    assert.strictEqual(E.freeBuilders(s), 2);
  });

  it('refuses occupied tiles, missing resources, too many copies and too few builders', () => {
    const s = rich(fresh());
    assert.strictEqual(E.build(s, 'camp', 12, 12, T0).err, 'collision');
    assert.strictEqual(E.build(s, 'camp', 26, 26, T0).err, 'bounds');
    assert.strictEqual(put(s, 'reed_windmill', T0).err, 'limit');
    assert.ok(put(s, 'camp', T0).ok && put(s, 'spawn_pool', T0).ok);
    assert.strictEqual(put(s, 'pebble_sling', T0).err, 'builders');
    const poor = fresh();
    poor.res.water = 10;
    assert.strictEqual(put(poor, 'camp', T0).err, 'cost');
    assert.strictEqual(poor.res.water, 10, 'a refused order costs nothing');
  });

  it('upgrades step by step, never above the pond core', () => {
    const s = rich(fresh());
    const lily = s.buildings.find((b) => b.type === 'solar_lily');
    assert.strictEqual(E.upgrade(s, lily.id, T0).err, 'core');
    const core = s.buildings.find((b) => b.type === 'core');
    assert.ok(E.upgrade(s, core.id, T0).ok);
    finish(s);
    assert.strictEqual(E.coreLevel(s), 2);
    rich(s);
    assert.ok(E.upgrade(s, lily.id, s.last).ok);
    finish(s);
    assert.strictEqual(lily.lv, 2);
  });

  it('every building can be reached: its first level opens at some core level', () => {
    for (const t of E.BUILDING_TYPES) {
      const d = E.BUILDINGS[t];
      assert.ok(d.limit[E.MAX_CORE - 1] > 0, t);
      for (let i = 1; i < d.limit.length; i++) assert.ok(d.limit[i] >= d.limit[i - 1], `${t} limit never shrinks`);
    }
  });

  it('every price fits into fully built stores of the core level that allows it', () => {
    for (let core = 1; core <= E.MAX_CORE; core++) {
      const s = grown(core);
      for (const b of s.buildings) if (/_jar$/.test(b.type)) b.lv = core;
      const cap = E.capacity(s);
      const fits = (cost, what) => { for (const k of E.STORED) assert.ok((cost[k] || 0) <= cap[k], `${what} at core ${core}: ${cost[k]} ${k} > ${cap[k]}`); };
      for (const b of s.buildings) { const i = E.upgradeInfo(s, b); if (i.state === 'ok') fits(i.cost, b.type); }
      for (const t of E.TROOP_TYPES) { const i = E.researchInfo(s, t); if (i.state === 'ok') fits(i.cost, t); }
    }
  });

  it('produces while the player is away, but only up to the buffer', () => {
    const s = fresh();
    const lily = s.buildings.find((b) => b.type === 'solar_lily');
    lily.acc = 0;
    assert.strictEqual(Math.round(E.pending(s, lily, T0 + HOUR)), Math.round(E.rateOf(s, lily)));
    assert.strictEqual(E.pending(s, lily, T0 + 1000 * HOUR), E.BUILDINGS.solar_lily.buffer[0]);
    const before = s.res.energy;
    const r = E.collect(s, lily.id, T0 + HOUR);
    assert.ok(r.ok);
    assert.strictEqual(s.res.energy, before + r.n);
    assert.ok(E.pending(s, lily, T0 + HOUR) < 1);
  });

  it('never fills a store above its limit', () => {
    const s = fresh();
    const cap = E.capacity(s);
    E.gain(s, { energy: 1e9, water: 1e9 });
    assert.strictEqual(s.res.energy, cap.energy);
    assert.strictEqual(s.res.water, cap.water);
    assert.strictEqual(E.collect(s, s.buildings.find((b) => b.type === 'solar_lily').id, T0).err, 'full');
  });

  it('rewards good neighbours with a quarter more', () => {
    const s = fresh();
    s.obstacles = [];
    const lily = s.buildings.find((b) => b.type === 'solar_lily');
    const pool = s.buildings.find((b) => b.type === 'spring_pool');
    assert.strictEqual(E.rateOf(s, lily), 400);
    assert.ok(E.move(s, pool.id, lily.x, lily.y + 3, T0).ok);
    assert.strictEqual(E.rateOf(s, lily), 500);
  });

  it('gives every goal once', () => {
    const s = fresh();
    E.collect(s, s.buildings.find((b) => b.type === 'solar_lily').id, T0);
    assert.ok(E.claimQuest(s, 'collect').ok);
    assert.strictEqual(E.claimQuest(s, 'collect').ok, false);
  });
});

describe('pwnd: animals and battles', () => {
  it('trains one after the other, also offline, and stops at the camp limit', () => {
    const s = rich(fresh());
    put(s, 'camp', T0); put(s, 'spawn_pool', T0);
    let now = finish(s);
    const r = E.train(s, 'frog', 50, now);
    assert.strictEqual(r.n, 20);
    assert.strictEqual(E.train(s, 'frog', 1, now).err, 'room');
    E.advance(s, now += 5_000);
    assert.strictEqual(s.troops.frog, 1);
    E.advance(s, now += HOUR);
    assert.strictEqual(s.troops.frog, 20);
    assert.strictEqual(E.train(s, 'turtle', 1, now).err, 'level');
  });

  it('plays the same battle twice from the same start', () => {
    const base = E.stageBase('s7');
    const army = { turtle: 4, frog: 14, archerfish: 14, muskrat: 3, otter: 6 };
    const play = () => E.simulate({ base, army, troopLv: levels(2), seed: 9 }, E.foxPlan(base, army, 9)).result();
    assert.deepStrictEqual(play(), play());
  });

  it('a replay shows exactly what happened', () => {
    const s = grown(3);
    const base = E.raidBase(s);
    const { B, out } = attack(s, base, { frog: 30, archerfish: 20 });
    const r = out.report.replay;
    const army = {};
    for (const e of r.log) army[e[1]] = (army[e[1]] || 0) + 1;
    const again = E.simulate({ base: r.base, army, troopLv: r.lv, seed: r.seed }, r.log, r.ticks);
    assert.deepStrictEqual(again.result(), B.result());
  });

  it('only lets animals start outside the village', () => {
    const base = E.stageBase('s3');
    const B = E.createBattle({ base, army: { frog: 5 }, troopLv: levels(1), seed: 1 });
    const core = base.buildings.find((b) => b.type === 'core');
    assert.strictEqual(B.canDeploy(core.x + 1, core.y + 1), false);
    assert.strictEqual(B.canDeploy(-5, -5), true);
    assert.strictEqual(B.canDeploy(-20, 5), false);
  });

  it('the first fox village falls to a first army, the last one does not', () => {
    const wins = (id, army, lv) => [1, 2, 3, 4, 5].map((seed) => {
      const base = E.stageBase(id);
      return E.simulate({ base, army, troopLv: levels(lv), seed }, E.foxPlan(base, army, seed)).result().blossoms;
    });
    assert.ok(wins('s1', { frog: 20 }, 1).every((n) => n > 0));
    assert.ok(wins('s12', { frog: 20 }, 1).every((n) => n === 0));
    assert.ok(wins('s12', { turtle: 6, muskrat: 5, archerfish: 24, dragonfly: 4, pike: 5 }, 4).some((n) => n > 0), 's12 can be won');
  });

  it('opens fox villages in order and hands out their loot only once', () => {
    const s = grown(5);
    for (const k of E.STORED) s.res[k] = 0;
    assert.strictEqual(E.stageOpen(s, 's1'), true);
    assert.strictEqual(E.stageOpen(s, 's2'), false);
    const army = { pike: 8, archerfish: 24 };
    const first = attack(s, E.stageBase('s1', s), army);
    assert.strictEqual(first.B.result().blossoms, 3);
    assert.strictEqual(E.stageOpen(s, 's2'), true);
    assert.strictEqual(first.out.got.energy, 500);
    const second = attack(s, E.stageBase('s1', s), army);
    assert.strictEqual(second.out.got.energy || 0, 0);
    assert.strictEqual(second.out.extra.love || 0, 0);
  });

  it('raids bring loot and pearls, and a lost raid costs pearls but never below zero', () => {
    const s = grown(3);
    s.pearls = 5;
    const won = attack(s, E.raidBase(s), { turtle: 5, archerfish: 25, frog: 15 });
    assert.ok(won.B.result().blossoms > 0 && s.pearls > 5);
    s.pearls = 2;
    attack(s, E.raidBase(s), { frog: 1 });
    assert.strictEqual(s.pearls, 0);
  });

  it('computer villages are legal: nothing overlaps and no limit is broken', () => {
    const s = fresh();
    s.obstacles = [];
    for (let i = 0; i < 40; i++) {
      const core = 1 + (i % 5);
      const base = E.makeBase({ core, fill: 0.5 + (i % 6) / 10, walls: (i % 4) / 3, seed: i * 31 + 1 });
      s.buildings = base.buildings.map((b, n) => ({ ...b, id: n + 1 }));
      for (const b of s.buildings) {
        assert.strictEqual(E.placeError(s, b.type, b.x, b.y, b.id), null, `${b.type} in village ${i}`);
        assert.ok(E.countOf(s, b.type) <= E.BUILDINGS[b.type].limit[core - 1], b.type);
      }
    }
  });
});

describe('pwnd: the fox while the player is away', () => {
  it('stays away from beginners, from shielded villages and after short breaks', () => {
    const start = fresh();
    start.shield = 0;
    assert.strictEqual(E.comeBack(start, T0 + 50 * HOUR).raid, null, 'core 1');
    const shielded = grown(3);
    shielded.shield = T0 + 100 * HOUR;
    assert.strictEqual(E.comeBack(shielded, T0 + 50 * HOUR).raid, null, 'shield');
    const short = grown(3);
    short.shield = 0;
    assert.strictEqual(E.comeBack(short, T0 + 2 * HOUR).raid, null, 'two hours');
  });

  it('comes at most once, takes a limited share, never love, and leaves a shield', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = grown(2 + (seed % 4), seed);
      s.shield = 0;
      s.res.love = 77;
      const before = { ...s.res };
      const out = E.comeBack(s, T0 + 30 * 24 * HOUR);
      assert.ok(out.raid, 'one visit');
      assert.strictEqual(s.reports.length, 1);
      assert.strictEqual(s.res.love, 77);
      for (const k of E.STORED) {
        assert.ok(s.res[k] >= Math.floor(before[k] * 0.5), `${k} is not emptied`);
        assert.ok(s.res[k] >= 0);
      }
      assert.ok(s.shield > out.raid.at);
      assert.ok(s.buildings.every((b) => b.lv > 0), 'buildings stay');
    }
  });

  it('survives a device clock that was set back', () => {
    const s = rich(fresh());
    put(s, 'camp', T0);
    E.advance(s, T0 - 30 * HOUR);
    assert.strictEqual(s.last, T0 - 30 * HOUR);
    E.advance(s, T0 - 30 * HOUR + 15_000);
    assert.ok(E.armyRoom(s) > 0);
  });
});

describe('pwnd: weather and traps', () => {
  const rich = (core) => {
    const s = fresh();
    s.buildings.find((b) => b.type === 'core').lv = core;
    s.buildings.push({ id: s.nextId++, type: 'weather_frog', x: 1, y: 1, lv: core - 1, acc: 0, t0: T0 });
    for (const k of E.STORED) s.res[k] = 50000;
    return s;
  };
  const base = (buildings, kind) => ({ kind, core: 1, loot: {}, buildings: [{ type: 'core', x: 12, y: 12, lv: 1 }, ...buildings] });

  it('makes weather one after the other, never more than there are places', () => {
    const s = rich(3); // frog level 2: rain and waterspout, two places
    assert.strictEqual(E.brew(s, 'wind', T0).err, 'frogLevel');
    assert.ok(E.brew(s, 'rain', T0).ok);
    assert.ok(E.brew(s, 'spout', T0).ok);
    assert.strictEqual(E.brew(s, 'rain', T0).err, 'places');
    E.advance(s, T0 + E.WEATHER.rain.time * 1000);
    assert.deepStrictEqual([s.weather.rain, s.weather.spout, s.brew.length], [1, 0, 1]);
    E.advance(s, T0 + (E.WEATHER.rain.time + E.WEATHER.spout.time) * 1000);
    assert.deepStrictEqual([s.weather.rain, s.weather.spout, s.brew.length], [1, 1, 0]);
    assert.strictEqual(E.brew(s, 'rain', s.last).err, 'places');
    assert.strictEqual(E.brew(fresh(), 'rain', T0).err, 'frog');
  });

  it('gives everything back when an order is cancelled, and love finishes it at once', () => {
    const s = rich(3);
    for (const k of E.STORED) s.res[k] = 1000;
    const before = { ...s.res };
    E.brew(s, 'spout', T0);
    E.unbrew(s, 0, T0);
    assert.deepStrictEqual(s.res, before);
    E.brew(s, 'rain', T0);
    assert.ok(E.hurry(s, 'brew', null, T0).ok);
    assert.strictEqual(s.weather.rain, 1);
    assert.ok(s.res.love < before.love);
  });

  it('heals, hurts, speeds up and hides as described', () => {
    const jar = { type: 'dew_jar', x: 20, y: 12, lv: 1 }, sling = { type: 'pebble_sling', x: 12, y: 18, lv: 1 };
    const fight = (cast, ticks, list = [sling]) => {
      const B = E.createBattle({ base: base(list), army: { turtle: 1, rain: 1, spout: 1, wind: 1, mist: 1 }, troopLv: { weather: 2 }, seed: 4 });
      B.deploy('turtle', 13, 24);
      if (cast) assert.ok(B.deploy(...cast).ok);
      for (let i = 0; i < ticks; i++) B.step();
      return B;
    };
    const hurt = fight(null, 60).units[0], healed = fight(['rain', 13, 22], 60).units[0], hidden = fight(['mist', 13, 19], 60).units[0];
    assert.ok(hurt.hp < hurt.max);
    assert.ok(healed.hp > hurt.hp);
    assert.strictEqual(hidden.hp, hidden.max);
    const slow = fight(null, 15, [jar]).units[0], fast = fight(['wind', 13, 23], 15, [jar]).units[0];
    assert.ok(Math.hypot(fast.x - 13, fast.y - 24) > Math.hypot(slow.x - 13, slow.y - 24) * 1.4);
    const B = fight(['spout', 21, 13], 12, [jar]);
    const hit = B.buildings.find((b) => b.type === 'dew_jar');
    assert.strictEqual(hit.max - hit.hp, E.WEATHER.spout.dmg[1]);
    assert.strictEqual(B.deploy('spout', 21, 13).err, 'empty');
  });

  it('keeps traps out of sight, harmless to the wrong animals, and good for one snap', () => {
    const go = (trap, animal, off) => {
      const B = E.createBattle({ base: base([{ type: trap, x: 13, y: 20, lv: 1, off }]), army: { [animal]: 1 }, seed: 4 });
      B.deploy(animal, 13.5, 24);
      for (let i = 0; i < 80; i++) B.step();
      return { B, u: B.units[0], t: B.traps[0] };
    };
    const mussel = go('snap_mussel', 'turtle');
    assert.ok(mussel.t.done);
    assert.strictEqual(mussel.u.max - mussel.u.hp, E.BUILDINGS.snap_mussel.trap.dmg[0]);
    assert.ok(!go('snap_mussel', 'dragonfly').t.done);
    assert.ok(go('dew_web', 'dragonfly').t.done);
    assert.ok(!go('puffball', 'turtle', true).t.done);
    // Traps are no buildings to destroy and block nothing.
    assert.strictEqual(mussel.B.buildings.length, 1);
    assert.ok(mussel.B.canDeploy(13.5, 20.5));
  });

  it('puts traps into stronger computer villages without changing anything else', () => {
    const count = (id) => E.stageBase(id).buildings.filter((b) => E.BUILDINGS[b.type].trap).length;
    assert.strictEqual(count('s1'), 0);
    assert.ok(count('s8') >= 4 && count('s12') >= 10);
  });

  it('replays an attack with weather exactly', () => {
    const s = rich(5);
    const b = E.stageBase('s4', s), army = { frog: 20, rain: 1, spout: 1 }, lv = { ...s.troopLv, weather: 4 };
    const plan = E.foxPlan(b, { frog: 20 }, 3).concat([[60, 'rain', 14, 22], [80, 'spout', 14, 14]]).sort((x, y) => x[0] - y[0]);
    const B = E.simulate({ base: b, army, troopLv: lv, seed: 9 }, plan);
    const out = E.finishAttack(s, b, B, T0);
    assert.strictEqual(s.stats.helped, 2);
    assert.strictEqual(s.lastArmy.rain, undefined);
    const r = E.unpack(E.pack(s)).reports[0].replay, again = {};
    r.log.forEach((e) => { again[e[1]] = (again[e[1]] || 0) + 1; });
    const C = E.simulate({ base: r.base, army: again, troopLv: { ...r.lv, weather: 4 }, seed: r.seed }, r.log);
    assert.strictEqual(C.destruction, B.destruction);
    assert.deepStrictEqual(C.loot, B.loot);
    assert.ok(out.report);
  });
});

describe('pwnd: the quiz duel', () => {
  const bank = JSON.parse(html.match(/<script type="application\/json" id="quiz-questions">([\s\S]*?)<\/script>/)[1]);
  const questions = bank.q;
  // Plays a whole duel; `knows` decides for every question whether the player is right.
  function playDuel(s, knows, now = s.last) {
    const d = E.startDuel(s, now);
    while (d.rounds.length < E.DUEL.rounds) {
      const cat = E.foxPicks(d) ? E.foxTopic(s, d, questions) : E.duelTopics(s, d, questions)[0];
      E.duelRound(s, d, questions, cat);
      for (const item of d.rounds.at(-1).items) assert.ok(E.duelAnswer(s, d, knows(item) ? 0 : 2).ok);
    }
    return { d, out: E.finishDuel(s, d) };
  }

  it('has complete questions in both languages, short enough for a phone', () => {
    assert.ok(questions.length >= 1000);
    assert.ok(Object.keys(bank.cats).length >= 20);
    assert.strictEqual(new Set(questions.map((q) => q.id)).size, questions.length);
    for (const q of questions) {
      assert.ok(bank.cats[q.cat]?.de && bank.cats[q.cat]?.en, q.cat);
      assert.ok(q.level >= 1 && q.level <= 5, q.id);
      for (const l of ['de', 'en']) {
        assert.ok(q[l].q.length > 8 && q[l].q.length <= 110, `${q.id} ${l} question`);
        assert.strictEqual(new Set(q[l].a).size, 4, `${q.id} ${l} answers`);
        for (const a of q[l].a) assert.ok(a.length > 0 && a.length <= 32, `${q.id} ${l}: ${a}`);
        assert.ok(q[l].why.length > 8 && q[l].why.length <= 160, `${q.id} ${l} explanation`);
      }
    }
    for (const c of Object.keys(bank.cats)) assert.ok(questions.filter((q) => q.cat === c).length >= E.DUEL.per, c);
  });

  it('is three rounds of three, with the fox choosing the second topic', () => {
    const { d } = playDuel(fresh(), () => true);
    assert.deepStrictEqual(d.rounds.map((e) => e.by), ['you', 'fox', 'you']);
    assert.strictEqual(new Set(d.rounds.map((e) => e.cat)).size, 3);
    const ids = d.rounds.flatMap((e) => e.items.map((i) => i.id));
    assert.strictEqual(new Set(ids).size, 9);
    for (const e of d.rounds) for (const i of e.items) assert.deepStrictEqual([...i.order].sort(), [0, 1, 2, 3]);
  });

  it('asks new questions before it repeats old ones', () => {
    const s = fresh();
    const asked = new Set();
    for (let n = 0; n < 5; n++) for (const e of playDuel(s, () => false).d.rounds) for (const i of e.items) { assert.ok(!asked.has(i.id), i.id); asked.add(i.id); }
  });

  it('pays supplies three times, then only again after two hours', () => {
    const s = fresh();
    const win = () => { s.res.energy = s.res.water = 0; return playDuel(s, () => true).out; };
    for (let n = 0; n < 3; n++) assert.strictEqual(win().got.energy, 250);
    assert.strictEqual(win().got.energy, undefined);
    E.advance(s, T0 + 2 * HOUR);
    assert.strictEqual(s.quiz.stock, 1);
    E.advance(s, T0 + 90 * HOUR);
    assert.strictEqual(s.quiz.stock, 3);
  });

  it('gives love for every tenth new question, not for known ones', () => {
    const s = fresh();
    s.quiz.stock = 0; s.quiz.next = T0 + 9 * HOUR;
    const love = s.res.love;
    playDuel(s, () => true); playDuel(s, () => true);
    assert.strictEqual(E.knownCount(s), 18);
    assert.strictEqual(s.res.love, love + 5);
    const before = E.knownCount(s);
    s.quiz.known = Object.fromEntries(questions.map((q) => [q.id, 1]));
    playDuel(s, () => true);
    assert.strictEqual(s.res.love, love + 5);
    assert.ok(before);
  });

  it('is fair: a good player usually wins, guessing usually loses, and the fox makes mistakes', () => {
    const tally = (chance) => {
      const s = fresh(3), r = E.rng(9), n = { win: 0, draw: 0, loss: 0 };
      let fox = 0;
      for (let i = 0; i < 60; i++) { s.quiz.wins = 8; const { out } = playDuel(s, () => r() < chance); n[out.res]++; fox += out.fox; }
      return { ...n, fox: fox / 60 };
    };
    const good = tally(0.85), guess = tally(0.25);
    assert.ok(good.win > 40, JSON.stringify(good));
    assert.ok(guess.loss > 35, JSON.stringify(guess));
    assert.ok(good.fox > 2 && good.fox < 7.5, String(good.fox));
  });

  it('counts an answer once and needs all nine for the result', () => {
    const s = fresh();
    const d = E.startDuel(s, T0);
    assert.strictEqual(E.duelAnswer(s, d, 0).ok, false);
    E.duelRound(s, d, questions, E.duelTopics(s, d, questions)[0]);
    for (let i = 0; i < 3; i++) assert.ok(E.duelAnswer(s, d, -1).ok);
    assert.strictEqual(E.duelAnswer(s, d, 0).ok, false);
    assert.strictEqual(E.finishDuel(s, d).ok, false);
    assert.strictEqual(E.duelScore(d).you, 0);
  });
});

describe('pwnd: saving', () => {
  const played = () => {
    const s = grown(4);
    s.shield = 0;
    E.comeBack(s, T0 + 20 * HOUR);
    E.train(s, 'frog', 3, s.last);
    attack(s, E.stageBase('s1', s), { frog: 20 });
    attack(s, E.raidBase(s), { frog: 20 });
    E.upgrade(s, s.buildings.find((b) => b.type === 'pebble_sling').id, s.last);
    return s;
  };

  it('loads exactly what was saved', () => {
    const text = E.pack(played());
    assert.deepStrictEqual(JSON.parse(E.pack(E.unpack(text))), JSON.parse(text));
    assert.deepStrictEqual(JSON.parse(E.pack(E.unpack(E.pack(fresh())))), JSON.parse(E.pack(fresh())));
  });

  it('rejects files that are not a village', () => {
    for (const bad of ['', 'x', 'null', '[]', '{}', '{"v":1}', '{"v":1,"buildings":[],"res":{}}']) assert.strictEqual(E.unpack(bad), null, bad);
  });

  it('never lets foreign text or broken values from a file into the game', () => {
    const text = E.pack(played());
    const paths = [];
    (function walk(o, p) { for (const k of Object.keys(o)) { const q = [...p, k]; if (paths.length < 4000) paths.push(q); if (o[k] && typeof o[k] === 'object') walk(o[k], q); } })(JSON.parse(text), []);
    const step = Math.ceil(paths.length / 400);
    for (const value of ['<img src=x>', null, -5, 1e300, [], {}]) {
      for (let i = 0; i < paths.length; i += step) {
        const o = JSON.parse(text);
        let at = o;
        for (const k of paths[i].slice(0, -1)) at = at[k];
        at[paths[i].at(-1)] = value;
        const s = E.unpack(JSON.stringify(o));
        if (!s) continue;
        const where = `${paths[i].join('.')} = ${JSON.stringify(value)}`;
        assert.ok(!E.pack(s).includes('<img'), where);
        E.advance(s, s.last + HOUR);
        for (const k of E.RESOURCES) assert.ok(s.res[k] >= 0 && Number.isFinite(s.res[k]), where);
      }
    }
  });
});

describe('pwnd: the page', () => {
  it('is self-contained: no external scripts, styles, fonts or requests', () => {
    assert.doesNotMatch(html, /<script[^>]+src=/i);
    assert.doesNotMatch(html, /<link[^>]+stylesheet/i);
    assert.doesNotMatch(html, /@import|@font-face|url\(\s*['"]?https?:/i);
    assert.doesNotMatch(html, /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/);
  });

  it('has the same texts in German and English', () => {
    const shape = (v) => (Array.isArray(v) ? v.map(shape) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, shape(v[k])])) : typeof v);
    assert.deepStrictEqual(shape(T.de), shape(T.en));
    for (const l of [T.de, T.en]) {
      for (const t of E.BUILDING_TYPES) assert.ok(l.b[t], t);
      for (const t of E.TROOP_TYPES) assert.ok(l.t[t], t);
      for (const q of E.QUESTS) assert.ok(l.q[q.id], q.id);
      assert.strictEqual(l.stages.length, E.STAGES.length);
      assert.strictEqual(l.names.length, E.NAMES);
    }
  });

  it('says that opponents are played by the computer', () => {
    assert.match(JSON.stringify(T.de), /Computer/);
    assert.match(JSON.stringify(T.en), /computer/i);
    assert.doesNotMatch(JSON.stringify(T), /\bKI\b|\bAI\b|online/i);
  });

  it('keeps the quiz battle on its own page, linked both ways', () => {
    const quiz = fs.readFileSync(path.join(dir, 'quiz', 'index.html'), 'utf8');
    assert.match(html, /href="\/pwnd\/quiz\/"/);
    assert.match(quiz, /href="\/pwnd\/"/);
    assert.match(quiz, /href="\/"/);
    assert.match(quiz, /id="optionsGrid"/);
    assert.match(quiz, /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/);
  });
});
