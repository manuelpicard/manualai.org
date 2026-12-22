// Nimmt neue Fragen in eine Kategorie auf und vergibt feste ids.
// Aufruf: node quizfragen/aufnehmen.mjs <kategorie> <datei.jsonl>
// Die Datei enthält je Zeile ein Objekt ohne id: {"sub","level","de","en","src"?}
// Aufgenommen wird nur, wenn alle Zeilen fehlerfrei sind.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCategories, loadQuestions, checkCategory } from './pruefen.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

export function writeQuestions(categoryId, questions) {
  const lines = questions.map(({ id, sub, level, de, en, src }) => ` ${JSON.stringify({ id, sub, level, de: { q: de.q, a: de.a, why: de.why }, en: { q: en.q, a: en.a, why: en.why }, ...(src ? { src } : {}) })}`);
  fs.writeFileSync(path.join(HERE, 'fragen', `${categoryId}.json`), `[\n${lines.join(',\n')}\n]\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [categoryId, file] = process.argv.slice(2);
  const category = loadCategories().find((c) => c.id === categoryId);
  if (!category || !file) { console.error('Aufruf: node quizfragen/aufnehmen.mjs <kategorie> <datei.jsonl>'); process.exit(2); }
  const fresh = fs.readFileSync(file, 'utf8').split('\n').filter((l) => l.trim()).map((line, i) => {
    try { return JSON.parse(line); } catch (e) { console.error(`Zeile ${i + 1}: ${e.message}`); process.exit(1); }
  });
  const known = loadQuestions(categoryId);
  // Nummern werden nie neu vergeben, auch nicht nach dem Löschen: höchste Nummer steht in nummern.json.
  const counterFile = path.join(HERE, 'nummern.json');
  const counters = fs.existsSync(counterFile) ? JSON.parse(fs.readFileSync(counterFile, 'utf8')) : {};
  let next = Math.max(counters[categoryId] || 0, 0, ...known.map((q) => Number(q.id.split('-').pop())));
  const added = fresh.map((q, i) => ({ ...q, id: `${categoryId}-${String(next + i + 1).padStart(3, '0')}` }));
  const { errors, warnings } = checkCategory(category, [...known, ...added]);
  for (const e of errors) console.log(`FEHLER  ${e}`);
  for (const w of warnings) console.log(`Hinweis ${w}`);
  if (errors.length) { console.log('Nichts aufgenommen. Erst die Fehler beheben.'); process.exit(1); }
  writeQuestions(categoryId, [...known, ...added]);
  const latest = fs.existsSync(counterFile) ? JSON.parse(fs.readFileSync(counterFile, 'utf8')) : {};
  latest[categoryId] = next + added.length;
  fs.writeFileSync(counterFile, `${JSON.stringify(Object.fromEntries(Object.entries(latest).sort()), null, 1)}\n`);
  console.log(`${added.length} Fragen aufgenommen (${added[0]?.id} bis ${added.at(-1)?.id}), jetzt ${known.length + added.length}.`);
}
