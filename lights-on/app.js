(function () {
  const { ROOMS, L, GUIDE, FORM, BENCH } = GAME, $ = (s, r) => (r || document).querySelector(s), app = $('#app'), KEY = 'lights-on-v1';
  let save = { stars: {}, mute: false, best: 0, bench: null, seen: {} };
  try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } };
  const R = n => Math.floor(Math.random() * n), fmt = EE.fmt, g = EE.sig;
  const IC = { back: '<path d="M15 4l-8 8 8 8"/>', hint: '<path d="M9 18h6M10 21h4M8.500 14.500a6 6 0 1 1 7 0c-.8.700-1 1.300-1 2h-5c0-.700-.200-1.300-1-2z"/>', on: '<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', off: '<path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/>' };
  const icon = (n, act, label) => `<button class="icon" data-act="${act}" aria-label="${label}"><svg viewBox="0 0 24 24">${IC[n]}</svg></button>`;
  const starsOf = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<i class="${i <= n ? 'y' : ''}"></i>`).join('')}</span>`;
  const inRoom = id => L.filter(l => l.room === id), solved = l => save.stars[l.id] > 0, nextUp = () => L.find(l => !solved(l));

  /* ---------- sound ---------- */
  let ac;
  function tone(f, t, d, type, v, to) { if (save.mute || !ac) return; const o = ac.createOscillator(), a = ac.createGain(), n = ac.currentTime + t; o.type = type || 'sine'; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + d); a.gain.setValueAtTime(0, n); a.gain.linearRampToValueAtTime(v || .12, n + .008); a.gain.exponentialRampToValueAtTime(.0008, n + d); o.connect(a).connect(ac.destination); o.start(n); o.stop(n + d + .03); }
  const snd = { tap: () => tone(620, 0, .05, 'triangle', .07), on: () => { tone(180, 0, .08, 'square', .06); tone(360, .04, .16, 'triangle', .1); }, off: () => tone(260, 0, .1, 'triangle', .08, 130), bad: () => tone(210, 0, .25, 'sawtooth', .05, 110), zap: () => { for (let i = 0; i < 6; i++) tone(900 - i * 90 + R(300), i * .03, .05, 'square', .06); }, win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .35, 'triangle', .1)) };
  addEventListener('pointerdown', () => { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } if (ac && ac.state === 'suspended') ac.resume(); }, { passive: true });

  /* ---------- screens ---------- */
  let B = null, G = null, bstate = null, last = 0;
  const clear = () => { if (B) { B.destroy(); B = null; } G = null; bstate = null; };
  function loop(t) { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (B) B.frame(dt); requestAnimationFrame(loop); }
  const go = h => { if (location.hash === h) route(); else location.hash = h; };
  function route() {
    clear(); scrollTo(0, 0); app.className = '';
    const [, a, b] = location.hash.split('/');
    if (a === 'room' && ROOMS.some(r => r.id === b)) return room(b);
    if (a === 'play' && L.some(l => l.id === b)) { app.className = 'wide'; return play(L.find(l => l.id === b)); }
    if (a === 'bench') { app.className = 'wide'; return bench(); }
    if (a === 'guide') return guide();
    if (a === 'practice') return practice(b);
    home();
  }

  function home() {
    const prog = {}, info = {}, nx = nextUp(); let tot = 0, st = 0;
    ROOMS.forEach(r => { const q = inRoom(r.id), n = q.filter(solved).length; prog[r.id] = n / q.length; info[r.id] = { name: r.name, n, of: q.length, next: nx && nx.room === r.id }; tot += n; });
    L.forEach(l => st += save.stars[l.id] || 0);
    const old = Object.assign({}, prog, save.seen), fin = solved(L[L.length - 1]);
    app.innerHTML = `<main class="home"><div class="top"><div><h1>Lights On</h1><p>${tot === 0 ? 'The power is out. Solve circuit puzzles to light the house, room by room.' : tot === L.length ? 'Every room is lit. Go back for more stars, or keep practicing.' : `${tot} of ${L.length} puzzles solved, ${st} stars.`}</p></div>${icon(save.mute ? 'off' : 'on', 'mute', 'Sound')}</div>
      ${HOUSE(old, info, fin)}
      ${nx ? `<button class="big" data-go="#/play/${nx.id}">${tot ? 'Next' : 'Start'}: ${nx.title}</button>` : `<button class="big" data-go="#/practice">Practice</button>`}
      <div class="trio"><button data-go="#/bench">Open bench<small>Build anything</small></button><button data-go="#/practice">Practice<small>Endless sums</small></button><button data-go="#/guide">Parts guide<small>And formulas</small></button></div>
      <p class="note">Tap any room to choose a puzzle. The garage and hallway cover the basics, the study and kitchen are intermediate, and the attic and service panel are advanced.</p>
      <p class="note" style="margin-top:10px">This teaches ideas, not permission. For real wiring, turn off the breaker, test before touching, follow your local code, and call an electrician when unsure.</p></main>`;
    save.seen = prog; store();
    requestAnimationFrame(() => requestAnimationFrame(() => ROOMS.forEach(r => { const e = $(`[data-room="${r.id}"]`), p = prog[r.id]; if (!e) return; $('.rl', e).style.opacity = p ? .35 + p * .65 : 0; $('.dk', e).style.opacity = (1 - p) * (p ? .62 : .8); })));
  }

  function room(id) {
    const r = ROOMS.find(q => q.id === id), q = inRoom(id);
    const kind = { build: 'Build', calc: 'Work it out', predict: 'Predict', fault: 'Find the fault', order: 'Put in order', bands: 'Paint the value', panel: 'Plan the load', logic: 'Logic' };
    app.innerHTML = `<div class="bar">${icon('back', 'home', 'Back to the house')}<div><h2>${r.name}</h2><p>${r.tier}: ${r.topic.toLowerCase().replace('leds', 'LEDs').replace('gfcis', 'GFCIs').replace('240 v', '240 V')}</p></div></div><main class="sheet"><ol class="list">${q.map(l => `<li><button class="${solved(l) ? 'done' : ''}" data-go="#/play/${l.id}"><span class="no">${l.n}</span><span><b>${l.title}</b><small>${kind[l.kind]}${l.trick ? ', trick question' : ''}</small></span>${starsOf(save.stars[l.id] || 0)}</button></li>`).join('')}</ol></main>`;
  }

  function guide() {
    app.innerHTML = `<div class="bar">${icon('back', 'home', 'Back to the house')}<div><h2>Parts guide</h2></div></div><main class="sheet"><h2>Formulas</h2><dl class="forms">${FORM.map(f => `<dt>${f[0]}</dt><dd>${f[1]}</dd>`).join('')}</dl><h2>Parts</h2>${GUIDE.map(x => `<section class="guide"><svg viewBox="-50 -37 100 74">${ART.defs}${x[0].t === 'npn' ? `<g transform="scale(.95)">${ART.draw(x[0]).replace(/M-100 0h80M0-100v80M0 100v-80/g, 'M-50 0h30M0-40v20M0 40v-20')}</g>` : `<path d="M-50 0h100" stroke="#f0a14e" stroke-width="6"/>${ART.draw(x[0])}`}</svg><div><h2>${x[1]}</h2><p>${x[2]}</p><p>${x[3]}</p></div></section>`).join('')}</main>`;
  }

  /* ---------- practice ---------- */
  let streak = 0;
  function practice(tier) {
    const T = { basics: 'Basics', intermediate: 'Intermediate', advanced: 'Advanced', mix: 'Mixed' };
    if (!T[tier]) {
      app.innerHTML = `<div class="bar">${icon('back', 'home', 'Back to the house')}<div><h2>Practice</h2></div></div><main class="sheet"><p>Random sums with new numbers each time. One wrong answer ends your streak.</p><p style="margin:8px 0 16px"><b>Best streak: ${save.best}</b></p><div class="opts">${Object.keys(T).map(k => `<button data-go="#/practice/${k}">${T[k]}</button>`).join('')}</div></main>`; streak = 0; return;
    }
    app.className = 'wide';
    const pool = L.filter(l => l.vars && (tier === 'mix' || ROOMS.find(r => r.id === l.room).tier === T[tier]));
    let l; do l = pool[R(pool.length)]; while (pool.length > 1 && l.id === practice.prev); practice.prev = l.id;
    play(l, { drill: 1 });
  }

  /* ---------- play ---------- */
  function play(l, o) {
    clear(); o = o || {};
    const r = ROOMS.find(q => q.id === l.room), vi = (o.drill || solved(l)) && l.vars ? R(l.vars.length) : 0, v = l.vars && l.vars[vi];
    G = { l, drill: o.drill, miss: 0, hints: 0, v, expr: '', out: [], step: o.drill ? 'do' : 'learn', msg: null, tray: 0 };
    if (l.kind === 'calc') G.m = l.make(v);
    const parts = (G.m && G.m.parts) || (l.parts && l.parts(R));
    app.innerHTML = `<div class="play ${l.surf === 'esd' ? 'esdp' : l.surf === 'wall' ? 'wallp' : ''}"><div class="bar">${icon('back', o.drill ? 'drillout' : 'toroom', 'Back')}<div><h2>${l.title}</h2><p>${o.drill ? `Streak ${streak}` : `${r.name}, ${l.n} of ${inRoom(r.id).length}`}</p></div>${icon('hint', 'hint', 'Hint')}${icon(save.mute ? 'off' : 'on', 'mute', 'Sound')}</div><div class="stage ${l.surf || 'sc'}"></div><div class="pan"></div></div>`;
    const st = $('.stage');
    if (parts) {
      B = new Board(st, l, parts, {
        slot: s => tapSlot(s), part: p => tapPart(p), node: n => tapNode(n), event: e => e.kind === 'burn' || e.kind === 'short' ? snd.zap() : snd.off(), settled: ev => settled(ev)
      });
      if (l.pre || l.kind === 'fault') B.setPower(true);
      if (l.kind === 'fault') { B.pr = null; B.pk = null; B.act = 'pr'; G.mode = 'probe'; B.reveal = true; }
    }
    if (l.kind === 'bands') G.b = { bands: [null, null, null], sel: 0 };
    if (l.kind === 'logic') G.lg = { gates: ['?', '?'], inp: [0, 0, 0], sel: 0 };
    if (l.kind === 'panel') G.pl = l.items.map(() => -1);
    if (l.kind === 'order') { G.ord = []; G.mix = l.steps.map((_, i) => i); do G.mix.sort(() => Math.random() - .5); while (G.mix[0] === 0); }
    scene(); pan();
  }
  function scene() {
    const l = G.l, st = $('.stage'); if (B) return;
    if (l.kind === 'bands') st.innerHTML = ART.scenes.bigResistor(G.b);
    else if (l.kind === 'logic') st.innerHTML = logicPic();
    else if (l.kind === 'panel') st.innerHTML = panelPic();
    else if (l.kind === 'order') st.innerHTML = orderPic();
    else st.innerHTML = ART.scenes[l.scene](Object.assign({ done: G.step === 'done' }, l.sceneArgs, G.m && G.m.sceneArgs));
  }
  const say = () => G.msg ? `<p class="say ${G.msg[0]}" role="status">${G.msg[1]}</p>` : '';
  const showBtn = () => G.step === 'do' && G.miss + G.hints >= 3 && canShow(G.l) ? `<button class="mini" data-act="show">Show me the answer</button>` : '';
  const canShow = l => l.kind === 'calc' || l.kind === 'bands' || l.kind === 'logic' || l.sol;

  function pan() {
    const l = G.l, p = $('.pan'); let h = ''; $('.play').classList.toggle('sum', l.kind === 'calc' && G.step === 'do');
    if (G.step === 'learn') {
      h = `${l.trick ? '<span class="tag">Trick question</span>' : ''}<p>${l.learn}</p>${l.f ? `<p class="f">${l.f}</p>` : ''}<button class="big push" data-act="begin">${l.kind === 'calc' ? 'Show me the problem' : l.kind === 'predict' ? 'Make my prediction' : 'Start'}</button>`;
    } else if (G.step === 'done') h = result();
    else {
      const q = l.kind === 'calc' ? G.m.q : l.kind === 'bands' ? l.q(G.v) : l.q;
      h = `<p class="q">${q}</p>${say()}${G.drill && l.f ? '' : ''}`;
      if (l.kind === 'build') h += tray() + `<button class="big push ${B.power ? 'off' : ''}" data-act="power">${B.power ? 'Turn off and change it' : 'Turn on the power'}</button>`;
      if (l.kind === 'calc') h += pad();
      if (l.kind === 'predict') h += `<div class="opts">${l.opts.map((x, i) => `<button data-opt="${i}" class="${G.out.includes(i) ? 'no' : ''}" ${G.out.includes(i) ? 'disabled' : ''}>${x.t}</button>`).join('')}</div>`;
      if (l.kind === 'fault') h += dmm();
      if (l.kind === 'order') h += `<div class="opts ord">${G.mix.map(i => `<button data-step="${i}" ${G.ord.includes(i) ? 'class="yes" disabled' : ''}><i>${G.ord.includes(i) ? G.ord.indexOf(i) + 1 : ''}</i><span>${l.steps[i]}</span></button>`).join('')}</div>`;
      if (l.kind === 'bands') h += `<div class="pal">${ART.BAND.map((c, i) => `<button data-col="${i}" style="background:${c};color:${[3, 4, 9, 8].includes(i) ? '#13232f' : '#fff'}">${ART.BNAME[i]}</button>`).join('')}</div><button class="big push" data-act="bands" ${G.b.bands.includes(null) ? 'disabled' : ''}>Check the value</button>`;
      if (l.kind === 'logic') h += `<p>Gate ${G.lg.sel + 1}:</p><div class="pal">${['AND', 'OR', 'XOR', 'NAND', 'NOR'].map(k => `<button data-gate="${k}" style="align-items:center;padding:0;background:${G.lg.gates[G.lg.sel] === k ? '#ffc24b' : '#fff'}">${k}</button>`).join('')}</div>${G.tt || ''}<button class="big push" data-act="logic" ${G.lg.gates.includes('?') ? 'disabled' : ''}>Test all 8 combinations</button>`;
      if (l.kind === 'panel') h += `<div>${l.items.map((x, i) => `<div class="rowp"><svg viewBox="-28 -25 56 50">${ART.icons[x[0]]}</svg><span><b>${x[1]}</b><small>${x[2].toLocaleString()} W</small></span><span class="seg">${[0, 1].map(k => `<button data-bin="${i},${k}" class="${G.pl[i] === k ? 'on' : ''}" aria-label="${x[1]} on ${l.bins[k]}">${l.mode === 'limit' ? 'AB'[k] : 'Leg ' + (k + 1)}</button>`).join('')}</span></div>`).join('')}</div><button class="big push" data-act="panel" ${G.pl.includes(-1) ? 'disabled' : ''}>Turn on the panel</button>`;
      h += showBtn();
    }
    const top = p.scrollTop; p.innerHTML = h; p.scrollTop = G.keep ? top : 0; G.keep = 0;
  }
  const pad = () => `<div class="lcd"><output id="ex"></output><span>${G.m.unit}</span></div><div class="keys">${['7', '8', '9', '÷', '⌫', '4', '5', '6', '×', '(', '1', '2', '3', '−', ')', '0', '.', 'π', '+', '√'].map(k => `<button data-key="${k}" class="${/[\d.]/.test(k) ? '' : 'op'}" aria-label="${{ '⌫': 'Delete', '÷': 'Divide', '×': 'Times', '−': 'Minus', '√': 'Square root' }[k] || k}">${k}</button>`).join('')}</div><button class="big" data-act="check">Check my answer</button>`;
  function lcd() { const e = $('#ex'); if (!e) return; const x = G.expr, v = EE.calc(x), op = /[+−×÷√π(]/.test(x.slice(1)) || /[√π]/.test(x); e.innerHTML = x ? x + (op && isFinite(v) ? ` <em>= ${g(v, 5)}</em>` : '') : '<em>Type a sum or an answer</em>'; e.scrollLeft = 9999; }
  const dmm = () => { const has = B.pr && B.pk, d = has ? (B.nodes[B.pr] || 0) - (B.nodes[B.pk] || 0) : 0, v = G.l.ac ? Math.abs(d) : d; return G.mode === 'probe' ? `<div class="dmm"><button class="r ${B.act === 'pr' ? 'on' : ''}" data-probe="pr">Red</button><button class="k ${B.act === 'pk' ? 'on' : ''}" data-probe="pk">Black</button><output>${has ? (Math.abs(v) < .02 ? '0 V' : fmt(v, 'V').replace('-', '−')) : '- - -'}</output></div><p>Tap the white test points on the board. ${G.l.ac ? 'The meter shows AC volts.' : ''}</p><button class="big push" data-act="accuse">Name the bad part</button>` : `<p class="say hint">Tap the part you think is bad.</p><button class="big alt push" data-act="probe">Keep measuring</button>`; };
  const mini = t => `<svg viewBox="-54 -32 108 64">${ART.defs.replace(/id="gWarm"/, 'id="x"')}<path d="M-54 0h108" stroke="${t.t === 'gnd' ? 'none' : t.c === 'r' ? '#d8402c' : '#f0a14e'}" stroke-width="6"/>${ART.draw(t)}</svg>`;
  function left(i) { const k = G.l.tray[i].k; return k == null ? Infinity : k - Object.values(B.placed).filter(p => p.ti === i).length; }
  function tray() {
    const s = B.sel && B.placed[B.sel];
    if (s) { const t = G.l.tray[s.ti]; return `<div class="sel"><span>${t.name}${B.power ? ': ' + reading(s) : ' selected'}</span>${t.polar ? '<button class="mini" data-act="flip">Flip</button>' : ''}<button class="mini" data-act="remove">Remove</button>${G.l.bench ? '<button class="mini" data-act="unsel">Done</button>' : ''}</div>`; }
    return `<div class="tray">${G.l.tray.map((t, i) => { const n = left(i); return `<button data-tray="${i}" class="${G.tray === i && n > 0 ? 'on' : ''}" ${n > 0 ? '' : 'disabled'}>${mini(t)}${t.name}${t.k > 1 && n > 0 ? ` ×${n}` : ''}</button>`; }).join('')}</div>`;
  }
  const reading = p => { const v = Math.abs(p.vd || 0), i = Math.abs(p.i || 0); return p.broken ? 'burned out' : p.t === 'volt' ? fmt(v, 'V') : p.t === 'wire' || p.t === 'ammeter' ? fmt(i, 'A') : `${v < .002 ? '0 V' : fmt(v, 'V')}, ${fmt(i, 'A')}${p.noW || EE.isSrc(p) ? '' : ', ' + fmt(p.p || 0, 'W')}`; };

  function result() {
    const l = G.l, w = G.m && G.m.work;
    const nx = L[L.indexOf(l) + 1];
    return `<div class="res hd" style="display:contents"><div class="hd res"><h2>${G.shown ? 'Here’s how' : G.miss ? 'Solved' : 'Right first time'}</h2>${G.drill ? '' : starsOf(G.got)}</div></div>${w ? `<p class="work">${w}</p>` : ''}${G.extra ? `<p class="work">${G.extra}</p>` : ''}<p>${l.why}</p>${l.after ? `<p><b>${l.after}</b></p>` : ''}<div class="push" style="display:grid;gap:8px">${G.drill ? `<button class="big go" data-act="drill">Next question</button>` : `<button class="big go" data-go="${nx && nx.room === l.room ? '#/play/' + nx.id : '#/'}">${nx && nx.room === l.room ? 'Next: ' + nx.title : 'Back to the house'}</button>`}${l.vars && !G.drill ? '<button class="big alt" data-act="again">Try it with new numbers</button>' : ''}</div>`;
  }
  function win(shown) {
    if (G.step === 'done') return;
    G.step = 'done'; G.shown = shown; G.got = shown ? 1 : Math.max(1, 3 - G.miss - (G.hints ? 1 : 0)); G.msg = null;
    if (G.drill) { if (!shown && !G.miss) { streak++; if (streak > save.best) save.best = streak; } } else save.stars[G.l.id] = Math.max(save.stars[G.l.id] || 0, G.got);
    store(); snd.win(); scene(); pan(); $('.pan').scrollTop = 0;
    if (G.drill) $('.bar p').textContent = `Streak ${streak}`;
  }
  const miss = m => { G.miss++; if (G.drill) { streak = 0; $('.bar p').textContent = 'Streak 0'; } G.msg = ['bad', m]; snd.bad(); pan(); lcd(); };

  /* ---------- board actions ---------- */
  function tapSlot(s) {
    const l = G.l; if (G.step === 'done' && !l.bench) return;
    if (G.step === 'learn') { G.step = 'do'; }
    if (B.power && !l.bench) B.setPower(false);
    if (!(left(G.tray) > 0)) G.tray = l.tray.findIndex((_, i) => left(i) > 0);
    if (G.tray < 0) { G.msg = ['hint', 'Everything is placed. Tap a part on the board to remove it.']; return pan(); }
    const t = l.tray[G.tray]; if (!t) return;
    const p = B.place(s, t, t.flipFirst); p.ti = G.tray; G.msg = null; B.sel = null; snd.tap();
    if (!(left(G.tray) > 0)) { const n = l.tray.findIndex((_, i) => left(i) > 0); if (n >= 0) G.tray = n; }
    if (l.bench) { keepBench(); B.resolve(); } else B.draw(); pan();
  }
  function tapPart(p) {
    const l = G.l;
    if (l.kind === 'fault' && G.step === 'do' && G.mode === 'name') return accuse(p);
    if ((p.t === 'switch' || p.t === 'spdt') && !p.lock && (B.power || !p.user) && G.step !== 'learn') {
      if (p.t === 'switch') p.on = !p.on; else p.pos = p.pos ? 0 : 1;
      snd.tap(); if (p.user && l.bench) B.sel = p.slot; B.resolve(); if (l.bench) pan(); return;
    }
    if (p.user && (G.step === 'do' || l.bench)) {
      if (B.power && !l.bench) { B.setPower(false); G.msg = null; }
      if (p.t === 'wire' && !l.bench) { delete B.placed[p.slot]; B.sel = null; G.tray = p.ti; } else B.sel = B.sel === p.slot ? null : p.slot;
      snd.tap(); B.draw(); return pan();
    }
    if (B.power && p.t !== 'wire' && G.step === 'done') { const e = $('.peek') || $('.pan').appendChild(Object.assign(document.createElement('p'), { className: 'say peek' })); $('.pan').prepend(e); e.innerHTML = `<b>${p.lab && /[A-Z]/.test(p.lab[0]) ? p.lab : ART.names[p.t]}:</b> ${reading(p)}`; }
  }
  function tapNode(n) { if (G.step !== 'do' || G.mode !== 'probe') return; B[B.act] = n; B.act = B.act === 'pr' ? 'pk' : 'pr'; if (B.pr && B.pk) B.act = B.last === 'pr' ? 'pr' : B.act; snd.tap(); B.draw(); G.keep = 1; pan(); }
  function accuse(p) {
    if (!G.l.suspects.includes(p.id)) return;
    const nm = p.lab && /^[A-Z]/.test(p.lab) && p.t !== 'mains' ? p.lab : 'The ' + (p.t === 'bulb' ? 'lamp' : ART.names[p.t].toLowerCase());
    if (p.bad) { G.extra = `${nm} was ${p.bad === 'open' ? 'open' : 'shorted'}. It’s replaced now, so everything works.`; p.bad = null; B.probing = false; B.resolve(); return win(); }
    G.mode = 'probe'; B.probing = true; B.draw();
    miss(`${nm} is fine. ${Math.abs(p.i) > 1e-4 ? 'Current flows through it normally.' : 'It has ' + (Math.abs(p.vd) < .02 ? '0 V' : fmt(Math.abs(p.vd), 'V')) + ' across it, which fits a good part here.'}`);
  }
  function settled(ev) {
    const l = G.l;
    if (l.bench) { if (ev.length) { const e = ev[ev.length - 1]; G.msg = ['bad', evMsg(e)]; pan(); } return; }
    if (l.kind !== 'build' || G.step !== 'do' || !B.power) return;
    const e = ev.find(q => q.kind !== 'trip');
    if (e && !(l.wantTrip)) return miss((l.onBurn && l.onBurn(Object.assign({}, e.part, { ib: e.ib, i: e.i }))) || evMsg(e));
    const r = l.goal(B); if (r === true) { setTimeout(() => G && G.l === l && B && win(), 700); } else miss(r);
  }
  const evMsg = e => e.kind === 'short' ? 'Short circuit. Current went straight from plus to minus with almost nothing to slow it down.' : e.kind === 'trip' ? `The ${e.part.t} opened at ${fmt(Math.abs(e.i), 'A')}. It’s rated for ${e.part.a} A.` : e.part.t === 'led' ? `The LED got ${fmt(Math.abs(e.i), 'A')} and burned out. It can take about 30 mA, so it needs more resistance.` : `The ${ART.names[e.part.t].toLowerCase()} got ${fmt(e.w, 'W')} and burned out.`;

  /* ---------- pictures for the other puzzles ---------- */
  const gate = { AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), '?': () => 0 };
  function logicPic() {
    const s = G.lg, l = G.l, m = gate[s.gates[0]](s.inp[0], s.inp[1]), o = gate[s.gates[1]](m, s.inp[2]), c = v => v ? '#ffd23f' : '#7fa6bf';
    const ys = [45, 115, 205], box = (i, x, y) => `<g class="tap" data-gs="${i}"><rect x="${x}" y="${y}" width="82" height="62" rx="9" fill="${s.gates[i] === '?' ? '#1c4f75' : '#1a1f24'}" stroke="${s.sel === i ? '#ffc24b' : '#eef3f2'}" stroke-width="3" ${s.gates[i] === '?' ? 'stroke-dasharray="7 6"' : ''}/><text x="${x + 41}" y="${y + 38}" font-size="20" font-weight="600" fill="#fff" text-anchor="middle">${s.gates[i] === '?' ? 'Gate ' + (i + 1) : s.gates[i]}</text></g>`;
    return `<svg viewBox="0 0 400 250" class="scene">${ART.defs}<rect width="400" height="250" fill="#235f8c"/><g stroke="#1c4f75">${ART.grid(400, 250, 25)}</g><g fill="none" stroke-width="5" stroke-linejoin="round"><path d="M95 45h25v25h25" stroke="${c(s.inp[0])}"/><path d="M95 115h25v-25h25" stroke="${c(s.inp[1])}"/><path d="M220 80h15v50h10" stroke="${c(m)}"/><path d="M95 205h140v-43h10" stroke="${c(s.inp[2])}"/><path d="M325 146h30" stroke="${c(o)}"/></g>${box(0, 142, 49)}${box(1, 244, 115)}${l.inputs.map((n, i) => `<g class="tap" data-in="${i}"><rect x="10" y="${ys[i] - 22}" width="88" height="44" rx="8" fill="${s.inp[i] ? '#ffc24b' : '#14304a'}" stroke="#eef3f2" stroke-width="2"/><text x="54" y="${ys[i] - 2}" font-size="15" font-weight="600" text-anchor="middle" fill="${s.inp[i] ? '#13232f' : '#fff'}">${n}</text><text x="54" y="${ys[i] + 15}" font-size="14" text-anchor="middle" fill="${s.inp[i] ? '#13232f' : '#cfe0e8'}">${[['Shut', 'Open'], ['Shut', 'Open'], ['Off', 'On']][i][s.inp[i]]}</text></g>`).join('')}<circle cx="366" cy="146" r="46" fill="url(#gWarm)" opacity="${o}"/><path d="M350 160v-14q0-16 16-16t16 16v14z" fill="${o ? '#ef3b24' : '#7a2a20'}"/><rect x="344" y="160" width="44" height="9" rx="2" fill="#13232f"/><text x="366" y="190" font-size="15" font-weight="600" text-anchor="middle" fill="#fff">${o ? 'Siren on' : 'Quiet'}</text></svg>`;
  }
  function panelPic() {
    const l = G.l, on = G.pon, a = [0, 1].map(k => l.items.reduce((s, x, i) => s + (G.pl[i] === k ? x[2] / 120 : 0), 0)), lim = l.limit || 24;
    const n = Math.abs(a[0] - a[1]);
    return `<svg viewBox="0 0 400 190" class="scene"><rect width="400" height="190" fill="#c09058"/>${ART.studs(190)}<rect x="18" y="10" width="364" height="170" rx="9" fill="#8f9ea6"/><rect x="28" y="20" width="344" height="150" rx="5" fill="#33454f"/>${[0, 1].map(k => { const y = 30 + k * 48, t = on && l.limit && a[k] > l.limit + 1e-9, its = l.items.filter((_, i) => G.pl[i] === k); return `<text x="40" y="${y + 17}" font-size="16" font-weight="600" fill="#fff">${l.bins[k]}</text><text x="40" y="${y + 35}" font-size="15" fill="${t ? '#ffb3a3' : '#cfe0e8'}">${on ? (t ? 'Tripped' : fmt(a[k], 'A')) : its.length + (its.length === 1 ? ' load' : ' loads')}</text>${its.map((x, j) => `<g transform="translate(${146 + j * 42} ${y + 19}) scale(.85)"><rect x="-22" y="-22" width="44" height="44" rx="7" fill="${on && !t ? '#ffc24b' : '#4c626e'}"/>${ART.icons[x[0]]}</g>`).join('')}`; }).join('')}<rect x="40" y="134" width="320" height="26" rx="5" fill="#1b272e"/>${l.limit ? (on ? [0, 1].map(k => `<rect x="${40 + k * 162}" y="134" width="${Math.min(1.100, a[k] / lim) * 140}" height="26" rx="5" fill="${a[k] > lim + 1e-9 ? '#ef5a3c' : '#3fb86a'}"/><text x="${48 + k * 162}" y="152" font-size="15" font-weight="600" fill="#fff">${'AB'[k]}: ${g(a[k])} of ${lim} A</text>`).join('') : '<text x="200" y="152" font-size="15" text-anchor="middle" fill="#cfe0e8">Amps appear when you turn it on</text>') : `<rect x="40" y="134" width="${on ? Math.min(1, n / 20) * 320 : 0}" height="26" rx="5" fill="#ef9a1a"/><text x="200" y="152" font-size="15" font-weight="600" text-anchor="middle" fill="#fff">${on ? 'Neutral: ' + (n < .01 ? '0 A' : g(n) + ' A') : 'Neutral current appears when you turn it on'}</text>`}</svg>`;
  }
  function orderPic() {
    const n = G.ord.length, d = G.step === 'done';
    return `<svg viewBox="0 0 400 200" class="scene">${ART.defs}<rect width="400" height="200" fill="#c09058"/>${ART.studs(200)}<rect x="148" y="18" width="104" height="164" rx="10" fill="#37474f"/><rect x="157" y="27" width="86" height="146" rx="6" fill="#1f2c34"/><path d="M128 0v60h40M272 0v60h-40" fill="none" stroke="#0b0b0b" stroke-width="10"/><path d="M128 200v-60h40" fill="none" stroke="#41b866" stroke-width="8"/><rect x="176" y="52" width="48" height="96" rx="6" fill="#eef3f2"/><rect x="188" y="76" width="24" height="48" rx="4" fill="#cbd6d8"/><rect x="191" y="${n ? 100 : 79}" width="18" height="21" rx="3" fill="#8f9ea6"/><circle cx="168" cy="60" r="6" fill="#c9a227"/><circle cx="232" cy="60" r="6" fill="#c9a227"/><circle cx="168" cy="140" r="6" fill="#2f8f4e"/><g transform="translate(${n === 2 || n === 3 ? 262 : 330} ${n === 2 || n === 3 ? 84 : 110}) rotate(${n === 2 || n === 3 ? -70 : -20})"><rect x="-13" y="-4" width="26" height="72" rx="9" fill="#ef9a1a"/><path d="M-6-4l6-26 6 26z" fill="#eef3f2"/><circle cy="14" r="7" fill="${n === 2 || n === 4 ? '#ff3b24' : '#6b3a10'}"/></g><text x="68" y="106" font-size="17" font-weight="600" text-anchor="middle" fill="#2a1408">${n === 0 ? 'Live' : d ? 'Safe' : 'Breaker off'}</text></svg>`;
  }

  /* ---------- actions ---------- */
  const acts = {
    home: () => go('#/'), toroom: () => go('#/room/' + G.l.room), drillout: () => go('#/practice'), drill: () => route(), again: () => play(G.l),
    mute: () => { save.mute = !save.mute; store(); document.querySelectorAll('[data-act="mute"] svg').forEach(e => e.innerHTML = IC[save.mute ? 'off' : 'on']); },
    begin: () => { G.step = 'do'; snd.tap(); if (G.l.kind === 'fault') { B.probing = true; B.draw(); } pan(); lcd(); },
    hint: () => {
      if (G.l.bench) return; if (G.step === 'done') return; if (G.step === 'learn') return acts.begin();
      const H = G.l.hints || ['Trace the path with your finger: out of one side of the supply and back to the other.']; const h = H[Math.min(G.hints, H.length - 1)];
      G.msg = ['hint', typeof h === 'function' ? h(G.v) : h]; if (G.hints < H.length) G.hints++; pan(); lcd(); $('.pan').scrollTop = 0;
    },
    power: () => { B.sel = null; if (B.power) { B.setPower(false); snd.off(); G.msg = null; } else { G.msg = null; snd.on(); B.setPower(true); } pan(); },
    flip: () => { B.flip(B.sel); snd.tap(); if (G.l.bench) { keepBench(); B.resolve(); } else B.draw(); pan(); },
    remove: () => { const p = B.placed[B.sel]; G.tray = p.ti; delete B.placed[B.sel]; B.sel = null; snd.tap(); if (G.l.bench) { keepBench(); B.resolve(); } else B.draw(); pan(); },
    unsel: () => { B.sel = null; B.draw(); pan(); },
    check: () => {
      const v = EE.calc(G.expr), m = G.m; if (!isFinite(v)) { G.msg = ['hint', G.expr ? 'That sum isn’t finished. Check the brackets and signs.' : 'Type your answer first. You can type a whole sum, like 9 ÷ 45.']; pan(); return lcd(); }
      const near = (a, b, t) => Math.abs(a - b) <= Math.abs(b) * (t || m.tol || .015) + 1e-9;
      if (near(v, m.ans)) return solvedCalc();
      const t = m.traps.find(q => !near(q[0], m.ans, .02) && near(v, q[0], .01));
      miss(t ? t[1] : v > m.ans * 5 ? 'Much too high. Check your units and the formula.' : v < m.ans / 5 ? 'Much too low. Check your units and the formula.' : v > m.ans ? 'Too high. Check the formula and try again.' : 'Too low. Check the formula and try again.');
    },
    show: () => {
      const l = G.l;
      if (l.kind === 'calc') return solvedCalc(true);
      if (l.kind === 'bands') { G.b.bands = ART.bandsOf(G.v); return win(true); }
      if (l.kind === 'logic') { G.lg.gates = l.sol.slice(); return win(true); }
      if (l.kind === 'panel') { G.pl = l.sol.slice(); G.pon = 1; return win(true); }
      B.setPower(false); B.placed = {}; for (const s in l.sol) { const [t, r] = l.sol[s].split(':'), i = l.tray.findIndex(q => q.t === t && (!r || q.r === +r)); B.place(s, l.tray[i]).ti = i; }
      B.setPower(true); win(true);
    },
    bands: () => { const b = G.b.bands, v = (b[0] * 10 + b[1]) * Math.pow(10, b[2]); if (b[0] && Math.abs(v - G.v) < G.v * .001) { G.extra = `${b.map(i => ART.BNAME[i]).join(', ')} = ${b[0]}${b[1]}${b[2] ? ' and ' + b[2] + (b[2] > 1 ? ' zeros' : ' zero') : ''} = ${fmt(G.v, 'Ω')}`; return win(); } miss(`Those stripes make ${v ? fmt(v, 'Ω') : '0 Ω'}. You want ${fmt(G.v, 'Ω')}.`); },
    accuse: () => { G.mode = 'name'; B.probing = false; B.draw(); pan(); }, probe: () => { G.mode = 'probe'; B.probing = true; B.draw(); pan(); },
    logic: () => {
      const s = G.lg, l = G.l; let bad = 0, rows = ''; for (let k = 0; k < 8; k++) { const i = [k >> 2 & 1, k >> 1 & 1, k & 1], o = gate[s.gates[1]](gate[s.gates[0]](i[0], i[1]), i[2]), w = l.want(...i); if (o !== w) { bad++; rows += `<tr class="x"><td>${i[0] ? 'Open' : 'Shut'}</td><td>${i[1] ? 'Open' : 'Shut'}</td><td>${i[2] ? 'On' : 'Off'}</td><td>${o ? 'Siren' : 'Quiet'}</td><td>${w ? 'Siren' : 'Quiet'}</td></tr>`; } }
      if (!bad) { G.extra = '(door OR window) AND armed: all 8 combinations correct.'; return win(); }
      G.tt = `<table class="tt"><tr><th>Door</th><th>Window</th><th>Armed</th><th>Got</th><th>Want</th></tr>${rows}</table>`; miss(`${8 - bad} of 8 correct. Here ${bad === 1 ? 'is the one' : 'are the ones'} that failed.`);
    },
    panel: () => {
      const l = G.l, a = [0, 1].map(k => l.items.reduce((s, x, i) => s + (G.pl[i] === k ? x[2] / 120 : 0), 0)); G.pon = 1; snd.on(); scene();
      if (l.limit) { const t = [0, 1].filter(k => a[k] > l.limit + 1e-9); if (!t.length) return win(); return miss(`${l.bins[t[0]]} tripped. It had ${g(a[t[0]] * 120)} W, and it can take 2,400 W.`); }
      const n = Math.abs(a[0] - a[1]); if (n < .01) return win(); miss(`Leg 1 draws ${g(a[0])} A and leg 2 draws ${g(a[1])} A, so ${g(n)} A goes back on the neutral.`);
    },
    clearbench: () => { B.setPower(false); B.placed = {}; B.sel = null; keepBench(); B.draw(); G.msg = null; pan(); },
    example: () => { loadBench(DEMO); keepBench(); B.setPower(true); G.msg = ['hint', 'Tap the switch to light the LED. Then open it and watch the capacitor keep it glowing.']; pan(); }
  };
  function solvedCalc(s) { if (B) { B.reveal = true; B.parts.forEach(p => { if (p.lab === '?') p.lab = fmt(p.r, 'Ω'); }); B.setPower(true); snd.on(); } win(s); }

  /* ---------- open bench ---------- */
  const DEMO = [['h00', 4], ['h10', 3], ['v20', 5], ['v21', 7], ['h12', 0], ['h02', 0], ['v00', 1, 1], ['v01', 0], ['h20', 0], ['v30', 11], ['v31', 0], ['h22', 0]];
  function bench() {
    const slots = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { if (x < 3) slots.push({ id: `h${x}${y}`, a: `${x},${y}`, b: `${x + 1},${y}` }); if (y < 3) slots.push({ id: `v${x}${y}`, a: `${x},${y}`, b: `${x},${y + 1}` }); }
    const l = { id: 'bench', bench: 1, kind: 'build', surf: 'mat', size: [4, 4], slots, tray: BENCH };
    G = { l, step: 'do', tray: 1, msg: null };
    app.innerHTML = `<div class="play"><div class="bar">${icon('back', 'home', 'Back to the house')}<div><h2>Open bench</h2></div>${icon(save.mute ? 'off' : 'on', 'mute', 'Sound')}</div><div class="stage mat bench"></div><div class="pan"></div></div>`;
    B = new Board($('.stage'), l, [], { slot: tapSlot, part: tapPart, event: e => snd[e.kind === 'trip' ? 'off' : 'zap'](), settled });
    if (save.bench) loadBench(save.bench); B.draw(); benchPan();
  }
  function loadBench(a) { B.setPower(false); B.placed = {}; B.sel = null; a.forEach(([s, i, f]) => { if (BENCH[i]) B.place(s, BENCH[i], f).ti = i; }); }
  function keepBench() { save.bench = Object.values(B.placed).map(p => [p.slot, p.ti, p.n[0] === G.l.slots.find(s => s.id === p.slot).a ? 0 : 1]); store(); }
  function benchPan() {
    const p = $('.pan'), t = $('.tray'), x = t ? t.scrollLeft : 0, n = Object.keys(B.placed).length;
    p.innerHTML = `${n ? '' : '<p>Pick a part, then tap a slot on the mat. Tap a placed part to read it, flip it or remove it.</p>'}${say()}${tray()}<button class="big push ${B.power ? 'off' : ''}" data-act="power">${B.power ? 'Turn off the power' : 'Turn on the power'}</button><div class="two"><button class="mini" data-act="example">Load an example</button><button class="mini" data-act="clearbench">Clear the bench</button></div>`;
    if ($('.tray')) $('.tray').scrollLeft = x;
  }
  const pan0 = pan; pan = function () { if (!G) return; const t = $('.tray'), x = t ? t.scrollLeft : 0; if (G.l.bench) benchPan(); else { pan0(); if ($('.tray')) $('.tray').scrollLeft = x; } };

  document.addEventListener('click', e => {
    const q = s => e.target.closest(s); let t;
    if ((t = q('[data-go]'))) { snd.tap(); return go(t.dataset.go); }
    if ((t = q('[data-room]'))) { snd.tap(); return go('#/room/' + t.dataset.room); }
    if ((t = q('[data-act]'))) return t.disabled ? 0 : acts[t.dataset.act]();
    if (!G) return;
    if ((t = q('[data-key]'))) { key(t.dataset.key); return; }
    if ((t = q('[data-tray]'))) { G.tray = +t.dataset.tray; snd.tap(); return pan(); }
    if (G.step !== 'do') return;
    if ((t = q('[data-opt]'))) {
      const i = +t.dataset.opt, o = G.l.opts[i];
      if (!o.ok) { G.out.push(i); return miss(o.say); }
      if (B) { B.reveal = true; const l = G.l; if (!B.power) { snd.on(); B.setPower(true); } if (l.reveal) { if (l.live) B.solve(1e-3); l.reveal(B); clearTimeout(B.tm); if (!l.live) B.solve(0); B.draw(); B.settle(l.slowBurn || 500); } else B.draw(); }
      return win();
    }
    if ((t = q('[data-step]'))) { const i = +t.dataset.step; if (i === G.ord.length) { G.ord.push(i); G.msg = null; snd.tap(); scene(); if (G.ord.length === G.l.steps.length) { G.extra = G.l.steps.map((x, n) => `${n + 1}. ${x}`).join('<br>'); return win(); } G.keep = 1; return pan(); } return miss(G.l.say[G.ord.length === 1 ? (i === 2 ? 2 : 4) : G.ord.length === 0 ? 1 : i === 4 && G.ord.length === 3 ? 3 : 4]); }
    if ((t = q('[data-col]'))) { const b = G.b; b.bands[b.sel] = +t.dataset.col; b.sel = Math.min(2, b.sel + 1); snd.tap(); scene(); return pan(); }
    if ((t = q('[data-band]'))) { G.b.sel = +t.dataset.band; return scene(); }
    if ((t = q('[data-gs]'))) { G.lg.sel = +t.dataset.gs; scene(); return pan(); }
    if ((t = q('[data-in]'))) { const i = +t.dataset.in; G.lg.inp[i] ^= 1; snd.tap(); return scene(); }
    if ((t = q('[data-gate]'))) { const s = G.lg; s.gates[s.sel] = t.dataset.gate; if (s.sel === 0 && s.gates[1] === '?') s.sel = 1; G.tt = ''; G.msg = null; snd.tap(); scene(); return pan(); }
    if ((t = q('[data-bin]'))) { const [i, k] = t.dataset.bin.split(',').map(Number); G.pl[i] = k; G.pon = 0; G.msg = null; snd.tap(); scene(); G.keep = 1; return pan(); }
    if ((t = q('[data-probe]'))) { B.act = t.dataset.probe; G.keep = 1; return pan(); }
  });
  function key(k) { if (!G || G.l.kind !== 'calc' || G.step !== 'do') return; if (k === '⌫') G.expr = G.expr.slice(0, -1); else if (G.expr.length < 60) G.expr += k; snd.tap(); lcd(); }
  addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-room]')) { e.preventDefault(); return go('#/room/' + e.target.dataset.room); }
    const m = { '*': '×', '/': '÷', '-': '−', Backspace: '⌫' }[e.key] || e.key;
    if (G && G.l.kind === 'calc' && G.step === 'do' && !e.metaKey && !e.ctrlKey) { if (/^[\d.+−×÷()⌫]$/.test(m)) { e.preventDefault(); key(m); } else if (e.key === 'Enter' && e.target === document.body) acts.check(); }
  });
  addEventListener('hashchange', route);
  window._t = { get G() { return G; }, get B() { return B; }, save, acts };
  route(); requestAnimationFrame(loop);
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
