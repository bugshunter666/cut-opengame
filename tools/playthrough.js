// CUT build harness: play-through, console errors, fps, five viewports, mouse-only run.
// usage: MODE=coop|greedy node test.js <buildDir> <outDir> [tag]
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const buildDir = process.argv[2] || '.';
const outDir = process.argv[3] || './shots';
const tag = process.argv[4] || 'run';
const MODE = process.env.MODE || 'greedy';
fs.mkdirSync(outDir, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SIZES = [[1920, 1080], [1366, 768], [2560, 1440], [3440, 1440], [1024, 640]];

const phase = page => page.evaluate(() => {
  const st = window.CUT_TEST && window.CUT_TEST.state;
  return st ? st.phase : 'none';
});

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--allow-file-access-from-files',
           '--autoplay-policy=no-user-gesture-required', '--window-size=1920,1080']
  });
  const page = await browser.newPage();
  const errors = [];
  const warnings = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => {
    if (m.type() === 'error') errors.push('console: ' + m.text());
    if (m.type() === 'warning') warnings.push('warn: ' + m.text());
  });
  page.on('requestfailed', r => errors.push('requestfailed: ' + r.url() + ' ' + (r.failure() || {}).errorText));

  const shot = name => page.screenshot({ path: `${outDir}/${name}.png` });

  await page.evaluateOnNewDocument(() => {
    window.__audio = { osc: 0, buf: 0, ctxState: 'none' };
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const co = AC.prototype.createOscillator;
    const cb = AC.prototype.createBufferSource;
    AC.prototype.createOscillator = function () { window.__audio.osc++; return co.apply(this, arguments); };
    AC.prototype.createBufferSource = function () { window.__audio.buf++; return cb.apply(this, arguments); };
  });
  const t0 = Date.now();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto('file://' + path.resolve(buildDir, 'index.html'), { waitUntil: 'load' });
  const loadMs = Date.now() - t0;
  const firstFrame = await page.evaluate(() => new Promise(res => {
    const t = performance.now();
    requestAnimationFrame(() => res(Math.round(performance.now() - t)));
  }));
  await sleep(400);
  await shot('01-title');

  await page.click('#btnHow'); await sleep(250); await shot('02-howto');
  await page.click('#btnHowClose'); await sleep(150);

  await page.click('#btnStart'); await sleep(250); await shot('03-setup');
  await page.click('#btnDeal'); await sleep(600); await shot('04-role-card');

  // walk to the first promise prompt, then sweep viewports on the live table
  const seen = new Set();
  const advance = async () => {
    const ph = await phase(page);
    seen.add(ph);
    if (ph === 'promise') {
      if (MODE !== 'coop') { await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); }
      await page.keyboard.press('Space');
    } else if (ph === 'cut') {
      if (MODE !== 'coop') await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('Space');
    } else if (ph === 'call') {
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Space');
    } else {
      await page.keyboard.press('Space');
    }
    await sleep(170);
  };

  let guard = 0;
  while ((await phase(page)) !== 'promise' && guard++ < 30) await advance();
  await shot('05-promise');

  const overflow = {};
  for (const [w, h] of SIZES) {
    await page.setViewport({ width: w, height: h });
    await sleep(320);
    overflow[w + 'x' + h] = await page.evaluate(() => {
      const de = document.documentElement;
      const bad = [];
      document.querySelectorAll('#app *').forEach(el => {
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) return;
        if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1) {
          const id = el.id ? '#' + el.id : el.className ? '.' + String(el.className).split(' ')[0] : el.tagName;
          if (!/bubble|#fx|curtain|stamp|howto|sheet|float/.test(id)) bad.push(id);
        }
      });
      return { scrollW: de.scrollWidth, scrollH: de.scrollHeight, iw: innerWidth, ih: innerHeight, bad: [...new Set(bad)].slice(0, 6) };
    });
    await shot(`06-size-${w}x${h}`);
  }
  await page.setViewport({ width: 1920, height: 1080 });
  await sleep(320);

  const fps = await page.evaluate(() => new Promise(res => {
    let n = 0; const t = performance.now();
    const tick = () => { n++; if (performance.now() - t < 2500) requestAnimationFrame(tick); else res(Math.round(n / ((performance.now() - t) / 1000))); };
    requestAnimationFrame(tick);
  }));

  // play the whole game out
  guard = 0;
  let captured = {};
  while (guard++ < 500) {
    const ph = await phase(page);
    seen.add(ph);
    if (ph === 'over') break;
    if (ph === 'call' && !captured.call) { await shot('07-call'); captured.call = 1; }
    if (ph === 'reveal' && !captured.reveal) { await sleep(1000); await shot('08-reveal'); captured.reveal = 1; }
    if (ph === 'result' && !captured.result) { await shot('09-result'); captured.result = 1; }
    await advance();
  }
  await sleep(700);
  await shot('10-over');
  const audio = await page.evaluate(() => {
    const a = window.__audio || {};
    const c = (window.AudioContext && window.AudioContext.prototype) ? null : null;
    return { osc: a.osc, buf: a.buf, state: (function(){ try { return (new (window.AudioContext))().state; } catch(e){ return 'err'; } })() };
  });
  const final = await page.evaluate(() => {
    const st = window.CUT_TEST.state;
    if (!st) return null;
    return {
      phase: st.phase, job: st.round + 1, heat: st.heat, fund: st.fund, ended: !!st.ended,
      players: st.players.map(p => p.name + ':' + p.cash + '/' + p.cred + '/' + p.role + '/' + JSON.stringify(p.stats))
    };
  });

  // mouse-only run: no keyboard at all
  await page.evaluate(() => { window.CUT_TEST.key('Escape'); });
  await sleep(200);
  await page.click('#btnStart'); await sleep(250);
  await page.click('#btnDeal'); await sleep(500);
  const clickPhases = [];
  for (let i = 0; i < 16; i++) {
    const ph = await phase(page);
    clickPhases.push(ph);
    const curtainUp = await page.evaluate(() => {
      const b = document.getElementById('curtainBtn');
      return !!(b && b.offsetParent !== null);
    });
    if (curtainUp) await page.click('#curtainBtn');
    else await page.click('#btnConfirm');
    await sleep(280);
  }

  console.log(JSON.stringify({
    tag, mode: MODE, loadMs, firstFrame, fps, errors, warnings: warnings.slice(0, 5),
    phases: [...seen], final, overflow, clickPhases, audio
  }, null, 1));
  await browser.close();
})().catch(e => { console.error('HARNESS FAIL', e); process.exit(1); });
