// Phone check for the hub and every app: opens each page in a phone-sized browser (360 x 640, touch)
// and checks the rules all apps share. A test browser is not a real phone: feel, speed and Safari
// still need a look on a device.
//
// An app that does not meet a rule yet is listed in OPEN. Its checks run and report, but do not block.
// Whoever fixes the app deletes the entry in the same pull request.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const ROOT = process.cwd();
const APPS = ['pwnd', 'mydog', 'mycat', 'fishroyale', 'TaubenVSKrähen', 'biomancer', 'riftvanguard', 'malltd', 'citadelwars', 'celestialarena'];

const PAGES = [
  { name: 'hub', url: '/' },
  ...APPS.map((app) => ({ name: app, url: `/${app}/` })),
  { name: 'pwnd/quiz', url: '/pwnd/quiz/' },
  { name: 'mycat/cats&dogs', url: '/mycat/cats&dogs/' }
];

const ALL = ['width', 'buttons', 'text', 'language', 'theme', 'sound', 'back', 'dialogs'];
const OPEN = {
  'pwnd/quiz': ALL,
  mydog: ['text'],
  mycat: ['text'],
  'mycat/cats&dogs': ['width', 'text']
};

const MIN_BUTTON = 40; // px, both directions
const MIN_TEXT = 11.5; // px

// Words that only occur in German text. "die", "war" or "also" would hit English as well.
const GERMAN = /[äöüß]|\b(der|das|und|oder|nicht|mit|ein|eine|einen|dein|deine|deinen|du|ist|wird|auf|vom|von|zum|zur|noch|kein|keine|starten|bauen|wählen|zurück|Welle|Runde|Leben|Schaden|Einkommen|Bereit|Gebaut|Ton|Sieg|Niederlage|Links|Rechts|Angriff)\b/;
// Names that stay the same in both languages.
const NAMES = /Tauben vs\.? Krähen|TaubenVSKrähen/g;

const TYPES = { html: 'text/html; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', json: 'application/json' };

// Same paths as the published site: /<app>/ is a copy of apps/<app>/ (see .github/workflows/deploy.yml).
function startServer() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let file = path.join(ROOT, APPS.includes(url.split('/')[1]) ? 'apps' : '', url);
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[file.split('.').pop()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function findChrome() {
  return [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && fs.existsSync(p));
}

// Runs in the page.
function measure({ minButton, minText }) {
  const width = window.innerWidth;
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const label = (el) => (el.id ? '#' + el.id : el.textContent.trim().replace(/\s+/g, ' ').slice(0, 30) || el.className);
  const scrollsSideways = (el) => { for (let p = el.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth) return true; return false; };
  const controls = [...document.querySelectorAll('button, [role="button"], select, a[href]')].filter(visible);
  // A link inside a sentence follows the text, it does not have to be a button.
  const inText = (el) => el.tagName === 'A' && getComputedStyle(el).display === 'inline';
  const size = (el) => { const r = el.getBoundingClientRect(); return `${label(el)} ${Math.round(r.width)}x${Math.round(r.height)}`; };

  const texts = [], small = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement, text = n.textContent.trim();
    if (!text || el.closest('script, style, #langToggle, .lang-toggle') || !visible(el)) continue;
    texts.push(text);
    if (/[A-Za-zÄÖÜäöü0-9]/.test(text) && parseFloat(getComputedStyle(el).fontSize) < minText) small.add(`"${text.slice(0, 30)}" ${getComputedStyle(el).fontSize}`);
  }
  for (const el of document.querySelectorAll('[aria-label], [title]')) {
    if (el.closest('#langToggle, .lang-toggle') || !visible(el)) continue;
    texts.push(el.getAttribute('aria-label') || '', el.getAttribute('title') || '');
  }
  const back = [...document.querySelectorAll('a[href="/"]')].filter(visible).map((a) => a.getBoundingClientRect()).find((r) => r.top >= 0 && r.top < 120);
  return {
    page: document.documentElement.scrollWidth, width, texts, small: [...small],
    cut: controls.filter((el) => el.getBoundingClientRect().right > width + 1 && !scrollsSideways(el)).map(label),
    tiny: controls.filter((el) => !inText(el) && (el.getBoundingClientRect().width < minButton - 0.5 || el.getBoundingClientRect().height < minButton - 0.5)).map(size),
    back: back ? Math.round(back.height) : 0
  };
}

const chrome = findChrome();
// Without a browser the check is skipped on a laptop. In CI that would hide everything, so it fails there.
const skip = !chrome && !process.env.CI ? 'no Chrome found (set CHROME_PATH)' : false;

describe('Phone check: hub and all apps at 360 x 640', { skip, timeout: 240000, concurrency: 4 }, () => {
  let server, browser, base;

  before(async () => {
    const { chromium } = await import('playwright-core');
    server = await startServer();
    base = `http://127.0.0.1:${server.address().port}`;
    browser = await chromium.launch({ executablePath: chrome });
  });
  after(async () => {
    if (browser) await browser.close();
    if (server) server.close();
  });

  // stored: shared settings already in localStorage; system: the phone's own light or dark mode
  async function open(url, { stored = {}, system = 'light', locale = 'de-DE' } = {}) {
    const context = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, colorScheme: system, locale });
    const problems = [];
    await context.addInitScript((values) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      for (const key of Object.keys(values)) localStorage.setItem(key, values[key]);
    }, stored);
    const page = await context.newPage();
    page.on('pageerror', (e) => problems.push(`JS error: ${e.message}`));
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
    page.on('request', (r) => { if (/^(https?|wss?):/.test(r.url()) && !r.url().startsWith(base)) problems.push(`foreign server: ${r.url()}`); });
    await page.goto(base + encodeURI(url));
    await page.waitForTimeout(300);
    return { page, problems, close: () => context.close() };
  }
  const read = (page) => page.evaluate(() => ({
    lang: document.documentElement.lang, theme: document.documentElement.getAttribute('data-theme'),
    savedLang: localStorage.getItem('manualai_lang'), savedTheme: localStorage.getItem('manualai_theme'), savedSound: localStorage.getItem('manualai_sound')
  }));
  // A welcome dialog may cover the header, so this is a scripted click, not a tap.
  const press = async (page, selector) => {
    assert.ok(await page.locator(selector).count(), `${selector} is missing`);
    await page.locator(selector).first().evaluate((el) => el.click());
    await page.waitForTimeout(60);
  };

  for (const { name, url } of PAGES) {
    describe(name, () => {
      const isHub = name === 'hub';
      const seen = {};
      const rule = (key, title, fn) => it(title, { todo: (OPEN[name] || []).includes(key) ? 'listed in OPEN' : false }, fn);
      const look = async (lang) => {
        if (!seen[lang]) {
          const { page, problems, close } = await open(url, { stored: { manualai_lang: lang, manualai_theme: lang === 'de' ? 'light' : 'dark' }, locale: 'de-DE' });
          seen[lang] = { ...await page.evaluate(measure, { minButton: MIN_BUTTON, minText: MIN_TEXT }), ...await read(page), problems };
          await close();
        }
        return seen[lang];
      };

      it('loads without errors and without foreign servers', async () => {
        for (const lang of ['de', 'en']) assert.deepStrictEqual((await look(lang)).problems, []);
      });

      rule('width', 'fits the width, nothing is cut off on the right', async () => {
        for (const lang of ['de', 'en']) {
          const m = await look(lang);
          assert.ok(m.page <= 360, `${lang}: page is ${m.page}px wide`);
          assert.deepStrictEqual(m.cut, [], `${lang}: cut off`);
        }
      });

      rule('buttons', `buttons are at least ${MIN_BUTTON} x ${MIN_BUTTON} px`, async () => {
        for (const lang of ['de', 'en']) assert.deepStrictEqual((await look(lang)).tiny, [], lang);
      });

      rule('text', `text is at least ${MIN_TEXT} px`, async () => {
        for (const lang of ['de', 'en']) assert.deepStrictEqual((await look(lang)).small, [], lang);
      });

      rule('language', 'follows manualai_lang, is complete in English and saves a change', async () => {
        assert.strictEqual((await look('de')).lang, 'de');
        const en = await look('en');
        assert.strictEqual(en.lang, 'en', '<html lang> must follow manualai_lang');
        assert.deepStrictEqual([...new Set(en.texts.filter((t) => GERMAN.test(t.replace(NAMES, ''))))], [], 'German text in the English version');
        const { page, close } = await open(url, { stored: { manualai_lang: 'de' } });
        await press(page, isHub ? '.lang-btn[data-lang="en"]' : '#langToggle');
        const now = await read(page);
        await close();
        assert.deepStrictEqual([now.lang, now.savedLang], ['en', 'en']);
      });

      rule('theme', 'follows manualai_theme, else the system, and saves a change', async () => {
        assert.strictEqual((await look('de')).theme, 'light');
        assert.strictEqual((await look('en')).theme, 'dark');
        for (const system of ['light', 'dark']) {
          const { page, close } = await open(url, { system });
          const first = (await read(page)).theme;
          await press(page, isHub ? '#theme-toggle' : '#themeToggle');
          const next = await read(page);
          await close();
          const other = system === 'light' ? 'dark' : 'light';
          assert.deepStrictEqual([first, next.theme, next.savedTheme], [system, other, other], `system is ${system}`);
        }
      });

      if (isHub) {
        it('starts with the games on the first screen of a common phone', async () => {
          const { page, close } = await open(url);
          await page.setViewportSize({ width: 390, height: 844 });
          const top = await page.locator('.app-card').first().evaluate((el) => el.getBoundingClientRect().top);
          await close();
          assert.ok(top < 844 * 0.6, `the first game starts at ${Math.round(top)}px`);
        });

        it('shows a picture, a name and one line for every app, also without hovering', async () => {
          for (const width of [360, 768, 1280]) {
            const { page, close } = await open(url, { stored: { manualai_lang: 'de' } });
            await page.setViewportSize({ width, height: 800 });
            const cards = await page.locator('.app-card').evaluateAll((all) => all.map((card) => {
              const seen = (selector) => { const el = card.querySelector(selector), r = el.getBoundingClientRect(); return r.width > 40 && r.height > 12 && getComputedStyle(el).opacity === '1'; };
              return ['svg', 'h3', 'p'].every(seen);
            }));
            await close();
            assert.deepStrictEqual(cards, APPS.map(() => true), `at ${width}px`);
          }
        });

        it('adopts language and theme changed in an app when the browser goes back', async () => {
          const { page, close } = await open(url, { stored: { manualai_lang: 'de', manualai_theme: 'light' } });
          await page.evaluate(() => {
            localStorage.setItem('manualai_lang', 'en');
            localStorage.setItem('manualai_theme', 'dark');
            window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
          });
          const now = await read(page);
          await close();
          assert.deepStrictEqual([now.lang, now.theme], ['en', 'dark']);
        });
      } else {
        rule('sound', 'saves sound off as manualai_sound = false', async () => {
          const { page, close } = await open(url, { stored: { manualai_sound: 'true' } });
          await press(page, '#soundToggle');
          const now = await read(page);
          await close();
          assert.strictEqual(now.savedSound, 'false');
        });

        rule('back', 'has a link back to the hub at the top', async () => {
          const { back } = await look('de');
          assert.ok(back >= MIN_BUTTON, back ? `link is only ${back}px high` : 'no visible link to "/" in the header');
        });

        rule('dialogs', 'uses no alert, confirm or prompt', () => {
          const html = fs.readFileSync(path.join(ROOT, 'apps', url.slice(1), 'index.html'), 'utf8');
          assert.deepStrictEqual(html.match(/(?<![.\w])(?:window\.)?(?:alert|confirm|prompt)\s*\([^)]{0,40}/g) || [], []);
        });
      }
    });
  }
});
