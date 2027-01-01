// Draws a board, runs the solver on it and animates the current.
(function () {
  const COL = { o: ['#0b1a24', '#f0a14e'], k: ['#8c8f92', '#1b1d1f'], w: ['#56646b', '#ffffff'], r: ['#4f120b', '#d8402c'], g: ['#0e3d22', '#41b866'] };
  const polarish = t => t === 'led' || t === 'diode' || t === 'battery';
  class Board {
    constructor(el, lev, parts, on) {
      this.el = el; this.lev = lev; this.on = on || {}; this.base = parts; this.placed = {}; this.power = false; this.ev = []; this.t = 0; this.scale = 1; this.nodes = {}; this.reveal = !1;
      [this.sw, this.sh] = lev.size; this.fx = []; this.vis = {};
      el.onclick = e => this.click(e);
      this.draw();
    }
    get parts() { return this.base.concat(Object.values(this.placed)); }
    get(id) { return this.parts.find(p => p.id === id); }
    slot(id) { return this.placed[id] || null; }
    xy(k) { const [x, y] = k.split(',').map(Number); return [50 + x * 100, 44 + y * 100]; }
    place(sid, item, flip) { const s = this.lev.slots.find(q => q.id === sid); const p = Object.assign({}, item, { user: 1, slot: sid, n: flip ? [s.b, s.a] : [s.a, s.b] }); this.placed[sid] = p; return p; }
    flip(sid) { this.placed[sid].n.reverse(); }
    run(mut, o) {
      const c = this.parts.map(p => Object.assign({}, p, { broken: false, q: 0, _s: 0 })), q = id => id[0] === '#' ? c.find(p => p.slot === id.slice(1)) : c.find(p => p.id === id);
      if (mut) mut(q);
      const r = EE.solve(c, o); return { v: r.v, get: q };
    }
    solve(dt) { const r = EE.solve(this.parts, { scale: this.scale, dt }); this.nodes = r.v; }
    setPower(on) {
      clearTimeout(this.tm); this.power = on; this.ev = []; this.t = 0; this.scale = 1;
      this.parts.forEach(p => { p.broken = false; p.ph = 0; p.ph2 = 0; p.q = 0; p.i = 0; p.p = 0; p._s = 0; }); this.fx = [];
      if (on) { this.solve(this.hasCap() ? 1e-3 : 0); this.settle(450); } else this.nodes = {};
      this.draw();
    }
    hasCap() { return this.parts.some(p => p.t === 'cap'); }
    resolve() { if (this.power) { this.solve(this.hasCap() ? 1e-3 : 0); this.settle(300); } this.draw(); }
    // Let overloaded parts fail one at a time, then report.
    settle(ms) {
      clearTimeout(this.tm);
      this.tm = setTimeout(() => {
        if (!this.power) return;
        const s = EE.stressed(this.parts);
        if (!s) { this.on.settled && this.on.settled(this.ev); return; }
        const p = s.part; this.ev.push({ kind: s.kind, part: p, i: p.i, ib: p.ib, w: p.p }); p.broken = true;
        this.fx.push([p, s.kind]); this.on.event && this.on.event(s);
        this.solve(0); this.draw(); this.settle(350);
      }, ms);
    }
    mid(p) { if (p.x != null) return [50 + p.x * 100, 44 + p.y * 100]; const a = this.xy(p.n[0]), b = this.xy(p.n[1]); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
    draw() {
      const L = this.lev, w = this.sw * 100, h = (this.sh - 1) * 100 + 92 + (L.pad || 0), X = ART;
      let s = `<svg viewBox="0 0 ${w} ${h}" role="img">${X.defs}`;
      if (L.surf === 'wall') s += `<rect width="${w}" height="${h}" fill="#c09058"/>` + X.studs(h, w);
      else { const d = L.surf === 'esd' ? '#1c4f75' : '#14483f'; s += `<rect width="${w}" height="${h}" fill="${L.surf === 'esd' ? '#235f8c' : '#1a5a4e'}"/><g stroke="${d}" stroke-width="1">${X.grid(w, h, 25)}</g>`; }
      let wires = '', flow = '', body = '', labs = '', hit = ''; const ends = {};
      this.parts.forEach((p, k) => {
        p.k = k;
        if (p.x == null) {
          const a = this.xy(p.n[0]), b = this.xy(p.n[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          const sc = p.slot && (L.slots.find(q => q.id === p.slot) || {}).c, pc = sc || (typeof p.c === 'string' ? p.c : ''); let ca = p.ca || pc || (L.surf === 'wall' ? 'k' : 'o'), cb = p.cb || pc || ca;
          if (p.t === 'mains') { ca = p.ref ? 'r' : 'w'; cb = p.ref ? 'w' : 'k'; }
          const ln = (u, v, c) => { wires += `<path d="M${u[0]} ${u[1]}L${v[0]} ${v[1]}" stroke="${COL[c][0]}" stroke-width="11" stroke-linecap="round"/>`; ends[c] = (ends[c] || '') + `M${u[0]} ${u[1]}L${v[0]} ${v[1]}`; };
          if (p.t === 'gnd' || p.t === 'fault') { /* drawn in full by its picture */ } else { ln(a, m, ca); ln(m, b, cb); }
          flow += `<path class="flow" data-k="${k}" d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}"/>`;
          const ang = Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI);
          const mirror = p.t === 'load' || p.t === 'volt' || p.t === 'ammeter' ? 0 : ang;
          body += `<g class="pt" data-k="${k}" transform="translate(${m[0]} ${m[1]})"><g class="em"></g><g transform="rotate(${mirror})">${X.draw(p)}</g></g>`;
          labs += this.label(p, m, Math.abs(ang) === 90);
        } else {
          const [x, y] = this.mid(p);
          if (p.t === 'spdt') { const q = p.mirror ? -1 : 1, t = p.pos ? 20 : -20; flow += `<path class="flow" data-k="${k}" d="M${x - 50 * q} ${y}L${x - 20 * q} ${y}L${x} ${y + t}L${x} ${y + t * 5}"/>`; }
          else flow += `<path class="flow" data-k="${k}" d="M${x} ${y - 100}V${y + 100}"/><path class="flow" data-k="${k}" data-b="1" d="M${x - 100} ${y}H${x - 20}"/>`;
          if (p.t === 'spdt') { const c = this.xy(p.n[0]); ends.k = (ends.k || '') + `M${c[0]} ${c[1]}L${x} ${y}M${x} ${y - 100}V${y + 100}`; wires += `<path d="M${c[0]} ${c[1]}L${x} ${y}M${x} ${y - 100}V${y + 100}" stroke="${COL.k[0]}" stroke-width="11"/>`; }
          body += `<g class="pt" data-k="${k}" transform="translate(${x} ${y})"><g class="em"></g>${X.draw(p).replace(/<g stroke="#e07b39".*?<\/g>/, '')}</g>`;
          if (p.t === 'npn') labs += `<text class="lb" x="${x - 62}" y="${y - 10}" text-anchor="middle">Base</text>`;
        }
      });
      for (const c of ['g', 'w', 'r', 'k', 'o']) if (ends[c]) wires += `<path d="${ends[c]}" stroke="${COL[c][1]}" stroke-width="7" stroke-linecap="round" fill="none"/>`;
      (L.slots || []).forEach(q => {
        if (this.placed[q.id]) return;
        const a = this.xy(q.a), b = this.xy(q.b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ln = Math.hypot(b[0] - a[0], b[1] - a[1]), r = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, wd = L.bench ? 30 : 38;
        hit += `<g class="slot hot" data-slot="${q.id}" transform="translate(${m[0]} ${m[1]}) rotate(${r})"><rect x="${-ln / 2 + 14}" y="${-wd / 2}" width="${ln - 28}" height="${wd}" rx="9"/></g>`;
      });
      if (L.slotLabel) { const q = L.slots[0], a = this.xy(q.a); labs += `<text class="lb" x="${a[0] + 46}" y="${a[1] - 12}" text-anchor="end">${L.slotLabel}</text>`; }
      this.parts.forEach((p, k) => {
        if (p.t === 'wire' && !p.user) return;
        const [x, y] = this.mid(p);
        hit += `<rect class="tap" data-part="${k}" x="${x - 34}" y="${y - 34}" width="68" height="68" fill="transparent"/>`;
      });
      if (this.sel) { const p = this.placed[this.sel]; if (p) { const [x, y] = this.mid(p); hit = `<rect x="${x - 42}" y="${y - 42}" width="84" height="84" rx="12" fill="none" stroke="#ffc24b" stroke-width="3"/>` + hit; } }
      let fx = '';
      this.fx.forEach(([p, kind]) => { const [x, y] = this.mid(p); fx += `<g transform="translate(${x} ${y})" pointer-events="none"><path class="boom" d="M0-46l10 26 28-12-16 24 26 14-30 2 4 32-20-24-22 20 6-30-32-6 28-12-12-26 24 14z" fill="#ffc24b" stroke="#ef5a3c" stroke-width="4"/>${kind === 'burn' ? '<circle class="smoke" cy="-16" r="10" fill="#dfe6e8"/><circle class="smoke" style="animation-delay:.6s" cx="6" cy="-14" r="7" fill="#dfe6e8"/>' : ''}</g>`; });
      if (this.probing) hit += this.probes();
      s += `<g fill="none">${wires}</g><g fill="none">${flow}</g>${body}${labs}${fx}${hit}</svg>`;
      this.el.innerHTML = s;
      this.refs = this.parts.map((p, k) => { const g = this.el.querySelector(`.pt[data-k="${k}"]`); return { f: [...this.el.querySelectorAll(`.flow[data-k="${k}"]`)], lit: g.querySelector('.lit'), halo: g.querySelector('.halo'), fil: g.querySelector('.fil'), hot: [...g.querySelectorAll('.hot')], hotf: g.querySelector('.hotf'), spin: g.querySelector('.spin'), charge: g.querySelector('.charge'), rd: this.el.querySelector(`[data-rd="${k}"]`) }; });
      this.refs.forEach(r => r.f.forEach(f => { f.style.cssText = 'stroke:#ffd93b;stroke-width:7.500;stroke-linecap:round;stroke-dasharray:0 25;filter:none;opacity:0'; }));
      this.paint(0);
    }
    label(p, m, vert) {
      const X = Number(p.n[0].split(',')[0]); let side = p.ls || (vert ? (X >= this.sw - 1 ? 'l' : 'r') : 'b'); if (!vert && !this.lev.pad && side === 'b' && m[1] > (this.sh - 1) * 100) side = 't';
      const show = p.show, t = show ? '' : p.lab; if (!show && !t) return '';
      const at = { l: [m[0] - 34, m[1] + 5, 'end'], r: [m[0] + 34, m[1] + 5, 'start'], t: [m[0], m[1] - 29, 'middle'], b: [m[0], m[1] + 42, 'middle'] }[side];
      if (!show) return `<text class="lb" x="${at[0]}" y="${at[1]}" text-anchor="${at[2]}">${t}</text>`;
      const w = 60, x = side === 'l' ? m[0] - 32 - w : side === 'r' ? m[0] + 32 : m[0] - w / 2, y = side === 'b' ? m[1] + 29 : side === 't' ? m[1] - 54 : m[1] - 13;
      return `<rect x="${x}" y="${y}" width="${w}" height="26" rx="5" fill="#c6d3b8" stroke="#13232f" stroke-width="2"/><text data-rd="${p.k}" x="${x + w / 2}" y="${y + 19}" text-anchor="middle" font-size="16" font-weight="600" fill="#13232f"></text>`;
    }
    speed(i) { const a = Math.abs(i); return a < 3e-5 ? 0 : Math.min(95, Math.max(7, 22 * Math.log10(1 + a * 1000))); }
    paint(dt) {
      const ac = this.lev.ac;
      this.parts.forEach((p, k) => {
        const r = this.refs[k]; if (!r) return;
        const i = this.power ? p.i || 0 : 0, sp = this.speed(i);
        r.f.forEach(f => {
          const base = f.dataset.b, ii = base ? (this.power ? p.ib || 0 : 0) : i, v = base ? this.speed(ii) : sp, key = base ? 'ph2' : 'ph';
          if (ac) { f.style.opacity = v ? .95 : 0; f.style.strokeDashoffset = -Math.sign(ii) * Math.sin(this.t * 4.5) * (4 + v * .09); }
          else { p[key] = (p[key] || 0) + Math.sign(ii) * v * dt; f.style.opacity = v ? 1 : 0; f.style.strokeDashoffset = -p[key]; }
        });
        if (p.t === 'bulb') { const g = Math.min(1.25, Math.pow((this.power ? p.p : 0) / (p.w || 1), .65)), o = g < .03 ? 0 : g; r.lit.style.opacity = Math.min(1, o); r.halo.style.opacity = Math.min(1, o * .95); r.halo.setAttribute('r', 42 + 24 * o); r.fil.style.stroke = o > .1 ? '#fffbe6' : '#4a3b2a'; }
        else if (p.t === 'led') { const o = p.broken || p.bad ? 0 : Math.min(1, Math.pow(Math.max(0, i) / .018, .6)); r.lit.style.opacity = o < .05 ? 0 : o; r.halo.style.opacity = o < .05 ? 0 : o * .85; }
        else if (p.t === 'load') { const o = this.power && Math.abs(i) > .3 ? 1 : 0; r.halo.style.opacity = o * .7; r.hot.forEach(h => h.style.stroke = o ? '#ff5a2c' : ''); if (r.hotf) r.hotf.style.fill = o ? '#ffd561' : ''; }
        if (r.spin && sp && this.power && Math.abs(i) > .01) { p.a0 = ((p.a0 || 0) + dt * Math.min(900, Math.abs(i) * (p.t === 'load' ? 60 : 3600)) * (ac ? 1 : Math.sign(i))) % 360; r.spin.setAttribute('transform', `rotate(${p.a0})`); }
        if (r.charge) r.charge.setAttribute('width', Math.min(29, Math.abs(p.q || 0) / 9 * 29));
        if (r.rd) { const u = p.show === 'i' ? 'A' : 'V', hid = p.hide && !this.reveal; r.rd.textContent = hid ? '?' : this.power ? (Math.abs(p.show === 'i' ? i : p.vd || 0) < (u === 'V' ? .02 : 2e-6) ? '0 ' + u : EE.fmt(Math.abs(p.show === 'i' ? i : p.vd), u)) : 'Off'; }
      });
    }
    frame(dt) {
      if (!this.power) return;
      this.t += dt;
      if (this.lev.slow) { this.scale = Math.sin(this.t * 2.2); this.solve(0); }
      else if (this.hasCap()) this.solve(Math.max(dt, 1e-3));
      this.paint(dt);
    }
    probePoints() { const s = new Set(); this.parts.forEach(p => { if (p.t !== 'wire') p.n.forEach(n => s.add(n)); }); return [...s]; }
    probes() {
      return this.probePoints().map(n => { const [x, y] = this.xy(n), r = this.pr === n, k = this.pk === n; return `<g class="tap" data-node="${n}"><circle cx="${x}" cy="${y}" r="26" fill="transparent"/><circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="#0b1a24" stroke-width="3"/>${r ? `<path d="M${x} ${y}l-16-34 9-4z" fill="#d8402c" stroke="#fff" stroke-width="2"/>` : ''}${k ? `<path d="M${x} ${y}l16-34-9-4z" fill="#13232f" stroke="#fff" stroke-width="2"/>` : ''}</g>`; }).join('');
    }
    click(e) {
      const q = s => e.target.closest(s); let t;
      if ((t = q('[data-node]')) && this.on.node) return this.on.node(t.dataset.node);
      if ((t = q('[data-slot]')) && this.on.slot) return this.on.slot(t.dataset.slot);
      if ((t = q('[data-part]')) && this.on.part) return this.on.part(this.parts[t.dataset.part]);
    }
    destroy() { clearTimeout(this.tm); this.dead = true; this.el.onclick = null; }
  }
  window.Board = Board;
})();
