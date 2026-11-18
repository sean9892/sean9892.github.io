import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const script = readFileSync(new URL('../assets/js/theme.js', import.meta.url), 'utf8');
function setup(saved, dark = false, denied = false) {
  const root = { dataset: {} }, events = {}, attributes = {};
  const button = { hidden: true, setAttribute: (key, value) => { attributes[key] = value; },
    addEventListener: (name, callback) => { events[name] = callback; } };
  const system = { matches: dark, addEventListener: (_, callback) => { events.system = callback; } };
  const storage = new Map([['archive.theme.v1', saved]]);
  vm.runInNewContext(script, {
    Event: class {},
    document: { documentElement: root, getElementById: () => button,
      addEventListener: (_, callback) => { events.ready = callback; } },
    window: { matchMedia: () => system, dispatchEvent() {} },
    localStorage: { getItem: key => { if (denied) throw Error(); return storage.get(key); },
      setItem: (key, value) => { if (denied) throw Error(); storage.set(key, value); } }
  });
  events.ready();
  return { root, button, events, attributes, system, storage };
}
test('default follows system and cycles all three choices with accessible names', () => {
  const t = setup(null, true);
  assert.equal(t.root.dataset.themeChoice, 'system');
  assert.equal(t.root.dataset.theme, 'dark');
  assert.equal(t.button.hidden, false);
  for (const choice of ['light', 'dark', 'system']) {
    t.events.click();
    assert.equal(t.root.dataset.themeChoice, choice);
    assert.equal(t.storage.get('archive.theme.v1'), choice);
    assert.match(t.attributes['aria-label'], new RegExp(`Color theme: ${choice}`));
  }
  t.system.matches = false; t.events.system();
  assert.equal(t.root.dataset.theme, 'light');
});
test('explicit preference survives system changes', () => {
  const t = setup('light', true);
  t.events.system();
  assert.equal(t.root.dataset.theme, 'light');
  assert.equal(t.root.dataset.themeChoice, 'light');
});
test('invalid or blocked storage defaults safely and still allows switching', () => {
  for (const denied of [false, true]) {
    const t = setup('garbage', false, denied);
    assert.equal(t.root.dataset.themeChoice, 'system');
    t.events.click(); t.events.click();
    assert.equal(t.root.dataset.theme, 'dark');
  }
});
