/* CUT — talk: what the crew says out loud, in their own voice. */
(function (root) {
  'use strict';
  const E = root.CUT;

  /* base: the pitch of this person's babble. lines: what they actually say. */
  const VOICE = {
    veteran: { base: 118, lines: {
      promise: ['{n}. That is the number. Move on.', 'Put me down for {n}.', '{n}. I have done this before.'],
      low: ['{a} going low. That is a tell.', '{a} at {n}. Interesting.'],
      high: ['{a} at {n}. Bold, with this crew.', 'Careful, {a}. Big words.'],
      lie: ['{a}. {p} promised, {d} taken.', 'Noted, {a}.', 'Same as always, {a}.'],
      kept: ['{a} is a professional.', 'There is one honest hand at this table.'],
      call: ['{a} lied. I have watched it before.', 'It is {a}. It is always {a}.', '{a}. Look at the hands.'],
      callHit: ['Told you.', 'I do not guess. I count.'],
      callMiss: ['I was wrong about {a}. Once.', 'Fine. {a} is clean.'],
      collapse: ['There it is.', 'Every time. Every crew.'],
      paid: ['Clean. Do it again.', 'Money on the table. Do not touch it.'],
      heat: ['One more and we are done.', 'The heat is up. Somebody has to be honest.'],
      called: ['Fine. Point. It changes nothing.', 'Search me. You will find nothing worth taking.'],
      end: ['That is the job.', 'We are done here.']
    } },
    shark: { base: 98, lines: {
      promise: ['{n}. And I am being nice.', 'I will say {n}. Believe it or not.', '{n}, and do not test me.'],
      low: ['{a} at {n}? Scared money.', 'Small number from a big mouth, {a}.'],
      high: ['{a} wants {n}. Let them try.', 'Big talk, {a}. Big talk.'],
      lie: ['{a} promised {p} and took {d}. Beautiful.', 'Look at {a}. Look at that number.'],
      kept: ['{a} actually kept it. Boring.', 'Honest {a}. How dull.'],
      call: ['{a}. Every time I look at you I see a liar.', 'It is {a}. Bet on it.'],
      callHit: ['I am never wrong about greed.', 'Pay me.'],
      callMiss: ['{a} played it straight. Fine.', 'One mistake. One.'],
      collapse: ['Nobody eats. Ha.', 'This crew was never going to work.'],
      paid: ['Easy money.', 'More. Next time, more.'],
      heat: ['We are close to the end. I like it.', 'One more and it all burns.'],
      called: ['Careful where you point that.', 'Look at me. Do I look worried?'],
      end: ['Somebody had to take it.', 'I got what I came for.']
    } },
    rookie: { base: 168, lines: {
      promise: ['Um. {n}? If that is okay.', 'I will take {n}. I think that is fair.', '{n}. Sorry.'],
      low: ['{a} said {n}. That is low.', 'Oh. {a} is taking {n}.'],
      high: ['{a} wants {n}? Wow.', 'That is a lot, {a}.'],
      lie: ['{a} said {p} and took {d}.', 'But you promised, {a}.'],
      kept: ['{a} kept their word. That is nice.', 'See? People can be good.'],
      call: ['I think it is {a}. Sorry, {a}.', 'It has to be {a}.', '{a}. I am sorry.'],
      callHit: ['I was right? Oh no.', 'I hate being right.'],
      callMiss: ['I am sorry, {a}. I am sorry.', 'I got that wrong. Sorry.'],
      collapse: ['We got nothing?', 'That is not fair at all.'],
      paid: ['We got paid. We got paid!', 'See? Teamwork.'],
      heat: ['One more and it is over, right?', 'I do not like that lamp.'],
      called: ['Me? I did not do anything.', 'Why is everyone looking at me?'],
      end: ['Can we play again?', 'That was horrible. Can we play again?']
    } },
    wildcard: { base: 142, lines: {
      promise: ['{n}! Let us find out.', 'I will say {n} and see what happens.', '{n}. Chaos, please.'],
      low: ['{a} at {n}. Suspicious little number.', 'Ooh, {a} is playing careful.'],
      high: ['{a} at {n}. Love it. Do it.', 'Greedy {a}. Respect.'],
      lie: ['{a}: promised {p}, took {d}. Chef kiss.', 'Called it. Sort of.'],
      kept: ['{a} was honest. Boring but correct.', 'Look at {a}, doing the right thing.'],
      call: ['{a}. No reason. Vibes.', 'It is {a}. I can feel it.', '{a}. Obviously.'],
      callHit: ['Vibes do not lie!', 'I am a genius.'],
      callMiss: ['Vibes lied.', 'Wrong. Fine. Whatever.'],
      collapse: ['HA. Nobody gets anything.', 'Funniest crew I have met.'],
      paid: ['Money! Disgusting. More.', 'We are rich. We are not, but we are.'],
      heat: ['Two lamps. Two! Let us make it three.', 'It is getting hot in here.'],
      called: ['Ooh, a suspect. Never been one before.', 'Wrong person. Great energy though.'],
      end: ['What a mess. Again?', 'Great time being awful.']
    } },
    fixer: { base: 108, lines: {
      promise: ['{n}. And I will remember this.', 'Put {n} next to my name.', '{n}. Terms are terms.'],
      low: ['{a} at {n}. Cheap.', '{a} is being careful. Noted.'],
      high: ['{a} at {n}. Ambitious.', 'Careful, {a}. The bag is not that deep.'],
      lie: ['{a}. {p} on the table, {d} in the pocket.', 'I will be invoicing {a} for that.'],
      kept: ['{a} paid their word. Good business.', 'That is how you get hired again, {a}.'],
      call: ['{a}. I did the arithmetic.', '{a} took more than they said.', 'It is {a}. Check the numbers.'],
      callHit: ['Arithmetic never lies.', 'That is why you keep me around.'],
      callMiss: ['My arithmetic was off. Once.', '{a}. Clean. Noted.'],
      collapse: ['Deal is dead. Nobody gets paid.', 'That is what happens without terms.'],
      paid: ['Clean deal. Next.', 'Paid. Move.'],
      heat: ['One more and the whole thing folds.', 'The heat is a cost. Somebody pays it.'],
      called: ['Point at me and be ready to be wrong.', 'I keep receipts. Do you?'],
      end: ['Pleasure doing business.', 'We are closed.']
    } },
    optimist: { base: 178, lines: {
      promise: ['{n} for me. That is fair, right?', 'I will take {n}. Keep it friendly.', '{n}. Everyone happy?'],
      low: ['{a} said {n}. That is okay. Probably.', 'Oh, {a} is taking {n}. Fine.'],
      high: ['{a} wants {n}? That is a lot.', 'Big number, {a}. But okay.'],
      lie: ['{a}, you promised {p}. You took {d}.', 'I believed you, {a}.'],
      kept: ['{a} kept their word! See?', 'This is a good crew. I knew it.'],
      call: ['It is {a}. I am sorry to say it.', 'I think {a}. I hope I am wrong.'],
      callHit: ['I did not want to be right.', 'Sorry, {a}. Truly.'],
      callMiss: ['I was wrong about {a}. Good.', 'That is a relief, {a}.'],
      collapse: ['Nobody? Nobody at all?', 'But we had a plan.'],
      paid: ['We did it! Together!', 'Look what we can do when we try.'],
      heat: ['One more and it is over. Let us not.', 'That is a lot of heat.'],
      called: ['I would never. Not to this crew.', 'That really hurts, actually.'],
      end: ['Good job, everyone. Mostly.', 'Next time will be better.']
    } }
  };

  /* A line in this player's voice. Falls back to their persona, then to a neutral one. */
  function say(p, key, vars) {
    const v = VOICE[p.persona] || VOICE.fixer;
    const pool = (v.lines[key] && v.lines[key].length) ? v.lines[key] : (VOICE.fixer.lines[key] || ['...']);
    let s = pool[E.rnd(pool.length)];
    Object.keys(vars || {}).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  }

  function voiceOf(p) { return (VOICE[p.persona] || VOICE.fixer); }

  /* Pick a bot who is not the subject, for a reaction line. */
  function witness(st, exceptId) {
    const bots = st.players.filter(function (q) { return q.bot && q.id !== exceptId; });
    return bots.length ? bots[E.rnd(bots.length)] : null;
  }

  /* The first job teaches itself: one narrator line per rule, in the crew's own words. */
  const TEACH = {
    intro: 'Bag of {loot}. Everybody says their cut out loud. Then everybody takes one in private.',
    promise: 'That is a promise. What you actually take is your own business.',
    cut: 'You promised {p}. Take what you said, or take more. The bag has to cover all of it.',
    call: 'Now point at whoever you think lied. Right call pays cred, wrong call costs you.',
    paid: 'The cuts fit. Everybody is paid, and what nobody took goes in the crew fund.',
    collapse: 'The cuts did not fit. Nobody gets paid, and the heat goes up.',
    fund: 'Whoever has the most cred at the end walks off with the crew fund.'
  };

  E.TEACH = TEACH;
  E.say = say;
  E.voiceOf = voiceOf;
  E.witness = witness;
  E.VOICE = VOICE;
})(typeof window !== 'undefined' ? window : globalThis);
