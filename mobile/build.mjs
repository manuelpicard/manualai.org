// Erzeugt die Zusatzdateien, mit denen sich jede App auf dem Handy installieren lässt.
//   node mobile/build.mjs           Manifest, Offline-Datei, Block im <head>
//   node mobile/build.mjs --icons   zusätzlich alle PNG-Symbole (braucht Playwright mit Chromium)
// Quelle ist mobile/. Die Ergebnisse liegen im Repo, beim Veröffentlichen wird nichts gebaut.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(HERE);
const read = (file) => fs.readFileSync(path.join(HERE, file), 'utf8');

export const { origin, apps } = JSON.parse(read('apps.json'));
export const urlPath = (app) => `/${encodeURIComponent(app.folder)}/`;
export const BLOCK = /[ \t]*<!-- handy-app:start[\s\S]*?<!-- handy-app:end -->\r?\n/;

export function manifest(app) {
  const image = (name, size, purpose) => ({ src: `icons/${name}.png`, sizes: `${size}x${size}`, type: 'image/png', purpose });
  return JSON.stringify({
    id: urlPath(app),
    name: app.name,
    short_name: app.shortName,
    description: app.de,
    lang: 'de',
    start_url: urlPath(app),
    scope: urlPath(app),
    display: 'standalone',
    theme_color: app.theme,
    background_color: app.background,
    categories: [app.category],
    icons: [image('icon-192', 192, 'any'), image('icon-512', 512, 'any'), image('maskable-512', 512, 'maskable')],
  }, null, 2) + '\n';
}

export const serviceWorker = (app) => read('sw.js').replace('/*EXTRA*/', () => app.offline.map((url) => `'${url}'`).join(', '));
export const headBlock = (app) => read('head.html').replaceAll('{{SHORT_NAME}}', app.shortName).replaceAll('{{FOLDER}}', app.folder);

// Setzt den Block direkt hinter das Favicon. Ein vorhandener Block wird ersetzt, sonst bleibt die Seite unverändert.
export function withHeadBlock(html, app) {
  const block = headBlock(app);
  if (BLOCK.test(html)) return html.replace(BLOCK, () => block);
  const icon = /^[ \t]*<link rel="icon"[^>]*>\r?\n/m;
  if (!icon.test(html)) throw new Error(`${app.folder}: <link rel="icon" …> fehlt, der Block hat keinen Platz.`);
  return html.replace(icon, (line) => line + block);
}

function write(file, content) {
  if (fs.existsSync(file) && fs.readFileSync(file).equals(Buffer.from(content))) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  console.log('geschrieben:', path.relative(ROOT, file));
}

async function icons() {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  // box mit Rand: Android-Symbole sind 108 dp groß, davon sind 72 dp sichtbar. radius: runde Ecken.
  async function render(svg, size, { radius = 0, box = '0 0 512 512' } = {}) {
    await page.setViewportSize({ width: size, height: size });
    const art = svg.replace(/viewBox="[^"]*"/, `viewBox="${box}" width="${size}" height="${size}" style="display:block"`);
    await page.setContent(`<body style="margin:0;background:none"><div style="width:${size}px;height:${size}px;overflow:hidden;border-radius:${radius}px">${art}</div></body>`);
    return page.screenshot({ omitBackground: true });
  }
  for (const app of apps) {
    const svg = read(`icons/${app.icon}.svg`);
    const out = (name) => path.join(ROOT, 'apps', app.folder, 'icons', name);
    write(out('icon-192.png'), await render(svg, 192, { radius: 42 }));
    write(out('icon-512.png'), await render(svg, 512, { radius: 112 }));
    write(out('maskable-512.png'), await render(svg, 512));
    write(out('apple-touch-icon.png'), await render(svg, 180));
    const res = (name) => path.join(HERE, 'android', 'app', 'src', app.icon, 'res', 'drawable-nodpi', name);
    write(res('ic_launcher_art.png'), await render(svg, 432, { box: '-128 -128 768 768' }));
    write(res('splash.png'), await render(svg, 512, { radius: 112 }));
  }
  await browser.close();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const app of apps) {
    const dir = path.join(ROOT, 'apps', app.folder);
    write(path.join(dir, 'manifest.webmanifest'), manifest(app));
    write(path.join(dir, 'sw.js'), serviceWorker(app));
    write(path.join(dir, 'index.html'), withHeadBlock(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), app));
  }
  if (process.argv.includes('--icons')) await icons();
}
