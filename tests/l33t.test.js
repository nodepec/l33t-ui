import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as ui from '../l33t.js';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const css = read('l33t.css');

/** The colours in force for a theme, as { name: '#rrggbb' }. */
function colours(theme) {
  const own = css.match(new RegExp(`data-theme='${theme}'\\] \\{([^}]*)`))?.[1] ?? '';
  const base = css.match(/:root \{([^}]*)/)[1];
  return Object.fromEntries([...`${base}${own}`.matchAll(/--([\w-]+):\s*(#[\da-f]{6});/g)].map(match => [match[1], match[2]]));
}

function contrast(a, b) {
  const light = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
  return (high + .05) / (low + .05);
}

for (const theme of ui.themes) {
  test(`${theme}: text is readable on every background`, () => {
    const c = colours(theme), white = '#ffffff';
    const pairs = [
      [c.ink, c.ground], [c.muted, c.ground], [c.accent, c.ground], [c.danger, c.field],
      [c.ink, c.field], [c['field-muted'], c.field], [c.accent, c.field], [white, c.field],
      [white, c.solid], [c.ground, c.accent], [c.ground, c.ink],
    ];
    for (const [text, back] of pairs) assert.ok(contrast(text, back) >= 4.5, `${text} on ${back} is ${contrast(text, back).toFixed(2)}`);
  });
}

test('all the rules sit in the l33t layer, so a page can override them', () => {
  const outside = css.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(line => /^[^\s}@]/.test(line));
  assert.deepEqual(outside, []);
});

test('search matches the start of words', () => {
  assert.ok(ui.matches('Theme: ice colours', 'th'));
  assert.ok(ui.matches('Theme: ice colours', 'ICE the'));
  assert.ok(!ui.matches('Python tools', 'th'));
  assert.ok(ui.matches('anything', ''));
});

test('arrow keys wrap round, and other keys do nothing', () => {
  assert.equal(ui.step('ArrowRight', 2, 3), 0);
  assert.equal(ui.step('ArrowLeft', 0, 3), 2);
  assert.equal(ui.step('Home', 2, 3), 0);
  assert.equal(ui.step('End', 0, 3), 2);
  assert.equal(ui.step('a', 0, 3), -1);
});

test('escape makes text safe inside HTML', () => {
  assert.equal(ui.escape(`<a href="x">'&`), '&#60;a href=&#34;x&#34;&#62;&#39;&#38;');
});

test('settings survive blocked storage', () => {
  assert.equal(ui.prefs.get('theme'), null);
  assert.doesNotThrow(() => ui.prefs.set('theme', 'ice'));
});

test('an unknown theme is refused', () => {
  assert.throws(() => { ui.look.theme = 'pink'; }, RangeError);
});

test('the type file lists exactly what the script exports', () => {
  const typed = [...read('l33t.d.ts').matchAll(/^export (?:function|const) ([\w$]+)/gm)].map(match => match[1]);
  assert.deepEqual(typed.sort(), Object.keys(ui).sort());
});

test('every class on the example page exists in a stylesheet', () => {
  const styles = css + read('examples.css');
  const used = new Set([...read('index.html').matchAll(/class="([^"]+)"/g)].flatMap(match => match[1].split(' ')));
  for (const name of used) assert.ok(styles.includes(`.${name}`), name);
});

test('the hidden attribute always hides', () => {
  assert.match(css, /\[hidden\] \{ display: none !important; \}/);
});
