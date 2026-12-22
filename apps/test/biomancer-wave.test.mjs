import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

// Runs the real game script against a minimal fake page, frame by frame.
function loadGame() {
  const html = fs.readFileSync(path.join(process.cwd(), 'apps', 'biomancer', 'index.html'), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

  const noop = () => {};
  const elements = new Map();
  const makeElement = () => {
    const listeners = {};
    const attrs = {};
    return {
      style: {}, textContent: '', disabled: false, width: 880, height: 540,
      classList: { add: noop, remove: noop },
      setAttribute: (k, v) => { attrs[k] = v; },
      getAttribute: (k) => attrs[k] ?? null,
      addEventListener: (type, fn) => { listeners[type] = fn; },
      click() { if (!this.disabled && listeners.click) listeners.click.call(this, {}); },
      getContext: () => new Proxy({}, { get: () => noop, set: () => true })
    };
  };
  const byId = (id) => {
    if (!elements.has(id)) elements.set(id, makeElement());
    return elements.get(id);
  };

  let frame = null;
  let now = 0;
  const window = { addEventListener: noop };
  vm.runInNewContext(script, {
    window, Math, console,
    document: {
      documentElement: makeElement(),
      getElementById: byId,
      querySelector: makeElement,
      querySelectorAll: () => []
    },
    localStorage: { getItem: (k) => (k === 'manualai_sound' ? 'false' : null), setItem: noop },
    performance: { now: () => now },
    requestAnimationFrame: (fn) => { frame = fn; },
    setTimeout: noop
  });

  return {
    byId,
    run(seconds) {
      for (let t = 0; t < seconds; t += 0.05) {
        now += 50;
        frame(now);
      }
    }
  };
}

describe('Biomancer: a wave ends only when all its creeps are gone', () => {
  it('is still running shortly after the start and pays no income yet', () => {
    const game = loadGame();
    game.byId('btnStartWave').click();
    game.run(3);
    assert.strictEqual(game.byId('dispWave').textContent, '1 / 15');
    assert.strictEqual(game.byId('btnStartWave').disabled, true);
    assert.strictEqual(game.byId('dispGold').textContent, 180);
  });

  it('damages the core when there are no defenders, then moves on to wave 2', () => {
    const game = loadGame();
    game.byId('btnStartWave').click();
    game.run(60);
    // 12 creeps in wave 1, each costs 4 % core
    assert.strictEqual(game.byId('dispCoreHp').textContent, '52%');
    assert.strictEqual(game.byId('dispWave').textContent, '2 / 15');
    assert.strictEqual(game.byId('btnStartWave').disabled, false);
  });
});
