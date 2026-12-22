// Gibt eine Auswahl der Fragen als kompaktes JSON aus, ohne Quellen:
//   {"cats":{"wasser":{"de":"…","en":"…"}},"q":[{"id","cat","sub","level","de":{q,a,why},"en":{q,a,why}}]}
//
//   node quizfragen/export.mjs                                     alle Fragen
//   node quizfragen/export.mjs --cats wasser,erde/wetter,mythen/meer
//   node quizfragen/export.mjs --levels 1-3 --per 40               höchstens 40 je Kategorie, gleichmäßig gemischt
//   node quizfragen/export.mjs --out /tmp/fragen.json
//   node quizfragen/export.mjs --into apps/pwnd/index.html --block quiz-questions
//
// --into ersetzt nur den Inhalt von <script type="application/json" id="…">.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAll } from './pruefen.mjs';

/** Wählt reihum aus Unterthemen und Stufen. Gleiche Eingabe ergibt immer dieselbe Auswahl. */
function spread(list, count) {
  if (list.length <= count) return list;
  const groups = new Map();
  for (const q of list) {
    const key = `${q.sub}|${q.level}`;
    groups.set(key, [...(groups.get(key) || []), q]);
  }
  const subs = [...new Set(list.map((q) => q.sub))];
  const picked = new Set();
  for (let round = 0; picked.size < count; round++) {
    // Pro Runde nimmt jedes Unterthema eine andere Stufe, damit beides gemischt bleibt.
    for (const [i, sub] of subs.entries()) {
      if (picked.size >= count) break;
      for (let step = 0; step < 5; step++) {
        const group = groups.get(`${sub}|${((round + i + step) % 5) + 1}`);
        if (group?.length) { picked.add(group.shift()); break; }
      }
    }
  }
  return list.filter((q) => picked.has(q));
}

export function selectQuestions({ cats = [], levels = [1, 5], per = Infinity } = {}, data = loadAll()) {
  const wanted = new Map();
  for (const entry of cats) {
    const [cat, sub] = entry.split('/');
    const category = data.categories.find((c) => c.id === cat);
    if (!category) throw new Error(`Unbekannte Kategorie: ${cat}`);
    if (sub && !category.subs.some((s) => s.id === sub)) throw new Error(`Unbekanntes Unterthema: ${entry}`);
    if (!sub) wanted.set(cat, null);
    else if (wanted.get(cat) !== null) wanted.set(cat, new Set([...(wanted.get(cat) || []), sub]));
  }
  const out = { cats: {}, q: [] };
  for (const category of data.categories) {
    if (wanted.size && !wanted.has(category.id)) continue;
    const subs = wanted.get(category.id);
    const list = data.byCategory[category.id].filter((q) => (!subs || subs.has(q.sub)) && q.level >= levels[0] && q.level <= levels[1]);
    if (!list.length) continue;
    out.cats[category.id] = { de: category.de, en: category.en };
    for (const { id, sub, level, de, en } of spread(list, per)) out.q.push({ id, cat: category.id, sub, level, de, en });
  }
  return out;
}

/** Eine Frage pro Zeile. „</“ wird maskiert, damit der Text in einem script-Element stehen kann. */
export function toJson(selection) {
  const text = `{"cats":${JSON.stringify(selection.cats)},\n"q":[\n${selection.q.map((q) => JSON.stringify(q)).join(',\n')}\n]}`;
  return text.replaceAll('</', '<\\/');
}

export function embed(html, blockId, json) {
  const open = [...html.matchAll(/<script\b[^>]*>/g)].filter((m) => m[0].includes(`id="${blockId}"`) && m[0].includes('type="application/json"'));
  if (open.length !== 1) throw new Error(`Genau ein <script type="application/json" id="${blockId}"> erwartet, gefunden: ${open.length}`);
  const start = open[0].index + open[0][0].length;
  return `${html.slice(0, start)}\n${json}\n${html.slice(html.indexOf('</script>', start))}`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = {};
  for (let i = 2; i < process.argv.length; i += 2) {
    const key = process.argv[i];
    if (!['--cats', '--levels', '--per', '--out', '--into', '--block'].includes(key) || process.argv[i + 1] === undefined) { console.error(`Unbekannt oder ohne Wert: ${key}`); process.exit(2); }
    args[key.slice(2)] = process.argv[i + 1];
  }
  const range = args.levels?.split('-').map(Number);
  const selection = selectQuestions({
    cats: args.cats?.split(',').filter(Boolean),
    levels: range && [range[0], range[1] ?? range[0]],
    per: args.per ? Number(args.per) : undefined,
  });
  const json = toJson(selection);
  if (args.into) {
    fs.writeFileSync(args.into, embed(fs.readFileSync(args.into, 'utf8'), args.block || 'quiz-questions', json));
  } else if (args.out) fs.writeFileSync(args.out, `${json}\n`);
  else process.stdout.write(`${json}\n`);
  console.error(`${selection.q.length} Fragen aus ${Object.keys(selection.cats).length} Kategorien, ${Math.round(Buffer.byteLength(json) / 1024)} KB`);
}
