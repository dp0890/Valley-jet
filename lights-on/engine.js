// Circuit solver: works out every voltage and current on a board (modified nodal analysis).
(function (root) {
  const RW = 5e-4, GMIN = 1e-9;
  const OPEN = new Set(['rubber', 'mat']);
  // A part: {t:type, n:[node names], ...values}. Two-lead parts carry current n[0] -> n[1].
  function rOf(p) {
    if (p.bad === 'open' || p.broken) return Infinity;
    if (p.bad === 'short') return RW;
    if (OPEN.has(p.t)) return Infinity;
    if (p.t === 'switch') return p.on ? RW : Infinity;
    if (p.r != null) return p.r;
    return RW;
  }
  const isSrc = p => p.t === 'battery' || p.t === 'mains' || p.t === 'gen';
  const isDio = p => (p.t === 'led' || p.t === 'diode') && !p.bad && !p.broken;
  const vf = p => p.vf != null ? p.vf : (p.t === 'led' ? 2 : 0.7);

  function gauss(A, b) {
    const n = b.length;
    for (let c = 0; c < n; c++) {
      let m = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r;
      if (Math.abs(A[m][c]) < 1e-18) continue;
      [A[c], A[m]] = [A[m], A[c]]; [b[c], b[m]] = [b[m], b[c]];
      for (let r = c + 1; r < n; r++) {
        const f = A[r][c] / A[c][c]; if (!f) continue;
        for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
        b[r] -= f * b[c];
      }
    }
    const x = new Array(n).fill(0);
    for (let c = n - 1; c >= 0; c--) {
      let s = b[c]; for (let k = c + 1; k < n; k++) s -= A[c][k] * x[k];
      x[c] = Math.abs(A[c][c]) < 1e-18 ? 0 : s / A[c][c];
    }
    return x;
  }

  function once(parts, idx, N, st, scale, dt) {
    const A = Array.from({ length: N }, () => new Array(N).fill(0)), b = new Array(N).fill(0);
    const G = (i, j, g) => { A[i][i] += g; A[j][j] += g; A[i][j] -= g; A[j][i] -= g; };
    const I = (i, j, a) => { b[i] -= a; b[j] += a; };           // pushes a amps from i to j inside the part
    for (let i = 0; i < N; i++) A[i][i] += GMIN;
    A[0][0] += 1;
    parts.forEach((p, k) => {
      const n = p.n.map(q => idx[q]);
      if (isSrc(p)) { if (p.broken) return; const rs = p.rs || 1e-3, v = p.v * scale; G(n[0], n[1], 1 / rs); I(n[0], n[1], v / rs); return; }
      if (isDio(p)) { if (st[k]) { const g = 1 / 0.5; G(n[0], n[1], g); I(n[0], n[1], -g * vf(p)); } return; }
      if (p.t === 'cap') { if (p.broken || !dt) return; const g = p.c / dt; G(n[0], n[1], g); I(n[0], n[1], -g * (p.q || 0)); return; }
      if (p.t === 'spdt') { G(n[0], n[p.pos ? 2 : 1], 1 / RW); return; }
      if (p.t === 'npn') {
        if (p.broken || !st[k]) return;
        const [B, C, E] = n, g = 1;
        G(B, E, g); I(B, E, -g * 0.7);
        if (st[k] === 1) { const h = (p.beta || 100) * g; A[C][B] += h; A[C][E] -= h; A[E][B] -= h; A[E][E] += h; b[C] += h * 0.7; b[E] -= h * 0.7; }
        else { G(C, E, 2); I(C, E, -2 * 0.1); }
        return;
      }
      const r = rOf(p); if (r !== Infinity) G(n[0], n[1], 1 / r);
    });
    return gauss(A, b);
  }

  function solve(parts, o) {
    o = o || {};
    const scale = o.scale == null ? 1 : o.scale, dt = o.dt || 0, idx = {}; let N = 0;
    const src = parts.find(isSrc);
    if (src) idx[src.ref || src.n[0]] = N++;
    parts.forEach(p => p.n.forEach(q => { if (!(q in idx)) idx[q] = N++; }));
    if (!N) return { v: {} };
    const dev = []; parts.forEach((p, k) => { if (isDio(p) || (p.t === 'npn' && !p.broken)) dev.push(k); });
    let st = {}; dev.forEach(k => st[k] = parts[k]._s || 0);
    const check = (x) => {
      const out = [];
      for (const k of dev) {
        const p = parts[k], n = p.n.map(q => idx[q]);
        if (p.t === 'npn') {
          const vbe = x[n[0]] - x[n[2]], vce = x[n[1]] - x[n[2]], ib = vbe - 0.7, be = p.beta || 100;
          let w = st[k];
          if (!st[k]) { if (vbe > 0.7 + 1e-7) w = 1; }
          else if (ib < -1e-7) w = 0;
          else if (st[k] === 1) { if (vce < 0.1 - 1e-7) w = 2; }
          else { const ic = (vce - 0.1) * 2; if (ic > be * ib + 1e-7) w = 1; }
          if (w !== st[k]) out.push([k, w]);
        } else {
          const v = x[n[0]] - x[n[1]] - vf(p);
          if (st[k] ? v < -1e-7 : v > 1e-7) out.push([k, st[k] ? 0 : 1]);
        }
      }
      return out;
    };
    let x, ok = false;
    for (let it = 0; it < 80; it++) {
      x = once(parts, idx, N, st, scale, dt);
      const bad = check(x); if (!bad.length) { ok = true; break; }
      if (it < 12) bad.forEach(([k, w]) => st[k] = w); else { const [k, w] = bad[it % bad.length]; st[k] = w; }
    }
    if (!ok && dev.length <= 9) {
      const tot = dev.reduce((a, k) => a * (parts[k].t === 'npn' ? 3 : 2), 1);
      for (let m = 0; m < tot && !ok; m++) {
        let q = m; dev.forEach(k => { const b = parts[k].t === 'npn' ? 3 : 2; st[k] = q % b; q = Math.floor(q / b); });
        x = once(parts, idx, N, st, scale, dt); ok = !check(x).length;
      }
    }
    parts.forEach((p, k) => {
      const n = p.n.map(q => x[idx[q]]), d = n[0] - n[1]; p.vd = d; p._s = st[k] || 0;
      if (isSrc(p)) p.i = p.broken ? 0 : (d + p.v * scale) / (p.rs || 1e-3);
      else if (isDio(p)) p.i = st[k] ? (d - vf(p)) / 0.5 : 0;
      else if (p.t === 'cap') { p.i = dt && !p.broken ? p.c / dt * (d - (p.q || 0)) : 0; if (dt) p.q = d; }
      else if (p.t === 'spdt') p.i = (n[0] - n[p.pos ? 2 : 1]) / RW;
      else if (p.t === 'npn') { p.ib = st[k] ? n[0] - n[2] - 0.7 : 0; p.i = st[k] === 1 ? (p.beta || 100) * p.ib : st[k] === 2 ? (n[1] - n[2] - 0.1) * 2 : 0; p.vd = n[1] - n[2]; }
      else { const r = rOf(p); p.i = r === Infinity ? 0 : d / r; }
      if (Math.abs(p.i) < 2e-7) p.i = 0;
      p.p = Math.abs(p.vd * p.i);
    });
    const v = {}; for (const q in idx) v[q] = x[idx[q]];
    return { v, ok };
  }

  // The part under the most stress, if any. Breakers and fuses always give way first.
  function stressed(parts) {
    const hit = [];
    for (const p of parts) {
      if (p.broken) continue;
      const i = Math.abs(p.i || 0);
      if ((p.t === 'breaker' || p.t === 'fuse') && i > p.a * 1.001) hit.push([0, 'trip', p]);
      else if (p.t === 'battery' && i > (p.lim || 15)) hit.push([1, 'short', p]);
      else if (p.t === 'gen' && i > 5) hit.push([1, 'short', p]);
      else if (p.t === 'led' && i > (p.max || 0.03)) hit.push([2, 'burn', p]);
      else if (p.t === 'bulb' && p.w && p.p > 2.3 * p.w) hit.push([3, 'burn', p]);
      else if (p.t === 'npn' && (p.ib > 0.05 || i > 2)) hit.push([2, 'burn', p]);
    }
    hit.sort((a, b) => a[0] - b[0]);
    return hit[0] ? { kind: hit[0][1], part: hit[0][2] } : null;
  }

  // Typed sums for the answer pad: + − × ÷ ( ) √ π
  function calc(s) {
    const t = s.replace(/\s/g, '').match(/\d*\.?\d+|\d+\.|[+\-−×÷*\/()√π]/g) || []; let k = 0;
    if (t.join('') !== s.replace(/\s/g, '')) return NaN;
    const sum = () => { let a = mul(); while (t[k] === '+' || t[k] === '−' || t[k] === '-') { const o = t[k++]; const b = mul(); a = o === '+' ? a + b : a - b; } return a; };
    const mul = () => {
      let a = un();
      for (;;) {
        if (t[k] === '×' || t[k] === '*') { k++; a *= un(); } else if (t[k] === '÷' || t[k] === '/') { k++; a /= un(); }
        else if (t[k] === '(' || t[k] === 'π' || t[k] === '√' || (t[k] && /\d/.test(t[k]))) a *= un(); else return a;
      }
    };
    const un = () => {
      const c = t[k++];
      if (c === undefined) return NaN;
      if (c === '−' || c === '-') return -un();
      if (c === '√') return Math.sqrt(un());
      if (c === 'π') return Math.PI;
      if (c === '(') { const a = sum(); if (t[k] === ')') k++; return a; }
      return /\d/.test(c) ? parseFloat(c) : NaN;
    };
    const r = sum(); return k < t.length ? NaN : r;
  }

  const sig = (x, n) => { const r = Number(x.toPrecision(n || 3)); return Math.abs(r) >= 1000 ? r.toLocaleString('en-US') : String(r); };
  function fmt(v, u) {
    const a = Math.abs(v);
    if (u === 'Ω') return a >= 1e6 ? sig(v / 1e6) + ' MΩ' : a >= 1e3 ? sig(v / 1e3) + ' kΩ' : sig(v) + ' Ω';
    if (a < (u === 'W' ? 1e-4 : 1e-6)) return '0 ' + u;
    if (u === 'A' && a < 1e-3) return sig(v * 1e6) + ' µA';
    if ((u === 'A' || u === 'W' || u === 'V') && a < (u === 'V' ? 0.1 : 0.995)) return sig(v * 1e3) + ' m' + u;
    return (u === 'V' && a < 100 ? sig(Number(v.toFixed(2))) : sig(v)) + ' ' + u;
  }
  root.EE = { solve, stressed, calc, fmt, sig, isSrc };
})(typeof window === 'undefined' ? globalThis : window);
