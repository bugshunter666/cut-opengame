/* CUT — flow: seats, turns, call-outs, pacing. */
(function (root) {
  'use strict';
  const E = root.CUT, UI = root.UI, money = E.money;
  const $ = function (s) { return document.querySelector(s); };

  let st = null;
  let plan = null;
  let input = 0;
  let multiHuman = false;
  let pickIdx = 0;

  /* ---------- seat setup ---------- */
  function defaultPlan() {
    return E.SEATS.map(function (s, i) {
      const mode = i === 0 ? 'human' : (i <= 3 ? 'bot' : 'off');
      return { name: i === 0 ? 'You' : s.name, color: s.color, persona: s.persona, hat: s.hat, mode: mode };
    });
  }
  plan = defaultPlan();

  function cycleSeat(s, i) {
    s.mode = s.mode === 'human' ? 'bot' : s.mode === 'bot' ? 'off' : 'human';
    if (s.mode === 'human' && /^(Vic|Rae|Doe|Kit|Mo|Sunny)$/.test(s.name)) s.name = 'Player ' + (i + 1);
    UI.sfx.click();
  }

  function renderSetup(focusIdx) {
    const host = $('#seatGrid');
    host.innerHTML = '';
    plan.forEach(function (s, i) {
      const el = document.createElement('div');
      el.className = 'seat' + (s.mode === 'off' ? ' off' : '');
      el.style.setProperty('--c', s.color);
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', s.name + ': ' + (s.mode === 'human' ? 'person' : s.mode === 'bot' ? 'bot' : 'empty') + '. Press Enter to change.');
      el.innerHTML =
        '<span class="av">' + UI.avatar({ id: i, color: s.color, hat: s.hat, persona: s.persona }) + '</span>' +
        '<input class="nm" data-i="' + i + '" value="' + s.name + '" maxlength="10" aria-label="Seat name">' +
        '<span class="kind">' + (s.mode === 'human' ? 'person' : s.mode === 'bot' ? 'bot' : 'empty') + '</span>' +
        '<span class="who">' + (s.mode === 'human' ? 'plays with you' : s.mode === 'bot' ? 'plays itself' : 'add with Enter') + '</span>';
      el.addEventListener('click', function (ev) {
        if (ev.target.tagName === 'INPUT') return;
        cycleSeat(s, i);
        renderSetup();
      });
      el.addEventListener('keydown', function (ev) {
        if (ev.target.tagName === 'INPUT') return;
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); cycleSeat(s, i); renderSetup(i); }
      });
      host.appendChild(el);
    });
    if (focusIdx !== undefined && host.children[focusIdx]) host.children[focusIdx].focus();
    host.querySelectorAll('input').forEach(function (inp) {
      inp.addEventListener('input', function () {
        plan[+inp.dataset.i].name = (inp.value || 'Player').slice(0, 10);
      });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { inp.blur(); startGame(); }
        e.stopPropagation();
      });
    });
  }

  function seatPlan() {
    const active = plan.filter(function (s) { return s.mode !== 'off'; });
    return active.map(function (s) {
      return { name: s.name || 'Player', color: s.color, persona: s.persona, hat: s.hat, bot: s.mode === 'bot' };
    });
  }

  /* ---------- flow helpers ---------- */
  function btn(label) { const b = document.getElementById('btnConfirm'); if (b) b.textContent = label; }
  function later(fn, ms) {
    const t = st.token;
    setTimeout(function () { if (st && st.token === t) fn(); }, ms);
  }
  function step() { st.token++; }
  function cur() { return st.players[st.order[st.turnIdx]]; }
  function nextTurn() { st.turnIdx++; }

  function startGame() {
    const p = seatPlan();
    if (p.length < 2) { UI.hint('Two seats minimum.'); return; }
    multiHuman = p.filter(function (x) { return !x.bot; }).length > 1;
    st = E.newState(p);
    E.startRound(st, 0);
    st.roleIdx = 0;
    UI.screen('table');
    UI.music.start();
    UI.music.setTension(0);
    roleIntro();
  }

  /* ---------- private role cards ---------- */
  function roleIntro() {
    step();
    st.phase = 'roles';
    const humans = st.players.filter(function (p) { return !p.bot; });
    if (st.roleIdx >= humans.length) { st.roleIdx = 0; intro(); return; }
    const p = humans[st.roleIdx];
    const role = E.roleById(p.role);
    UI.hud(st);
    UI.cards(st, {});
    UI.center({ prompt: 'The crew is in. Before the first job', big: money(0), gold: false });
    UI.pot(st, {}); UI.pile(st, {});
    UI.curtain({
      name: p.name, color: p.color, who: 'Your angle, in private', portrait: UI.avatar(p),
      role: '<div class="role-card"><span>your angle</span><b>' + role.name + '</b>' +
        '<i>' + role.blurb + '</i><u>Pays out if: ' + role.goal + '</u></div>',
      hint: 'Nobody else sees this card. Keep it in your head and lie about it.',
      keys: '<kbd>Space</kbd> when you have read it', btn: 'Read it'
    });
    UI.hint('Read your angle, then pass the keyboard on.');
    btn('Read it');
  }

  function coach(key, vars, delay) {
    if (!st || st.round !== 0) return;
    const bots = st.players.filter(function (q) { return q.bot; });
    if (!bots.length) return;
    const w = bots[0];
    let text = E.TEACH[key] || '';
    Object.keys(vars || {}).forEach(function (k) { text = text.split('{' + k + '}').join(vars[k]); });
    later(function () {
      if (!st) return;
      UI.bubble(st, w.id, text, 3600);
    }, delay || 700);
  }

  function intro() {
    step();
    st.phase = 'intro';
    UI.curtain(null);
    UI.hud(st);
    UI.cards(st, {});
    UI.pot(st, {}); UI.pile(st, {});
    UI.center({
      prompt: '<b>' + st.job.tag + '</b>' + (st.event ? ' &middot; ' + st.event.text : ''),
      big: money(st.loot), gold: true
    });
    UI.jobCard(st, true);
    coach('intro', { loot: money(st.loot) }, 900);
    UI.hint('Everyone sees the bag. <kbd>Space</kbd> to make your promises');
    btn('Make promises');
    UI.sfx.stampOk();
    later(function () { promiseTurn(); }, 2800);
  }

  /* ---------- promises ---------- */
  function promiseTurn() {
    step();
    st.phase = 'promise';
    UI.jobCard(st, false);
    if (st.turnIdx >= st.players.length) { demandTurn(); return; }
    const p = cur();
    UI.hud(st);
    if (p.bot) {
      const v = E.botPromise(st, p);
      p.promise = v;
      UI.cards(st, { turnId: p.id, dimAll: true, hidePromises: st.twist === 'blind' });
      const fair = Math.round(E.fairShare(st) / 1000) * 1000;
      UI.bubble(st, p.id, E.say(p, 'promise', { n: money(v), fair: money(fair) }), 2800);
      UI.center({ prompt: '<b>' + p.name + '</b> calls their cut', big: money(v), gold: true });
      UI.pot(st, {}); UI.pile(st, {});
      UI.hint('A promise is just words. <kbd>Space</kbd> to skip ahead');
      btn('Skip ahead');
      UI.sfx.click();
      nextTurn();
      later(promiseTurn, 1450);
      return;
    }
    input = Math.round(E.fairShare(st) / E.STEP) * E.STEP;
    UI.cards(st, { turnId: p.id, dimAll: true, hidePromises: st.twist === 'blind' });
    paintPromise();
  }

  function paintPromise() {
    const p = cur();
    if (!p) return;
    const said = st.players.reduce(function (a, q) { return a + (q.promise || 0) + (q.id === p.id ? input : 0); }, 0);
    UI.center({
      prompt: '<b>' + p.name + '</b> &mdash; what are you taking, out loud?',
      big: money(input), gold: true
    });
    const clone = { loot: st.loot, players: st.players.map(function (q) {
      return { id: q.id, color: q.color, promise: q.id === p.id ? input : (q.promise || 0) };
    }) };
    UI.pot(clone, { total: said });
    UI.pile(st, {});
    UI.hint('<kbd>&larr;</kbd> <kbd>&rarr;</kbd> change &middot; <kbd>Shift</kbd> moves $5,000 &middot; <kbd>Space</kbd> say it out loud');
    if (st.round === 0 && !st.coachedPromise) { st.coachedPromise = 1; coach('promise', {}, 1100); }
    btn('Say it');
  }

  function commitPromise() {
    const p = cur();
    if (!p) return;
    p.promise = input;
    UI.sfx.click();
    const fair = E.fairShare(st);
    const w = E.witness(st, p.id);
    if (w) {
      if (input < fair * 0.86) later(function () { UI.bubble(st, w.id, E.say(w, 'low', { a: p.name, n: money(input) }), 2800); }, 450);
      else if (input > fair * 1.24) later(function () { UI.bubble(st, w.id, E.say(w, 'high', { a: p.name, n: money(input) }), 2800); }, 450);
    }
    nextTurn();
    promiseTurn();
  }

  /* ---------- secret cuts ---------- */
  function demandTurn() {
    step();
    st.phase = 'demand';
    if (st.demandRound !== st.round) { st.demandRound = st.round; st.turnIdx = 0; }
    if (st.turnIdx >= st.players.length) { callStart(); return; }
    const p = cur();
    if (p.bot) {
      p.demand = E.botDemand(st, p);
      nextTurn();
      later(demandTurn, 400);
      return;
    }
    input = p.promise;
    UI.cards(st, {});
    UI.pot(st, {}); UI.pile(st, {});
    if (multiHuman) {
      UI.curtain({
        name: p.name, color: p.color, who: 'Pass the keyboard to', portrait: UI.avatar(p),
        hint: 'Everyone else: look away. ' + p.name + ' sets their real cut.',
        keys: '<kbd>Space</kbd> when the keyboard is in the right hands', btn: 'Ready'
      });
      st.phase = 'pass';
      btn('Ready');
    } else {
      openCut(p);
    }
  }

  function openCut(p) {
    if (!p) return;
    step();
    btn('Lock it in');
    st.phase = 'cut';
    UI.curtain({
      name: p.name, color: p.color, who: 'Your cut, in private',
      cut: money(input), portrait: UI.avatar(p),
      role: '<div class="role-card small"><span>your angle</span><b>' + E.roleById(p.role).name + '</b>' +
        '<i>' + E.roleById(p.role).blurb + '</i></div>',
      hint: 'You promised <b>' + money(p.promise) + '</b>. Fair share is <b>' + money(Math.round(E.fairShare(st))) + '</b>.',
      keys: '<kbd>&larr;</kbd> <kbd>&rarr;</kbd> adjust &middot; <kbd>Shift</kbd> moves $5,000 &middot; <kbd>Space</kbd> lock it in',
      btn: 'Lock it in'
    });
  }

  function paintCut() {
    const p = cur();
    if (!p) return;
    UI.curtain({
      name: p.name, color: p.color, who: 'Your cut, in private',
      cut: money(input), portrait: UI.avatar(p),
      role: '<div class="role-card small"><span>your angle</span><b>' + E.roleById(p.role).name + '</b>' +
        '<i>' + E.roleById(p.role).blurb + '</i></div>',
      hint: 'You promised <b>' + money(p.promise) + '</b>. Fair share is <b>' + money(Math.round(E.fairShare(st))) + '</b>.',
      keys: '<kbd>&larr;</kbd> <kbd>&rarr;</kbd> adjust &middot; <kbd>Shift</kbd> moves $5,000 &middot; <kbd>Space</kbd> lock it in'
    });
  }

  function lockCut() {
    const p = cur();
    if (!p) return;
    p.demand = input;
    UI.sfx.click();
    step();
    st.phase = 'locked';
    UI.curtain({
      name: p.name, color: p.color, who: 'Locked in',
      cut: money(input),
      hint: '<span class="seal">SEALED</span>',
      keys: 'Pass the keyboard on', btn: false
    });
    nextTurn();
    later(function () { UI.curtain(null); demandTurn(); }, 700);
  }

  /* ---------- the call-out ---------- */
  function callStart() {
    step();
    st.phase = 'call';
    UI.curtain(null);
    st.turnIdx = 0;
    st.callRound = st.round;
    st.players.forEach(function (p) { p.call = null; p.callResult = null; });
    callTurn();
  }

  function callTurn() {
    step();
    st.phase = 'call';
    if (st.turnIdx >= st.players.length) { pointBeat(); return; }
    const p = cur();
    UI.hud(st);
    if (p.bot) {
      const target = E.botCall(st, p);
      p.call = target;
      const t = target === null ? null : st.players.filter(function (q) { return q.id === target; })[0];
      UI.cards(st, { turnId: p.id, dimAll: true, callPick: target });
      if (t) {
        UI.bubble(st, p.id, E.say(p, 'call', { a: t.name }), 2600);
        UI.center({ prompt: '<b>' + p.name + '</b> points at', big: t.name, gold: false, color: t.color });
        UI.sfx.point();
      } else {
        UI.bubble(st, p.id, 'I have nothing to say.', 2200);
        UI.center({ prompt: '<b>' + p.name + '</b> keeps quiet', big: 'No call', gold: false });
      }
      nextTurn();
      later(callTurn, 1150);
      return;
    }
    pickIdx = 0;
    paintCall();
  }

  function callOptions() {
    const p = cur();
    if (!p) return [null];
    return st.players.filter(function (q) { return q.id !== p.id; })
      .map(function (q) { return q.id; }).concat([null]);
  }

  function paintCall() {
    const p = cur();
    if (!p) return;
    const opts = callOptions();
    if (pickIdx >= opts.length) pickIdx = 0;
    const t = opts[pickIdx];
    const tObj = t === null ? null : st.players.filter(function (q) { return q.id === t; })[0];
    UI.cards(st, { turnId: p.id, dimAll: true, callPick: t });
    UI.center({
      prompt: '<b>' + p.name + '</b> &mdash; who took more than they promised?',
      big: tObj ? tObj.name : 'Say nothing',
      gold: false, color: tObj ? tObj.color : '#8492a8'
    });
    UI.pot(st, {}); UI.pile(st, {});
    UI.hint('<kbd>&larr;</kbd> <kbd>&rarr;</kbd> choose a name &middot; <kbd>Space</kbd> point at them &middot; right call pays, wrong call costs');
    if (st.round === 0 && !st.coachedCall) { st.coachedCall = 1; coach('call', {}, 900); }
    btn(tObj ? 'Point at ' + tObj.name : 'Say nothing');
  }

  function commitCall() {
    const p = cur();
    if (!p) return;
    const opts = callOptions();
    p.call = opts[pickIdx];
    UI.sfx.point();
    nextTurn();
    callTurn();
  }

  /* ---------- the pointing ---------- */
  function pointBeat() {
    step();
    st.phase = 'point';
    UI.curtain(null);
    UI.cards(st, { showCalls: true });
    UI.point(st);
    st.players.forEach(function (p, i) {
      if (p.call === null || p.call === undefined) return;
      later(function () { UI.sfx.point(); }, 260 + i * 130);
    });
    const named = st.players.filter(function (p) { return p.call !== null && p.call !== undefined; });
    if (named.length) {
      const tally = {};
      named.forEach(function (p) { tally[p.call] = (tally[p.call] || 0) + 1; });
      const accusedId = Object.keys(tally).sort(function (a, b) { return tally[b] - tally[a]; })[0];
      const accused = st.players.filter(function (q) { return String(q.id) === String(accusedId); })[0];
      const accuser = st.players.filter(function (q) { return String(q.call) === String(accusedId); })[0];
      if (accused && accuser) {
        later(function () {
          if (st && st.phase === 'point') UI.bubble(st, accused.id, E.say(accused, 'called', { w: accuser.name }), 2600);
        }, 900);
      }
    }
    UI.center({
      prompt: 'Every finger on the table',
      big: named.length ? named.length + (named.length === 1 ? ' finger' : ' fingers') : 'Nobody points',
      gold: false
    });
    UI.hint('<kbd>Space</kbd> to turn the cuts over');
    btn('Turn them over');
    later(revealStart, 2300);
  }

  /* ---------- reveal ---------- */
  function revealStart() {
    step();
    st.phase = 'reveal';
    UI.point(null);
    UI.curtain(null);
    UI.cards(st, { mode: 'reveal' });
    UI.pot(st, { mode: 'reveal', total: 0 });
    UI.pile(st, { revealed: {} });
    UI.center({ prompt: 'The cuts, one at a time', big: money(0) + ' of ' + money(st.loot), gold: true, small: true });
    UI.hint('<kbd>Space</kbd> to hurry it up');
    btn('Hurry up');
    st.revIdx = 0;
    st.revealed = {};
    later(revealAll, 650);
  }

  /* every cut lands at once: the whole table flips together */
  function revealAll() {
    if (st.phase !== 'reveal') return;
    st.players.forEach(function (p) { st.revealed[p.id] = p.demand; });
    const total = st.players.reduce(function (a, p) { return a + p.demand; }, 0);
    UI.cards(st, { mode: 'reveal', revealed: st.revealed, flip: true });
    UI.pot(st, { mode: 'reveal', revealed: st.revealed, total: total });
    UI.pile(st, { revealed: st.revealed });
    UI.center({ prompt: 'The cuts, on the table', big: money(total) + ' of ' + money(st.loot), gold: true, small: true });
    st.players.forEach(function (p, i) {
      setTimeout(function () {
        if (!st || st.phase !== 'reveal' && st.phase !== 'result') return;
        const el = document.querySelector('.card[data-id="' + p.id + '"]');
        UI.sfx.flip();
        const honest = p.demand <= p.promise;
        UI.floatMoney(el, (honest ? '+' : '!') + money(p.demand), honest ? 'ok' : 'bad');
        if (honest) UI.burst(el, 7);
      }, i * 85);
    });

    const liars = st.players.filter(function (p) { return p.demand > p.promise; });
    const witness = liars.length ? E.witness(st, liars[0].id) : E.witness(st, -1);
    if (witness) {
      if (liars.length) {
        const liar = liars[0];
        later(function () {
          UI.bubble(st, witness.id, E.say(witness, 'lie', { a: liar.name, p: money(liar.promise), d: money(liar.demand) }), 3000);
        }, 900);
      } else {
        later(function () { UI.bubble(st, witness.id, E.say(witness, 'kept', { a: st.players[0].name }), 2800); }, 900);
      }
    }
    later(revealFinish, 2000);
  }

  function pickBot(except) {
    const bots = st.players.filter(function (p) { return p.bot && p.id !== except.id; });
    return bots.length ? E.pick(bots) : null;
  }

  function revealFinish() {
    step();
    st.phase = 'result';
    const total = st.players.reduce(function (a, p) { return a + p.demand; }, 0);
    const ok = total <= st.loot;
    UI.cards(st, { mode: 'reveal', revealed: st.revealed, showCalls: false });
    UI.pot(st, { mode: 'reveal', revealed: st.revealed, total: total }); UI.pile(st, { revealed: st.revealed });
    UI.center({
      prompt: ok ? 'The cuts fit' : 'The cuts do not fit',
      big: ok ? money(st.loot - total) + ' left over' : money(total - st.loot) + ' too much',
      gold: ok
    });
    if (ok) { UI.stamp('PAID', true); UI.sfx.stampOk(); UI.burst(null, 48); UI.sfx.coin(); }
    else { UI.stamp('COLLAPSED', false); UI.sfx.stampBad(); UI.shake(); UI.sfx.thud(); }
    const witness = pickBot(st.players[0]);
    if (witness) UI.bubble(st, witness.id, E.say(witness, ok ? 'paid' : 'collapse'), 3000);
    coach(ok ? 'paid' : 'collapse', {}, 1500);
    later(applyResult, 1600);
  }

  function applyResult() {
    const r = E.resolve(st);
    const total = st.players.reduce(function (a, p) { return a + p.demand; }, 0);
    st.players.forEach(function (q) { q.grudged = st.players.some(function (w) { return w.lastLie; }); });
    st.log.push('JOB ' + (st.round + 1) + ' &middot; ' + money(st.loot) + ' &mdash; ' +
      (r.ok ? 'cuts fit: ' + money(total) + ' taken, ' + money(r.left) + ' to the fund.'
            : 'collapsed: ' + money(total) + ' asked for. Heat ' + st.heat + '/' + E.MAX_HEAT + '.'));
    UI.hud(st);
    UI.cards(st, { mode: 'reveal', revealed: st.revealed });
    UI.pot(st, { mode: 'reveal', revealed: st.revealed, total: total }); UI.pile(st, { revealed: st.revealed });

    // call-out verdicts
    st.players.forEach(function (p, i) {
      if (p.call === null || p.call === undefined) return;
      later(function () {
        if (!st) return;
        const target = st.players.filter(function (q) { return q.id === p.call; })[0];
        const tname = target ? target.name : 'somebody';
        if (p.callResult === true) {
          UI.sfx.right();
          UI.bubble(st, p.id, E.say(p, 'callHit', { a: tname }), 3000);
          UI.floatMoney(document.querySelector('.card[data-id="' + p.id + '"]'), '+1 cred', 'ok');
        } else if (p.callResult === false) {
          UI.sfx.wrong();
          UI.bubble(st, p.id, E.say(p, 'callMiss', { a: tname }), 3000);
          UI.floatMoney(document.querySelector('.card[data-id="' + p.id + '"]'), '\u22121 cred', 'bad');
        }
      }, 500 + i * 420);
    });

    if (r.twistPay) {
      const tp = st.players.filter(function (q) { return q.id === r.twistPay.id; })[0];
      if (tp) {
        later(function () {
          if (!st) return;
          const el = document.querySelector('.card[data-id="' + tp.id + '"]');
          UI.floatMoney(el, '+' + money(r.twistPay.amount), 'ok');
          UI.bubble(st, tp.id, r.twistPay.kind === 'snitch' ? 'The snitch gets the leftovers.' : 'Smallest taker takes the leftovers.', 3200);
          UI.sfx.coin();
        }, 300);
        st.log.push('TWIST &middot; ' + (r.twistPay.kind === 'snitch' ? 'snitch cut' : 'low ball') + ': ' +
          money(r.twistPay.amount) + ' to ' + tp.name + '.');
      }
    }
    const heatOut = st.heat >= E.MAX_HEAT;
    UI.center({
      prompt: heatOut ? 'The heat is on. The job is over.'
        : r.ok ? 'Everybody paid. Next job.' : 'Nobody paid. Heat ' + st.heat + ' of ' + E.MAX_HEAT + '.',
      big: r.ok ? money(r.left) + ' to the fund' : money(0),
      gold: r.ok
    });
    if (st.round === 0 && r.ok && !st.coachedFund) { st.coachedFund = 1; coach('fund', {}, 2400); }
    UI.hint('<kbd>Space</kbd> ' + (heatOut ? 'see how it ended' : 'for the next job'));
    btn(heatOut ? 'See the wreck' : 'Next job');
    st.phase = 'between';
    UI.music.setTension(st.heat / E.MAX_HEAT);
    if (heatOut) UI.sfx.thud();
    else if (st.heat === E.MAX_HEAT - 1) {
      const w = E.witness(st, -1);
      if (w) later(function () { UI.bubble(st, w.id, E.say(w, 'heat', {}), 3200); }, 900);
    }
  }

  function nextJob() {
    if (st.heat >= E.MAX_HEAT || st.round >= E.ROUNDS - 1) { gameOver(st.heat >= E.MAX_HEAT); return; }
    E.startRound(st, st.round + 1);
    UI.clearBubbles();
    st.turnIdx = 0;
    intro();
  }

  /* ---------- end ---------- */
  function gameOver(byHeat) {
    step();
    st.phase = 'over';
    UI.curtain(null);
    st.fundLost = !!byHeat;
    const s = E.standings(st);
    const champ = s.rows[0] ? s.rows[0].player : null;
    const quote = $('#overQuote');
    if (quote && champ) quote.textContent = '\u201C' + E.say(champ, 'end', {}) + '\u201D \u2014 ' + champ.name;
    $('#overKicker').textContent = byHeat ? 'Three heat. The job is dead.' : 'Five jobs. The crew splits up.';
    $('#overTitle').textContent = byHeat ? 'The crew fund is gone' : 'Final take';
    UI.over(st, s);
    UI.screen('over');
    btn('Run it again');
    UI.hud(st);
    UI.sfx.win();
    UI.music.setTension(0.12);
    UI.burst(null, 42);
    st.ended = true;
  }

  /* ---------- input ---------- */
  function adjust(dir, shift) {
    const amt = (shift ? 5000 : E.STEP) * dir;
    input = Math.max(0, Math.min(st.loot, input + amt));
    UI.sfx.tick();
  }

  function onKey(e) {
    const k = e.key;
    if (k === 'm' || k === 'M') { UI.toggleMute(); return; }
    if (k === 'Escape') {
      if (st) st.token++;
      st = null; UI.curtain(null); UI.screen('title'); UI.hint(''); return;
    }
    if ($('#howto').classList.contains('on')) {
      if (k === ' ' || k === 'Enter' || k === 'Escape') { $('#howto').classList.remove('on'); e.preventDefault(); }
      return;
    }
    if (!st || st.phase === 'title') {
      if (k === ' ' || k === 'Enter') { e.preventDefault(); openSetup(); }
      return;
    }
    if (st.phase === 'setup') {
      if (k === ' ' || k === 'Enter') { e.preventDefault(); startGame(); }
      return;
    }
    if (st.phase === 'roles') {
      if (k === ' ' || k === 'Enter') { e.preventDefault(); st.roleIdx++; roleIntro(); }
      return;
    }
    if (st.phase === 'promise') {
      if (k === 'ArrowLeft') { e.preventDefault(); adjust(-1, e.shiftKey); paintPromise(); }
      else if (k === 'ArrowRight') { e.preventDefault(); adjust(1, e.shiftKey); paintPromise(); }
      else if (k === ' ' || k === 'Enter') { e.preventDefault(); commitPromise(); }
      return;
    }
    if (st.phase === 'pass') {
      if (k === ' ' || k === 'Enter') { e.preventDefault(); openCut(cur()); }
      return;
    }
    if (st.phase === 'cut') {
      if (k === 'ArrowLeft') { e.preventDefault(); adjust(-1, e.shiftKey); paintCut(); }
      else if (k === 'ArrowRight') { e.preventDefault(); adjust(1, e.shiftKey); paintCut(); }
      else if (k === ' ' || k === 'Enter') { e.preventDefault(); lockCut(); }
      return;
    }
    if (st.phase === 'call') {
      if (!cur()) return;
      const opts = callOptions();
      if (k === 'ArrowLeft') { e.preventDefault(); pickIdx = (pickIdx - 1 + opts.length) % opts.length; UI.sfx.tick(); paintCall(); }
      else if (k === 'ArrowRight') { e.preventDefault(); pickIdx = (pickIdx + 1) % opts.length; UI.sfx.tick(); paintCall(); }
      else if (k === ' ' || k === 'Enter') { e.preventDefault(); commitCall(); }
      return;
    }
    if (st.phase === 'intro' || st.phase === 'between') {
      if (k === ' ' || k === 'Enter') {
        e.preventDefault();
        if (st.phase === 'intro') { step(); promiseTurn(); } else nextJob();
      }
      return;
    }
    if (st.phase === 'point') {
      if (k === ' ' || k === 'Enter') { e.preventDefault(); revealStart(); }
      return;
    }
    if (st.phase === 'reveal') {
      if (k === ' ' || k === 'Enter') { e.preventDefault(); step(); if (Object.keys(st.revealed || {}).length < st.players.length) revealAll(); else revealFinish(); }
      return;
    }
    if (st.phase === 'over') {
      if (k === ' ' || k === 'Enter') { e.preventDefault(); startGame(); }
      return;
    }
  }

  function openSetup() {
    st = st || {};
    st.phase = 'setup';
    renderSetup();
    UI.screen('setup');
    UI.hint('<kbd>Enter</kbd> takes the job');
  }

  /* ---------- wiring ---------- */
  document.addEventListener('keydown', onKey);
  $('#btnStart').addEventListener('click', function () { UI.sfx.click(); openSetup(); });
  $('#btnBackTitle').addEventListener('click', function () { UI.sfx.click(); st = null; UI.screen('title'); UI.hint(''); });
  $('#btnDeal').addEventListener('click', function () { UI.sfx.click(); startGame(); });
  $('#btnAgain').addEventListener('click', function () { UI.sfx.click(); startGame(); });
  $('#btnHome').addEventListener('click', function () { st = null; UI.screen('title'); UI.hint(''); });
  $('#muteBtn').addEventListener('click', function () { UI.toggleMute(); });
  ['#btnHow', '#btnHow2'].forEach(function (s) {
    $(s).addEventListener('click', function () { $('#howto').classList.add('on'); });
  });
  $('#btnHowClose').addEventListener('click', function () { $('#howto').classList.remove('on'); });
  function press(k) { onKey({ key: k, preventDefault: function () {}, shiftKey: false }); }
  $('#btnMinus').addEventListener('click', function () {
    if (st && (st.phase === 'promise' || st.phase === 'cut')) press('ArrowLeft');
    else if (st && st.phase === 'call') press('ArrowLeft');
  });
  $('#btnPlus').addEventListener('click', function () {
    if (st && (st.phase === 'promise' || st.phase === 'cut')) press('ArrowRight');
    else if (st && st.phase === 'call') press('ArrowRight');
  });
  $('#btnConfirm').addEventListener('click', function () { press(' '); });
  $('#curtainBtn').addEventListener('click', function () { press(' '); });
  $('#howto').addEventListener('click', function (e) { if (e.target.id === 'howto') $('#howto').classList.remove('on'); });

  // debug hook for automated playtests
  root.CUT_TEST = {
    get state() { return st; },
    startGame: function () { startGame(); },
    key: function (k) { onKey({ key: k, preventDefault: function () {}, shiftKey: false }); }
  };
})(window);
