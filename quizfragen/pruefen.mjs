// Prüft die Fragendatenbank. Aufruf: node quizfragen/pruefen.mjs [kategorie …]
// Wird auch von apps/test/quizfragen.test.mjs benutzt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const LIMITS = { q: 110, a: 32, why: 160 };
const LANGS = ['de', 'en'];

export function loadCategories() {
  return JSON.parse(fs.readFileSync(path.join(HERE, 'kategorien.json'), 'utf8'));
}

export function loadQuestions(categoryId) {
  const file = path.join(HERE, 'fragen', `${categoryId}.json`);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
}

/** Vergleichsform: klein, ohne Akzente und Satzzeichen. */
export function normalize(text) {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/ß/g, 'ss')
    .replace(/[^\p{L}\p{N}+\-−×÷=<>%.,/²³√π°:]+/gu, ' ').trim();
}

const STOP = new Set(('der die das den dem des ein eine einen einem einer eines und oder in im am an auf aus von vom zu zum zur mit für bei ist sind war wird werden hat haben ' +
  'welche welcher welches welchen welchem was wer wie wo wofür woran worin woraus womit wen wem viele man sich es er sie als nach heißt heißen nennt genannt ' +
  'the a an of in on at to for with and or is are was were does do did has have which what who how where when many much you it its as by from called name').split(' ').map(normalize));

const words = (text) => new Set(normalize(text).split(' ').filter((w) => w.length > 2 && !STOP.has(w)));

function similarity(a, b) {
  let shared = 0;
  for (const w of a) if (b.has(w)) shared++;
  return shared / Math.max(1, Math.min(a.size, b.size));
}

/** Liefert { errors, warnings } für eine Kategorie. */
export function checkCategory(category, questions) {
  const errors = [];
  const warnings = [];
  const subs = new Set(category.subs.map((s) => s.id));
  const ids = new Set();
  const seen = { de: new Map(), en: new Map() };

  for (const item of questions) {
    const at = item.id || '(ohne id)';
    const fail = (msg) => errors.push(`${at}: ${msg}`);
    const warn = (msg) => warnings.push(`${at}: ${msg}`);

    if (!new RegExp(`^${category.id}-\\d{3,4}$`).test(item.id || '')) fail('id muss <kategorie>-<nummer> sein');
    if (ids.has(item.id)) fail('id doppelt');
    ids.add(item.id);
    if (!subs.has(item.sub)) fail(`unbekanntes Unterthema „${item.sub}“`);
    if (!Number.isInteger(item.level) || item.level < 1 || item.level > 5) fail('level muss 1 bis 5 sein');
    if ('src' in item && !/^https:\/\/\S+$/.test(item.src)) fail('src muss eine https-Adresse sein');
    for (const key of Object.keys(item)) if (!['id', 'sub', 'level', 'de', 'en', 'src'].includes(key)) fail(`unbekanntes Feld „${key}“`);

    for (const lang of LANGS) {
      const text = item[lang];
      if (!text || typeof text.q !== 'string' || !Array.isArray(text.a) || typeof text.why !== 'string') { fail(`${lang}: q, a oder why fehlt`); continue; }
      if (text.a.length !== 4) fail(`${lang}: braucht genau vier Antworten`);
      if (new Set(text.a.map(normalize)).size !== text.a.length) fail(`${lang}: zwei Antworten sind gleich`);
      for (const value of [text.q, ...text.a, text.why]) {
        if (typeof value !== 'string' || !value.trim()) fail(`${lang}: leerer Text`);
        else if (value !== value.trim() || /\s{2,}/.test(value)) fail(`${lang}: überflüssige Leerzeichen in „${value}“`);
        else if (/[<>]/.test(value) && /<\/?[a-z]/i.test(value)) fail(`${lang}: HTML ist nicht erlaubt`);
      }
      if (text.q.length > LIMITS.q) fail(`${lang}: Frage hat ${text.q.length} Zeichen (höchstens ${LIMITS.q})`);
      if (text.why.trim().length < 9) fail(`${lang}: Erklärung ist zu kurz`);
      if (text.why.length > LIMITS.why) fail(`${lang}: Erklärung hat ${text.why.length} Zeichen (höchstens ${LIMITS.why})`);
      for (const a of text.a) if (a.length > LIMITS.a) fail(`${lang}: Antwort „${a}“ hat ${a.length} Zeichen (höchstens ${LIMITS.a})`);
      if (!/[?….:]$|[?…]["“”»)]$/.test(text.q)) fail(`${lang}: Frage endet ohne Satzzeichen`);
      if (/\b(alle|keine|beide)[sr]? (genannten|davon|antworten)\b|\b(all|none|both) of (the above|these|them)\b/i.test(text.a.join(' | '))) fail(`${lang}: „alle/keine davon“ geht nicht, weil gemischt wird`);
      // Die richtige Antwort darf nicht schon in der Frage stehen.
      const right = normalize(text.a[0]);
      if (right.length > 3 && normalize(text.q).split(' ').join(' ').includes(right) && !text.a.slice(1).some((a) => normalize(text.q).includes(normalize(a)))) warn(`${lang}: richtige Antwort „${text.a[0]}“ steht in der Frage`);
      const others = text.a.slice(1).map((a) => a.length);
      if (text.a[0].length > 12 && text.a[0].length > 1.6 * Math.max(...others)) warn(`${lang}: richtige Antwort fällt durch Länge auf`);
      const key = normalize(text.q);
      if (seen[lang].has(key)) {
        const before = seen[lang].get(key);
        if (normalize(before.a) === right) fail(`${lang}: gleiche Frage wie ${before.id}`);
        else warn(`${lang}: gleicher Fragetext wie ${before.id}`);
      }
      seen[lang].set(key, { id: item.id, a: text.a[0] });
    }
  }

  // Ähnliche Fragen mit derselben Antwort innerhalb der Kategorie.
  const list = questions.filter((q) => q.de?.q && q.de?.a?.length).map((q) => ({ id: q.id, a: normalize(q.de.a[0]), w: words(q.de.q) }));
  if (category.id !== 'zahlen') {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      if (list[i].a === list[j].a && similarity(list[i].w, list[j].w) >= 0.6) warnings.push(`${list[j].id}: sehr ähnlich zu ${list[i].id}`);
    }
  }
  return { errors, warnings };
}

/** Gleiche Fragen über Kategorien hinweg. */
export function checkAcross(byCategory) {
  const errors = [];
  const warnings = [];
  const all = Object.entries(byCategory).flatMap(([cat, list]) => list.map((q) => ({ ...q, cat }))).filter((q) => q.de?.q && q.de?.a?.length);
  const byAnswer = new Map();
  for (const q of all) {
    const key = normalize(q.de.a[0]);
    const entry = { id: q.id, cat: q.cat, text: normalize(q.de.q), w: words(q.de.q) };
    for (const other of byAnswer.get(key) || []) {
      if (other.cat === entry.cat) continue;
      if (other.text === entry.text) errors.push(`${entry.id}: gleiche Frage wie ${other.id}`);
      else if (entry.cat !== 'zahlen' && similarity(entry.w, other.w) >= 0.65) warnings.push(`${entry.id}: sehr ähnlich zu ${other.id}`);
    }
    byAnswer.set(key, [...(byAnswer.get(key) || []), entry]);
  }
  return { errors, warnings };
}

export function loadAll() {
  const categories = loadCategories();
  return { categories, byCategory: Object.fromEntries(categories.map((c) => [c.id, loadQuestions(c.id)])) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const only = process.argv.slice(2);
  const { categories, byCategory } = loadAll();
  let failed = 0;
  let total = 0;
  for (const c of categories) {
    if (only.length && !only.includes(c.id)) continue;
    const list = byCategory[c.id];
    const { errors, warnings } = checkCategory(c, list);
    const levels = [1, 2, 3, 4, 5].map((n) => list.filter((q) => q.level === n).length).join('/');
    const subs = c.subs.map((s) => `${s.id} ${list.filter((q) => q.sub === s.id).length}`).join(', ');
    console.log(`${c.id}: ${list.length} Fragen · Stufen ${levels} · ${subs}`);
    for (const e of errors) console.log(`  FEHLER  ${e}`);
    for (const w of warnings) console.log(`  Hinweis ${w}`);
    failed += errors.length;
    total += list.length;
  }
  const across = checkAcross(byCategory);
  const touches = (line) => !only.length || only.some((id) => line.includes(`${id}-`));
  for (const e of across.errors.filter(touches)) { console.log(`  FEHLER  ${e}`); failed++; }
  for (const w of across.warnings.filter(touches)) console.log(`  Hinweis ${w}`);
  console.log(`${total} Fragen, ${failed} Fehler`);
  process.exitCode = failed ? 1 : 0;
}
