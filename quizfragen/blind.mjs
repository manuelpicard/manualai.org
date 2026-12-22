// Gegenprobe ohne Lösung.
//   node quizfragen/blind.mjs fragen <kategorie> [ab-id]        druckt Fragen mit gemischten Antworten A bis D
//   node quizfragen/blind.mjs vergleich <kategorie> <datei>     Datei: je Zeile "<id> <A|B|C|D|?>"
import fs from 'node:fs';
import { loadQuestions } from './pruefen.mjs';

function order(id) {
  let h = 2166136261;
  for (const c of `blind:${id}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const idx = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; const j = Math.floor((h / 2 ** 32) * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
}

const [mode, category, arg] = process.argv.slice(2);
const list = loadQuestions(category);
if (mode === 'fragen') {
  const from = arg ? list.findIndex((q) => q.id === arg) : 0;
  for (const q of list.slice(Math.max(0, from))) console.log(`${q.id}  ${q.de.q}\n   ${order(q.id).map((k, i) => `${'ABCD'[i]}) ${q.de.a[k]}`).join('   ')}`);
} else if (mode === 'vergleich') {
  const answers = new Map(fs.readFileSync(arg, 'utf8').split('\n').map((l) => l.trim().split(/\s+/)).filter((p) => p.length >= 2).map(([id, a]) => [id, a.toUpperCase()]));
  let same = 0; let open = 0;
  for (const q of list) {
    const a = answers.get(q.id);
    if (!a) { open++; continue; }
    if (order(q.id)['ABCD'.indexOf(a)] === 0) { same++; continue; }
    console.log(`${q.id}  ${q.de.q}\n   Datenbank: ${q.de.a[0]}   Gegenprobe: ${a === '?' ? '?' : q.de.a[order(q.id)['ABCD'.indexOf(a)]]}`);
  }
  console.log(`${same} gleich, ${answers.size - same} abweichend, ${open} nicht beantwortet`);
} else { console.error('Aufruf: node quizfragen/blind.mjs fragen|vergleich <kategorie> …'); process.exit(2); }
