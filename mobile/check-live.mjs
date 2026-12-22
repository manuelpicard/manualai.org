// Vergleicht die veröffentlichten Dateien aller Apps mit dem Repo: node mobile/check-live.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apps, origin, urlPath, headBlock } from './build.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const FILES = { 'manifest.webmanifest': 'json', 'sw.js': 'javascript', 'icons/icon-192.png': 'image/png', 'icons/icon-512.png': 'image/png', 'icons/maskable-512.png': 'image/png', 'icons/apple-touch-icon.png': 'image/png' };
const get = async (url) => {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return { type: response.headers.get('content-type') || '', body: Buffer.from(await response.arrayBuffer()) };
};

const results = await Promise.all(apps.map(async (app) => {
  const base = origin + urlPath(app);
  const errors = [];
  const check = async (name, test) => { try { const problem = test(await get(base + name)); if (problem) errors.push(`${name || 'Seite'}: ${problem}`); } catch (error) { errors.push(error.message); } };
  await check('', ({ body }) => (body.includes(headBlock(app)) ? '' : 'handy-app-Block fehlt oder ist alt'));
  for (const [name, type] of Object.entries(FILES)) {
    await check(name, (live) => {
      if (!live.type.includes(type)) return `falscher Dateityp ${live.type}`;
      return live.body.equals(fs.readFileSync(path.join(ROOT, 'apps', app.folder, name))) ? '' : 'weicht vom Repo ab';
    });
  }
  for (const extra of app.offline) await check(extra.replace('&', '%26'), () => '');
  console.log(errors.length ? `FEHLER ${app.name}: ${errors.join(' | ')}` : `ok ${base}`);
  return errors.length;
}));
process.exitCode = results.some(Boolean) ? 1 : 0;
