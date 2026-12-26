// Built-app browser smoke test. Uses Chrome's DevTools Protocol, no test credentials
// or production writes. Chrome is preinstalled on GitHub's Ubuntu runner.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, extname } from 'node:path';

const dist = resolve('dist');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const path = resolve(dist, '.' + new URL(req.url, 'http://localhost').pathname);
  if (!path.startsWith(dist + '/') && path !== dist) { res.writeHead(403).end(); return; }
  const file = extname(path) ? path : join(dist, 'index.html');
  if (!existsSync(file)) { res.writeHead(404).end(); return; }
  res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream');
  res.end(readFileSync(file));
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const waitFor = async (fn, label) => {
  for (let i = 0; i < 120; i++) {
    try { const value = await fn(); if (value) return value; } catch {}
    await sleep(250);
  }
  throw new Error('Timed out: ' + label);
};
const profile = await mkdtemp(join(tmpdir(), 'madeater-chrome-'));
let chrome, socket;
try {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/app';
  chrome = spawn(process.env.CHROME_BIN || 'google-chrome', [
    '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
    '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'
  ], { stdio: 'ignore' });
  let launchError;
  chrome.on('error', err => launchError = err);
  const port = await waitFor(async () => {
    if (launchError) throw launchError;
    return (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
  }, 'Chrome DevTools');
  const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  socket = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, reject) => { socket.onopen = r; socket.onerror = reject; });
  let sequence = 0;
  const pending = new Map();
  socket.onmessage = event => {
    const msg = JSON.parse(event.data);
    const callback = pending.get(msg.id);
    if (callback) { pending.delete(msg.id); msg.error ? callback.reject(Error(msg.error.message)) : callback.resolve(msg.result); }
  };
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
    return result.result.value;
  };
  await call('Page.enable');
  await call('Network.enable');
  // Isolated, read-only UI smoke: block all remote calls, including Supabase.
  await call('Network.setBlockedURLs', { urls: ['https://*', 'wss://*'] });
  const metrics = (width, height) => call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
  const geometry = () => evaluate(`(() => {
    const dock = document.querySelector('.me-dock-wrap');
    const grid = document.querySelector('.me-dock');
    const tabs = [...grid.children];
    const rect = el => { const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right}; };
    return { bg:getComputedStyle(dock).backgroundColor, columns:getComputedStyle(grid).gridTemplateColumns,
      dock:rect(dock), tabs:tabs.map(rect), width:innerWidth,height:innerHeight,
      scrollWidth:document.documentElement.scrollWidth, header:rect(document.querySelector('.me-header')) };
  })()`);
  for (const width of [320,360,390,430]) {
    await metrics(width, 780);
    await call('Page.navigate', { url });
    await waitFor(() => evaluate("!!document.querySelector('.me-dock') && document.documentElement.classList.contains('light')"), 'mobile home');
    await evaluate(`document.documentElement.classList.add('madeater-android');
      document.documentElement.style.setProperty('--safe-area-inset-bottom','24px');
      document.documentElement.style.setProperty('--safe-area-inset-top','24px');`);
    await sleep(250);
    const state = await geometry();
    assert.match(state.bg, /^rgb\(255, 255, 255\)$/);
    assert.equal(state.tabs.length,5);
    assert.ok(state.tabs.every(t=>t.width>=44 && t.height>=44), 'Minimum tap targets');
    assert.ok(Math.max(...state.tabs.map(t=>t.width))-Math.min(...state.tabs.map(t=>t.width)) < 1, 'Equal dock columns');
    assert.ok(Math.abs(state.dock.bottom-state.height)<2, 'Dock anchored to viewport bottom');
    assert.ok(state.tabs.every(t=>t.bottom<=state.height-23), 'Tabs clear gesture inset');
    assert.ok(state.scrollWidth<=state.width+1, 'No horizontal overflow');
    await waitFor(() => evaluate("!!document.querySelector('.me-home-search-main') && !!document.querySelector('#app-community-feed')"), 'social home');
    const home = await evaluate(`(() => {
      const feed = document.querySelector('#app-community-feed').getBoundingClientRect();
      const dock = document.querySelector('.me-dock-wrap').getBoundingClientRect();
      const links = [...document.querySelectorAll('.me-discover-compact .me-shortcut')];
      return { feed:feed.top, dock:dock.top, routes:links.map(a=>a.getAttribute('href')), targets:links.map(a=>[a.clientWidth,a.clientHeight]) };
    })()`);
    assert.ok(home.feed < home.dock - 44, 'Community feed within first viewport');
    assert.deepEqual(home.routes, ['/app/dishes','/app/restaurants','/app/map','/app/lists']);
    assert.ok(home.targets.every(([w,h])=>w>=44 && h>=44),'Discovery touch targets');
    await evaluate("document.querySelector('.me-home-search-main').click()");
    await waitFor(()=>evaluate("!!document.querySelector('.me-search-dialog')"),'search dialog');
    await sleep(350);
    const search = await evaluate(`(() => {
      const panel=document.querySelector('.me-search-dialog'),r=panel.getBoundingClientRect();
      return {top:r.top,bottom:r.bottom,height:innerHeight,filters:[...panel.querySelectorAll('.me-search-filters button')].map(b=>b.textContent),routes:[...panel.querySelectorAll('.me-search-browse a')].map(a=>a.getAttribute('href'))};
    })()`);
    assert.ok(search.top>=23 && search.bottom<=search.height-23,'Search respects safe areas');
    assert.deepEqual(search.filters,['All','Dishes','Restaurants','People']);
    assert.deepEqual(search.routes,['/app/dishes','/app/restaurants','/app/critics']);
    await evaluate("document.querySelector('.me-search-suggestions button').click()");
    await waitFor(()=>evaluate("document.querySelector('.me-search-input-wrap input').value === 'Biryani'"),'suggested query');
    await evaluate("document.querySelectorAll('.me-search-filters button')[1].click()");
    await waitFor(()=>evaluate("document.querySelectorAll('.me-search-filters button')[1].getAttribute('aria-pressed') === 'true'"),'Dish result filter');
    await metrics(width, 430);
    await sleep(400);
    assert.ok(await evaluate("document.querySelector('.me-search-dialog').getBoundingClientRect().bottom <= innerHeight + 1"), 'Search stays in short viewport');
    await evaluate("document.querySelector('[aria-label=\"Clear search\"]').click()");
    await waitFor(()=>evaluate("document.querySelector('.me-search-input-wrap input').value === ''"),'clear query');
    await evaluate("document.querySelector('[aria-label=\"Close search\"]').click()");
    await waitFor(()=>evaluate("!document.querySelector('.me-search-dialog')"),'close search');
    await metrics(width,780);
    await sleep(250);
    await evaluate("document.querySelector('.me-dock > button:last-child')?.click()");
    await waitFor(()=>evaluate("!!document.querySelector('.me-auth-sheet[role=dialog]')"),'sign-in sheet');
    await sleep(400);
    const modal = await evaluate(`(() => { const r=document.querySelector('.me-auth-sheet').getBoundingClientRect();
      return { top:r.top,bottom:r.bottom,height:innerHeight,header:document.querySelector('.me-header').getBoundingClientRect().top,
       email:!!document.querySelector('label[for=me-auth-email]'),password:!!document.querySelector('label[for=me-auth-password]') }; })()`);
    assert.ok(modal.top>=23 && modal.bottom<=modal.height+1, 'Sheet fits within safe viewport');
    assert.ok(Math.abs(modal.header-state.header.y)<3,'Header stays in place when opening sign in');
    assert.ok(modal.email && modal.password, 'Inputs have programmatic labels');
    await metrics(width, 430);
    await sleep(400);
    assert.ok(await evaluate(`(() => { const d=document.querySelector('.me-auth-sheet'); return d.getBoundingClientRect().bottom<=innerHeight+1 && d.scrollHeight>d.clientHeight; })()`),'Short keyboard-sized viewport keeps form scrollable');
    await evaluate("document.querySelector('.me-auth-close').click()");
    await waitFor(()=>evaluate("!document.querySelector('.me-auth-sheet')"), 'close sign in');
    console.log('PASS: social Home, search and auth at '+width+'px');
  }
  await metrics(390,780);
  await evaluate("document.querySelector('.me-dock a[href=\"/app/explore\"]').click()");
  await waitFor(()=>evaluate("!!document.querySelector('.me-explore-hub')"),'Discover hub');
  assert.ok(await evaluate("document.querySelectorAll('.me-tool-row').length === 6"),'All discovery tools accessible');
  await evaluate("document.querySelector('.me-explore-hub a[href=\"/app/dishes\"]').click()");
  await waitFor(()=>evaluate("!!document.querySelector('input[aria-label=\"Search dishes\"]')"),'Dish directory');
  assert.ok(await evaluate("!document.querySelector('.me-directory .me-discovery-grid')"),'No redundant discovery menu');
  await evaluate("document.querySelector('.me-dock a[href=\"/app\"]').click()");
  await waitFor(()=>evaluate("!!document.querySelector('.me-home-search-main')"),'Return Home');
  await evaluate("localStorage.setItem('eatdxr-theme','dark')");
  await call('Page.reload');
  await waitFor(()=>evaluate("document.documentElement.classList.contains('dark') && !!document.querySelector('.me-dock')"),'dark theme');
  const dark = await geometry();
  assert.match(dark.bg, /^rgb\(36, 39, 43\)$/);
  console.log('PASS: dark dock is opaque');
} finally {
  socket?.close();
  chrome?.kill();
  server.close();
  await sleep(300);
  await rm(profile, { recursive: true, force: true });
}
