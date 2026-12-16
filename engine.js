/* CUT — engine: data, seats, bot minds, roles, resolution. No DOM in here. */
(function (root) {
  'use strict';

  const ROUNDS = 5;
  const MAX_HEAT = 3;
  const START_CRED = 3;
  const STEP = 1000;

  const JOBS = [
    { loot: 80000,  tag: 'JOB ONE — THE DRY RUN' },
    { loot: 120000, tag: 'JOB TWO — A QUIET SCORE' },
    { loot: 150000, tag: 'JOB THREE — DOUBLE HEAT', heatCost: 2 },
    { loot: 200000, tag: 'JOB FOUR — THE BIG ONE' },
    { loot: 280000, tag: 'JOB FIVE — THE LAST JOB' }
  ];

  const EVENTS = [
    { id: 'fence',   text: 'The fence takes a tenth off the top.',        lootPct: -0.10 },
    { id: 'inside',  text: 'An inside man shoves $30k extra in the bag.',  lootAdd: 30000 },
    { id: 'buyer',   text: 'The buyer pays up front, in cash. +$40k.',     lootAdd: 40000 },
    { id: 'lawyer',  text: 'The lawyer wants his envelope. −$20k.',   lootAdd: -20000 },
    { id: 'quiet',   text: 'A quiet week. One lamp of heat goes out.',     heat: -1 }
  ];

  /* One twist per middle job, in a fixed order so the table can learn it. */
  const TWISTS = [
    { id: 'blind', name: 'BLIND JOB', text: 'Nobody sees a promise until every promise is in.' },
    { id: 'snitch', name: "SNITCH'S CUT", text: 'What nobody took goes to the best call-out, not the fund.' },
    { id: 'lowball', name: 'LOW BALL', text: 'What nobody took goes to the smallest taker, not the fund.' }
  ];
  const TWIST_BY_ROUND = [null, 'blind', 'snitch', 'lowball', null];

  const COLORS = ['#f3c452', '#6aa9ff', '#ff6b8a', '#4ade80', '#b98bff', '#ff9f45'];

  const SEATS = [
    { name: 'Vic',   color: COLORS[0], persona: 'veteran',  hat: 'fedora' },
    { name: 'Rae',   color: COLORS[1], persona: 'shark',    hat: 'visor'  },
    { name: 'Doe',   color: COLORS[2], persona: 'rookie',   hat: 'cap'    },
    { name: 'Kit',   color: COLORS[3], persona: 'wildcard', hat: 'beanie' },
    { name: 'Mo',    color: COLORS[4], persona: 'fixer',    hat: 'hood'   },
    { name: 'Sunny', color: COLORS[5], persona: 'optimist', hat: 'beret'  }
  ];

  // greed: how much more than a fair share they want. honesty: chance the cut matches the promise.
  const MINDS = {
    veteran:  { greed: 0.30, honesty: 0.92, nerve: 0.80, grudge: 0.90 },
    shark:    { greed: 0.88, honesty: 0.35, nerve: 0.95, grudge: 0.50 },
    rookie:   { greed: 0.18, honesty: 0.95, nerve: 0.30, grudge: 0.30 },
    wildcard: { greed: 0.62, honesty: 0.55, nerve: 0.70, grudge: 0.40 },
    fixer:    { greed: 0.48, honesty: 0.80, nerve: 0.75, grudge: 0.80 },
    optimist: { greed: 0.12, honesty: 0.88, nerve: 0.35, grudge: 0.20 }
  };

  /* Hidden angles. Each pays at the end, on top of cash and the crew fund. */
  const ROLES = [
    { id: 'pro', name: 'The Professional', blurb: 'Never take more than you promised.',
      goal: 'Keep your word in every job', pay: function (p) { return p.stats.lies === 0 && p.stats.jobs >= 3 ? 25000 : 0; },
      note: function (p) { return p.stats.lies === 0 ? 'word kept' : p.stats.lies + ' broken'; } },
    { id: 'snake', name: 'The Snake', blurb: 'Lying pays. The truth does not.',
      goal: 'Take more than you promised', pay: function (p) { return Math.min(3, p.stats.lies) * 9000; },
      note: function (p) { return p.stats.lies + ' lies'; } },
    { id: 'muscle', name: 'The Muscle', blurb: 'Be the biggest hand at the table.',
      goal: 'Take the biggest cut in a job', pay: function (p) { return Math.min(3, p.stats.biggest) * 12000; },
      note: function (p) { return p.stats.biggest + ' biggest cuts'; } },
    { id: 'fixer', name: 'The Fixer', blurb: 'You can tell when someone is lying.',
      goal: 'Call a liar out and be right', pay: function (p) { return p.stats.callsRight * 12000; },
      note: function (p) { return p.stats.callsRight + ' right, ' + p.stats.callsWrong + ' wrong'; } },
    { id: 'ghost', name: 'The Ghost', blurb: 'Take plenty. Never the most.',
      goal: 'Never be the biggest taker in a paid job', pay: function (p) { return p.stats.biggestPaid === 0 && p.stats.jobs >= 3 ? 25000 : 0; },
      note: function (p) { return p.stats.biggestPaid === 0 ? 'never the biggest' : 'greedy once'; } },
    { id: 'anchor', name: 'The Anchor', blurb: 'You keep the crew in business.',
      goal: 'Be in a crew that gets paid', pay: function (p) { return p.stats.paid * 6000; },
      note: function (p) { return p.stats.paid + ' paid jobs'; } }
  ];

  const LINES = {
    promise: [
      "I'll take {n}. That is me being generous.",
      '{n}. Don\u2019t make me regret saying a number out loud.',
      'Put me down for {n}. I have rent.',
      '{n}, and I am not negotiating with a table.',
      'Fair is {fair}. I will take {n} and everyone can relax.',
      '{n}. Whether I mean it is between me and my conscience.',
      'I am saying {n} out loud so you can all hold me to it.',
      '{n}. Look at my face. This is an honest face.'
    ],
    lie: [
      '{a} said {p} and took {d}. Noted.',
      'Noted, {a}. That is a name I will remember.',
      'So {a} promised {p}. Funny how it came out as {d}.',
      'I would like the table to look at {a} right now.'
    ],
    kept: [
      '{a} kept their word. Weirdly moved.',
      '{a} is the only professional at this table.',
      'See, {a}? That is how you stay in business.'
    ],
    bust: [
      'There it is. Every single time.',
      'This crew is a rumour.',
      'Somebody counted wrong. Somebody always counts wrong.',
      'Great. Nobody eats.'
    ],
    paid: [
      'Look at that. Professionals.',
      'Money. Actual money. Do not touch it.',
      'Clean. Let us do that again.',
      'Nobody breathe on the bag.'
    ],
    callRight: [
      'I knew it. {a}, I knew it.',
      'Called it. I should get paid for that.',
      'You can all thank me later.'
    ],
    callWrong: [
      'Wrong. {a} was straight with us.',
      'I accused {a} and I look like a fool.',
      'Fine. {a} is clean. Happy?'
    ],
    called: [
      '{w} is staring at me. I did nothing.',
      'Accused by {w}. Charming.',
      'Everyone calm down.'
    ]
  };

  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function money(n) {
    const s = Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (n < 0 ? '\u2212$' : '$') + s;
  }
  function round1k(n) { return Math.round(n / STEP) * STEP; }
  function shuffled(a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }

  function freshStats() {
    return { jobs: 0, lies: 0, kept: 0, paid: 0, biggest: 0, biggestPaid: 0,
             callsRight: 0, callsWrong: 0, calledOn: 0 };
  }

  function newState(seatPlan) {
    const players = seatPlan.map(function (s, i) {
      return {
        id: i, seat: i, name: s.name, color: s.color, bot: !!s.bot,
        persona: s.persona, hat: s.hat || 'cap', mind: MINDS[s.persona] || MINDS.fixer,
        cash: 0, cred: START_CRED, promise: null, demand: null,
        lastLie: false, mood: 'calm', role: null, call: null, callResult: null,
        stats: freshStats()
      };
    });
    const roles = shuffled(ROLES);
    players.forEach(function (p, i) { p.role = roles[i % roles.length].id; });
    return {
      phase: 'title', round: -1, job: null, loot: 0, heat: 0, fund: 0, fundLost: false,
      players: players, order: players.map(function (p) { return p.id; }),
      turnIdx: 0, event: null, lastResult: null, log: [], token: 0, ended: false,
      callRound: -1
    };
  }

  function roleById(id) {
    for (let i = 0; i < ROLES.length; i++) if (ROLES[i].id === id) return ROLES[i];
    return ROLES[0];
  }

  function startRound(st, roundIdx) {
    st.round = roundIdx;
    st.job = JOBS[roundIdx];
    st.twist = TWIST_BY_ROUND[roundIdx] || null;
    st.loot = st.job.loot;
    st.event = null;
    if (roundIdx >= 1 && roundIdx <= 3 && Math.random() < 0.75) {
      st.event = pick(EVENTS);
      if (st.event.lootPct !== undefined) {
        st.loot = round1k(st.loot * (1 + st.event.lootPct));
      } else if (st.event.lootAdd !== undefined) {
        st.loot = round1k(st.loot + st.event.lootAdd);
      } else if (st.event.heat !== undefined) {
        st.heat = clamp(st.heat + st.event.heat, 0, MAX_HEAT);
      }
    }
    st.loot = clamp(st.loot, 20000, 600000);
    st.players.forEach(function (p) {
      p.promise = null; p.demand = null; p.lastLie = false; p.mood = 'calm';
      p.call = null; p.callResult = null;
    });
    st.turnIdx = 0;
    st.phase = 'intro';
    return st;
  }

  function fairShare(st) { return st.loot / st.players.length; }

  function botPromise(st, p) {
    const fair = fairShare(st);
    const m = p.mind;
    let v = fair * (0.70 + m.greed * 0.62);
    if (st.heat >= MAX_HEAT - 1) v *= 0.86;
    if (p.cred <= 1) v *= 1.10;
    if (p.cash === 0 && st.round >= 2) v *= 1.08;
    if (p.role === 'snake') v *= 0.88;      // promises low so a big take looks like a promise kept
    if (p.role === 'pro' || p.role === 'ghost') v *= 1.02;
    v = round1k(clamp(v, STEP, st.loot));
    return v;
  }

  function expectedOthers(st, self) {
    const fair = fairShare(st);
    let sum = 0;
    st.players.forEach(function (q) {
      if (q.id === self.id) return;
      const last = st.lastDemands && st.lastDemands[q.id];
      sum += (last !== undefined ? Math.max(last, fair * 0.95) : fair);
    });
    return sum * (0.925 + Math.random() * 0.15);
  }

  function botDemand(st, p) {
    const fair = fairShare(st);
    const m = p.mind;
    const promise = p.promise || botPromise(st, p);
    let honest = Math.random() < m.honesty;
    if (p.role === 'pro') honest = true;
    if (p.role === 'snake') honest = Math.random() < 0.15;
    let want = honest ? promise : promise * (1.16 + (1 - m.honesty) * 0.32);
    want = Math.max(want, fair * (0.5 + m.greed * 0.6));
    if (p.grudged && Math.random() < m.grudge * 0.5) want *= 1.04;
    if (p.role === 'muscle' && Math.random() < 0.7) want *= 1.12;
    if (p.role === 'ghost' && Math.random() < 0.7) want *= 0.94;

    const room = st.loot - expectedOthers(st, p);
    const nerve = clamp(m.nerve * (1 - st.heat * 0.2), 0.05, 0.95);

    if (room <= 0) {
      want = Math.random() < 0.5 ? fair * 0.9 : fair * (0.6 + m.greed * 0.5);
    } else if (want > room) {
      if (Math.random() >= nerve * 0.12) want = Math.max(STEP, room * (0.82 + Math.random() * 0.14));
    } else if (m.greed > 0.4 && Math.random() < 0.45) {
      want = Math.min(room * 0.58, want + (room - want) * 0.25);
    }
    return round1k(clamp(want, 0, st.loot));
  }

  /* Who does this bot think is lying? null means they say nothing. */
  function botCall(st, p) {
    const others = st.players.filter(function (q) { return q.id !== p.id; });
    if (!others.length) return null;
    if (p.role === 'fixer') {
      // the fixer has a nose for it: leans on who has lied before
    } else if (Math.random() < (1 - p.mind.grudge) * 0.45) {
      return null;
    }
    let best = null, bestScore = -99;
    others.forEach(function (q) {
      let s = q.stats.lies * 1.25 + q.mind.greed * 0.9 + (q.lastLie ? 0.9 : 0) + Math.random() * 1.1;
      if (q.cred >= 6) s -= 0.6;
      if (q.role === 'snake' && p.role === 'fixer') s += 0.8;
      if (s > bestScore) { bestScore = s; best = q; }
    });
    return best ? best.id : null;
  }

  function resolve(st) {
    const demands = st.players.map(function (p) { return p.demand || 0; });
    const total = demands.reduce(function (a, b) { return a + b; }, 0);
    const ok = total <= st.loot;
    const heatCost = st.job.heatCost || 1;
    const top = Math.max.apply(null, demands);

    st.players.forEach(function (p) {
      const kept = p.demand <= p.promise;
      p.lastLie = !kept;
      p.stats.jobs++;
      if (kept) p.stats.kept++; else p.stats.lies++;
      if (p.demand === top) { p.stats.biggest++; if (ok) p.stats.biggestPaid++; }
      if (ok) { p.cash += p.demand; p.stats.paid++; }
      p.cred = clamp(p.cred + (kept ? 1 : -2), 0, 12);
    });

    // the call-out: right call pays in cred, wrong call costs
    st.players.forEach(function (p) {
      if (p.call === null || p.call === undefined) { p.callResult = null; return; }
      const t = st.players.filter(function (q) { return q.id === p.call; })[0];
      const right = !!(t && t.lastLie);
      p.callResult = right;
      if (right) { p.stats.callsRight++; p.cred = clamp(p.cred + 1, 0, 12); }
      else { p.stats.callsWrong++; p.cred = clamp(p.cred - 1, 0, 12); }
    });

    if (ok) {
      const left = st.loot - total;
      st.twistPay = null;
      if (st.twist === 'snitch' && left > 0) {
        const callers = st.players.filter(function (p) { return p.callResult === true; })
          .sort(function (a, b) { return b.stats.callsRight - a.stats.callsRight; });
        if (callers.length) {
          callers[0].cash += left;
          st.twistPay = { id: callers[0].id, amount: left, kind: 'snitch' };
        } else st.fund += left;
      } else if (st.twist === 'lowball' && left > 0) {
        const low = st.players.slice().sort(function (a, b) { return (a.demand || 0) - (b.demand || 0); })[0];
        if (low) {
          low.cash += left;
          st.twistPay = { id: low.id, amount: left, kind: 'lowball' };
        } else st.fund += left;
      } else {
        st.fund += left;
      }
    } else {
      st.heat = clamp(st.heat + heatCost, 0, MAX_HEAT);
    }
    st.lastDemands = {};
    st.players.forEach(function (p) { st.lastDemands[p.id] = p.demand || 0; });
    st.lastResult = { total: total, ok: ok, heatCost: heatCost, left: ok ? st.loot - total : 0, top: top,
      twistPay: st.twistPay || null, twist: st.twist || null };
    return st.lastResult;
  }

  function standings(st) {
    const fund = st.fundLost ? 0 : st.fund;
    const top = Math.max.apply(null, st.players.map(function (p) { return p.cred; }));
    const trusted = st.players.filter(function (p) { return p.cred === top; });
    const share = trusted.length ? Math.floor(fund / trusted.length) : 0;
    const rows = st.players.map(function (p) {
      const role = roleById(p.role);
      const getsFund = trusted.indexOf(p) >= 0 && fund > 0;
      const bonus = role.pay(p);
      return {
        player: p, cash: p.cash, cred: p.cred, role: role,
        fund: getsFund ? share : 0, bonus: bonus,
        total: p.cash + (getsFund ? share : 0) + bonus, trusted: getsFund
      };
    });
    rows.sort(function (a, b) { return b.total - a.total || b.cred - a.cred; });
    return { rows: rows, topCred: top, trusted: trusted, share: share };
  }

  function line(key, vars) {
    let s = pick(LINES[key]);
    Object.keys(vars || {}).forEach(function (k) {
      s = s.split('{' + k + '}').join(vars[k]);
    });
    return s;
  }

  root.CUT = {
    ROUNDS: ROUNDS, MAX_HEAT: MAX_HEAT, START_CRED: START_CRED, STEP: STEP,
    JOBS: JOBS, EVENTS: EVENTS, SEATS: SEATS, COLORS: COLORS, ROLES: ROLES, MINDS: MINDS,
    TWISTS: TWISTS, TWIST_BY_ROUND: TWIST_BY_ROUND,
    newState: newState, startRound: startRound, fairShare: fairShare, roleById: roleById,
    botPromise: botPromise, botDemand: botDemand, botCall: botCall, resolve: resolve,
    standings: standings, line: line, money: money, clamp: clamp, round1k: round1k,
    pick: pick, rnd: rnd, shuffled: shuffled
  };
})(typeof window !== 'undefined' ? window : globalThis);
