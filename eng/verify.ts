import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const read = (file: string) => readFileSync(file, 'utf8');
function files(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = `${dir}/${name}`;
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

function budget(label: string, source: string, limit: number) {
  const bytes = gzipSync(source).byteLength;
  console.log(`${label}: ${bytes} bytes gzip`);
  assert(bytes <= limit, `${label} exceeds ${limit}`);
}

// Authored palettes use hex only. Reject new color functions rather than skip them.
for (const file of [...files('src'), ...files('public')].filter(f => /\.(css|astro|svg)$/.test(f))) {
  const source = read(file);
  assert(!/\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\(|\b(?:aqua|cyan|teal|skyblue)\b/i.test(source), file);
  for (const [,hex] of source.matchAll(/#([a-f\d]{8}|[a-f\d]{6}|[a-f\d]{3,4})\b/gi)) {
    const [r,g,b] = channels(hex.length < 5 ? hex.replace(/./g, '$&$&') : hex);
    const high = Math.max(r,g,b), low = Math.min(r,g,b), delta = high-low;
    if (!delta || delta / (1 - Math.abs(high + low - 1)) < .15) continue;
    const hue = (360 + 60 * (high === r ? (g-b)/delta : high === g ? 2+(b-r)/delta : 4+(r-g)/delta)) % 360;
    assert(hue < 165 || hue > 205, `${file}: #${hex}`);
  }
}

function channels(hex: string) {
  return [0,2,4].map(i => parseInt(hex.slice(i,i+2),16) / 255);
}
function luminance(hex: string) {
  const [r,g,b] = channels(hex.slice(1)).map(c => c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  return .2126*r + .7152*g + .0722*b;
}

const home = read('dist/index.html');
const css = home.match(/<style id="vael-tokens">([^<]+)<\/style>/)?.[1];
assert(css && css.includes('@media(prefers-color-scheme:light)'));
budget('Layer 0', css, 4096);
const themes = JSON.parse(read('src/themes.json'));
assert.equal(new Set(themes.map(t => t.id)).size, 13);
assert(home.includes('value="system"'));
const required = `bg-canvas bg-surface bg-elevated bg-sunken bg-scrim border-default border-subtle
  border-strong text-primary text-secondary text-muted text-on-accent accent-solid accent-hover
  accent-text accent-tint focus-ring house-purple font-sans font-mono font-display radius-sm radius-md
  radius-lg clip-panel clip-button border-style rule-style elevation nav-marker skin-tier`.split(/\s+/);
for (const status of ['success','warn','danger','info']) required.push(`status-${status}`,`status-${status}-tint`);
for (const {id,category,mode} of themes) {
  assert(home.includes(`value="${id}"`), id);
  const rule = css.split(`[data-vael-theme="${id}"]{`)[1]?.split('}')[0];
  assert(rule?.startsWith(`color-scheme:${mode};`), id);
  const tokens = Object.fromEntries([...rule.matchAll(/--vael-([\w-]+):([^;]+)/g)].map(([,k,v]) => [k,v]));
  for (const key of required) assert(tokens[key], `${id}: ${key}`);
  function contrast(a: string,b: string,min: number) {
    const x = luminance(tokens[a]), y = luminance(tokens[b]);
    assert((Math.max(x,y)+.05)/(Math.min(x,y)+.05) >= min, `${id}: ${a}/${b}`);
  }
  const aaa = category === 'a11y';
  for (const bg of ['bg-canvas','bg-surface']) {
    for (const text of ['text-primary','text-secondary','text-muted']) contrast(text,bg,aaa ? 7 : 4.5);
    contrast('accent-text',bg,aaa ? 7 : 5);
    contrast('focus-ring',bg,3);
  }
  for (const fill of ['accent-solid','accent-hover']) contrast(fill,'text-on-accent',aaa ? 7 : 5);
  if (category !== 'expressive') continue;
  const art = read(`dist/themes/${id}.svg`);
  assert(art.includes('width="420" height="300"') && art.includes('aria-hidden="true"'));
  budget(`${id}.css`,read(`dist/themes/${id}.css`),6144);
  budget(`${id}.svg`,art,15360);
}

const pages = files('dist').filter(f => f.endsWith('.html'));
for (const file of pages) {
  const html = read(file);
  assert(html.includes(css) && !/<(?:link|img)[^>]+(?:href|src)="\/themes\//.test(html),file);
  for (const [,url] of html.matchAll(/(?:href|src)="([/#][^"]*)"/g)) {
    const [path,anchor] = url.split('#');
    const dest = path ? `dist${path}${path.endsWith('/') ? 'index.html' : ''}` : file;
    assert(statSync(dest).isFile(),`${file}: ${url}`);
    if (anchor) assert(read(dest).includes(`id="${decodeURIComponent(anchor)}"`),`${file}: ${url}`);
  }
}
console.log(`${pages.length} pages: local links, anchors, theme contract, contrast and hue checks passed`);
