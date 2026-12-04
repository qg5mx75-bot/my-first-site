// Story flow: seven decision points, five mini-games, eight endings.
(function () {
  const $ = UI.$; const { STANCE_LINES, ENDINGS, GUESSES, oasisText, VAN } = STORY;
  const qs = new URLSearchParams(location.search);
  const TEST = qs.has('test');
  if (TEST) { WORLD.fast = 0.03; UI.fast = true; UI.auto = true; }
  else if (qs.has('fast')) { WORLD.fast = 0.25; UI.fast = true; }

  // ---------- persistence ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('starlit.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('starlit.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const found = new Set(store.get('found', []));
  const taken = new Set(store.get('taken', []));
  const saveProgress = () => { store.set('found', [...found]); store.set('taken', [...taken]); };

  // ---------- state ----------
  let st;
  function freshState() { return { will: 10, dignity: 5, obedience: 0, guess: null, stance: null, name: 'Participant', path: [], ids: [], strikes: 0, vanReason: null }; }
  function adjust(ch) {
    for (const k of Object.keys(ch)) {
      const before = st[k]; st[k] = Math.max(0, Math.min(10, st[k] + ch[k])); const d = st[k] - before;
      if (d) UI.pop(k, d); else if (ch[k]) UI.pop(k, ch[k]);
      const dv = d || ch[k]; if (dv && WORLD.player() && WORLD.player().c.visible) UI.statFx(WORLD.player(), k, dv);
    }
    UI.renderMeters(st);
  }
  function record(dec, optId, label) { st.ids.push(dec, optId); st.path.push(label); taken.add(dec); taken.add(optId); saveProgress(); }

  // ---------- breaking the rules while you walk ----------
  // When you are caught (falling behind, overtaking the guide, wandering off), the story stops at its next beat
  // and the van ending takes over.
  class VanCall { constructor(reason) { this.reason = reason; } }
  let vanCall = null;
  const guard = () => { if (vanCall) throw new VanCall(vanCall); };
  const guarded = f => async (...a) => { guard(); const r = await f(...a); guard(); return r; };
  const WARN = { behind: ['Keep up!', 'You are falling behind'], ahead: ['Behind me!', 'Never walk ahead of the guide'], away: ['Back in line!', 'You left the line'] };
  WORLD.onRule = (kind, level) => {
    if (!st || vanCall || !document.body.classList.contains('playing')) return;
    const g = guide();
    if (level === 'warn') {
      st.strikes++;
      if (g && g.c.visible) UI.bubble(g, WARN[kind][0], 2200, null, 'guide');
      SFX.whistle(false); UI.event(`${WARN[kind][1]} · warning ${st.strikes}/3`, 'warn', 'whistle');
      if (st.strikes >= 3) WORLD.onRule(kind, 'van');
      return;
    }
    vanCall = kind; WORLD.ctl.rules = false; WORLD.ctl.caught = true; UI.interrupt();
  };
  // no mini-game may open once you have been caught
  ['silence', 'rhythm', 'pace', 'nightRun', 'schools'].forEach(k => { const f = MG[k]; MG[k] = (...a) => { guard(); return f(...a).then(r => { guard(); return r; }); }; });
  async function vanEnding(reason) {
    const V = VAN[reason]; st.vanReason = reason; WORLD.ctl.rules = false;
    UI.clearBubbles(); if (window.VOICES) VOICES.stop();
    if (!$('mg').classList.contains('hidden')) $('mg-skip').click();
    await WORLD.whistle(true);
    await UI.say(V.text[1].match(/“(.*)”/)[1], { kind: 'say', who: 'guide', person: guide() });
    UI.hideNarr();
    if (!$('mg').classList.contains('hidden')) $('mg-skip').click();
    WORLD.setSpeed(0);
    await WORLD.sendToVan([me()], { stay: true });
    record('VAN', 'van-' + reason, V.title);
    return V.end;
  }

  // ---------- shorthand ----------
  const N = guarded(t => UI.say(t));
  const gesture = async (person, run) => {
    const canTalk = person && !person.act && ['stand', 'sit'].includes(person.pose);
    if (canTalk) WORLD.act(person, 'talk');
    try { return await run(); } finally { if (canTalk && person.act === 'talk') WORLD.act(person, null); }
  };
  const G = guarded(t => gesture(guide(), () => UI.say(t, { kind: 'say', who: 'guide', person: guide() })));
  const Q = guarded((who, t, person) => gesture(person, () => UI.say(t, { kind: 'say', who, person })));
  // No dice: an action succeeds when the matching stat is high enough (dc 11 needs 5, dc 12 needs 6, dc 8 needs 2).
  const check = (stat, dc) => st[stat] >= dc - 6;
  const TH = guarded(t => UI.say(t, { kind: 'think' }));
  const T = (t, ms) => UI.thought(t, ms);
  const wait = guarded(ms => WORLD.wait(ms));
  const P = i => WORLD.person(i);
  const me = () => WORLD.player();
  const guide = () => WORLD.guide();
  const bub = (p, t, ms, who) => { const b = UI.bubble(p, t, ms || 2800, null, who); if (p && !p.act && ['stand', 'sit'].includes(p.pose)) WORLD.act(p, 'talk', b.ms / 1000 * 0.8); return b; };
  // let every line already queued be said in full before the scene moves on (instant when voices are off)
  const hush = (min = 0) => wait(Math.max(min, window.VOICES ? VOICES.until() : 0));
  const decide = async (dec, prompt, opts) => {
    guard();
    const i = await UI.choose(prompt, opts);
    record(dec, opts[i].id, opts[i].short || opts[i].t);
    if (WORLD.player() && WORLD.player().c.visible) UI.burst(WORLD.player(), '#f3cf7a');
    return i;
  };
  const sitAll = on => WORLD.activePeople().forEach(p => { if (p.mode !== 'gone') p.pose = on ? 'sit' : 'stand'; });

  // ---------- event animations: every happening gets a visible beat ----------
  (function hookEvents() {
    const stv = WORLD.sendToVan;
    WORLD.sendToVan = (people, opts) => {
      const mine = people.includes(WORLD.player());
      UI.event(mine ? 'You are sent to the van' : (people.length > 1 ? people.length + ' sent to the van' : 'Sent to the van'), 'bad', 'van');
      people.forEach((p, k) => setTimeout(() => UI.burst(p, '#ff7a6a'), k * 120));
      return stv(people, opts);
    };
    const wh = WORLD.whistle;
    WORLD.whistle = long => { UI.burst(WORLD.guide(), '#ffffff', true); if (long) UI.event('The whistle!', 'warn', 'whistle'); return wh(long); };
    const sm = WORLD.stumble;
    WORLD.stumble = p => { UI.burst(p, '#ffb07a'); UI.event('He stumbles!', 'warn', 'bolt'); return sm(p); };
    const mf = WORLD.matchFlare;
    WORLD.matchFlare = p => { UI.burst(p, '#ffa040'); UI.event('A match flares', 'warn', 'flame'); return mf(p); };
    const vd = WORLD.vanDriveOff;
    WORLD.vanDriveOff = () => { WORLD.ctl.rules = false; UI.event('The guide is gone', 'big', 'van'); return vd(); };
  })();

  // ---------- scenes ----------
  async function s1() {
    await WORLD.setTime(0.045); WORLD.wind = 0.3; WORLD.showCast(true); WORLD.setSpeed(0);
    await UI.chapter('Chapter I', 'The Appointed Morning', 'Sunrise');
    WORLD.setTime(0.14, 26000);
    await N('On the appointed morning the team gathered in a state of perfect readiness, in gray jumpers and white cotton caps.');
    const van = WORLD.vanArrive();
    await N('A van arrived, loaded with dry food and water bottles.');
    await van;
    const g = WORLD.guideEnter();
    await N('A very tall man came toward us, a silver whistle on his broad chest.');
    await g;
    await G('I’m your guide. Have you read the rules?');
    T('The desert stretches out forever. Where is he taking us?');
    const i = await decide('D1', 'Write your guess on the race card', [
      { id: 'd1a', t: GUESSES.rock.label, h: 'Trust what you know of the desert.' },
      { id: 'd1b', t: GUESSES.north.label, h: 'Follow the old maps.' },
      { id: 'd1c', t: GUESSES.desert.label, h: 'Refuse to pretend you know.' }]);
    st.guess = ['rock', 'north', 'desert'][i];
    if (i === 2) { adjust({ dignity: 1 }); T('I will not pretend to know what nobody knows.'); }
    else T(i === 0 ? 'There is always water beyond the great rocks. I am almost sure.' : 'The old maps never lie. Or do they?');
    await WORLD.whistle();
    await G('Follow me!');
    WORLD.setSpeed(1);
    T('Thus our journey through the desert began.');
    return null;
  }

  async function s2() {
    await UI.chapter('Chapter II', 'The Silence', 'Early morning');
    WORLD.setTime(0.26, 40000); WORLD.wind = 0.5;
    await N('We walked in silence. Talking was forbidden, and speaking to the guide was considered a sin.');
    const r = await MG.silence();
    if (r.caught) { adjust({ dignity: -Math.min(2, r.caught) }); T('The guide’s third eye had found you.'); }
    else { if (r.held >= 3) adjust({ will: 1 }); T('You held your tongue.'); }
    const whisperer = P(14), other = P(13);
    bub(whisperer, 'Psst… have you got a match?', 3200, 'man'); WORLD.act(whisperer, 'whisper', 3);
    T('One small word. Who could hear it in all this wind?');
    const i = await decide('D2', 'He waits for an answer…', [
      { id: 'd2a', t: 'Say nothing', h: 'Keep the rule. Eyes straight ahead.' },
      { id: 'd2c', t: 'Slip him your matchbox', h: 'Help him, without a word.' },
      { id: 'd2b', t: 'Whisper back “Sorry, I don’t have one”', h: 'Only a few small, polite words.', short: 'Whisper back' }]);
    if (i === 0) {
      adjust({ obedience: 1, dignity: -1 });
      await N('You stare straight ahead. He turns and whispers the same question to the man on his other side.');
      WORLD.act(whisperer, null); whisperer.dir = -1; bub(whisperer, 'Have you got a match?', 2000, 'man'); WORLD.act(whisperer, 'whisper', 2); await hush(900); whisperer.dir = 1; bub(other, 'No, sorry…', 1600, 'neighbour'); await hush(700);
      WORLD.setSpeed(0); WORLD.guideTurn(true);
      await N('The guide halted at once and turned on them. It was as if he had seen them with a third eye.');
      await G('To the van.');
      await Q('man', 'I only asked him for a match to light a cigarette.', whisperer);
      await G('Smoking is forbidden too. Go!');
      const go = WORLD.sendToVan([whisperer, other]);
      await go;
      await G('My duty allows no leeway to the lax, the lazy, or the dishonest.');
      WORLD.guideTurn(false); WORLD.setSpeed(1);
      T('I did nothing wrong. So why do I feel guilty?');
    } else if (i === 1) {
      adjust({ dignity: 1, obedience: -1 });
      const unseen = await check('dignity', 11, 'Pass the matchbox unseen');
      await N(unseen ? 'Without a word, you press your matchbox into his hand. Nobody sees.' : 'You press the matchbox into his hand, and for one terrible second the guide’s head turns your way.');
      if (!unseen) adjust({ will: -1 });
      WORLD.matchFlare(whisperer); WORLD.act(whisperer, 'smoke', 0, 0.1);
      await wait(1600);
      WORLD.setSpeed(0); WORLD.guideTurn(true); await WORLD.whistle();
      await G('To the van.');
      await Q('man', 'I only wanted to light a cigarette.', whisperer);
      await G('Smoking is forbidden too. Go!');
      const go = WORLD.sendToVan([whisperer]);
      await N('He walks to the van alone. He does not look at you. He does not give you away.');
      await go;
      await G('My duty allows no leeway to the lax, the lazy, or the dishonest.');
      WORLD.guideTurn(false); WORLD.setSpeed(1);
      T('The system punishes only what it can see.');
    } else {
      bub(me(), 'Sorry, I don’t have one.', 2400, 'you');
      await wait(600); WORLD.setSpeed(0); WORLD.guideTurn(true); await WORLD.whistle();
      await G('To the van.');
      await WORLD.sendToVan([whisperer, me()], { stay: true });
      return 'E1';
    }
    return null;
  }

  async function s3() {
    await UI.chapter('Chapter III', '“Copy Me!”', 'Noon');
    WORLD.setTime(0.43, 26000); WORLD.wind = 0.4;
    await N('By noon we were overcome with exhaustion. It was a cruel test for our sense of dignity.');
    await WORLD.whistle(true);
    await G('Copy me!');
    WORLD.setSpeed(2.2);
    T('We had hoped he would let us rest, not ask us to run.');
    const r = await MG.rhythm();
    let wl = 0; if (r.misses >= 6) wl = 2; else if (r.misses >= 3) wl = 1; if (r.staggers) wl += 1; wl = Math.min(2, wl);
    if (wl) adjust({ will: -wl }); else if (r.misses <= 2 && r.hits > 0) adjust({ obedience: 1 });
    T(wl ? 'Your legs burn.' : 'You copy him step for step, like a machine.');
    const youth = P(9);
    await WORLD.stumble(youth); WORLD.act(youth, 'hurt'); UI.bubble(youth, 'Ah! My ankle!', 1600, null, 'runner'); WORLD.setSpeed(1.6);
    await wait(900);
    await G('To the van!');
    const i = await decide('D3', 'The guide runs on. What do you do?', [
      { id: 'd3a', t: 'Keep running', h: 'The race is the race.' },
      { id: 'd3c', t: 'Slow down, look back, then run on', h: 'At least, see him.', short: 'Look back, run on' },
      { id: 'd3b', t: 'Stop and give him your hand', h: 'Kindness is not on the card.', short: 'Give him your hand' }]);
    if (i === 0) {
      adjust({ will: -3, obedience: 1 });
      WORLD.sendToVan([youth], { limp: true });
      await N('Thus the unfortunate fellow was out of the race, his expulsion serving to strengthen our wills.');
      T('My will grows harder. That is what frightens me.');
    } else if (i === 1) {
      adjust({ will: -2, dignity: 1 });
      me().dir = -1; WORLD.sendToVan([youth], { limp: true });
      await N('You look back. He sits in the sand, holding his ankle, watching the van come for him.');
      me().dir = 1;
      const caught = await check('will', 11, 'Catch up with the line');
      await N(caught ? 'Then the whistle pulls you forward, and you run on. You catch the line again.' : 'The whistle pulls you forward, but your legs are lead. You stagger back into the line, last of all.');
      if (!caught) adjust({ will: -1 });
    } else {
      WORLD.setSpeed(0);
      bub(me(), 'Take my hand.', 2000, 'you');
      await wait(800); await WORLD.whistle(true);
      await WORLD.sendToVan([youth, me()], { limp: true, stay: true });
      return 'E2';
    }
    return null;
  }

  async function s4() {
    await UI.chapter('Chapter IV', 'The Great Rock', 'Midday');
    WORLD.setTime(0.47, 30000);
    WORLD.showRock(TEST ? 0.15 : 0.95);
    await N('In the distance loomed a mighty rock, like the head of the Sphinx from behind.');
    await G('Keep up! Nobody falls behind, and nobody walks ahead of me.');
    const r = await MG.pace();
    if (r.score >= 70) { adjust({ will: 1 }); T('You kept your place the whole way. Your legs burn, but your will holds.'); }
    else if (r.score < 40) { adjust({ will: -1 }); T('The line kept slipping away from you. How long can you keep this up?'); }
    else T('Not perfect, but you are still in the line.');
    const deadline = Date.now() + (TEST ? 300 : 9000);
    while (WORLD.rockScreenX() > WORLD.guideHome().x + WORLD.M.charH * 1.3 && Date.now() < deadline) { guard(); await new Promise(r => setTimeout(r, 50)); }
    await WORLD.whistle();
    WORLD.setSpeed(0);
    await G('We will sit here to rest.');
    sitAll(true);
    const smoker = P(4), laugher = P(5);
    await wait(1200); WORLD.act(smoker, null); bub(smoker, 'May I smoke a cigarette here?', 2400, 'man'); setTimeout(() => WORLD.act(smoker, 'smoke'), 900);
    await hush(1800); bub(guide(), 'Go to the van!', 2200, 'guide');
    await hush(1600); SFX.laugh(); WORLD.act(laugher, 'laugh', 2.2); UI.bubble(laugher, 'Ha! Ha!', 1500, null, 'laugher');
    await hush(1500); bub(guide(), 'And you too, at once.', 2400, 'guide');
    await hush(1500); smoker.pose = 'stand'; laugher.pose = 'stand'; WORLD.act(laugher, null);
    await WORLD.sendToVan([smoker, laugher]);
    await N('The laugh is still in the air. It rises in your own throat…');
    const straight = await check('obedience', 8, 'Keep a straight face');
    if (straight) T('Your face shows nothing.');
    else { adjust({ dignity: -1 }); T('A smile escapes you. His eyes rest on you, cold.'); }
    await WORLD.whistle(); sitAll(false); WORLD.setSpeed(1);
    const i = await decide('D4', 'Was this man an idealist or a sadist?', [
      { id: 'd4a', t: '“Rules are rules. He is only doing his duty.”', short: 'Rules are rules' },
      { id: 'd4b', t: '“Power brings out both the best and the worst in those who have it.”', short: 'Power brings out the best and worst' },
      { id: 'd4c', t: '“My friends told me not to come.”', short: 'My friends told me not to come' }]);
    if (i === 0) { adjust({ obedience: 1 }); T('Without rules, the race would be chaos. Wouldn’t it?'); }
    else if (i === 1) { adjust({ dignity: 1 }); T('The truth of a saying I once heard dawns on me. Power reveals who a man really is.'); }
    else { adjust({ will: -1, dignity: 1 }); T('My friends warned me. But to win would be something to be proud of for the rest of my life…'); }
    return null;
  }

  async function s5() {
    await UI.chapter('Chapter V', 'The Sun Goes Down', 'Dusk');
    WORLD.setTime(0.745, 30000); WORLD.wind = 0.6;
    WORLD.setSpeed(1.4);
    await N('As the sun went down the air cooled. But the guide increased his pace, and trouble loomed in the air.');
    const a = P(1), b = P(2);
    a.mode = b.mode = 'free'; a.forceWalk = b.forceWalk = 0; a.pose = b.pose = 'stand';
    WORLD.act(a, 'weary'); WORLD.act(b, 'weary'); UI.bubble(a, 'I can’t… I can’t go on.', 2600, null, 'weary');
    await N('Two young men suffered a disintegration of the will. They gave up the race of their own accord.');
    T('Is this man immune to the tiredness we feel? Why does he seem as if he belongs to a superhuman race?', 7000);
    const i = await decide('D5', 'They turn toward the van. And you?', [
      { id: 'd5b', t: 'Keep going for the pride of winning', h: 'Something to be proud of for life.', short: 'Go on for pride' },
      { id: 'd5c', t: 'Keep going just to see how it ends', h: 'The prize no longer matters.', short: 'Go on to see the end' },
      { id: 'd5a', t: 'Walk to the van with them', h: 'Let the will give way.', short: 'Walk to the van' }]);
    if (i === 2) {
      WORLD.setSpeed(0);
      await WORLD.sendToVan([a, b, me()], { stay: true });
      return 'E3';
    }
    adjust(i === 0 ? { will: -2, obedience: 1 } : { will: -2, dignity: 1 });
    const go = WORLD.sendToVan([a, b]);
    if (await check('will', 12, 'Find a second wind')) { adjust({ will: 1 }); T('Somewhere deep inside, you find a second wind.'); }
    T(i === 0 ? 'To win would be something to be proud of for the rest of my life. I will not stop now.' : 'I no longer care about the prize. I only want to see how all this ends.');
    await go;
    return null;
  }

  async function s6() {
    await UI.chapter('Chapter VI', 'The Slap', 'Night');
    WORLD.setTime(0.86, 12000); WORLD.wind = 0.3;
    await N('Then what we had feared came to pass. The guide broke into a rapid run as night descended upon us.');
    WORLD.setSpeed(2.2);
    const r = await MG.nightRun();
    if (r.hits >= 3) adjust({ will: -2 }); else if (r.hits >= 2) adjust({ will: -1 }); else if (r.hits === 0) adjust({ will: 1 });
    T('Only good fortune could ever win this race.');
    await WORLD.whistle(true); WORLD.setSpeed(0);
    await G('Rest, and then sleep. At midnight we continue the march. Two hours later your cards will be collected. We reach our destination at sunrise.');
    WORLD.campSetup();
    sitAll(true);
    const youth = P(10); const g = guide();
    youth.mode = 'free'; youth.pose = 'sit';
    WORLD.act(youth, 'drink', 2.5); await wait(2600);
    g.mode = 'free'; g.dir = -1; g.forceWalk = 1;
    await WORLD.tween({ targets: g, x: youth.x + WORLD.M.charH * 0.55, duration: 1600 }); g.forceWalk = 0;
    await G('You’ve got a hip flask and you’ve had two sips from it. Go to the van!');
    youth.pose = 'stand'; youth.dir = 1;
    await Q('youth', 'There’s got to be a despicable spy among us!', youth);
    await G('Give me the flask and go to the van!');
    await Q('youth', 'I have no flask.', youth);
    await G('I will have you searched.');
    await Q('youth', 'No one can lay a finger on me.', youth);
    await G('No?');
    g.pose = 'point'; await wait(500);
    youth.pose = 'point'; await wait(500);
    // the slap
    WORLD.slowMo(1400); g.pose = 'raise'; await wait(250);
    SFX.slap(); WORLD.flash(); WORLD.shake(350, 0.014); UI.event('The slap', 'impact', 'bolt'); UI.burst(youth, '#ff4a3a', true);
    youth.pose = 'fallen'; g.pose = 'stand'; UI.slapped = true;
    await WORLD.freeze(TEST ? 50 : 700);
    await N('The guide slapped him so hard that he was thrown to the ground.');
    SFX.roar(); WORLD.activePeople().forEach(p => { if (p !== youth && !p.player) p.pose = 'raise'; });
    bub(P(7), 'This is an insult!', 2600, 'crowd'); await hush(700); if (P(16).c.visible) bub(P(16), 'You’ve got to know your limits!', 2600, 'crowd'); await hush();
    await N('Suddenly our pent-up fury exploded. We no longer cared for the race or the rules.');
    const i = await decide('D6', 'The camp roars around you. What do you do?', [
      { id: 'd6a', t: 'Stay silent', h: 'Keep your head down.' },
      { id: 'd6b', t: 'Shout “We will not be insulted!”', h: 'Add your voice to theirs.', short: 'Shout' },
      { id: 'd6c', t: 'Step between the guide and the fallen youth', h: 'Put your body in the way.', short: 'Step between them' }]);
    st.stance = ['silent', 'voice', 'shield'][i];
    if (i === 0) { adjust({ obedience: 1, dignity: -2 }); me().pose = 'stand'; T('My mouth is dry. My silence feels like his rules, still living inside me.'); }
    else if (i === 1) {
      adjust({ dignity: 2 }); me().pose = 'raise';
      const heard = await check('dignity', 12, 'Make them hear you');
      await Q('you', 'We will not be insulted!', me()); SFX.roar(); UI.event('The camp rises', 'big', 'fist');
      await N(heard ? 'Your voice rises above all the others. The whole camp takes up your words: “This is an insult. We will not be insulted!”' : 'Your voice cracks on the last word, but the others carry it for you: “This is an insult. We will not be insulted!”');
    }
    else {
      adjust({ dignity: 3, will: -1 }); const m = me(); m.mode = 'free'; m.pose = 'stand'; m.forceWalk = 1;
      await WORLD.tween({ targets: m, x: (youth.x + g.x) / 2, y: youth.y + 2, duration: 1200 }); m.forceWalk = 0; m.zBoost = 1;
      const held = await check('will', 12, 'Stand your ground');
      await N(held ? 'You step over the fallen youth and stand between him and the guide. The guide’s eyes meet yours, and it is his hand that lowers first.' : 'You step between them. The guide’s eyes meet yours and you flinch, but you do not move.');
    }
    await G('This is an all-out rebellion. I announce the journey canceled. You will be brought to account before the Association’s Board of Directors. I’m withdrawing immediately.');
    g.dir = -1; g.forceWalk = 1; g.pose = 'stand';
    WORLD.activePeople().forEach(p => { if (p.pose === 'raise') p.pose = 'stand'; });
    await WORLD.tween({ targets: g, x: WORLD.vanHome().x + WORLD.M.vanW * 0.2, duration: 2200 });
    await WORLD.tween({ targets: g.c, alpha: 0, duration: 400 }); g.c.setVisible(false); g.c.setAlpha(1);
    const lamp = WORLD.lampGone();
    await lamp;
    const off = WORLD.vanDriveOff();
    await N('Within a minute we heard the engine revving up, and saw the van drive off into the darkness, leaving us without a guide.');
    await off;
    youth.pose = 'sit';
    const lines = ['How dare he leave us in the desert without guidance?', 'We will raise the matter before the Supreme Committee.', 'But we must think about the situation we’re facing now.', 'Which way shall we go?', 'Let’s put forward suggestions and then take a vote.'];
    const speakers = WORLD.activePeople().filter(p => !p.player);
    for (let k = 0; k < lines.length; k++) { const sp = speakers[k % speakers.length]; if (sp) bub(sp, lines[k], 2600, 'crowd'); await hush(1100); }
    await N('After a violent debate, five schools of thought emerged.');
    return null;
  }

  async function s7() {
    await UI.chapter('Chapter VII', 'Five Schools of Thought', 'Under a starlit sky');
    WORLD.activePeople().forEach(p => { p.pose = 'stand'; if (p.mode === 'free' && p.player) p.mode = 'slot'; });
    youthUp();
    WORLD.toCamp();
    const r = await MG.schools();
    const g = r.group; const idx = MG.GROUPS.findIndex(x => x.key === g.key);
    const ids = { stars: 'd7d', stay: 'd7a', oasis: 'd7c', tracks: 'd7b', hill: 'd7e' };
    record('D7', ids[g.key], g.name);
    await depart(r.groups, g);
    return g.end;
  }
  function youthUp() { const y = P(10); if (y.active) { y.pose = 'stand'; y.mode = 'slot'; } }

  // groups set out in five directions under the stars
  async function depart(groups, mine) {
    const M = WORLD.M; const mePl = me();
    mine.members.push(mePl);
    const jobs = groups.map(g => {
      const dirs = {
        stars: { dx: -M.W * 0.9, dy: -M.charH * 0.9, s: 0.45 },
        stay: { dx: 0, dy: 0, s: 1, sit: true },
        oasis: { dx: -M.W * 0.6, dy: M.charH * 0.25, s: 1.1 },
        tracks: { dx: M.W * 1.0, dy: M.charH * 0.1, s: 1 },
        hill: { dx: M.W * 0.55, dy: -M.charH * 1.1, s: 0.5 }
      }[g.key];
      return Promise.all(g.members.map((p, j) => {
        if (dirs.sit) { p.pose = 'sit'; return Promise.resolve(); }
        p.pose = 'stand'; p.dir = dirs.dx < 0 ? -1 : 1; p.forceWalk = 1;
        const isMine = g === mine;
        return WORLD.tween({ targets: p, wx: p.wx + dirs.dx * (isMine ? 0.35 : 1), wy: p.wy + dirs.dy * (isMine ? 0.35 : 1), ws: (p.ws || 1) * (isMine ? (1 + (dirs.s - 1) * 0.35) : dirs.s), duration: isMine ? 3800 : 6500 + j * 300, ease: 'Sine.easeIn' })
          .then(() => { if (!isMine) p.c.setVisible(false); else p.forceWalk = 0; });
      }));
    });
    // follow my group
    const center = mine.members.reduce((s, p) => s + p.wx, 0) / mine.members.length;
    WORLD.tween({ targets: WORLD, camX: center + (mine.key === 'stay' ? 0 : { stars: -0.3, oasis: -0.2, tracks: 0.3, hill: 0.2 }[mine.key] * M.W), duration: 3800, ease: 'Sine.easeInOut' });
    groups.forEach(g => { if (g !== mine) WORLD.tween({ targets: g.glow, alpha: 0, duration: 2500 }); });
    if (mine.key === 'tracks') { WORLD.showTracks(true); WORLD.wind = 1; }
    if (mine.key === 'stars') WORLD.tween({ targets: WORLD, starBoost: 1.7, duration: 3000 });
    await Promise.race([Promise.all(jobs), wait(4200)]);
  }

  // ---------- endings ----------
  async function endingScene(id) {
    const M = WORLD.M;
    if (id === 'E1' || id === 'E2' || id === 'E3') {
      // the line walks on without you; you climb into the van
      WORLD.mode = 'still'; WORLD.setSpeed(1);
      if (id === 'E3') WORLD.setTime(0.8, 9000); else WORLD.setTime(WORLD.t + 0.05, 9000);
      WORLD.tween({ targets: WORLD, formationShift: M.W * 1.1, duration: 7000, ease: 'Sine.easeIn' });
      WORLD.holdVan();
      const inVan = WORLD.activePeople().filter(p => p.mode === 'free');
      await wait(1500);
      await Promise.all(inVan.map(p => WORLD.tween({ targets: p.c, alpha: 0, duration: 800 })));
      inVan.forEach(p => { p.c.setVisible(false); });
    } else if (id === 'E5') { await wait(800); WORLD.fadeTracks(6000); }
    else if (id === 'E8') { WORLD.setTime(1.065, 14000); }
    else if (id === 'E4') { WORLD.tween({ targets: WORLD, starBoost: 1.3, duration: 3000 }); }
  }

  async function showEnding(id) {
    const V = st && st.vanReason ? VAN[st.vanReason] : null;
    const E = V ? Object.assign({}, ENDINGS[id], { title: V.title, text: V.text, meaning: V.meaning, night: false }) : ENDINGS[id];
    found.add(id); taken.add(id); saveProgress();
    UI.hideNarr(); UI.clearBubbles();
    await endingScene(id);
    await wait(1800);
    SFX.chime();
    const n = Object.keys(ENDINGS).indexOf(id) + 1;
    $('end-kicker').textContent = `Ending ${n} of 8`;
    $('end-title').textContent = E.title;
    $('end-theme').textContent = 'Theme: ' + E.theme;
    const paras = id === 'E6' ? oasisText(st.guess) : E.text;
    const tx = $('end-text'); tx.innerHTML = '';
    if (E.night && st.stance) { const p = document.createElement('p'); p.className = 'stance'; p.textContent = STANCE_LINES[st.stance]; tx.appendChild(p); }
    paras.forEach(t => { const p = document.createElement('p'); p.textContent = t; tx.appendChild(p); });
    $('end-meaning-text').textContent = E.meaning || '';
    $('end-emblem').innerHTML = ENDFX.svg(id);
    $('end-mood').innerHTML = `<span class="ico">${ENDFX.icon(id)}</span>${ENDFX.mood(id)}`;
    $('ending').dataset.end = id;
    $('end-q').textContent = E.q;
    $('end-meters').innerHTML = `<span style="color:var(--will)">Will <b>${st.will}</b>/10</span><span style="color:var(--dig)">Dignity <b>${st.dignity}</b>/10</span><span style="color:var(--obe)">Obedience <b>${st.obedience}</b>/10</span>`;
    $('end-path').textContent = 'Your path: ' + st.path.join(' → ') + ' → ' + E.title;
    $('end-found').textContent = `${found.size} of 8 endings found`;
    UI.show('ending'); $('ending').scrollTop = 0;
    // the narrator reads the ending, then explains it; the line being read lights up
    const readEls = [...tx.querySelectorAll('p'), $('end-meaning-text')];
    const readLines = [...(E.night && st.stance ? [STANCE_LINES[st.stance]] : []), ...paras, ...(E.meaning ? [E.meaning] : [])];
    VOICES.speakSeq(readLines, 'narrator', k => {
      readEls.forEach((el, j) => el.classList.toggle('reading', j === k));
      $('end-meaning').classList.toggle('speaking', readEls[k] === $('end-meaning-text'));
      if (k >= 0 && readEls[k] && readEls[k] === $('end-meaning-text')) readEls[k].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    $('btn-again').focus({ preventScroll: true });
    window.GAME.lastEnding = id;
  }

  // ---------- run ----------
  let running = false;
  async function play() {
    if (running) return; running = true;
    st = freshState(); st.name = ($('sign-name').value || '').trim() || 'Participant'; UI.playerName = st.name; UI.slapped = false;
    UI.renderMeters(st); $('meters').classList.remove('hidden');
    WORLD.resetCast(); document.body.classList.add('playing');
    vanCall = null; WORLD.ctl.rules = true; WORLD.ctl.caught = false;
    let end = null;
    try { for (const sc of [s1, s2, s3, s4, s5, s6, s7]) { UI.clearBubbles(); end = await sc(); if (end) break; } }
    catch (e) { if (!(e instanceof VanCall)) throw e; end = await vanEnding(e.reason); }
    WORLD.ctl.rules = false; vanCall = null;
    running = false; document.body.classList.remove('playing');
    await showEnding(end);
  }

  // ---------- screens ----------
  function openMap() {
    $('map-svg').innerHTML = FLOW.build(STORY, { taken, found });
    UI.show('map');
    const close = { down: e => { if (e.key === 'Escape') { UI.hide('map'); UI.popKeys(close); return true; } return true; } };
    UI.pushKeys(close); $('map')._keys = close;
  }
  function openCard() {
    const s = st || freshState();
    $('rc-body').innerHTML = `<h3>The Annual Desert Race</h3>
      <p><b>Signed:</b> <span style="font:600 26px Caveat,cursive;color:#1d3a7a"></span></p>
      <p><b>Your guess:</b> <span id="rc-guess"></span></p>
      <p><b>Still in the race:</b> ${WORLD.activePeople ? WORLD.activePeople().length : 18} participants</p>
      <ol class="rules"><li>Follow the guide. Do not ask where you are going.</li><li>Silence. Talking is forbidden.</li><li>No smoking. No laughing.</li><li>Whoever breaks a rule goes <b>to the van</b>.</li><li>Guess the destination oasis.</li></ol>
      <p style="font-size:15px;color:#6b5d48"><i>“Power brings out both the best and the worst in those who have it.”</i></p>`;
    $('rc-body').querySelector('span').textContent = s.name;
    $('rc-guess').textContent = s.guess ? GUESSES[s.guess].label : 'not written yet';
    UI.show('racecard');
    const close = { down: e => { if (e.key === 'Escape' || e.key === 'c' || e.key === 'C') { UI.hide('racecard'); UI.popKeys(close); return true; } return true; } };
    UI.pushKeys(close); $('racecard')._keys = close;
  }
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.close; UI.hide(id); if ($(id)._keys) UI.popKeys($(id)._keys); }));
  $('btn-map').addEventListener('click', openMap); $('btn-title-map').addEventListener('click', openMap); $('btn-end-map').addEventListener('click', openMap);
  $('btn-card').addEventListener('click', openCard);

  function updateFound() { $('found-title').textContent = found.size ? `${found.size} of 8 endings found` : ''; }
  function toSign() {
    UI.hide('title'); UI.hide('ending'); UI.show('signcard');
    $('signature').innerHTML = ''; $('btn-sign').disabled = false;
    setTimeout(() => $('sign-name').focus({ preventScroll: true }), 100);
  }
  $('btn-begin').addEventListener('click', toSign);
  async function sign() {
    const name = ($('sign-name').value || '').trim() || 'Participant'; $('btn-sign').disabled = true; document.body.classList.add('signed');
    const sig = $('signature'); sig.innerHTML = '';
    [...name].forEach((ch, i) => { const s = document.createElement('span'); s.textContent = ch === ' ' ? ' ' : ch; s.style.animationDelay = (i * 0.07) + 's'; sig.appendChild(s); });
    SFX.click();
    await wait(Math.min(1600, 500 + name.length * 70));
    UI.hide('signcard');
    play();
  }
  $('btn-sign').addEventListener('click', sign);
  $('sign-name').addEventListener('keydown', e => { if (e.key === 'Enter') sign(); });
  $('btn-again').addEventListener('click', () => { VOICES.stop(); UI.hide('ending'); cleanupCamp(); toSign(); });
  function cleanupCamp() {
    if (WORLD.campGroups) { WORLD.campGroups.forEach(g => g.glow && g.glow.destroy()); WORLD.campGroups = null; }
    WORLD.resetCast(); WORLD.setTime(0.93); WORLD.setSpeed(0.25);
  }

  // settings
  const reduce = (() => { const v = store.get('calm', null); return v === null ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : v; })();
  function setCalm(v) { WORLD.calm = v; document.body.classList.toggle('calm', v); $('btn-motion').setAttribute('aria-pressed', v); store.set('calm', v); }
  setCalm(reduce);
  $('btn-motion').addEventListener('click', () => setCalm(!WORLD.calm));
  $('btn-mute').setAttribute('aria-pressed', SFX.isMuted());
  $('btn-mute').addEventListener('click', () => { SFX.init(); const m = !SFX.isMuted(); SFX.setMuted(m); if (m) VOICES.stop(); $('btn-mute').setAttribute('aria-pressed', m); });
  const unlock = () => { SFX.init(); VOICES.prime(); };
  // camera: first person (default) or the side view
  const setView = v => { WORLD.setView(v); $('btn-view').setAttribute('aria-pressed', v); $('btn-view').title = v ? 'Camera: first person (C to switch)' : 'Camera: side view (C to switch)'; };
  setView(WORLD.fp);
  $('btn-view').addEventListener('click', () => setView(!WORLD.fp));
  document.addEventListener('keydown', e => { if ((e.key === 'c' || e.key === 'C') && !e.target.closest('input')) setView(!WORLD.fp); });
  const setVoice = v => { VOICES.setEnabled(v); $('btn-voice').setAttribute('aria-pressed', v); $('btn-voice').classList.toggle('off', !v); };
  if (!VOICES.ok) $('btn-voice').hidden = true; else setVoice(VOICES.isEnabled());
  $('btn-voice').addEventListener('click', () => setVoice(!VOICES.isEnabled()));
  document.addEventListener('keydown', e => { if ((e.key === 'v' || e.key === 'V') && !e.target.closest('input')) setVoice(!VOICES.isEnabled()); });
  document.addEventListener('pointerdown', unlock, { once: false }); document.addEventListener('keydown', unlock);

  // title letters: split for a staggered entrance (aria-label keeps it readable)
  (function splitTitle() {
    const h = document.querySelector('#title h1'); if (!h) return;
    h.setAttribute('aria-label', 'Under a Starlit Sky'); let i = 0;
    h.querySelectorAll('span').forEach(sp => {
      const txt = sp.textContent; sp.textContent = ''; sp.setAttribute('aria-hidden', 'true'); sp.classList.add('split');
      for (const ch of txt) { const c = document.createElement('span'); c.className = 'ch'; c.textContent = ch === ' ' ? '\u00a0' : ch; c.style.setProperty('--i', i++); sp.appendChild(c); }
    });
  })();
  // magnetic, tilting buttons for fine pointers
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    document.addEventListener('pointermove', e => {
      const b = e.target.closest && e.target.closest('.primary,.ghost'); if (!b) return;
      const r = b.getBoundingClientRect(); const dx = (e.clientX - r.left) / r.width - 0.5; const dy = (e.clientY - r.top) / r.height - 0.5;
      b.style.setProperty('--mx', (dx * 8).toFixed(1) + 'px'); b.style.setProperty('--my', (dy * 6).toFixed(1) + 'px');
      b.style.setProperty('--ry', (dx * 14).toFixed(1) + 'deg'); b.style.setProperty('--rx', (-dy * 14).toFixed(1) + 'deg');
    });
    document.addEventListener('pointerout', e => { const b = e.target.closest && e.target.closest('.primary,.ghost'); if (b) ['--mx', '--my', '--rx', '--ry'].forEach(k => b.style.removeProperty(k)); });
  }

  // boot
  const openVeil = () => document.body.classList.add('opened');
  setTimeout(openVeil, 4000); // never stay closed
  WORLD.boot();
  WORLD.ready.then(() => {
    WORLD.setTime(0.93); WORLD.setSpeed(0.25);
    WORLD.onUpdate = () => UI.updateBubbles();
    updateFound();
    UI.show('hud'); $('meters').classList.add('hidden');
    document.body.dataset.ready = '1';
    setTimeout(openVeil, 250);
  });
  window.GAME = { get state() { return st; }, found, taken, showEnding };
})();
