import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

// The hub is a shelf with one painted window per app. Every window is one link.
describe('Hub: one window per app', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const apps = fs.readdirSync(path.join(root, 'apps')).filter((dir) => fs.existsSync(path.join(root, 'apps', dir, 'index.html')));
  const cards = [...html.matchAll(/<a class="app-card[^>]*href="\/([^/"]+)\/[^>]*>[\s\S]*?<\/a>/g)];
  const I18N = new Function('return ' + html.match(/var I18N = ({[\s\S]*?});\s*var toggleBtn/)[1])();

  it('links every app exactly once', () => {
    assert.deepStrictEqual(cards.map((c) => c[1]).sort(), [...apps].sort());
  });

  it('gives every window an own picture, a name and a line in both languages', () => {
    for (const [card, dir] of cards) {
      assert.match(card, /<svg class="win"/, `${dir}: picture`);
      assert.match(card, /<h3[^>]*>[^<]+<\/h3>/, `${dir}: name`);
      const line = card.match(/<p data-i18n="(card\d+Desc)">([^<]+)<\/p>/);
      assert.ok(line, `${dir}: line`);
      assert.strictEqual(line[2], I18N.de[line[1]], `${dir}: German text in the HTML matches the dictionary`);
      const aria = card.match(/data-i18n-aria="(card\d+Aria)"/)[1];
      for (const lang of ['de', 'en']) for (const key of [line[1], aria]) assert.ok(I18N[lang][key], `${lang}: ${key}`);
    }
  });

  it('has no text that exists in one language only', () => {
    assert.deepStrictEqual(Object.keys(I18N.de).sort(), Object.keys(I18N.en).sort());
    for (const [, key] of html.matchAll(/data-i18n(?:-aria|-html)?="(\w+)"/g)) assert.ok(I18N.de[key], key);
  });

  it('uses every SVG id once', () => {
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.deepStrictEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
    for (const [, id] of html.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), id);
  });

  it('loads nothing from other servers and ships the share picture', () => {
    assert.doesNotMatch(html, /<(?:script|link|img|iframe)[^>]*(?:src|href)="(?:https?:)?\/\//);
    assert.match(html, /property="og:image" content="https:\/\/app\.manualai\.org\/og-image\.jpg"/);
    const jpg = fs.readFileSync(path.join(root, 'og-image.jpg'));
    assert.strictEqual(jpg.readUInt16BE(0), 0xffd8, 'og-image.jpg is a JPEG');
  });
});
