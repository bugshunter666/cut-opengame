/* CUT — ui: screens, cards, pot, audio, particles. */
(function (root) {
  'use strict';
  const $ = function (s) { return document.querySelector(s); };
  const E = root.CUT;
  const money = E.money;

  /* ---------------- audio ---------------- */
  let ac = null, muted = false;
  function ctx() {
    if (!ac) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (AC) ac = new AC();
    }
    return ac;
  }
  function tone(freq, dur, type, gain, slideTo) {
    const c = ctx(); if (!c || muted) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(gain || 0.08, c.currentTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur + 0.02);
  }
  function noise(dur, gain, hp) {
    const c = ctx(); if (!c || muted) return;
    const n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 600;
    const g = c.createGain(); g.gain.value = gain || 0.05;
    src.connect(f); f.connect(g); g.connect(c.destination); src.start();
  }
  const sfx = {
    click: function () { tone(300, 0.07, 'square', 0.04); },
    tick: function () { tone(760, 0.045, 'square', 0.025); },
    flip: function () { noise(0.09, 0.045, 1400); tone(520, 0.06, 'triangle', 0.03); },
    coin: function () { tone(1180, 0.16, 'triangle', 0.05); setTimeout(function () { tone(1760, 0.22, 'triangle', 0.04); }, 55); },
    thud: function () { tone(120, 0.5, 'sine', 0.12, 42); noise(0.3, 0.06, 120); },
    stampOk: function () { tone(660, 0.1, 'square', 0.05); setTimeout(function () { tone(990, 0.18, 'square', 0.05); }, 90); },
    stampBad: function () { tone(200, 0.3, 'sawtooth', 0.07, 70); },
    point: function () { tone(880, 0.06, 'square', 0.03); },
    right: function () { tone(523, 0.1, 'triangle', 0.05); setTimeout(function () { tone(784, 0.16, 'triangle', 0.05); }, 80); },
    wrong: function () { tone(330, 0.14, 'sawtooth', 0.045, 220); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { tone(f, 0.3, 'triangle', 0.06); }, i * 110); }); }
  };

  /* ---------------- particles ---------------- */
  const cv = $('#fx'), cx = cv.getContext('2d');
  let parts = [], raf = null;
  function sizeCanvas() {
    const d = root.devicePixelRatio || 1;
    cv.width = Math.floor(innerWidth * d); cv.height = Math.floor(innerHeight * d);
    cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
    cx.setTransform(d, 0, 0, d, 0, 0);
  }
  sizeCanvas();
  root.addEventListener('resize', sizeCanvas);

  function loop() {
    cx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= 0.995; p.rot += p.spin; p.life--;
      cx.save();
      cx.globalAlpha = Math.max(0, Math.min(1, p.life / 34));
      cx.translate(p.x, p.y); cx.rotate(p.rot);
      cx.fillStyle = p.c;
      if (p.note) {
        cx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
        cx.fillStyle = 'rgba(0,0,0,.35)';
        cx.fillRect(-p.r * 0.2, -p.r * 0.28, p.r * 0.4, p.r * 0.56);
      } else {
        cx.beginPath(); cx.ellipse(0, 0, p.r, p.r * 0.72, 0, 0, Math.PI * 2); cx.fill();
      }
      cx.restore();
      if (p.life <= 0) parts.splice(i, 1);
    }
    cx.globalAlpha = 1;
    if (parts.length) raf = requestAnimationFrame(loop);
    else { raf = null; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function burst(el, n, colors, notes) {
    let x = innerWidth / 2, y = innerHeight / 2;
    if (el && el.getBoundingClientRect) {
      const r = el.getBoundingClientRect();
      x = r.left + r.width / 2; y = r.top + r.height * 0.45;
    }
    const cols = colors || ['#f3c452', '#ffd97a', '#b8902f', '#fff3c4'];
    const count = n || 26;
    for (let i = 0; i < count; i++) {
      const note = notes !== false && Math.random() < 0.45;
      parts.push({
        x: x + (Math.random() - 0.5) * 60, y: y,
        vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 10 - 2,
        r: note ? 5 + Math.random() * 4 : 2 + Math.random() * 5,
        life: 55 + Math.random() * 45, g: 0.42,
        c: cols[Math.floor(Math.random() * cols.length)],
        spin: (Math.random() - 0.5) * 0.2, rot: Math.random() * 6, note: note
      });
    }
    if (!raf) raf = requestAnimationFrame(loop);
  }

  /* ---------------- portraits ---------------- */
  /* Every face is drawn from code: silhouette, hat, prop, palette. */
  const FACE = {
    veteran:  { skin: '#c99a70', brow: 'flat',  mouth: 'flat',  prop: 'patch' },
    shark:    { skin: '#b07a52', brow: 'angry', mouth: 'smirk', prop: 'chain' },
    rookie:   { skin: '#e0b389', brow: 'up',    mouth: 'small', prop: 'sweat' },
    wildcard: { skin: '#d8a37a', brow: 'up',    mouth: 'grin',  prop: 'card'  },
    fixer:    { skin: '#8f6242', brow: 'flat',  mouth: 'thin',  prop: 'specs' },
    optimist: { skin: '#f0c49a', brow: 'up',    mouth: 'smile', prop: 'rose'  }
  };
  const BROW = {
    flat:  'M34 44h11M55 44h11',
    angry: 'M33 41l12 5M67 41l-12 5',
    up:    'M34 41q5-4 11-1M55 40q6-3 11 1'
  };
  const MOUTH = {
    flat:  'M43 62h14',
    smirk: 'M42 62q9 6 16-2',
    small: 'M46 62q4 3 8 0',
    grin:  'M40 60q10 10 20 0',
    thin:  'M44 62h12',
    smile: 'M42 61q8 7 16 0'
  };
  const HAT = {
    fedora: '<path d="M28 34h44l-5-14H33z" fill="#141a17" stroke="COL" stroke-width="2"/><rect x="20" y="32" width="60" height="5" rx="2.5" fill="#141a17" stroke="COL" stroke-width="1.6"/>',
    visor:  '<path d="M26 34h48v4H26z" fill="COL" opacity=".85"/><path d="M34 34q0-14 16-14t16 14" fill="none" stroke="COL" stroke-width="2"/>',
    cap:    '<path d="M30 34q0-16 20-16t20 16z" fill="#141a17" stroke="COL" stroke-width="2"/><path d="M50 34h22v4H50z" fill="COL" opacity=".8"/>',
    beanie: '<path d="M30 35q0-18 20-18t20 18z" fill="#141a17" stroke="COL" stroke-width="2"/><circle cx="50" cy="13" r="4" fill="COL"/>',
    hood:   '<path d="M22 38q0-22 28-22t28 22z" fill="#141a17" stroke="COL" stroke-width="2" opacity=".95"/><path d="M22 38q28 8 56 0" fill="none" stroke="COL" stroke-width="1.6" opacity=".7"/>',
    beret:  '<path d="M28 33q22-14 44 0q-9 8-22 8t-22-8z" fill="COL" opacity=".9"/><circle cx="50" cy="20" r="3.4" fill="COL"/>'
  };
  const PROP = {
    patch: '<path d="M33 47h14v10H33z" fill="#141a17"/><path d="M33 47l14 10M47 47l-14 10" stroke="COL" stroke-width="1.6"/>',
    chain: '<path d="M36 78q14 14 28 0" fill="none" stroke="#e8c667" stroke-width="3"/><circle cx="50" cy="88" r="4" fill="#e8c667"/>',
    sweat: '<path d="M74 42q4 6 0 9q-4-3 0-9z" fill="#8fd0e8" opacity=".9"/>',
    card:  '<rect x="66" y="58" width="12" height="17" rx="2" fill="#efe6d2" stroke="#1b1712" stroke-width="1.2"/><path d="M72 62l2 4h-4z" fill="#8e2f3c"/>',
    specs: '<circle cx="41" cy="49" r="7" fill="none" stroke="COL" stroke-width="2"/><circle cx="59" cy="49" r="7" fill="none" stroke="COL" stroke-width="2"/><path d="M48 49h4" stroke="COL" stroke-width="2"/>',
    rose:  '<circle cx="76" cy="72" r="5" fill="#b0413f"/><path d="M76 77v9" stroke="#3f6b4a" stroke-width="2"/>'
  };
  function avatar(p) {
    const c = p.color || '#d9a441';
    const f = FACE[p.persona] || FACE.fixer;
    const hat = (HAT[p.hat] || HAT.cap).split('COL').join(c);
    const prop = (PROP[f.prop] || '').split('COL').join(c);
    return '<svg class="av-svg" viewBox="0 0 100 120" aria-hidden="true">' +
      '<defs><linearGradient id="avb' + p.id + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="' + c + '" stop-opacity=".28"/>' +
        '<stop offset="1" stop-color="#0a0f0d" stop-opacity=".06"/></linearGradient>' +
        '<linearGradient id="avs' + p.id + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#2a332e"/><stop offset="1" stop-color="#151b18"/></linearGradient></defs>' +
      '<rect width="100" height="120" rx="10" fill="url(#avb' + p.id + ')"/>' +
      '<path d="M12 120q6-26 38-26t38 26z" fill="url(#avs' + p.id + ')" stroke="' + c + '" stroke-width="1.6" stroke-opacity=".55"/>' +
      '<path d="M42 96l8 12 8-12-8-4z" fill="#efe6d2" opacity=".9"/>' +
      '<path d="M50 104l4 16-4-4-4 4z" fill="' + c + '"/>' +
      '<rect x="43" y="82" width="14" height="16" rx="5" fill="' + f.skin + '"/>' +
      '<ellipse cx="50" cy="58" rx="20" ry="24" fill="' + f.skin + '"/>' +
      '<path d="M30 56q0-22 20-22t20 22" fill="' + f.skin + '"/>' +
      '<g class="eyes" style="animation-delay:-' + ((p.id || 0) * 1.37 % 6.2).toFixed(2) + 's">' +
      '<ellipse cx="41" cy="52" rx="3" ry="3.6" fill="#171310"/>' +
      '<ellipse cx="59" cy="52" rx="3" ry="3.6" fill="#171310"/>' +
      '</g>' +
      '<path d="' + (BROW[f.brow] || BROW.flat) + '" stroke="#2a211a" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="' + (MOUTH[f.mouth] || MOUTH.flat) + '" stroke="#2a211a" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      prop + hat + '</svg>';
  }

  /* ---------------- screens ---------------- */
  const screens = { title: $('#screen-title'), setup: $('#screen-setup'), table: $('#screen-table'), over: $('#screen-over') };
  function screen(name) {
    Object.keys(screens).forEach(function (k) { screens[k].classList.toggle('on', k === name); });
    const app = $('#app');
    app.className = app.className.replace(/\bscreen-\S+/g, '').trim() + ' screen-' + name;
  }

  /* ---------------- hud ---------------- */
  function hud(st) {
    $('#lootVal').textContent = money(st.loot || 0);
    $('#fundVal').textContent = money(st.fund || 0);
    const lamps = $('#lamps').children;
    for (let i = 0; i < lamps.length; i++) lamps[i].classList.toggle('on', i < (st.heat || 0));
    $('#jobTag').textContent = st.job ? st.job.tag : 'A PARTY GAME OF GREED';
  }

  /* ---------------- cards ---------------- */
  function cards(st, opts) {
    opts = opts || {};
    const host = $('#cards');
    host.innerHTML = '';
    st.players.forEach(function (p) {
      const el = document.createElement('div');
      el.className = 'card';
      el.style.setProperty('--c', p.color);
      el.dataset.id = p.id;
      if (opts.turnId === p.id) el.classList.add('turn');
      if (opts.dimAll && opts.turnId !== p.id) el.classList.add('dim');
      if (opts.callPick === p.id) el.classList.add('picked');
      if (opts.callPick !== undefined && opts.callPick !== null && opts.calling && opts.callPick !== p.id) el.classList.add('dim');
      el.style.setProperty('--i', st.players.indexOf(p));

      let takeHtml = '<div class="take waiting">&mdash;</div>';
      if (opts.revealed && opts.revealed[p.id] !== undefined) {
        const d = opts.revealed[p.id];
        takeHtml = '<div class="take ' + (opts.flip ? 'flip' : 'pop') + ' ' + (d <= p.promise ? '' : 'bad') + '">' + money(d) + '</div>';
      } else if (opts.mode === 'reveal') {
        takeHtml = '<div class="take waiting">?</div>';
      }

      let callHtml = '';
      if (p.call !== null && p.call !== undefined && opts.showCalls !== false) {
        const t = st.players.filter(function (q) { return q.id === p.call; })[0];
        const cls = p.callResult === true ? 'good' : p.callResult === false ? 'bad' : '';
        callHtml = '<div class="call ' + cls + '">pointed at <b>' + (t ? t.name : '?') + '</b></div>';
      }

      const roleChip = opts.roles && p.role
        ? '<span class="role">' + E.roleById(p.role).name.replace(/^The /, '') + '</span>'
        : '<span class="role hidden">?</span>';

      el.innerHTML =
        '<div class="portrait">' + avatar(p) + '</div>' +
        '<div class="info">' +
          '<div class="nmrow"><span class="nm">' + p.name + '</span>' +
            (p.bot ? '<span class="me bot">BOT</span>' : '<span class="me">PLAYER</span>') + '</div>' +
          '<div class="cash">' + money(p.cash) + '</div>' +
          ((opts.hidePromises && opts.turnId !== p.id && p.promise !== null && p.promise !== undefined)
            ? '<div class="promise muted">promise hidden</div>'
            : (p.promise !== null && p.promise !== undefined
              ? '<div class="promise">promised <b>' + money(p.promise) + '</b></div>'
              : '<div class="promise muted">no promise yet</div>')) +
          takeHtml + callHtml +
          '<div class="meta"><span>cred <b>' + p.cred + '</b></span>' + roleChip + '</div>' +
        '</div>' +
        '<div class="bubble" id="bub-' + p.id + '"></div>';
      host.appendChild(el);
    });
  }

  /* ---------------- the pot ---------------- */
  function pot(st, opts) {
    opts = opts || {};
    const track = $('#potTrack');
    if (!track) return;
    const loot = st.loot || 1;
    let html = '';
    let running = 0;
    st.players.forEach(function (p) {
      let v = 0;
      if (opts.revealed && opts.revealed[p.id] !== undefined) v = opts.revealed[p.id];
      else if (opts.mode === 'reveal') v = 0;
      else v = p.promise || 0;
      if (!v) return;
      const pct = Math.min(100 - running, v / loot * 100);
      if (pct <= 0) return;
      running += pct;
      html += '<i style="--c:' + p.color + ';width:' + pct.toFixed(2) + '%"></i>';
    });
    const over = running > 100.0001 || (opts.overPct || 0) > 100;
    track.innerHTML = html;
    track.classList.toggle('over', !!over);
    const total = opts.total !== undefined ? opts.total : st.players.reduce(function (a, p) { return a + (p.promise || 0); }, 0);
    $('#meterLeft').textContent = money(total) + (opts.mode === 'reveal' ? ' taken' : ' promised');
    $('#meterRight').textContent = money(st.loot) + ' in the bag';
    const pctTxt = Math.round(total / loot * 100);
    $('#potNote').textContent = total > st.loot
      ? 'OVER BY ' + money(total - st.loot) + ' — THE CUTS WILL NOT FIT'
      : pctTxt + '% of the bag spoken for';
    $('#potNote').classList.toggle('bad', total > st.loot);
    $('#pot').classList.toggle('full', total > st.loot);
  }

  /* ---------------- the pile ---------------- */
  const STACKS = 8;
  function pile(st, opts) {
    opts = opts || {};
    const host = $('#pile');
    if (!host) return;
    const loot = st.loot || 1;
    let taken = 0;
    if (opts.revealed) {
      Object.keys(opts.revealed).forEach(function (k) { taken += opts.revealed[k]; });
    }
    const left = Math.max(0, loot - taken);
    const filled = Math.round(left / loot * STACKS);
    let html = '';
    for (let i = 0; i < STACKS; i++) {
      html += '<i class="' + (i < filled ? 'on' : '') + '"></i>';
    }
    host.innerHTML = html;
    host.classList.toggle('gone', filled === 0);
  }


  /* ---------------- babble voice ---------------- */
  const lastVoice = {};
  function babble(p, text) {
    const c = ctx(); if (!c || muted || !text) return;
    const now = (c.currentTime || 0);
    if (lastVoice[p.id] && now - lastVoice[p.id] < 1.1) return;
    lastVoice[p.id] = now;
    const syl = Math.max(2, Math.min(14, (String(text).toLowerCase().match(/[aeiouy]+/g) || []).length));
    const base = (E.voiceOf ? E.voiceOf(p).base : 130) || 130;
    const t0 = c.currentTime + 0.02;
    const step = 0.072;
    for (let i = 0; i < syl; i++) {
      const t = t0 + i * step;
      const f = base * (0.86 + Math.random() * 0.42) * (i === syl - 1 ? 0.86 : 1);
      const o = c.createOscillator(), g = c.createGain(), bp = c.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = f * 2.2; bp.Q.value = 1.1;
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, t);
      o.frequency.linearRampToValueAtTime(f * (0.93 + Math.random() * 0.14), t + step * 0.9);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t + step * 0.9);
      o.connect(bp); bp.connect(g); g.connect(c.destination);
      o.start(t); o.stop(t + step);
    }
  }

  /* ---------------- music bed ---------------- */
  let musicBus = null;
  function bus() {
    const c = ctx(); if (!c) return null;
    if (!musicBus) { musicBus = c.createGain(); musicBus.gain.value = 0.5; musicBus.connect(c.destination); }
    return musicBus;
  }
  function drone(t, freq, dur, gain) {
    const c = ctx(), b = bus(); if (!c || !b) return;
    const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = 'sine'; o2.type = 'sine';
    o.frequency.value = freq; o2.frequency.value = freq * 1.005;
    f.type = 'lowpass'; f.frequency.value = 320;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(b);
    o.start(t); o2.start(t); o.stop(t + dur); o2.stop(t + dur);
  }
  function pulse(t, gain) {
    const c = ctx(), b = bus(); if (!c || !b) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(96, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); g.connect(b); o.start(t); o.stop(t + 0.22);
  }
  function motif(t, freq, dur, gain) {
    const c = ctx(), b = bus(); if (!c || !b) return;
    const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = 'triangle'; o.frequency.value = freq;
    f.type = 'lowpass'; f.frequency.value = 1500;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(b); o.start(t); o.stop(t + dur + 0.02);
  }
  function hat(t) {
    const c = ctx(), b = bus(); if (!c || !b) return;
    const n = Math.floor(c.sampleRate * 0.05);
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'highpass'; f.frequency.value = 5200; g.gain.value = 0.018;
    s.connect(f); f.connect(g); g.connect(b); s.start(t);
  }
  const SCALE = [0, 3, 5, 7, 10, 12, 15];
  const music = {
    on: false, tension: 0, timer: null, next: 0, step: 0,
    start: function () {
      const c = ctx(); if (!c || music.on) return;
      if (c.state === 'suspended') c.resume();
      music.on = true; music.next = c.currentTime + 0.08; music.step = 0;
      music.timer = setInterval(music.tick, 120);
    },
    stop: function () {
      music.on = false;
      if (music.timer) clearInterval(music.timer);
      music.timer = null;
    },
    setTension: function (t) { music.tension = Math.max(0, Math.min(1, t)); },
    tick: function () {
      const c = ctx(); if (!c || !music.on || muted) return;
      const bpm = 58 + music.tension * 30;
      const spb = 60 / bpm;
      while (music.next < c.currentTime + 0.45) {
        const i = music.step, t = music.next;
        if (i % 16 === 0) drone(t, 55, spb * 8.2, 0.055);
        if (i % 4 === 0) pulse(t, 0.16);
        if (i % 8 === 2 || (music.tension > 0.45 && i % 4 === 3)) {
          const semi = SCALE[(i * 5 + (i >> 4) * 3) % SCALE.length];
          motif(t, 110 * Math.pow(2, semi / 12), spb * 1.6, 0.022 + music.tension * 0.022);
        }
        if (music.tension > 0.6 && i % 2 === 1) hat(t);
        music.next += spb / 2; music.step++;
      }
    }
  };

  function bubble(st, id, text, ms) {
    const p = st.players.filter(function (x) { return x.id === id; })[0];
    const el = document.getElementById('bub-' + id);
    if (!el || !p) return;
    el.textContent = text;
    el.style.borderColor = p.color;
    el.classList.add('on');
    if (p.bot) babble(p, text);
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('on'); }, ms || 2600);
  }
  function clearBubbles() {
    document.querySelectorAll('.bubble.on').forEach(function (b) { b.classList.remove('on'); });
  }

  /* ---------------- center ---------------- */
  function center(o) {
    o = o || {};
    if (o.prompt !== undefined) $('#centerPrompt').innerHTML = o.prompt;
    if (o.big !== undefined) {
      const b = $('#centerBig');
      b.textContent = o.big;
      b.classList.toggle('gold', o.gold !== false);
      b.classList.toggle('sm', !!o.small);
      b.style.color = o.color || '';
    }
  }

  function floatMoney(el, text, cls) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    const d = document.createElement('div');
    d.className = 'float ' + (cls || '');
    d.textContent = text;
    d.style.left = (r.left + r.width / 2) + 'px';
    d.style.top = (r.bottom + 6) + 'px';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 1200);
  }

  /* ---------------- curtain ---------------- */
  const curtainEl = $('#curtain');
  function curtain(o) {
    if (!o) { curtainEl.classList.remove('on'); return; }
    curtainEl.classList.add('on');
    $('#curtainName').textContent = o.name || '';
    $('#curtainName').style.setProperty('--c', o.color || '#fff');
    $('#curtainWho').textContent = o.who || 'Pass the keyboard to';
    $('#curtainHint').innerHTML = o.hint || '';
    $('#curtainKeys').innerHTML = o.keys || '';
    const cb = $('#curtainBtn');
    if (cb) {
      cb.textContent = o.btn || 'Continue';
      cb.style.display = o.btn === false ? 'none' : '';
    }
    const cp = $('#curtainPortrait');
    if (cp) { cp.innerHTML = o.portrait || ''; cp.style.display = o.portrait ? '' : 'none'; }
    const roleEl = $('#curtainRole');
    if (roleEl) {
      roleEl.innerHTML = o.role || '';
      roleEl.style.display = o.role ? '' : 'none';
    }
    $('#curtainCut').textContent = o.cut !== undefined ? o.cut : '';
    $('#curtainCut').style.display = o.cut !== undefined ? '' : 'none';
  }

  /* ---------------- job card ---------------- */
  function jobCard(st, on) {
    const el = $('#jobCard');
    if (!el) return;
    const table = document.getElementById('screen-table');
    if (table) table.classList.toggle('showing-card', !!on);
    if (!on) { el.classList.remove('on'); return; }
    const tag = st.job ? st.job.tag : '';
    const parts = tag.split(' — ');
    $('#jcKicker').textContent = parts[0] || 'THE JOB';
    $('#jcTitle').textContent = parts[1] || '';
    $('#jcLoot').textContent = money(st.loot);
    const twist = st.twist ? (E.TWISTS.filter(function (t) { return t.id === st.twist; })[0] || null) : null;
    const note = [];
    if (st.event) note.push(st.event.text);
    if (twist) note.push(twist.name + ' — ' + twist.text);
    $('#jcNote').innerHTML = note.length ? note.join('<br>') : 'Nobody has said a number yet.';
    el.classList.toggle('twist', !!twist);
    $('#jcStamp').textContent = 'JOB ' + (st.round + 1);
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  }

  /* ---------------- the pointing ---------------- */
  const SVGNS = 'http://www.w3.org/2000/svg';
  function point(st) {
    const layer = $('#pointLayer');
    if (!layer) return;
    layer.innerHTML = '';
    if (!st) return;
    const W = innerWidth, H = innerHeight;
    layer.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    st.players.forEach(function (p, i) {
      if (p.call === null || p.call === undefined) return;
      const a = document.querySelector('.card[data-id="' + p.id + '"]');
      const b = document.querySelector('.card[data-id="' + p.call + '"]');
      if (!a || !b) return;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const x1 = ra.left + ra.width / 2, y1 = ra.top + ra.height * 0.96;
      const x2 = rb.left + rb.width / 2, y2 = rb.top + rb.height * 0.96;
      const sag = Math.min(150, 60 + Math.abs(x2 - x1) * 0.18);
      const mx = (x1 + x2) / 2, my = Math.max(y1, y2) + sag;
      const path = document.createElementNS(SVGNS, 'path');
      path.setAttribute('d', 'M' + x1 + ' ' + y1 + ' Q' + mx + ' ' + my + ' ' + x2 + ' ' + y2);
      path.setAttribute('stroke', p.color);
      path.setAttribute('stroke-width', '3');
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('class', 'pointline');
      path.style.animationDelay = (i * 120) + 'ms';
      layer.appendChild(path);
      const dot = document.createElementNS(SVGNS, 'circle');
      dot.setAttribute('cx', x2); dot.setAttribute('cy', y2); dot.setAttribute('r', '6.5');
      dot.setAttribute('fill', p.color);
      dot.setAttribute('class', 'pointdot');
      dot.style.animationDelay = (i * 120 + 340) + 'ms';
      layer.appendChild(dot);
    });
  }

  /* ---------------- stamp ---------------- */
  const stampEl = $('#stamp');
  function stamp(text, ok) {
    $('#stampText').textContent = text;
    stampEl.classList.remove('on', 'ok', 'bad');
    void stampEl.offsetWidth;
    stampEl.classList.add('on', ok ? 'ok' : 'bad');
    clearTimeout(stampEl._t);
    stampEl._t = setTimeout(function () { stampEl.classList.remove('on'); }, 1500);
  }

  function shake() {
    const app = $('#app');
    app.classList.remove('shake'); void app.offsetWidth; app.classList.add('shake');
  }

  function hint(t) { $('#barHint').innerHTML = t || ''; }

  /* ---------------- end screen ---------------- */
  function over(st, standings) {
    $('#finalList').innerHTML = standings.rows.map(function (r, i) {
      const p = r.player;
      const role = r.role;
      return '<div class="final ' + (i === 0 ? 'win' : '') + '" style="--c:' + p.color + '">' +
        '<span class="rank">' + (i + 1) + '</span>' +
        '<span class="who">' + avatar(p) + '<span class="nm">' + p.name +
          (p.bot ? ' <span class="sub">bot</span>' : ' <span class="sub">player</span>') +
          '<div class="sub">' + role.name + ' &middot; cred ' + r.cred + (r.fund ? ' &middot; took the fund' : '') + '</div></span></span>' +
        '<span class="parts">' + money(r.cash) +
          (r.fund ? ' <em>+' + money(r.fund) + ' fund</em>' : '') +
          (r.bonus ? ' <em>+' + money(r.bonus) + ' angle</em>' : '') + '</span>' +
        '<span class="tot">' + money(r.total) + '</span>' +
      '</div>';
    }).join('');
    $('#logBox').innerHTML = st.log.map(function (l) { return '<p>' + l + '</p>'; }).join('');
    const roles = $('#roleList');
    if (roles) {
      roles.innerHTML = st.players.map(function (p) {
        const role = E.roleById(p.role);
        return '<div class="role-row" style="--c:' + p.color + '">' +
          '<b>' + p.name + '</b><span>' + role.name + '</span>' +
          '<em>' + role.goal + ' &middot; ' + role.note(p) + '</em></div>';
      }).join('');
    }
  }

  /* the crew, standing behind the title */
  function crew() {
    const host = $('#titleCrew');
    if (!host || !E || !E.SEATS) return;
    host.innerHTML = E.SEATS.map(function (s, i) {
      const p = { id: i, color: s.color, hat: s.hat, persona: s.persona, name: s.name };
      return '<div class="crew-member" style="--c:' + s.color + '">' + avatar(p) +
        '<span class="crew-name">' + s.name + '</span></div>';
    }).join('');
  }
  crew();

  root.UI = {
    screen: screen, hud: hud, cards: cards, center: center, curtain: curtain, pot: pot, pile: pile,
    jobCard: jobCard, point: point,
    stamp: stamp, shake: shake, hint: hint, bubble: bubble, clearBubbles: clearBubbles,
    burst: burst, floatMoney: floatMoney, avatar: avatar, sfx: sfx, over: over,
    voice: babble, music: music,
    isMuted: function () { return muted; },
    toggleMute: function () {
      muted = !muted;
      $('#muteBtn').classList.toggle('off', muted);
      $('#muteBtn').textContent = muted ? '\u2715' : '\u266B';
    },
    money: money
  };
})(window);
