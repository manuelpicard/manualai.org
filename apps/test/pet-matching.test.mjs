import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

// MyDog and MyCat: the match engine sits between ENGINE markers in each index.html.
// It has no DOM access, so the tests can run it directly.
const root = process.cwd();
const readApp = (...p) => fs.readFileSync(path.join(root, 'apps', ...p), 'utf8');
const engineOf = (html, names) => {
  const m = html.match(/\/\* ENGINE:START[\s\S]*?\*\/([\s\S]*?)\/\* ENGINE:END \*\//);
  assert.ok(m, 'engine block must exist');
  return new Function(`${m[1]}\nreturn { ${names} };`)();
};
const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const size = (q) => (q.o ? q.o.length : 5);
const both = (o, where) => {
  assert.ok(o && o.de && o.en, `${where}: German and English text required`);
};

const apps = [
  { dir: 'mydog', storage: 'manualai_mydog_v1' },
  { dir: 'mycat', storage: 'manualai_mycat_v1' }
];

for (const app of apps) {
  describe(`${app.dir}: pet matching`, () => {
    const html = readApp(app.dir, 'index.html');
    const E = engineOf(html, 'QUESTIONS, PETS, RULES, WORDS, profile, match, rank, because');
    const daily = E.QUESTIONS.filter((q) => q.o);
    const answersFrom = (rnd) => E.QUESTIONS.map((q) => Math.floor(rnd() * size(q)));

    it('really asks 30 questions: 14 about daily life, 16 about personality', () => {
      assert.strictEqual(E.QUESTIONS.length, 30);
      assert.strictEqual(daily.length, 14);
      assert.ok(E.QUESTIONS.slice(0, 14).every((q) => q.o), 'daily-life questions come first (needed for the import shortcut)');
      for (const dim of ['O', 'C', 'E', 'A', 'N']) {
        const qs = E.QUESTIONS.filter((q) => q.dim === dim);
        assert.ok(qs.length >= 3, `${dim} needs at least 3 questions`);
        assert.ok(qs.some((q) => q.r), `${dim} needs a reversed question`);
      }
    });

    it('has 18 unique pets with complete, bilingual data', () => {
      assert.strictEqual(E.PETS.length, 18);
      assert.strictEqual(new Set(E.PETS.map((p) => p.id)).size, 18);
      for (const p of E.PETS) {
        both(p.name, p.id); both(p.desc, p.id); both(p.type || p.breed, p.id);
        if (p.health) both(p.health, `${p.id} health`);
        assert.strictEqual(p.m.length, 5, `${p.id}: 5 temperament values`);
        for (const [k, r] of Object.entries(E.RULES)) {
          if (r.kind === 'temper') continue;
          assert.ok(p.t[k] >= 0 && p.t[k] <= 100, `${p.id}.${k} must be 0..100`);
        }
      }
      for (const q of E.QUESTIONS) { both(q.q, 'question'); (q.o || []).forEach((o) => both(o.t, 'option')); }
    });

    it('uses the answers: scores stay in range and change with the person', () => {
      const rnd = seeded(7);
      const winners = new Set();
      for (let i = 0; i < 300; i++) {
        const list = E.rank(E.profile(answersFrom(rnd)));
        assert.strictEqual(list.length, 18);
        for (const r of list) for (const k of ['all', 'you', 'pet']) assert.ok(r[k] >= 0 && r[k] <= 100, `${r.id}.${k} = ${r[k]}`);
        for (let j = 1; j < 18; j++) assert.ok(list[j - 1].raw >= list[j].raw, 'sorted by fit');
        winners.add(list[0].id);
      }
      assert.ok(winners.size >= 10, `only ${winners.size} different best matches in 300 runs`);
    });

    it('every pet can become the best match for someone', () => {
      const rnd = seeded(11);
      for (const p of E.PETS) {
        const lead = (a) => {
          const list = E.rank(E.profile(a)), i = list.findIndex((x) => x.id === p.id);
          return list[i].raw - list[i ? 0 : 1].raw;
        };
        let won = false;
        for (let t = 0; t < 15 && !won; t++) {
          let a = answersFrom(rnd), s = lead(a);
          for (let n = 0; n < 250 && !won; n++) {
            const b = a.slice(), i = Math.floor(rnd() * b.length);
            b[i] = Math.floor(rnd() * size(E.QUESTIONS[i]));
            const c = lead(b);
            if (c >= s) { a = b; s = c; }
            won = s > 0;
          }
        }
        assert.ok(won, `${p.id} can never win`);
      }
    });

    it('explains the best match in both languages', () => {
      const rnd = seeded(23);
      for (let i = 0; i < 300; i++) {
        const prof = E.profile(answersFrom(rnd)), best = E.rank(prof)[0];
        const why = E.because(E.PETS.find((p) => p.id === best.id), best, prof);
        assert.ok(why.good.length >= 1, 'at least one reason');
        assert.ok(why.good.length <= 3 && why.warn.length <= 2);
        [...why.good, ...why.warn].forEach((x) => both(x.t, 'reason'));
      }
    });

    it('accepts an imported personality profile and then needs only 14 answers', () => {
      const big5 = { O: 80, C: 20, E: 90, A: 60, N: 10 };
      const prof = E.profile(E.QUESTIONS.map((q) => (q.o ? 1 : null)), big5);
      assert.deepStrictEqual(prof.b, big5);
      assert.strictEqual(E.rank(prof).length, 18);
    });

    it('is self-contained: no external scripts, styles, fonts or images', () => {
      assert.doesNotMatch(html, /<script[^>]+src=/i);
      assert.doesNotMatch(html, /<link[^>]+rel="stylesheet"/i);
      assert.doesNotMatch(html, /@import|@font-face|url\(\s*['"]?https?:/i);
      assert.doesNotMatch(html, /<img[^>]+src=/i);
      assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
    });

    it('makes no claims it cannot keep', () => {
      assert.doesNotMatch(html, /hypoallergen/i, 'no breed is free of allergens');
      assert.doesNotMatch(html, /perfekte[rsnm]? Match|perfect match/i);
      assert.match(html, /keine Beratung/);
      assert.match(html, /not professional advice/);
      assert.ok(html.includes(app.storage));
    });

    it('hands over only aggregated values to Cats & Dogs, after a click', () => {
      const bring = html.match(/bring: function \(\) \{([\s\S]*?)\n      \},/);
      assert.ok(bring, 'handover action must exist');
      assert.doesNotMatch(bring[1], /result\.a|draft|answers/, 'raw answers must stay in the app');
      assert.match(html, /data-act="bring"/);
      assert.ok(html.includes('/mycat/cats%26dogs/'));
    });
  });
}

describe('mydog: sensible suggestions', () => {
  const E = engineOf(readApp('mydog', 'index.html'), 'QUESTIONS, PETS, profile, rank');
  const mid = [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2];
  const top = (daily, n) => E.rank(E.profile([...daily, ...mid])).slice(0, n).map((r) => r.id);

  it('small flat, short walks, beginner: no working dogs near the top', () => {
    const list = top([0, 0, 0, 1, 0, 0, 1, 1, 0, 2, 1, 0, 1, 1], 8);
    for (const id of ['bordercollie', 'aussie', 'husky', 'shepherd', 'dalmatian']) assert.ok(!list.includes(id), `${id} must not be suggested`);
  });

  it('countryside, long days outside, experienced: active dogs lead', () => {
    const list = top([3, 3, 3, 0, 3, 3, 2, 3, 3, 1, 1, 0, 2, 1], 3);
    const active = ['bordercollie', 'aussie', 'husky', 'shepherd', 'dalmatian', 'picard', 'labrador', 'golden'];
    assert.ok(list.every((id) => active.includes(id)), list.join(', '));
  });

  it('small children at home: the Chihuahua is not in the top 5', () => {
    assert.ok(!top([1, 1, 1, 1, 1, 1, 1, 1, 0, 2, 3, 0, 1, 2], 5).includes('chihuahua'));
  });
});

describe('mycat: sensible suggestions', () => {
  const html = readApp('mycat', 'index.html');
  const E = engineOf(html, 'QUESTIONS, PETS, profile, rank');
  const mid = [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2];

  it('does not suggest fold-eared cats', () => {
    assert.ok(!E.PETS.some((p) => /fold/i.test(p.breed.en)));
  });

  it('one room, little time to play, order matters: no climbers near the top', () => {
    const list = E.rank(E.profile([0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, ...mid])).slice(0, 6).map((r) => r.id);
    for (const id of ['bengal', 'abyssinian', 'van', 'siamese']) assert.ok(!list.includes(id), `${id} must not be suggested`);
  });
});

describe('Cats & Dogs: joint profile page', () => {
  const html = readApp('mycat', 'cats&dogs', 'index.html');
  const E = engineOf(html, 'role, saying, SAYINGS, clean');
  const big5 = { O: 50, C: 50, E: 50, A: 50, N: 50 };
  const res = (fit) => ({ id: 'x', title: { de: 'a', en: 'b' }, sub: { de: 'c', en: 'd' }, fit });

  it('says openly that it is not finished', () => {
    assert.match(html, /name="robots" content="noindex"/);
    assert.match(html, /Im Aufbau/);
    assert.match(html, /Noch triffst du hier niemanden/);
    assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|<script[^>]+src=/);
  });

  it('back link, language, theme, sound and reduced motion follow the project standard', () => {
    for (const s of ['href="/"', 'manualai_lang', 'manualai_theme', 'manualai_sound', 'prefers-reduced-motion: reduce']) assert.ok(html.includes(s), s);
  });

  it('assigns dog or cat from the profile and from both fits', () => {
    assert.strictEqual(E.role({ big5: { O: 20, C: 80, E: 90, A: 80, N: 20 }, dog: res(80) }).id, 'dog');
    assert.strictEqual(E.role({ big5: { O: 90, C: 30, E: 15, A: 40, N: 80 }, dog: res(80) }).id, 'cat');
    assert.strictEqual(E.role({ big5, dog: res(60), cat: res(85) }).id, 'cat');
    assert.strictEqual(E.role({ big5, dog: res(85), cat: res(60) }).id, 'dog');
  });

  it('has bilingual lines for every trait level', () => {
    for (const k of ['O', 'C', 'E', 'A', 'N']) for (const x of [0, 50, 100]) both(E.saying(k, x), k);
  });

  it('ignores broken or foreign data in localStorage', () => {
    assert.strictEqual(E.clean(null), null);
    assert.strictEqual(E.clean({ v: 1, big5: { O: 'x' } }), null);
    assert.strictEqual(E.clean({ v: 1, big5 }), null, 'needs at least one result');
    assert.strictEqual(E.clean({ v: 1, big5, dog: { title: 'x' } }), null);
    assert.ok(E.clean({ v: 1, big5, dog: res(70) }).dog);
  });
});
