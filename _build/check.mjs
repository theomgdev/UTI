// Local browser checks for the deployed /UTI/ URL layout, including Web Workers.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { EXPERIMENTS } from './labs.mjs';

const types = {'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.woff2':'font/woff2','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const root = new URL('../', import.meta.url);
const server = createServer(async (req, res) => {
  const local = new URL(req.url, 'http://localhost').pathname;
  const file = new URL(local.slice('/UTI/'.length) + (local.endsWith('/') ? 'index.html' : ''), root);
  const mime = types[extname(file.pathname)];
  if (local.startsWith('/UTI/') && file.href.startsWith(root.href) && mime) {
    try {
      const bytes = await readFile(file);
      res.writeHead(200, {'content-type':mime}).end(bytes);
      return;
    } catch {}
  }
  res.writeHead(404).end();
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const base = `http://127.0.0.1:${server.address().port}/UTI/`;
const errors = [];
let browser;
try {
  browser = await chromium.launch({channel:'chrome'});
  const page = await browser.newPage({reducedMotion:'reduce'});
  page.on('pageerror',e => errors.push(e.message));
  page.on('response',res => { if (!res.ok()) errors.push(res.url()); });
  for (const path of ['', 'tr/', 'paper/', 'whitepaper-2025/', '404.html', 'experiments/', ...EXPERIMENTS.map(e => `experiments/${e.slug}/`)]) {
    await page.goto(base + path);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1280,940,768,320,390]) {
      await page.setViewportSize({width,height:850});
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),width, `Overflow at ${width} on ${path}`);
    }
    if (path === '' || path === 'tr/') {
      for (const [units, hebb, original] of [[100,22,3],[200,46,4],[400,81,6],[800,195,9]]) {
        await page.click(`[data-units="${units}"]`);
        assert.equal(await page.locator('[data-size]:visible > circle').count(), hebb);
        assert.equal(await page.locator('[data-size]:visible > g circle').count(), original);
      }
      await page.click('[data-step]');
      assert.match(await page.innerText('[data-r="step"]'),/1/);
      await page.click('[data-new]');
      await page.click('[data-menu]');
      await page.click('[data-theme-toggle]');
      await page.keyboard.press('Escape');
      assert.equal(await page.getAttribute('[data-menu]','aria-expanded'),'false');
    }
    if (path === 'paper/') {
      await page.click('.toc-toggle');
      assert.ok(await page.isVisible('.toc ol'));
    }
    for (const id of await page.locator('.status[id$="-status"]').evaluateAll(nodes => nodes.map(n => n.id))) {
      const button = `#${id.slice(0,-7)}`;
      if (!(await page.isVisible(button))) continue;
      await page.click(button);
      await page.waitForSelector(button + ':enabled');
      const status = await page.innerText('#' + id);
      console.log(id, status);
      assert.match(status,/Done in/);
    }
    console.log(path || '/');
  }
  assert.deepEqual(errors,[]);
} finally {
  if (browser) await browser.close();
  server.close();
}
