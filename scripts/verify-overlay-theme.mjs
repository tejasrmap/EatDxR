// Run with node scripts/verify-overlay-theme.mjs after UI changes.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
const panels = ['SettingsOverlay', 'DirectMessagesOverlay', 'NotificationsOverlay', 'CriticInsightsModal'];
for (const panel of panels) {
  const source = readFileSync(new URL('../src/components/' + panel + '.tsx', import.meta.url), 'utf8');
  assert.match(source, /me-overlay fixed inset-0/);
  assert.match(source, /me-overlay-panel/);
  assert.doesNotMatch(source, /bg-\[#(?:09090b|18181b|141417|27272a)\]/i, panel + ' reintroduced a fixed dark surface');
}

function palette(selector) {
  const start = css.indexOf(selector + ' {');
  assert.ok(start >= 0, 'Missing ' + selector);
  const block = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries([...block.matchAll(/--overlay-([\w-]+):\s*(#[\da-f]{6})/gi)].map((m) => [m[1], m[2]]));
}
function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map((s) => parseInt(s, 16) / 255);
  return channels.map((c) => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
    .reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
}
function contrast(a, b) {
  const [lo, hi] = [luminance(a), luminance(b)].sort((a, b) => a - b);
  return (hi + .05) / (lo + .05);
}
for (const theme of ['.me-overlay', 'html.light .me-overlay']) {
  const p = palette(theme);
  const checks = [['text','canvas'], ['text','card'], ['text','raised'], ['muted','canvas'], ['muted','card'], ['muted','raised'], ['accent','canvas'], ['accent','card'], ['accent-ink','accent'], ['icon-ink','icon']];
  for (const [fg,bg] of checks) {
    const ratio = contrast(p[fg], p[bg]);
    assert.ok(ratio >= 4.5, theme + ': ' + fg + '/' + bg + ' contrast ' + ratio.toFixed(2));
  }
  console.log(theme + ': ' + checks.length + ' palette contrast checks passed.');
}
console.log('All four portal surface checks passed.');
