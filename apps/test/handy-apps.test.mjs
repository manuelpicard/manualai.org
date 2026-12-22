// Prüft, dass sich alle zehn Apps auf dem Handy installieren lassen und ohne Netz starten.
// Schlägt ein Vergleich fehl, hilft meist: node mobile/build.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { apps, origin, urlPath, manifest, serviceWorker, headBlock, BLOCK } from '../../mobile/build.mjs';

const root = process.cwd();
const file = (app, ...rest) => path.join(root, 'apps', app.folder, ...rest);
const text = (...args) => fs.readFileSync(file(...args), 'utf8');
const HINT = 'Bitte „node mobile/build.mjs“ ausführen und das Ergebnis mit einchecken.';

describe('Handy-Apps: Installation', () => {
  it('kennt genau die zehn Apps, Cats & Dogs ist keine eigene', () => {
    assert.deepStrictEqual(apps.map((app) => app.folder).sort(), [
      'TaubenVSKrähen', 'biomancer', 'celestialarena', 'citadelwars', 'fishroyale', 'malltd', 'mycat', 'mydog', 'pwnd', 'riftvanguard',
    ]);
    assert.strictEqual(new Set(apps.map((app) => app.package)).size, 10);
    assert.strictEqual(new Set(apps.map((app) => app.icon)).size, 10);
  });

  for (const app of apps) {
    it(`${app.name}: Kopfblock, Manifest und Offline-Datei sind da und aktuell`, () => {
      const found = text(app, 'index.html').match(new RegExp(BLOCK, 'g')) || [];
      assert.strictEqual(found.length, 1, `apps/${app.folder}/index.html braucht genau einen handy-app-Block im <head>. ${HINT}`);
      assert.strictEqual(found[0], headBlock(app), `Der handy-app-Block in apps/${app.folder}/index.html ist veraltet. ${HINT}`);
      assert.strictEqual(text(app, 'manifest.webmanifest'), manifest(app), HINT);
      assert.strictEqual(text(app, 'sw.js'), serviceWorker(app), HINT);
    });

    it(`${app.name}: Symbole haben die angegebene Größe`, () => {
      const sizes = { 'icon-192.png': 192, 'icon-512.png': 512, 'maskable-512.png': 512, 'apple-touch-icon.png': 180 };
      for (const [name, size] of Object.entries(sizes)) {
        const png = fs.readFileSync(file(app, 'icons', name));
        assert.strictEqual(png.toString('latin1', 1, 4), 'PNG', name);
        assert.deepStrictEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [size, size], name);
      }
    });

    it(`${app.name}: Name und Texte passen in Startbildschirm und Store`, () => {
      assert.ok(app.shortName.length <= 13, 'Kurzname wird auf dem Startbildschirm abgeschnitten');
      assert.ok(app.name.length <= 30, 'Google Play erlaubt 30 Zeichen');
      for (const lang of ['de', 'en']) assert.ok(app[lang].length > 0 && app[lang].length <= 80, 'Google Play erlaubt 80 Zeichen in der Kurzbeschreibung');
      assert.match(app.package, /^org\.manualai\.[a-z]+$/);
      for (const extra of app.offline) assert.ok(extra === 'cats&dogs/' || fs.existsSync(file(app, extra, extra.endsWith('/') ? 'index.html' : '')), extra);
    });
  }

  it('Cats & Dogs liegt im Bereich von MyDog und MyCat', () => {
    for (const folder of ['mydog', 'mycat']) {
      const app = apps.find((entry) => entry.folder === folder);
      assert.ok(text(app, 'index.html').includes(`dating: '/${folder}/cats%26dogs/'`));
      assert.deepStrictEqual(app.offline, ['cats&dogs/', 'legal/privacy.html', 'legal/impressum.html']);
    }
    const deploy = fs.readFileSync(path.join(root, '.github', 'workflows', 'deploy.yml'), 'utf8');
    assert.ok(deploy.includes('"mydog/cats&dogs"'), 'deploy.yml muss die Seite auch unter /mydog/ ausliefern');
  });
});

describe('Handy-Apps: Offline-Betrieb', () => {
  const app = apps.find((entry) => entry.folder === 'mydog');
  const scope = origin + urlPath(app);

  // Führt sw.js mit nachgebautem Speicher und Netz aus.
  function start(network) {
    const store = new Map();
    const listeners = {};
    const key = (request) => new URL(typeof request === 'string' ? request : request.url, scope).href;
    const cache = {
      async match(request) { return store.get(key(request)); },
      async put(request, response) { store.set(key(request), response); },
      async add(request) { store.set(key(request), await network(key(request))); },
      async addAll(list) { await Promise.all(list.map((request) => cache.add(request))); },
    };
    class FakeRequest { constructor(url) { this.url = new URL(url, scope).href; } }
    const self = {
      registration: { scope }, location: new URL(scope), clients: { claim: async () => {} }, skipWaiting: async () => {},
      addEventListener: (type, fn) => { listeners[type] = fn; },
    };
    vm.runInNewContext(serviceWorker(app), {
      self, URL, Request: FakeRequest, Promise, setTimeout: (fn, _ms, value) => setTimeout(fn, 20, value),
      caches: { open: async () => cache, keys: async () => [], delete: async () => true }, fetch: (request) => network(key(request)),
    });
    const wait = (type) => { let job; listeners[type]({ waitUntil: (promise) => { job = promise; } }); return job; };
    return {
      install: () => wait('install'),
      open(address, mode = 'navigate', method = 'GET') {
        let answer = null;
        listeners.fetch({ request: { url: new URL(address, scope).href, mode, method }, respondWith: (promise) => { answer = promise; }, waitUntil: () => {} });
        return answer;
      },
    };
  }
  const page = (body, status = 200) => ({ body, status, ok: status < 400, type: 'basic', clone() { return this; } });

  it('zeigt mit Netz die neue und ohne Netz die letzte Fassung', async () => {
    let network = async () => page('alt');
    const worker = start((url) => network(url));
    await worker.install();
    network = async () => page('neu');
    assert.strictEqual((await worker.open('./?x=1')).body, 'neu');
    network = async () => { throw new TypeError('offline'); };
    assert.strictEqual((await worker.open('./')).body, 'neu');
    assert.strictEqual((await worker.open('cats%26dogs/')).body, 'alt', 'Unterseite muss offline da sein');
  });

  it('wartet nicht endlos auf ein langsames Netz und fängt Serverfehler ab', async () => {
    let network = async () => page('gespeichert');
    const worker = start((url) => network(url));
    await worker.install();
    network = () => new Promise(() => {});
    assert.strictEqual((await worker.open('./')).body, 'gespeichert');
    network = async () => page('kaputt', 503);
    assert.strictEqual((await worker.open('./')).body, 'gespeichert');
  });

  it('lässt fremde Adressen, Schnittstellen und Schreibzugriffe in Ruhe', () => {
    const worker = start(async () => page('x'));
    assert.strictEqual(worker.open('https://example.org/'), null);
    assert.strictEqual(worker.open('/api/chat', 'cors'), null);
    assert.strictEqual(worker.open('./', 'cors', 'POST'), null);
  });
});
