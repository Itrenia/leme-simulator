#!/usr/bin/env node
// The real game in a real browser. The browser and the web server stay open between runs, so the second run is much quicker.
//   node tools/browser.mjs script.mjs [--phone] [--size 844x390] [--tier low] [--only studio] [--out folder] [--query a=b] [--store save.json]
//   node tools/browser.mjs --stop
// script.mjs: export default async ({ page, js, shot, key, at, wait, log }) => {}   Without a script: start, walk a little, one picture.
// --only loads just those places, in two seconds or so. Stops by itself half an hour after the last use.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
const root = fileURLToPath(new URL('../game/', import.meta.url)),
  dir = path.join(os.tmpdir(), 'leme-browser-' + os.userInfo().uid),
  note = path.join(dir, Buffer.from(root).toString('base64url').slice(-40) + '.json');
fs.mkdirSync(dir, { recursive: true });
if (process.argv[2] === '--serve') {
  // the part that stays: a server for this folder, and a browser
  const TYPE = { js: 'text/javascript', css: 'text/css', html: 'text/html', png: 'image/png', webmanifest: 'application/json' };
  const srv = http.createServer((q, r) => {
    let f = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (f.endsWith('/')) f += 'index.html';
    const p = path.join(root, path.normalize(f));
    if (!p.startsWith(root) || !fs.existsSync(p)) {
      r.writeHead(f === '/favicon.ico' ? 204 : 404);
      return r.end();
    }
    r.writeHead(200, {
      'content-type': TYPE[p.split('.').pop()] ?? 'application/octet-stream',
      'cache-control': 'no-cache',
      etag: `"${fs.statSync(p).mtimeMs}-${fs.statSync(p).size}"`,
    });
    fs.createReadStream(p).pipe(r);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launchServer({
    executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
    args: [
      '--no-sandbox',
      '--use-angle=gl',
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--mute-audio',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  fs.writeFileSync(note, JSON.stringify({ pid: process.pid, port: srv.address().port, ws: b.wsEndpoint() }));
  const end = async () => {
    fs.rmSync(note, { force: true });
    await b.close().catch(() => 0);
    process.exit();
  };
  process.on('SIGTERM', end);
  setInterval(() => {
    if (!fs.existsSync(note) || Date.now() - fs.statSync(note).mtimeMs > 18e5) end();
  }, 20000);
} else {
  const there = () => {
    try {
      const q = JSON.parse(fs.readFileSync(note, 'utf8'));
      process.kill(q.pid, 0);
      return q;
    } catch {
      return null;
    }
  };
  if (process.argv[2] === '--stop') {
    const q = there();
    if (q) process.kill(q.pid, 'SIGTERM');
    console.log(q ? 'stopped' : 'nothing was running');
    process.exit();
  }
  const a = process.argv.slice(2),
    o = { size: '960x540', out: '.' };
  let file = null;
  while (a.length) {
    const k = a.shift();
    if (!k.startsWith('--')) file = k;
    else o[k.slice(2)] = k === '--phone' ? true : a.shift();
  }
  const t0 = performance.now(),
    sec = () => ((performance.now() - t0) / 1000).toFixed(1) + ' s';
  let on = there();
  if (!on) {
    fs.rmSync(note, { force: true });
    spawn(process.execPath, [fileURLToPath(import.meta.url), '--serve'], { detached: true, stdio: 'ignore' }).unref();
    while (!(on = there())) {
      await new Promise((r) => setTimeout(r, 50));
      if (performance.now() - t0 > 15000) {
        console.log('the browser did not start');
        process.exit(1);
      }
    }
  }
  fs.utimesSync(note, new Date(), new Date());
  const b = await chromium.connect(on.ws),
    [width, height] = o.size.split('x').map(Number),
    x = await b.newContext({ viewport: { width, height }, ...(o.phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) }),
    page = await x.newPage(),
    bad = new Set();
  page.on('pageerror', (e) => bad.add(e.stack?.slice(0, 500) ?? String(e)));
  page.on('response', (r) => r.status() > 399 && !/favicon\.ico$/.test(r.url()) && bad.add(r.status() + ' ' + r.url()));
  page.on('console', (m) => {
    if (m.type() === 'error' || /was invisible/.test(m.text()))
      if (!/fonts\.g|ERR_|Failed to load resource/.test(m.text())) bad.add(m.text().slice(0, 500));
  });
  if (o.store)
    await x.addInitScript(
      (s) => {
        for (const k in s) localStorage.getItem(k) ?? localStorage.setItem(k, s[k]);
      },
      JSON.parse(fs.readFileSync(o.store, 'utf8')),
    );
  await page.goto(
    `http://127.0.0.1:${on.port}/?` + [o.tier && 'tier=' + o.tier, o.only && 'only=' + o.only, o.query].filter(Boolean).join('&'),
  );
  await page.waitForFunction(() => window.__leme && document.querySelector('#title')?.dataset.ready, null, { timeout: 60000 });
  console.log('title after', sec());
  const js = (c, v) => page.evaluate(c, v),
    wait = (ms) => page.waitForTimeout(ms),
    shot = async (n) => {
      fs.mkdirSync(o.out, { recursive: true });
      const p = path.join(o.out, n + '.png');
      await page.screenshot({ path: p });
      console.log('picture', p);
    };
  const key = {
    press: async (k, ms = 60) => {
      await page.keyboard.down(k);
      await wait(ms);
      await page.keyboard.up(k);
    },
  };
  let code = 0;
  try {
    if (file) await (await import(pathToFileURL(path.resolve(file)))).default({ page, js, wait, shot, key, log: console.log });
    else {
      await js(() => __leme.begin());
      await wait(400);
      await key.press('w', 700);
      await shot('game');
    }
  } catch (e) {
    console.log('SCRIPT', e.stack);
    code = 1;
  }
  for (const e of bad) console.log('ERROR', e);
  console.log(bad.size ? `${bad.size} errors` : 'no errors', `(${sec()})`);
  await x.close();
  process.exit(code || (bad.size ? 1 : 0));
}
