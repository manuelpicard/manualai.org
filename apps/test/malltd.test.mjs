import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

// Runs the real page script against a minimal fake DOM and a hand-driven clock.
function bootGame() {
  const html = fs.readFileSync(path.join(process.cwd(), 'apps', 'malltd', 'index.html'), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const elements = {};
  let now = 0;
  let frame = null;
  const timers = [];

  const drawing = new Proxy({}, { get: () => () => {}, set: () => true });
  const makeElement = () => ({
    textContent: '', disabled: false, width: 880, height: 540, listeners: {},
    classList: { add() {}, remove() {} },
    addEventListener(type, fn) { this.listeners[type] = fn; },
    getAttribute: () => 'espresso', setAttribute() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 880, height: 540 }),
    getContext: () => drawing
  });
  const byId = (id) => (elements[id] ||= makeElement());

  vm.runInNewContext(script, {
    document: {
      getElementById: byId, querySelector: makeElement, querySelectorAll: () => [],
      documentElement: makeElement()
    },
    window: {},
    localStorage: { getItem: (k) => (k === 'manualai_sound' ? 'false' : null), setItem() {} },
    performance: { now: () => now },
    requestAnimationFrame: (fn) => { frame = fn; },
    setTimeout: (fn, ms) => { timers.push({ at: now + ms, fn }); },
    alert() {}
  });

  return {
    el: byId,
    run(seconds) {
      for (const end = now + seconds * 1000; now < end;) {
        now += 50;
        frame(now); // like in the browser, a frame can be drawn before a 0 ms timer fires
        for (const t of timers.filter((x) => x.at <= now)) { timers.splice(timers.indexOf(t), 1); t.fn(); }
      }
    }
  };
}

describe('MegaMall Rush: wave end', () => {
  it('a wave stays active until every shopper has entered and left the mall', () => {
    const game = bootGame();
    game.el('btnStartWave').listeners.click();

    game.run(0.5);
    assert.strictEqual(game.el('dispWave').textContent, '1 / 12');
    assert.strictEqual(game.el('btnStartWave').disabled, true);

    game.run(8); // still spawning (14 shoppers, one every 0.7 s)
    assert.strictEqual(game.el('dispWave').textContent, '1 / 12');

    game.run(60); // everyone has walked through
    assert.strictEqual(game.el('dispWave').textContent, '2 / 12');
    assert.strictEqual(game.el('btnStartWave').disabled, false);
    assert.strictEqual(game.el('dispAtrium').textContent, '30%'); // 14 shoppers x 5 %
  });
});
