// Measures the balance of Citadel Dominion with simulated fights. Run from the repository root:
//   node docs/ai-context/citadelwars/balance.mjs duels     prints the DUEL table for the engine in apps/citadelwars/index.html
//   node docs/ai-context/citadelwars/balance.mjs rounds    computer against computer: peoples and difficulty levels
// After changing numbers in UNITS or MUL: run "duels", paste the table over DUEL in the engine, then run "rounds".
import fs from 'node:fs';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

const html = fs.readFileSync('apps/citadelwars/index.html', 'utf8');
const C = new Function(`${html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1]}; return CitadelDominion;`)();
const IDS = C.UNIT_IDS, THREADS = 4;
const clamp = (v) => Math.max(-1, Math.min(1, v));

// Both sides get a steady stream of one troop worth the same gold. 1: the first wins clearly, -1: the second does.
function duel(a, b, seed) {
  const g = C.create({ seed }), kinds = [a, b], ready = [g.rnd(), g.rnd()];
  for (let i = 0; i < 30 * 90; i++) {
    for (const side of [0, 1]) {
      const d = C.UNITS[kinds[side]];
      ready[side] += C.TICK * (560 / d.cost) / d.every * d.count;
      while (ready[side] >= 1) { ready[side]--; C.spawn(g, side, kinds[side], 1, side ? 560 : 280, 130 + g.rnd() * 260); }
    }
    C.step(g);
    g.events.length = 0;
    if (g.over) return g.winner === 0 ? 1 : -1;
  }
  const left = (side) => g.units.filter((u) => u.side === side).reduce((sum, u) => sum + C.UNITS[u.kind].cost * C.UNITS[u.kind].every / C.UNITS[u.kind].count, 0);
  const [x, y] = [left(0), left(1)];
  return clamp((x - y) / (x + y + 1) * 0.7 + (g.sides[0].castle.hp - g.sides[1].castle.hp) / C.CASTLE.hp);
}

function round(seed, factions, levels) {
  const g = C.create({ seed, factions, extra: levels.map((l) => C.LEVELS[l].extra || 1) });
  const bots = levels.map((l, i) => C.makeBot(l, seed + i * 5000));
  while (!g.over) {
    for (const side of seed % 2 ? [0, 1] : [1, 0]) C.botStep(g, side, bots[side]);
    C.step(g);
    g.events.length = 0;
  }
  return g;
}

const pairs = IDS.flatMap((a, i) => IDS.slice(i + 1).map((b) => [a, b]));
const PEOPLES = [['wood', 'forge'], ['forge', 'moor'], ['moor', 'wood']];
const LEVELS = [['steady', 'calm'], ['sharp', 'steady']];
const jobs = {
  duels: pairs,
  rounds: [...PEOPLES.map((p) => ({ factions: p })), ...LEVELS.map((l) => ({ levels: l }))].flatMap((job) => [0, 1, 2, 3].map((part) => ({ ...job, part })))
};

function work(mode, job) {
  if (mode === 'duels') {
    let v = 0;
    for (let s = 1; s <= 4; s++) v += duel(job[0], job[1], s * 31) - duel(job[1], job[0], s * 31 + 7);
    return { a: job[0], b: job[1], v: v / 8 };
  }
  let wins = 0, time = 0;
  const n = 10;
  for (let i = 1; i <= n; i++) {
    const seed = job.part * n + i, flip = i % 2 === 0;
    const factions = job.factions || [C.FACTION_IDS[i % 3], C.FACTION_IDS[(i >> 1) % 3]], levels = job.levels || ['steady', 'steady'];
    const g = round(seed, flip ? [factions[1], factions[0]] : factions, flip ? [levels[1], levels[0]] : levels);
    if (g.winner === (flip ? 1 : 0)) wins++;
    time += g.t;
  }
  return { name: (job.factions || job.levels).join(' vs '), wins, n, time };
}

if (!isMainThread) {
  const { mode, index } = workerData;
  parentPort.postMessage(jobs[mode].filter((_, i) => i % THREADS === index).map((job) => work(mode, job)));
} else {
  const mode = process.argv[2];
  if (!jobs[mode]) { console.log('Usage: node docs/ai-context/citadelwars/balance.mjs duels|rounds'); process.exit(1); }
  const results = (await Promise.all(Array.from({ length: THREADS }, (_, index) => new Promise((resolve, reject) => {
    new Worker(fileURLToPath(import.meta.url), { workerData: { mode, index } }).on('message', resolve).on('error', reject);
  })))).flat();
  if (mode === 'duels') {
    const value = (a, b) => (a === b ? 0 : (results.find((r) => r.a === a && r.b === b) || { v: -(results.find((r) => r.a === b && r.b === a) || {}).v }).v);
    console.log(IDS.map((a) => `      ${`${a}:`.padEnd(8)} [${IDS.map((b) => String(Math.round(value(a, b) * 9)).replace('-0', '0').padStart(2)).join(', ')}]`).join(',\n'));
  } else {
    for (const name of new Set(results.map((r) => r.name))) {
      const own = results.filter((r) => r.name === name), n = own.reduce((s, r) => s + r.n, 0);
      console.log(`${name}: ${Math.round(own.reduce((s, r) => s + r.wins, 0) / n * 100)} % for the first, ${n} rounds, ${Math.round(own.reduce((s, r) => s + r.time, 0) / n)} s on average`);
    }
  }
}
