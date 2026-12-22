import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAll, checkCategory, checkAcross } from '../../quizfragen/pruefen.mjs';
import { selectQuestions, toJson, embed } from '../../quizfragen/export.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const data = loadAll();
const all = Object.values(data.byCategory).flat();

const sample = (over = {}) => ({
  id: 'wasser-901', sub: 'teich', level: 2,
  de: { q: 'Wie viele Beine hat ein Frosch?', a: ['Vier', 'Zwei', 'Sechs', 'Acht'], why: 'Die Hinterbeine sind viel länger als die vorderen.' },
  en: { q: 'How many legs does a frog have?', a: ['Four', 'Two', 'Six', 'Eight'], why: 'The hind legs are much longer than the front ones.' },
  ...over,
});
const wasser = data.categories.find((c) => c.id === 'wasser');

test('Quizfragen: jede Kategorie ist fehlerfrei und gut gefüllt', () => {
  assert.equal(data.categories.length, 22);
  for (const category of data.categories) {
    const list = data.byCategory[category.id];
    assert.deepEqual(checkCategory(category, list).errors, []);
    assert.ok(list.length >= 20, `${category.id} hat nur ${list.length} Fragen`);
    assert.ok(new Set(list.map((q) => q.level)).size >= 4, `${category.id} braucht verschiedene Schwierigkeitsstufen`);
  }
  assert.deepEqual(checkAcross(data.byCategory).errors, []);
});

test('Quizfragen: zu jeder Datei gibt es eine Kategorie, ids und Nummernstand passen zusammen', () => {
  const files = fs.readdirSync(path.join(root, 'quizfragen/fragen')).map((f) => f.replace('.json', '')).sort();
  assert.deepEqual(files, data.categories.map((c) => c.id).sort());
  assert.equal(new Set(all.map((q) => q.id)).size, all.length);
  const numbers = JSON.parse(fs.readFileSync(path.join(root, 'quizfragen/nummern.json'), 'utf8'));
  for (const q of all) {
    const [cat, n] = q.id.split('-');
    assert.ok(Number(n) <= numbers[cat], `${q.id} liegt über dem Nummernstand ${numbers[cat]}`);
  }
});

test('Quizfragen: die Prüfung findet typische Fehler', () => {
  const errors = (over) => checkCategory(wasser, [sample(over)]).errors.join('\n');
  assert.equal(errors(), '');
  assert.match(errors({ sub: 'wüste' }), /unbekanntes Unterthema/);
  assert.match(errors({ level: 6 }), /level/);
  assert.match(errors({ en: undefined }), /en: q, a oder why fehlt/);
  assert.match(errors({ de: { ...sample().de, a: ['Vier', 'vier', 'Sechs', 'Acht'] } }), /zwei Antworten sind gleich/);
  assert.match(errors({ de: { ...sample().de, a: ['Vier', 'Zwei', 'Sechs', 'Keine davon'] } }), /gemischt/);
  assert.match(errors({ de: { ...sample().de, a: ['Vier', 'Zwei', 'Sechs', 'x'.repeat(33)] } }), /33 Zeichen/);
  assert.match(checkCategory(wasser, [sample(), sample({ id: 'wasser-902' })]).errors.join('\n'), /gleiche Frage wie wasser-901/);
});

test('Quizfragen: Export wählt nach Kategorie, Unterthema, Stufe und Anzahl', () => {
  const everything = selectQuestions({}, data);
  assert.equal(everything.q.length, all.length);
  assert.deepEqual(Object.keys(everything.q[0]), ['id', 'cat', 'sub', 'level', 'de', 'en']);

  const part = selectQuestions({ cats: ['wasser', 'erde/wetter', 'erde/gezeiten'], levels: [1, 3] }, data);
  assert.deepEqual(Object.keys(part.cats).sort(), ['erde', 'wasser']);
  assert.ok(part.q.every((q) => q.level <= 3 && (q.cat === 'wasser' || ['wetter', 'gezeiten'].includes(q.sub))));

  const few = selectQuestions({ per: 15 }, data);
  for (const cat of Object.keys(few.cats)) assert.equal(few.q.filter((q) => q.cat === cat).length, 15);
  assert.deepEqual(few, selectQuestions({ per: 15 }, data));
  assert.throws(() => selectQuestions({ cats: ['quatsch'] }, data), /Unbekannte Kategorie/);
});

test('Quizfragen: Einbetten ersetzt nur den Block und verträgt Sonderzeichen', () => {
  const page = '<script type="application/json" id="quiz-questions">alt</script><script>bleibt()</script>';
  const tricky = { cats: { wasser: { de: 'T', en: 'P' } }, q: [sample({ cat: 'wasser', de: { ...sample().de, why: 'Kostet $& oder </script> nichts.' } })] };
  const html = embed(page, 'quiz-questions', toJson(tricky));
  assert.ok(html.endsWith('</script><script>bleibt()</script>'));
  const block = html.slice(html.indexOf('>') + 1, html.indexOf('</script>'));
  assert.deepEqual(JSON.parse(block), JSON.parse(JSON.stringify(tricky)));
  assert.throws(() => embed('<p></p>', 'quiz-questions', '{}'), /Genau ein/);
});
