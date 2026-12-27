'use strict';
{
const VERSION = 8; // shown on the menu; raise it together with NAME in sw.js
const T = THREE, $ = i => document.getElementById(i);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const ease = (k, dt) => 1 - Math.exp(-k * dt), R = (a = 1, b = 0) => b + Math.random() * (a - b);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- saved settings ---------- */
const save = { best: 0, jet: 0, mode: 'tilt', diff: 1, sens: 1, inv: 1, snd: 1, seen: 0, cash: 0, reach: 1, start: 1, fps: 0, gfx: 'auto', res: 2, tip: 0, med: {}, up: { gun: 0, msl: 0, shd: 0, eng: 0, hul: 0, flr: 0 } };
try { const old = JSON.parse(localStorage.getItem('valley-jet') || '{}'); Object.assign(save, old, { up: { ...save.up, ...old.up } }); } catch (e) {}
const store = () => { try { localStorage.setItem('valley-jet', JSON.stringify(save)); } catch (e) {} };

/* ---------- valley shape ---------- */
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  return lerp(lerp(h2(i, j), h2(i + 1, j), f), lerp(h2(i, j + 1), h2(i + 1, j + 1), f), g);
}
const C = s => 130 * Math.sin(s / 520) + 70 * Math.sin(s / 233 + 1.3);          // centre line
const slope = s => (C(s + 4) - C(s - 4)) / 8;
const W = s => 76 + 20 * Math.sin(s / 410 + 2) + 9 * Math.sin(s / 170);         // half width
const riverX = s => 18 * Math.sin(s / 190);
/* ---------- regions ---------- */
const REGIONS = [
  { name: '', pal: ['#c79a6c', '#76823f', '#a58a4c', '#94614f', '#6e4650', '#fff0e2'], snow: 205, river: 17, mesa: 0, trees: 1, tree: [1, 1, 1], stone: [1, 1, 1] },
  { name: 'Desert', pal: ['#dcb06c', '#d39f5c', '#e2ba78', '#c9774a', '#a4543a', '#efca92'], snow: 150, river: 8, mesa: 1, trees: .2, tree: [1.7, 1.35, .9], stone: [1.35, 1.05, .8] },
  { name: 'Arctic', pal: ['#c9d8e3', '#f0f6fa', '#dfeaf2', '#7f95ab', '#5d738b', '#ffffff'], snow: 70, river: 13, mesa: 0, trees: .8, tree: [2.7, 3, 3.5], stone: [1.2, 1.7, 1.9] },
  { name: 'Ocean', pal: ['#e8d6a4', '#4c8a3b', '#7f9e49', '#77705f', '#57605c', '#8aa565'], snow: 900, river: 50, mesa: 0, trees: 1, tree: [1.3, 1.65, 1.05], stone: [.95, 1.15, 1.1], sea: 1 },
];
let RG = REGIONS[0], arenaR = null;
const terrace = (h, k) => { const q = h / 34, f = Math.floor(q); return lerp(h, (f + smooth(q - f, .5, .92)) * 34, k * .9); };
let world = 0; // 0: the endless valley, 1: the open dogfight arena
const H = (x, s) => world ? arenaH(x, -s) : valleyH(x, s); // ground height
function valleyH(x, s) {
  const u = x - C(s), a = Math.abs(u), w = W(s), d = Math.abs(u - riverX(s)), rh = RG.river + 5 * Math.sin(s / 140);
  const bank = smooth(d, rh - 7, rh + 9);
  let h = -6 + 10 * bank + bank * noise(x / 26, s / 26) * 6 + 9 * smooth(a, w * .55, w);
  const e = a - w;
  if (e > 0) {
    const k = Math.min(1, e / 110), n = 1 - Math.abs(2 * noise(x / 150, s / 150) - 1);
    h += 150 * Math.pow(k, 1.25) * (.7 + .6 * noise(x / 85 + 9, s / 85)) + Math.min(1, e / 330) * 190 * n * n
      + k * 22 * noise(x / 21, s / 21) + k * 9 * noise(x / 8, s / 8);
    if (RG.mesa) h = terrace(h, k);
  }
  return h;
}

/* ---------- renderer ---------- */
const cv = $('gl'), hud = $('hud'), hc = hud.getContext('2d');
const gl = new T.WebGLRenderer({ canvas: cv, antialias: save.gfx !== 'smooth', powerPreference: 'high-performance' });
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, 1, 5000);
scene.fog = new T.Fog(0xd99a83, 350, 2150);
const sun = new T.DirectionalLight(0xffffff, 1), hemi = new T.HemisphereLight(0xffffff, 0x444444, 1);
const sunDir = new T.Vector3(.55, .42, -.62).normalize(); sun.position.copy(sunDir); scene.add(sun, hemi);
let vw = 1, vh = 1, dpr = 1, res = 1;
const STEPS = [2, 1.7, 1.4, 1.15, .9], full = () => Math.min(devicePixelRatio || 1, 2);
const pickRes = () => res = save.gfx === 'sharp' ? full() : save.gfx === 'smooth' ? Math.min(full(), 1.15) : Math.min(full(), save.res || 2); pickRes();
function size() {
  vw = innerWidth || 1; vh = innerHeight || 1; dpr = Math.min(devicePixelRatio || 1, 2);
  gl.setPixelRatio(res); gl.setSize(vw, vh, false); hud.width = vw * dpr; hud.height = vh * dpr;
  cam.aspect = vw / vh; const min = 52 * Math.PI / 180;
  cam.fov = clamp(2 * Math.atan(Math.tan(min / 2) / cam.aspect) * 180 / Math.PI, 56, 84); cam.updateProjectionMatrix();
}
addEventListener('resize', () => { size(); setTimeout(pickAngle, 250); }); size();

/* ---------- time of day ---------- */
const col = x => new T.Color(x);
const TIMES = [
  ['Sunrise', '#3a6f95', '#e2a387', '#ffd9a6', 1.15, '#a9b6d6', '#7a4c62', .86, '#1c8f93', 0],
  ['Midday', '#1f6fb5', '#b9d3dc', '#fff4dc', 1.1, '#cfe2f2', '#85705f', .84, '#128a92', 0],
  ['Sunset', '#43306a', '#e26a4e', '#ff9a5c', 1.15, '#a07fb4', '#6d3a58', .84, '#5d4673', .15],
  ['Night', '#070b22', '#2b3b66', '#b8cdfa', .62, '#5a70ab', '#33345a', .85, '#14355f', 1],
  ['Ion storm', '#160a33', '#a8397c', '#7ff5e8', .95, '#8f7fd0', '#5a2358', .86, '#2c1f63', .6],
  ['Desert', '#3f7fa8', '#edc893', '#ffedc4', 1.15, '#e8d6b8', '#9a6a45', .8, '#2f8f8a', 0],
  ['Sandstorm', '#a8794a', '#cf9f66', '#ffd9a0', .75, '#d8b384', '#8a5f3d', .95, '#8f7a52', 0],
  ['Arctic', '#4f93c4', '#dbe9f1', '#fff1de', .62, '#b9cfe6', '#6f83a0', .66, '#2f6f93', 0],
  ['Blizzard', '#8fa3b5', '#cfd9e2', '#e8f0f8', .36, '#c2d1e2', '#7f90a8', .8, '#5c7f96', 0],
  ['Ocean', '#1f78bd', '#cbe4ea', '#fff3d8', 1.1, '#cfe6f2', '#5f7a66', .75, '#0f7fa0', 0],
  ['Thunderstorm', '#151d2c', '#465467', '#9fb6d6', .5, '#64788f', '#2c3a40', .95, '#1d3b4c', 0],
].map(a => ({ name: a[0], top: col(a[1]), hor: col(a[2]), sun: col(a[3]), si: a[4], hs: col(a[5]), hg: col(a[6]), hi: a[7], water: col(a[8]), star: a[9] }));
const now = { top: TIMES[0].top.clone(), hor: TIMES[0].hor.clone(), sun: TIMES[0].sun.clone(), hs: TIMES[0].hs.clone(), hg: TIMES[0].hg.clone(), water: TIMES[0].water.clone(), si: TIMES[0].si, hi: TIMES[0].hi, star: 0 };
let time = 0;
const lit = () => { const u = landM.uniforms; u.ls.value.copy(now.sun).multiplyScalar(sun.intensity); u.lh.value.copy(now.hs).multiplyScalar(now.hi); u.lg.value.copy(now.hg).multiplyScalar(now.hi); u.near.value = scene.fog.near; };
function light(k) {
  const t = TIMES[time];
  for (const c of ['top', 'hor', 'sun', 'hs', 'hg', 'water']) now[c].lerp(t[c], k);
  for (const c of ['si', 'hi', 'star']) now[c] = lerp(now[c], t[c], k);
  scene.fog.color.copy(now.hor); sun.color.copy(now.sun); sun.intensity = now.si + U.fl.value * 1.2; hemi.color.copy(now.hs); hemi.groundColor.copy(now.hg); hemi.intensity = now.hi; lit();
}
const U = { top: { value: now.top }, hor: { value: now.hor }, sunc: { value: now.sun }, water: { value: now.water }, star: { value: 0 }, sd: { value: sunDir }, t: { value: 0 }, eye: { value: new T.Vector3() }, far: { value: 2150 }, fl: { value: 0 } };
const sky = new T.Mesh(new T.SphereGeometry(4000, 32, 20), new T.ShaderMaterial({
  uniforms: U, side: T.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `precision highp float;varying vec3 d;uniform vec3 top,hor,sunc,sd;uniform float star,fl;
  float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec3 v=normalize(d);float h=v.y,a=atan(v.x,-v.z);
  vec3 c=mix(hor,top,pow(clamp(h*1.25,0.,1.),.62));
  float m=max(dot(v,sd),0.);c+=sunc*(pow(m,9.)*.28+pow(m,70.)*.4);c=mix(c,sunc*1.1+.12,smoothstep(.9986,.9991,m));
  if(h>.05&&h<.75){float band=sin(a*3.+h*26.+sin(a*7.))*sin(a*5.-h*40.);c+=sunc*.07*smoothstep(.2,1.,band)*smoothstep(.05,.2,h)*smoothstep(.75,.3,h);}
  if(star>.01&&h>.05){vec2 g=vec2(a*60.,h*70.);vec2 i=floor(g);float r=hs(i);c+=star*step(.965,r)*smoothstep(.35,.05,length(fract(g)-.5))*r;}
  if(h<.3){float r1=.17+.05*sin(a*4.+1.)+.045*abs(sin(a*9.))+.02*abs(sin(a*23.+2.)),r2=.1+.05*abs(sin(a*6.+2.))+.025*abs(sin(a*17.));
  c=mix(c,mix(hor,top,.3),smoothstep(r1+.004,r1-.004,h)*.75);c=mix(c,mix(hor,top,.14),smoothstep(r2+.004,r2-.004,h)*.85);}
  c+=fl*vec3(.7,.8,1.)*(.3+.7*smoothstep(.7,0.,h));
  gl_FragColor=vec4(c,1.);}`
})); sky.renderOrder = 4; // after the land, so only the visible part is painted
 sky.frustumCulled = false; scene.add(sky);
const water = new T.Mesh(new T.PlaneGeometry(900, 5200).rotateX(-Math.PI / 2), new T.ShaderMaterial({
  uniforms: U,
  vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `precision highp float;varying vec3 w;uniform vec3 water,hor,top,sunc,sd,eye;uniform float t,far;
  void main(){vec3 e=eye-w;float dist=length(e);e/=dist;float fade=1./(1.+dist*.006);
  vec2 q=w.xz;vec3 n=normalize(vec3((sin(q.x*.31+t*1.7+sin(q.y*.13))+sin(q.y*.47-t*2.1+q.x*.2))*.09*fade,1.,(sin(q.y*.27+t*1.3+q.x*.11)+sin(q.x*.53+t*1.9))*.09*fade));
  float f=pow(1.-max(dot(n,e),0.),3.);vec3 c=mix(water,mix(hor,top,.35),f*.75);
  float s=pow(max(dot(reflect(-e,n),sd),0.),60.);c+=sunc*s*.9;
  float foam=smoothstep(1.75,2.,sin(q.x*.9+sin(q.y*.35))+sin(q.y*.22+t*3.));c+=foam*.12*fade;
  c=mix(c,hor,smoothstep(350.,far,dist));gl_FragColor=vec4(c,1.);}`
})); water.frustumCulled = false; water.renderOrder = 3; scene.add(water);

/* ---------- model builder ---------- */
class Build {
  constructor() { this.p = []; this.c = []; }
  tri(a, b, c, k) { this.p.push(...a, ...b, ...c); const q = col(k); for (let i = 0; i < 3; i++) this.c.push(q.r, q.g, q.b); }
  loft(S, k, n = 10, x = 0) { // S: [z, halfW, halfH, y]
    const ring = s => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832 + .31; return [x + Math.cos(a) * s[1], s[3] + Math.sin(a) * s[2], s[0]]; });
    for (let j = 0; j < S.length - 1; j++) { const A = ring(S[j]), B = ring(S[j + 1]), q = S[j][4] || k; for (let i = 0; i < n; i++) { const m = (i + 1) % n; this.tri(A[i], B[i], B[m], q); this.tri(A[i], B[m], A[m], q); } }
    const e = S[S.length - 1], E = ring(e); for (let i = 1; i < n - 1; i++) this.tri(E[0], E[i], E[i + 1], e[4] || k); return this;
  }
  slab(P, n, k, edge) {
    const A = P.map(p => p.map((v, i) => v + n[i])), B = P.map(p => p.map((v, i) => v - n[i]));
    for (let i = 1; i < P.length - 1; i++) { this.tri(A[0], A[i], A[i + 1], k); this.tri(B[0], B[i + 1], B[i], k); }
    P.forEach((_, i) => { const m = (i + 1) % P.length; this.tri(A[i], B[i], B[m], edge || k); this.tri(A[i], B[m], A[m], edge || k); }); return this;
  }
  both(P, n, k, e) { this.slab(P, n, k, e); return this.slab(P.map(p => [-p[0], p[1], p[2]]), [-n[0], n[1], n[2]], k, e); }
  box(x, y, z, a, b, c, k) { return this.slab([[x - a, y, z - c], [x + a, y, z - c], [x + a, y, z + c], [x - a, y, z + c]], [0, b, 0], k); }
  done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
}
const paint = new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true, shininess: 40, specular: 0x554a44 });
const matte = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true });
function jetGeo(o) {
  const b = new Build(), B = o.body, D = o.dark, A = o.accent;
  b.loft([[-9, .04, .04, -.1, D], [-7.6, .38, .34, -.05, D], [-6.9, .55, .5, 0], [-5, .85, .8, .08], [-2.5, 1.1, 1.02, .12], [0, 1.35, 1, .1], [4, 1.5, .92, .05], [6.8, 1.25, .7, 0]], B, 12);
  b.loft([[-5.9, .1, .05, .72], [-4.9, .5, .55, .82], [-3.5, .58, .72, .9], [-1.8, .4, .45, 1], [-.3, .1, .1, .98]], o.glass, 10);
  b.loft([[-.4, .1, .1, .9], [2, .32, .35, .85], [6, .12, .12, .7]], D, 6);
  for (const x of [-1, 1]) {
    b.loft([[-1.9, .55, .62, -.2, D], [-1.7, .62, .68, -.18], [2.5, .72, .62, -.1], [5, .55, .55, 0]], B, 6, x * 1.5);
    b.loft([[6.2, .62, .6, 0, D], [7.1, .66, .64, 0, '#6b5a5e'], [8.1, .5, .48, 0, '#2a2026']], D, 10, x * .72);
  }
  const s = o.span, w = o.sweep;
  b.both([[1.4, .02, -2.6 + w * .1], [s * .82, -.08, 1.2 + w], [s * .82, -.08, 4.3 + w * .35], [1.4, .02, 4.7]], [0, .11, 0], B);
  b.both([[s * .82, -.08, 1.2 + w], [s, -.1, 2.1 + w], [s, -.1, 4.1 + w * .35], [s * .82, -.08, 4.3 + w * .35]], [0, .1, 0], A);
  b.both([[1.2, .14, -5.2], [2.5, .1, -1.6], [1.2, .14, -1.2]], [0, .07, 0], D);
  if (o.stab) b.both([[1.2, 0, 5], [3.9, -.1, 7.2], [3.9, -.1, 8.3], [1.2, 0, 7.4]], [0, .09, 0], B);
  if (o.twin) {
    b.both([[1.2, .5, 3.6], [1.95, 2.9, 5.9], [2.02, 2.9, 7.3], [1.2, .5, 6.9]], [.09, 0, 0], B);
    b.both([[1.95, 2.9, 5.9], [2.2, 3.7, 6.7], [2.24, 3.7, 7.6], [2.02, 2.9, 7.3]], [.08, 0, 0], A);
  } else {
    b.slab([[0, .7, 2.6], [0, 3.6, 5.8], [0, 3.6, 7.6], [0, .7, 7.2]], [.12, 0, 0], B); b.slab([[0, 3.6, 5.8], [0, 4.4, 6.7], [0, 4.4, 7.9], [0, 3.6, 7.6]], [.1, 0, 0], A);
  }
  for (const x of [-s * .55, s * .55]) b.loft([[-.6 + w * .5, .03, .03, -.55, A], [.1 + w * .5, .2, .2, -.55, '#fff3e4'], [3.4 + w * .3, .2, .2, -.55, '#fff3e4']], '#fff3e4', 6, x);
  return b.done();
}
const JETS = [
  { name: 'Kestrel', text: 'Balanced, four flares', need: 0, hull: 100, flares: 4, turn: 1, speed: 1, rate: 13, geo: jetGeo({ body: '#ded6d3', dark: '#5b4a55', accent: '#ff4b2b', glass: '#3a2038', span: 6.6, sweep: 1.4, stab: 1, twin: 1 }) },
  { name: 'Rhino', text: 'Tough hull, six flares, heavy in turns', need: 10000, hull: 150, flares: 6, turn: .84, speed: .95, rate: 15, geo: jetGeo({ body: '#8f9a78', dark: '#454a3a', accent: '#ffd08a', glass: '#c98a3a', span: 7.6, sweep: .2, stab: 1, twin: 1 }) },
  { name: 'Swift', text: 'Fast and nimble, thin hull', need: 30000, hull: 80, flares: 4, turn: 1.22, speed: 1.12, rate: 19, geo: jetGeo({ body: '#2f6f7d', dark: '#173a45', accent: '#5fe3d6', glass: '#ffb48a', span: 5.6, sweep: 2.4, stab: 0, twin: 0 }) },
];
const trimGeo = o => { const w = o.sweep, a = o.span * .8; return new Build().both([[1.5, .17, -2.3 + w * .1], [a, .07, 1.5 + w], [a, .07, 1.95 + w], [1.5, .17, -1.6 + w * .1]], [0, .03, 0], '#fff').both([[1.5, .16, 3.7], [a, .07, 3.4 + w * .4], [a, .07, 3.7 + w * .4], [1.5, .16, 4.1]], [0, .03, 0], '#fff').done(); };
JETS[0].trim = trimGeo({ span: 6.6, sweep: 1.4 }); JETS[1].trim = trimGeo({ span: 7.6, sweep: .2 }); JETS[2].trim = trimGeo({ span: 5.6, sweep: 2.4 });
const foeTrim = trimGeo({ span: 6.4, sweep: 2 }), pink = new T.MeshBasicMaterial({ color: 0xff4fa3, side: T.DoubleSide });
const bossTrim = new Build().both([[3, .95, -4.6], [23, 1.42, 6.6], [23, 1.42, 7.3], [3, .95, -3.2]], [0, .05, 0], '#fff').both([[3, .95, 2.6], [22, 1.42, 8.4], [22, 1.42, 8.9], [3, .95, 3.6]], [0, .05, 0], '#fff').loft([[-9, .05, .05, 2.5], [-7, 1.1, .7, 2.7], [-4, 1.1, .7, 2.8], [-2, .05, .05, 2.7]], '#fff', 8).loft([[-16, .05, .05, -1], [-15, .9, .9, -1.3], [-13.6, .7, .7, -1.3], [-13, .05, .05, -1.2]], '#fff', 8).done();
const foeGeo = jetGeo({ body: '#a3343a', dark: '#3a1c2c', accent: '#ffd08a', glass: '#ff9a5c', span: 6.4, sweep: 2, stab: 0, twin: 0 });
const bossGeo = (() => {
  const b = new Build(), B = '#8c4a4f', D = '#2b1a29';
  b.loft([[-17, .3, .2, 0, D], [-14, 2, 1.4, .1], [-7, 3.2, 2.4, .2], [4, 3, 2.3, .2], [14, 1.4, 1.2, .8], [18, .4, .5, 1.2]], B, 12);
  b.loft([[-14.6, .5, .2, 1.2], [-12.6, 1.2, .8, 1.5], [-10, .8, .5, 2]], '#ff9a5c', 8);
  b.both([[2.6, .4, -6], [24, .9, 6], [24, .9, 9.5], [2.6, .4, 5]], [0, .4, 0], B, D); b.both([[20, .8, 3.9], [24.6, .92, 6.4], [24.6, .92, 9.6], [20, .8, 8.6]], [0, .46, 0], '#ff3a1c');
  b.both([[.6, 1, 13], [8, 1.4, 17.5], [8, 1.4, 20], [.6, 1, 18]], [0, .25, 0], B); b.slab([[0, 1.5, 9], [0, 9, 17], [0, 9, 20.5], [0, 1.5, 18]], [.3, 0, 0], '#ff3a1c');
  for (const x of [-15, -8, 8, 15]) b.loft([[-3 + Math.abs(x) * .28, 1.1, 1.1, -.9, D], [-2.6 + Math.abs(x) * .28, 1.35, 1.35, -.9], [3.6 + Math.abs(x) * .28, .9, .9, -.9]], D, 8, x);
  return b.done();
})();
const samGeo = (() => {
  const b = new Build(), B = '#5e5340', D = '#2c2622';
  b.box(0, 2.2, 0, 3, .9, 6, B).box(0, 3.9, -4.4, 2.6, 1.3, 1.4, B); b.box(0, 4.1, -5.9, 2.2, .7, .15, '#ff9a5c');
  for (const z of [-4, 0, 4]) for (const x of [-2.9, 2.9]) b.loft([[z - 1.2, .1, .1, 1.2], [z - .8, .6, 1.2, 1.2], [z + .8, .6, 1.2, 1.2]], D, 8, x);
  for (const x of [-1.6, 0, 1.6]) { b.slab([[x - .65, 4, 5], [x + .65, 4, 5], [x + .65, 9.5, -1.2], [x - .65, 9.5, -1.2]], [0, .6, .5], '#e8ddd0', D); b.slab([[x - .5, 9.5, -1.2], [x + .5, 9.5, -1.2], [x, 10.7, -2.4]], [0, .3, .3], '#ff3a1c'); }
  return b.done();
})();
const depGeos = [(() => { // fuel tanks
  const b = new Build(); b.box(0, .6, 0, 9, .6, 7, '#6b5f66'); for (const [x, z] of [[-4.5, -3], [4.5, -3], [0, 3.2]]) { for (let i = 0; i < 10; i++) { const a = i * .6283, c = a + .6283, q = (t, y, r = 3.3) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; b.tri(q(a, 1), q(c, 1), q(c, 7), '#e8ddd0'); b.tri(q(a, 1), q(c, 7), q(a, 7), '#e8ddd0'); b.tri(q(a, 5), q(c, 5), q(c, 6, 3.4), '#ff3a1c'); b.tri(q(a, 7), q(c, 7), [x, 8.4, z], '#c9b9ae'); } } return b.done();
})(), (() => { // radar station
  const b = new Build(); b.box(0, 2, 0, 6, 2, 5, '#7a6a72').box(0, 4.6, 0, 3, .7, 3, '#5b4a55'); b.box(0, 7, 0, .6, 2.4, .6, '#e8ddd0'); for (let i = 0; i < 12; i++) { const a = i * .5236, c = a + .5236, q = (t, r, z) => [Math.cos(t) * r, 11 + Math.sin(t) * r, z]; b.tri(q(a, 5, -2.4), q(c, 5, -2.4), [0, 11, 0], i % 3 ? '#e8ddd0' : '#ff3a1c'); } b.box(-4.6, 4.4, 3, .3, 3, .3, '#ff3a1c'); return b.done();
})()];
const allyGeo = (() => { // the transport you protect
  const b = new Build(), B = '#f3e9da', D = '#3c6f78', A = '#5fe3d6'; b.loft([[-13, .2, .2, .2, D], [-11, 1.7, 1.5, .4], [-7, 2.7, 2.6, .6], [5, 2.7, 2.6, .6], [12, 1.1, 1.2, 1.6], [15, .3, .4, 2.2]], B, 12); b.loft([[-11.8, .4, .2, 1.3], [-10.2, 1.1, .6, 1.8], [-8.4, .8, .4, 2.5]], '#2a4a55', 8);
  b.both([[2.2, 2.4, -3], [19, 2, 1.4], [19, 2, 4], [2.2, 2.4, 4]], [0, .3, 0], B, D); b.both([[16, 2.05, .6], [19.3, 1.98, 1.4], [19.3, 1.98, 4], [16, 2.05, 4]], [0, .36, 0], A); b.both([[.5, 7.4, 11], [6.5, 7.6, 13.5], [6.5, 7.6, 15.5], [.5, 7.4, 15]], [0, .2, 0], B); b.slab([[0, 2.6, 8], [0, 7.6, 12], [0, 7.6, 15.4], [0, 2.4, 14.5]], [.3, 0, 0], A);
  for (const x of [-12, -6.5, 6.5, 12]) b.loft([[-3, .8, .8, 1.1, D], [-2.6, 1, 1, 1.1], [2.4, .7, .7, 1.1]], D, 8, x); return b.done();
})();
const rocketGeo = (() => { const b = new Build(); b.loft([[-3.4, .03, .03, 0, '#ff3a1c'], [-2.4, .32, .32, 0, '#fff3e4'], [2.4, .32, .32, 0, '#fff3e4']], '#fff3e4', 8); for (const n of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.slab([[n[0] * .3, n[1] * .3, 1], [n[0] * 1.2, n[1] * 1.2, 2.2], [n[0] * 1.2, n[1] * 1.2, 2.8], [n[0] * .3, n[1] * .3, 2.6]], [n[1] * .06, n[0] * .06, 0], '#ff3a1c'); return b.done(); })();
const treeGeo = (() => { const b = new Build(); const cone = (y, r, h, k) => { for (let i = 0; i < 6; i++) { const a = i * 1.0472, c = a + 1.0472; b.tri([Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(c) * r, y, Math.sin(c) * r], [0, y + h, 0], k); } }; cone(.6, 2.3, 5, '#2f4a3a'); cone(3.2, 1.7, 4.6, '#3a5940'); return b.done(); })();
const rockGeo = (() => { // unit pillar, y 0..1
  const b = new Build(), n = 9, L = 7, pt = (i, j) => { const a = i / n * 6.2832, r = (1.25 - .45 * j / L) * (.8 + .4 * h2(i % n, j)); return [Math.cos(a) * r, j / L, Math.sin(a) * r]; };
  const K = ['#7a4f4a', '#94614f', '#85544c', '#a8735a', '#8a5a50', '#b07f63', '#c9997a'];
  for (let j = 0; j < L; j++) for (let i = 0; i < n; i++) { b.tri(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), K[j]); b.tri(pt(i, j), pt(i + 1, j + 1), pt(i, j + 1), K[j]); }
  for (let i = 0; i < n; i++) b.tri(pt(i, L), pt(i + 1, L), [0, 1.02, 0], '#d9b08c'); return b.done();
})();
function bridgeGeo(half) {
  const b = new Build(), S = '#cdb09a', D = '#8d6a62'; b.box(0, 64, 0, half, 1.6, 5, S).box(0, 66.6, -4.6, half, 1, .4, D).box(0, 66.6, 4.6, half, 1, .4, D);
  for (let x = 52; x < half; x += 104) for (const k of [-1, 1]) b.box(k * x, 28, 0, 4, 35, 4, S);
  for (let x = -156; x < 156; x += 104) for (let i = 0; i < 10; i++) { const p = t => { const a = Math.PI * t / 10; return [x + 52 - Math.cos(a) * 48, 40 + Math.sin(a) * 21]; }, A = p(i), B = p(i + 1); if (Math.abs(A[0]) < half) b.slab([[A[0], A[1], -4], [B[0], B[1], -4], [B[0], 62.6, -4], [A[0], 62.6, -4]], [0, 0, .5], D).slab([[A[0], A[1], 4], [B[0], B[1], 4], [B[0], 62.6, 4], [A[0], 62.6, 4]], [0, 0, .5], D); }
  return b.done();
}

/* ---------- valley chunks ---------- */
const LEN = 200, ROWS = 20, AHEAD = 11;
const COLS = [-820, -640, -520, -430, -365, -315, -275, -242, -214, -190, -169, -150, -133, -117, -102, -88, -74, -60, -47, -36, -27, -18, -9, 0, 9, 18, 27, 36, 47, 60, 74, 88, 102, 117, 133, 150, 169, 190, 214, 242, 275, 315, 365, 430, 520, 640, 820];
const NC = COLS.length, NV = NC * (ROWS + 1), idx = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < NC - 1; c++) { const a = r * NC + c; idx.push(a, a + 1, a + NC, a + 1, a + NC + 1, a + NC); }
const ringGeo = new T.TorusGeometry(14, .75, 6, 24), ringMat = new T.MeshBasicMaterial({ color: 0x7ff5e8 });
const PK = ['sand', 'grass', 'dry', 'rock', 'rock2', 'snow'], pal = {}, tc = new T.Color(); for (const g of REGIONS) g.pal = Object.fromEntries(g.pal.map((c, i) => [PK[i], col(c)])); Object.assign(pal, RG.pal);
const treeM = matte.clone(), stoneM = matte.clone(), landM = new T.ShaderMaterial({ // same look as the standard material, a fraction of the work per pixel
  uniforms: { ls: { value: new T.Color() }, lh: { value: new T.Color() }, lg: { value: new T.Color() }, sd: U.sd, eye: U.eye, hor: U.hor, near: { value: 350 }, far: U.far },
  vertexShader: 'attribute vec3 color;varying vec3 c,q;varying float d;uniform vec3 eye;void main(){c=color;vec4 w=modelMatrix*vec4(position,1.);q=w.xyz-eye;vec4 m=viewMatrix*w;d=-m.z;gl_Position=projectionMatrix*m;}',
  fragmentShader: 'precision highp float;varying vec3 c,q;varying float d;uniform vec3 ls,lh,lg,sd,hor;uniform float near,far;void main(){vec3 n=normalize(cross(dFdx(q),dFdy(q)));gl_FragColor=vec4(mix(c*(ls*max(dot(n,sd),0.)+mix(lg,lh,n.y*.5+.5)),hor,smoothstep(near,far,d)),1.);}' });
const chunks = [], M4 = new T.Matrix4(), V = () => new T.Vector3(), v1 = V(), v2 = V(), v3 = V(), Q = new T.Quaternion(), E = new T.Euler();
class Chunk {
  constructor() {
    this.g = new T.BufferGeometry(); this.g.setAttribute('position', new T.BufferAttribute(new Float32Array(NV * 3), 3)); this.g.setAttribute('normal', new T.BufferAttribute(new Float32Array(NV * 3), 3)); this.g.setAttribute('color', new T.BufferAttribute(new Float32Array(NV * 3), 3)); this.g.setIndex(idx);
    this.m = new T.Mesh(this.g, landM); this.m.frustumCulled = false; this.trees = new T.InstancedMesh(treeGeo, treeM, 90); this.trees.frustumCulled = false;
    this.root = new T.Group(); this.root.add(this.m, this.trees); this.rocks = [0, 1].map(() => { const r = new T.Mesh(rockGeo, stoneM); this.root.add(r); return r; });
    this.ring = new T.Mesh(ringGeo, ringMat); this.root.add(this.ring); scene.add(this.root); this.i = -1e9; this.pillars = [];
  }
  set(i) {
    this.i = i; const s0 = i * LEN, P = this.g.attributes.position.array, K = this.g.attributes.color.array, N = this.g.attributes.normal.array; this.root.position.z = -s0;
    for (let r = 0, n = 0; r <= ROWS; r++) {
      const s = s0 + r * LEN / ROWS, c = C(s), w = W(s);
      for (let k = 0; k < NC; k++, n += 3) {
        const x = c + COLS[k], y = valleyH(x, s), gx = (valleyH(x + 5, s) - y) / 5, gz = (valleyH(x, s + 5) - y) / 5, st = Math.hypot(gx, gz), q = noise(x / 40, s / 40), a = Math.abs(COLS[k]);
        P[n] = x; P[n + 1] = y; P[n + 2] = -(s - s0); const l = Math.hypot(gx, 1, gz); N[n] = -gx / l; N[n + 1] = 1 / l; N[n + 2] = gz / l;
        tc.copy(pal.sand).lerp(q > .5 ? pal.grass : pal.dry, smooth(y, 1.5, 6)); const strata = Math.sin(y * .16 + q * 3) > 0 ? pal.rock : pal.rock2;
        tc.lerp(strata, Math.max(smooth(st, .55, 1), smooth(a, w + 40, w + 95))); tc.lerp(pal.snow, smooth(y + q * 70, RG.snow, RG.snow + 35) * smooth(st, 3.2, 1.6)); tc.offsetHSL(0, 0, (h2(k, r + i * 31) - .5) * .045);
        K[n] = tc.r; K[n + 1] = tc.g; K[n + 2] = tc.b;
      }
    }
    for (const a of ['position', 'color', 'normal']) this.g.attributes[a].needsUpdate = true;
    const rn = k => h2(i * 13 + 7, k); let n = 0;
    for (let k = 0; k < 90 * RG.trees; k++) {
      const s = s0 + rn(k) * LEN, w = W(s), u = (rn(k + 100) < .5 ? -1 : 1) * lerp(w * .42, w + 62, Math.pow(rn(k + 200), .7)), x = C(s) + u, y = valleyH(x, s); if (y < 3) continue;
      const z = .7 + rn(k + 300) * 1.1; M4.compose(v1.set(x, y - .6, -(s - s0)), Q.setFromEuler(E.set(0, rn(k) * 6, 0)), v2.set(z, z * (.9 + rn(k + 400) * .5), z)); this.trees.setMatrixAt(n++, M4);
    }
    this.trees.count = n; this.trees.instanceMatrix.needsUpdate = true;
    if (this.br) { this.root.remove(this.br); this.br.geometry.dispose(); this.br = null; } this.bridge = null; this.pillars = [];
    const open = i > 6;
    if (open && i % 14 === 9) { const s = s0 + 100, hf = W(s) + 105; this.br = new T.Mesh(bridgeGeo(hf), stoneM); this.br.position.set(C(s), 0, -100); this.root.add(this.br); this.bridge = { s, x: C(s), hf }; }
    const np = open && !this.bridge && i % 14 !== 8 ? (rn(1) < .3 ? 1 : 0) + (rn(2) < .1 ? 1 : 0) : 0;
    this.rocks.forEach((m, k) => { m.visible = k < np; if (k >= np) return; const s = s0 + 50 + k * 100, u = (rn(k + 5) < .5 ? -1 : 1) * W(s) * (.12 + .5 * rn(k + 6)), x = C(s) + u, r = 8 + rn(k + 8) * 6, h = 70 + rn(k + 9) * 75; m.position.set(x, -4, -(s - s0)); m.scale.set(r, h, r); m.rotation.y = rn(k) * 6; this.pillars.push({ s, x, r, h }); });
    const has = open && !this.bridge && i % 5 === 2; this.ring.visible = has; this.rp = null;
    if (has) { const s = s0 + 170, x = C(s) + (rn(20) - .5) * W(s) * .9, y = 34 + rn(21) * 70; this.ring.position.set(x, y, -170); this.ring.rotation.y = -Math.atan(slope(s)); this.rp = { s, x, y }; }
  }
}
for (let i = 0; i < AHEAD + 2; i++) chunks.push(new Chunk());
function terrain(all) {
  if (world) return;
  const a = Math.floor((P.s - (G.attract ? 1700 : 120)) / LEN); let done = 0;
  for (let i = a; i <= a + AHEAD + 1; i++) { const c = chunks[((i % chunks.length) + chunks.length) % chunks.length]; if (c.i !== i) { c.set(i); if (!all && ++done > 0) return; } }
}

/* ---------- dogfight arena: a ring of mountains round a city ---------- */
const ASZ = 3408, ACELL = 48, AN = ASZ * 2 / ACELL + 1, EDGE = 2300, CITY = 620, aH = new Float32Array(AN * AN), towers = [], arings = [];
let arena = null;
function arenaShape(x, z) {
  const d = Math.hypot(x, z), town = smooth(d, CITY + 260, CITY), lake = smooth(Math.hypot(x + 1250, z - 350), 620, 380), hill = noise(x / 520 + 7, z / 520 + 3);
  let h = 9 + 26 * noise(x / 240, z / 240) + 150 * smooth(hill, .55, .95); if (RG.mesa) h = terrace(h, 1); if (RG.sea) h -= 34; h = lerp(h, 10, town); h = lerp(h, -9, lake);
  const n = 1 - Math.abs(2 * noise(x / 430 + 40, z / 430) - 1); return h + smooth(d, EDGE, ASZ * .93) * (330 + 420 * n * n + 60 * noise(x / 90, z / 90));
}
function arenaH(x, z) { // reads the same triangles that are drawn
  const u = clamp((x + ASZ) / ACELL, 0, AN - 1.001), w = clamp((z + ASZ) / ACELL, 0, AN - 1.001), i = u | 0, j = w | 0, f = u - i, g = w - j, k = j * AN + i, a = aH[k], b = aH[k + 1], c = aH[k + AN], d = aH[k + AN + 1];
  return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);
}
const inTower = (x, y, z, m) => { if (Math.abs(x) > CITY + 60 || Math.abs(z) > CITY + 60 || y > 190) return null; for (const t of towers) if (Math.abs(x - t.x) < t.w + m && Math.abs(z - t.z) < t.d + m && y < t.top + m) return t; return null; };
let land, lakeM, grove;
function paintArena() { // ground, colours, trees and rings for the current region
  arenaR = RG; const pos = land.geometry.attributes.position.array, co = land.geometry.attributes.color.array;
  for (let j = 0; j < AN; j++) for (let i = 0; i < AN; i++) aH[j * AN + i] = arenaShape(i * ACELL - ASZ, j * ACELL - ASZ);
  for (let j = 0, n = 0; j < AN; j++) for (let i = 0; i < AN; i++, n++) {
    const x = i * ACELL - ASZ, z = j * ACELL - ASZ, y = aH[n], st = Math.hypot((aH[j * AN + Math.min(AN - 1, i + 1)] - y) / ACELL, (aH[Math.min(AN - 1, j + 1) * AN + i] - y) / ACELL), q = noise(x / 170, z / 170), d = Math.hypot(x, z);
    pos[n * 3] = x; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z; tc.copy(pal.sand).lerp(q > .5 ? pal.grass : pal.dry, smooth(y, 1, 7)).lerp(Math.sin(y * .07 + q * 4) > 0 ? pal.rock : pal.rock2, smooth(st, .4, .8)).lerp(pal.snow, smooth(y + q * 80, RG.snow + 125, RG.snow + 195)).lerp(col('#4a3a55'), smooth(d, CITY + 90, CITY - 20) * .85); tc.offsetHSL(0, 0, (h2(i, j) - .5) * .05); co[n * 3] = tc.r; co[n * 3 + 1] = tc.g; co[n * 3 + 2] = tc.b;
  }
  const g = land.geometry; g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals();
  lakeM.scale.set(RG.sea ? 3.2 : 1, 1, RG.sea ? 3.2 : 1); lakeM.position.set(RG.sea ? 0 : -1250, 0, RG.sea ? 0 : 350); let k = 0;
  for (let i = 0; k < 420 * RG.trees && i < 4000; i++) { const a = h2(i, 5) * 6.283, d = CITY + 120 + h2(i, 6) * 1900, x = Math.cos(a) * d, z = Math.sin(a) * d, y = arenaH(x, z), c = 1.6 + h2(i, 7) * 2; if (y > 4 && y < 130) { M4.compose(v1.set(x, y - 1, z), Q.identity(), v2.set(c, c, c)); grove.setMatrixAt(k++, M4); } }
  grove.count = k; grove.instanceMatrix.needsUpdate = true; for (const g of arings) g.m.position.y = Math.max(0, arenaH(g.m.position.x, g.m.position.z)) + 95;
}
function buildArena() {
  arena = new T.Group(); const ix = []; for (let j = 0, n = 0; j < AN; j++) for (let i = 0; i < AN; i++, n++) if (i < AN - 1 && j < AN - 1) ix.push(n, n + AN, n + 1, n + 1, n + AN, n + AN + 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(AN * AN * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(AN * AN * 3), 3)); g.setIndex(ix); land = new T.Mesh(g, landM); land.frustumCulled = false; arena.add(land);
  const lake = new T.Mesh(new T.PlaneGeometry(2200, 2200).rotateX(-Math.PI / 2), water.material); lake.frustumCulled = false; lake.renderOrder = 3; arena.add(lake); lakeM = lake;
  for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) { const x = a * 84, z = b * 84, d = Math.hypot(x, z), k = h2(a + 50, b + 80); if (d > CITY - 30 || k < .24 || a === 0 || b === 0) continue; const h = 24 + 135 * Math.pow(1 - d / CITY, .8) * (.35 + .75 * h2(a + 9, b + 31)) + k * 14; towers.push({ x, z, w: 14 + 9 * h2(a, b + 7), d: 14 + 9 * h2(a + 3, b), top: 8 + h, h }); }
  const cn = document.createElement('canvas'); cn.width = 64; cn.height = 256; const x2 = cn.getContext('2d'); x2.fillStyle = '#000'; x2.fillRect(0, 0, 64, 256); for (let y = 4; y < 252; y += 8) for (let x = 4; x < 60; x += 8) { const k = h2(x, y); if (k > .5) { x2.fillStyle = k > .93 ? '#ff6fb5' : k > .8 ? '#7ff5e8' : '#ffd9a0'; x2.globalAlpha = .35 + .65 * h2(y, x); x2.fillRect(x, y, 4, 5); } }
  const glowT = new T.CanvasTexture(cn), wall = new T.MeshLambertMaterial({ color: 0x6b5a7c, emissive: 0xffffff, emissiveMap: glowT, emissiveIntensity: .85 }), box = new T.BoxGeometry(1, 1, 1), tm = new T.InstancedMesh(box, wall, towers.length), cap = new T.InstancedMesh(box, new T.MeshBasicMaterial({ color: 0xffffff }), towers.length);
  towers.forEach((t, i) => { M4.compose(v1.set(t.x, 8 + t.h / 2 - 3, t.z), Q.identity(), v2.set(t.w * 2, t.h + 6, t.d * 2)); tm.setMatrixAt(i, M4); M4.compose(v1.set(t.x, t.top + .6, t.z), Q, v2.set(t.w * 2 + 1.4, 1.5, t.d * 2 + 1.4)); cap.setMatrixAt(i, M4); cap.setColorAt(i, col(['#5fe3d6', '#ff4fa3', '#ffb060'][i % 3])); });
  tm.frustumCulled = cap.frustumCulled = false; arena.add(tm, cap);
  grove = new T.InstancedMesh(treeGeo, treeM, 420); grove.frustumCulled = false; arena.add(grove);
  for (const [x, z] of [[1050, 250], [-350, -1250], [200, 1150], [-1150, 380]]) { const m = new T.Mesh(ringGeo, ringMat); m.scale.setScalar(1.7); m.position.set(x, 95, z); arena.add(m); arings.push({ m, cd: 0 }); }
  scene.add(arena); paintArena();
}
function setRegion(i) {
  const g = REGIONS[i]; if (g === RG) return; RG = g; Object.assign(pal, g.pal); treeM.color.setRGB(...g.tree); stoneM.color.setRGB(...g.stone); for (const c of chunks) c.i = -1e9; if (!world) terrain(true);
}
function setWorld(n, reg = 0) {
  setRegion(reg); if (n && !arena) buildArena(); else if (n && arenaR !== RG) paintArena(); const was = world; world = n; if (arena) arena.visible = !!n; water.visible = !n; for (const c of chunks) c.root.visible = !n; if (was === n) return;
  Object.assign(P, n ? { x: 0, y: 210, s: -1750, yaw: 0 } : { x: C(700), y: 70, s: 700, yaw: 0 }, { pitch: 0, roll: 0, yr: 0, push: 0, safe: 3 }); camYaw = 0; camP = 0; for (const f of foes) f.dead = 2; if (!n) terrain(true);
}

/* ---------- weather ---------- */
const WX = { none: { far: 1, near: 1, gust: 0, a: 0 }, sand: { far: .44, near: .2, gust: 11, a: .5, col: '#ffe6b8', wind: [46, -3, 14], len: .03 }, snow: { far: .42, near: .2, gust: 8, a: .85, col: '#ffffff', wind: [16, -14, 5], len: .013 }, rain: { far: .56, near: .4, gust: 9, a: .5, col: '#bcd6f5', wind: [12, -75, 3], len: .03 } };
let wx = WX.none, fk = [1, 1], boltT = 5; const NW = 800, BOX = 110;
const wxU = { cam: { value: new T.Vector3() }, off: { value: new T.Vector3() }, streak: { value: new T.Vector3() }, tint: { value: col('#fff') }, a: { value: 0 } };
const wxM = (() => {
  const g = new T.BufferGeometry(), b = new Float32Array(NW * 6), e = new Float32Array(NW * 2); for (let i = 0; i < NW; i++) { for (let k = 0; k < 3; k++) b[i * 6 + k] = b[i * 6 + 3 + k] = Math.random(); e[i * 2 + 1] = 1; } g.setAttribute('position', new T.BufferAttribute(b, 3)); g.setAttribute('end', new T.BufferAttribute(e, 1));
  const m = new T.LineSegments(g, new T.ShaderMaterial({ uniforms: wxU, transparent: true, depthWrite: false,
    vertexShader: `attribute float end;uniform vec3 cam,off,streak;varying float f;void main(){vec3 p=mod(position*${BOX}.+off-cam,${BOX}.)-${BOX / 2}.;f=smoothstep(${BOX / 2}.,${BOX / 5}.,length(p))*(1.-end*.7);gl_Position=projectionMatrix*viewMatrix*vec4(p+cam+streak*end,1.);}`,
    fragmentShader: 'uniform vec3 tint;uniform float a;varying float f;void main(){gl_FragColor=vec4(tint,a*f);}' })); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; scene.add(m); return m;
})();
const bolt = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(42), 3)), new T.LineBasicMaterial({ color: 0xe6f0ff, fog: false, transparent: true })); bolt.frustumCulled = false; bolt.visible = false; scene.add(bolt);
function setWeather(k) { wx = WX[k || 'none']; if (wx.a) { wxU.tint.value.set(wx.col); } boltT = 4; }
function weather(dt) {
  const k = ease(.9, dt); fk[0] = lerp(fk[0], wx.far, k); fk[1] = lerp(fk[1], wx.near, k); scene.fog.far = U.far.value = (world ? 3500 : 2150) * fk[0]; scene.fog.near = (world ? 700 : 350) * fk[1];
  wxU.a.value = lerp(wxU.a.value, wx.a, k); wxM.visible = wxU.a.value > .02; U.fl.value *= Math.exp(-6 * dt); if (U.fl.value < .01) U.fl.value = 0; bolt.visible = U.fl.value > .16;
  if (!wx.a) return; const w = wx.wind, o = wxU.off.value; o.set((o.x + w[0] * dt) % BOX, (o.y + w[1] * dt) % BOX, (o.z + w[2] * dt) % BOX); wxU.cam.value.copy(cam.position); wxU.streak.value.set(w[0] - P.vx, w[1] - P.vy, w[2] + P.vs).multiplyScalar(wx.len);
  if (G.on && !G.dead) P.x += Math.sin(U.t.value * .7) * Math.sin(U.t.value * 1.9 + 1) * wx.gust * dt;
  if (wx === WX.rain && G.on && (boltT -= dt) <= 0) { // one soft flash, never a strobe
    boltT = R(10, 5); U.fl.value = calm ? 0 : .42; const a = camYaw + R(.7, -.7), d = 1100, x = cam.position.x + Math.sin(a) * d, z = cam.position.z - Math.cos(a) * d, q = bolt.geometry.attributes.position; let bx = x + R(120, -120);
    for (let i = 0; i < 14; i++) { q.setXYZ(i, bx, 620 - i * 46, z); bx += R(46, -46); } q.needsUpdate = true; setTimeout(() => hiss(2, 420, .5, 50), 500);
  }
}

/* ---------- particles ---------- */
class Puffs {
  constructor(n, add) {
    this.n = n; this.k = 0; this.d = Array.from({ length: n }, () => ({ l: 0 })); this.a = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.z = new Float32Array(n);
    const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.a, 3)); g.setAttribute('tint', new T.BufferAttribute(this.c, 4)); g.setAttribute('sz', new T.BufferAttribute(this.z, 1));
    this.u = { scale: { value: 400 } };
    const m = new T.Points(g, new T.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: 'attribute vec4 tint;attribute float sz;varying vec4 c;uniform float scale;void main(){c=tint;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(sz*scale/max(-p.z,1.),300.);gl_Position=projectionMatrix*p;if(sz<=0.)gl_Position=vec4(9.,9.,9.,1.);}',
      fragmentShader: add ? 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-d);gl_FragColor=vec4(mix(c.rgb,vec3(1.),a*a*.7),c.a*a*a*1.6);}' : 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c.rgb*(1.12-gl_PointCoord.y*.35),c.a*smoothstep(1.,.35,d));}'
    })); m.frustumCulled = false; m.renderOrder = add ? 6 : 5; scene.add(m);
  }
  add(p, v, life, a, b, c, al = 1, drag = 1, grav = 0) { const o = this.d[this.k = (this.k + 1) % this.n]; o.x = p.x; o.y = p.y; o.z = p.z; o.vx = v.x; o.vy = v.y; o.vz = v.z; o.l = o.L = life; o.a = a; o.b = b; o.c = c; o.al = al; o.d = drag; o.g = grav; }
  step(dt) {
    for (let i = 0; i < this.n; i++) {
      const o = this.d[i]; if (o.l <= 0) { this.z[i] = 0; continue; } o.l -= dt; const f = Math.max(0, 1 - o.d * dt); o.vx *= f; o.vy = o.vy * f - o.g * dt; o.vz *= f; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const t = 1 - Math.max(0, o.l / o.L);
      this.a[i * 3] = o.x; this.a[i * 3 + 1] = o.y; this.a[i * 3 + 2] = o.z; this.z[i] = o.l > 0 ? lerp(o.a, o.b, Math.sqrt(t)) : 0; this.c.set(o.c, i * 4); this.c[i * 4 + 3] = o.al * (1 - t);
    }
    for (const a of ['position', 'tint', 'sz']) this.g.attributes[a].needsUpdate = true;
  }
}
const glow = new Puffs(700, true), smoke = new Puffs(700, false);
const FIRE = [1, .45, .12], HOT = [1, .8, .45], SM = [.93, .86, .82], PINK = [1, .22, .6], DK = [.24, .16, .2], TEAL = [.4, 1, .9], WHITE = [1, .95, .85];
const rv = (n) => v3.set(R(n, -n), R(n, -n), R(n, -n));
function boom(p, k = 1, vz = 0) {
  glow.add(p, v1.set(0, 0, vz), .35, 30 * k, 95 * k, HOT, 1);
  for (let i = 0; i < 20 * k; i++) { rv(48 * k); v3.z += vz; glow.add(p, v3, R(.9, .35), 11 * k, 3, i % 3 ? FIRE : HOT, 1, 1.5); }
  for (let i = 0; i < 12 * k; i++) { rv(24 * k); v3.z += vz; v3.y += 8; smoke.add(p, v3, R(2, 1), 9 * k, 34 * k, DK, .75, 1.2, -3); }
  for (let i = 0; i < 12; i++) { rv(110 * k); v3.z += vz; glow.add(p, v3, R(.8, .3), 2.4, 1, HOT, 1, .6, 40); }
}

/* ---------- sound ---------- */
let AC, master, eng, engF, nb;
function audio() {
  if (AC) { AC.resume && AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = save.snd ? .5 : 0; const cmp = AC.createDynamicsCompressor(); master.connect(cmp); cmp.connect(AC.destination);
    nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = AC.createBufferSource(); n.buffer = nb; n.loop = true; engF = AC.createBiquadFilter(); engF.type = 'bandpass'; engF.frequency.value = 320; engF.Q.value = .5; eng = AC.createGain(); eng.gain.value = 0; n.connect(engF); engF.connect(eng);
    const o = AC.createOscillator(), og = AC.createGain(), lp = AC.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 62; lp.frequency.value = 190; og.gain.value = .35; o.connect(lp); lp.connect(og); og.connect(eng); eng.connect(master); n.start(); o.start();
  } catch (e) { AC = null; }
}
const env = (n, d, v) => { const g = AC.createGain(), t = AC.currentTime; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); n.connect(g); g.connect(master); n.start(t); n.stop(t + d); };
function tone(f, d, v = .2, f2 = f, type = 'square') { if (!AC || !save.snd) return; const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, AC.currentTime); o.frequency.exponentialRampToValueAtTime(f2, AC.currentTime + d); env(o, d, v); }
function hiss(d, f, v, f2 = f) { if (!AC || !save.snd) return; const n = AC.createBufferSource(), q = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime; n.buffer = nb; q.type = 'lowpass'; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f2, t + d); n.connect(q); q.connect(g); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); g.connect(master); n.start(t, Math.random()); n.stop(t + d); }

/* ---------- steering ---------- */
const inp = { x: 0, y: 0, rx: 0, ry: 0, fire: false, keys: {}, drag: null, mouse: null };
const gy = { live: false, a: 0, b: 0, g: 0, ang: 0, rx: 0, ry: 0, rq: null, reads: 0 };
const D2R = Math.PI / 180, touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1;
function onTilt(e) { if (e.beta == null) return; gy.a = (e.alpha || 0) * D2R; gy.b = e.beta * D2R; gy.g = e.gamma * D2R; gy.reads++; if (!gy.live) { gy.live = true; pickAngle(); level(); } }
const upv = () => [-Math.cos(gy.b) * Math.sin(gy.g), Math.sin(gy.b), Math.cos(gy.b) * Math.cos(gy.g)]; // "up" in phone axes
let lastAng = null;
function pickAngle() { // which way round the screen is held
  const u = upv(); let a = 0;
  if (vw > vh) { if (Math.abs(u[0]) > .12) a = u[0] > 0 ? 90 : 270; else a = ((window.orientation ?? screen.orientation?.angle ?? 90) + 360) % 360 || 90; }
  gy.ang = a * D2R; if (lastAng !== null && lastAng !== a) level(); lastAng = a;
}
function read() { const u = upv(), c = Math.cos(gy.ang), s = Math.sin(gy.ang), x = u[0] * c - u[1] * s, y = u[0] * s + u[1] * c; return [Math.asin(clamp(x, -1, 1)), Math.atan2(y, u[2])]; }
function quat() { const [x, y, z] = [gy.b / 2, gy.g / 2, gy.a / 2], cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z); return new T.Quaternion(sx * cy * cz - cx * sy * sz, cx * sy * cz + sx * cy * sz, cx * cy * sz + sx * sy * cz, cx * cy * cz - sx * sy * sz); }
function level() { [gy.rx, gy.ry] = read(); gy.rq = quat().conjugate(); inp.x = inp.y = 0; }
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), curve = v => { const a = Math.abs(v); return a < .04 ? 0 : Math.sign(v) * Math.pow(Math.min(1, (a - .04) / .96), 1.25); };
const useTilt = () => save.mode !== 'drag' && gy.live;
function steer(dt) {
  let x = 0, y = 0; const k = inp.keys, kx = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), ky = (k.ArrowUp || k.KeyW ? 1 : 0) - (k.ArrowDown || k.KeyS ? 1 : 0);
  if (kx || ky) { x = kx; y = ky; inp.mouse = null; }
  else if (useTilt()) {
    const [a, b] = read(), rng = 26 * D2R / save.sens; y = curve(wrap(b - gy.ry) / (rng * .8)) * save.inv;
    if (save.mode === 'turn') { const q = quat().multiply(gy.rq); x = curve(-wrap(2 * Math.atan2(q.z, q.w)) / rng); } else x = curve(-(a - gy.rx) / rng);
  } else if (inp.drag) { x = curve(inp.drag.dx / 80); y = curve(-inp.drag.dy / 70); }
  else if (inp.mouse && !touch) { x = curve(inp.mouse[0] * 1.5); y = curve(-inp.mouse[1] * 1.6); }
  const f = ease(13, dt); inp.x += (clamp(x, -1, 1) - inp.x) * f; inp.y += (clamp(y, -1, 1) - inp.y) * f;
}
let perms = null, pstate = null;
Promise.resolve(window.claude?.use?.('permissions')).then(async p => { perms = p || null; if (p) try { pstate = await p.state('motion'); } catch (e) {} }).catch(() => {});
async function askTilt() { // must start inside a tap
  if (gy.live) return true; let asked = false; const O = window.DeviceOrientationEvent; if (!O) return false;
  if (perms && pstate !== 'granted' && pstate !== 'unavailable') { note('Allow motion when asked. The page reloads, then tap Fly once more.'); asked = true; try { await perms.request(['motion']); pstate = await perms.state('motion'); } catch (e) {} }
  if (O.requestPermission) { try { if (await O.requestPermission() !== 'granted') return false; } catch (e) { return asked && pstate === 'granted' ? 'again' : false; } }
  addEventListener('deviceorientation', onTilt); for (let i = 0; i < 12 && !gy.live; i++) await new Promise(r => setTimeout(r, 100)); return gy.live;
}

/* ---------- actors ---------- */
const P = { x: 0, y: 60, s: 0, yaw: 0, pitch: 0, roll: 0, v: 150, vx: 0, vy: 0, vs: 150, push: 0, safe: 0, yr: 0 };
const G = { on: false, paused: false, dead: 0, attract: true };
const fwd = V(), pos = V();
const ship = new T.Group(), body = new T.Mesh(JETS[0].geo, paint); body.rotation.order = 'YXZ'; ship.add(body); scene.add(ship);
const flameG = new T.ConeGeometry(.42, 5, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, 2.5), flameM = new T.MeshBasicMaterial({ color: 0xffa060, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
const flames = [-.72, .72].map(x => { const m = new T.Mesh(flameG, flameM); m.position.set(x, 0, 8); body.add(m); return m; });
const shade = new T.Mesh(new Build().slab([[0, 0, -8], [1.5, 0, -2], [6, 0, 3], [6, 0, 4.4], [0, 0, 7]], [0, .01, 0], '#000').slab([[0, 0, -8], [-1.5, 0, -2], [-6, 0, 3], [-6, 0, 4.4], [0, 0, 7]], [0, .01, 0], '#000').done(), new T.MeshBasicMaterial({ color: 0x1c0f22, transparent: true, opacity: .4, depthWrite: false })); scene.add(shade);
const trimM = new T.MeshBasicMaterial({ color: 0x5fe3ff, side: T.DoubleSide }), trim = new T.Mesh(JETS[0].trim, trimM); body.add(trim);
const bubble = new T.Mesh(new T.IcosahedronGeometry(10.5, 2), new T.MeshBasicMaterial({ color: 0x5fe3ff, wireframe: true, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); bubble.scale.set(1, .6, 1.05); ship.add(bubble);
const beamG = new T.CylinderGeometry(1, 1, 1, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5);
class Beam { // a glowing line between two points
  constructor(c) { this.o = new T.Group(); for (const [w, k, a] of [[1, c, .42], [.4, 0xffffff, .95]]) { const m = new T.Mesh(beamG, new T.MeshBasicMaterial({ color: k, transparent: true, opacity: a, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); m.scale.set(w, w, 1); m.frustumCulled = false; this.o.add(m); } this.o.renderOrder = 7; this.off(); scene.add(this.o); }
  set(a, b, w) { this.o.visible = true; this.o.position.copy(a); this.o.lookAt(b); this.o.scale.set(w, w, a.distanceTo(b)); }
  off() { this.o.visible = false; }
}
const mine2 = [new Beam(0x37d9ff), new Beam(0x37d9ff)], bossBeam = new Beam(0xff2f8a);
const TR = 160, tracer = new T.InstancedMesh(new T.BoxGeometry(.4, .4, 11), new T.MeshBasicMaterial({ color: 0xffffff }), TR); tracer.frustumCulled = false; scene.add(tracer);
let foes = [], rockets = [], shots = [], flares = [], orbs = [], pool = { jet: [], sam: [], boss: [], rk: [], dep: [], bmb: [] };
const make = (k, g, sc) => { let m = pool[k].pop(); if (!m) { m = new T.Mesh(g, paint); m.rotation.order = 'YXZ'; if (k === 'jet' || k === 'boss' || k === 'bmb') m.add(new T.Mesh(k === 'jet' ? foeTrim : bossTrim, pink)); m.scale.setScalar(sc); scene.add(m); } m.visible = true; return m; };
const free = (k, m) => { m.visible = false; pool[k].push(m); };
const SCALE = { jet: 1.9, sam: 1.35, boss: 1.35, dep: 1.7, bmb: .85 };
const ally = new T.Mesh(allyGeo, paint); ally.rotation.order = 'YXZ'; ally.visible = false; ally.scale.setScalar(1.25); scene.add(ally);
const gateNext = new T.MeshBasicMaterial({ color: 0xffd36b }), gateLater = new T.MeshBasicMaterial({ color: 0xc98a3a }), gateMesh = Array.from({ length: 12 }, () => { const m = new T.Mesh(ringGeo, gateLater); m.visible = false; m.rotation.order = 'YXZ'; scene.add(m); return m; });
const JHP = 7, JHP2 = 38, BHP = 100;
const DIFF = [{ dmg: 20, gap: 1.45, max: -1 }, { dmg: 30, gap: 1, max: 0 }, { dmg: 42, gap: .72, max: 1 }];

/* ---------- upgrades ---------- */
const PRICE = [100, 300, 700], FR = 360;
const LASER = { wait: 10, burst: [2, 2, 2.5, 3], dmg: [2, 1.9, 36, 50] }; // seconds to recharge, seconds of fire, damage per bolt (or per second for each beam)
const UPS = {
  gun: ['Laser', 'Pulse laser', ['Twin laser. Two bolts every shot', 'Beam laser. A constant beam that cuts through everything', 'Heavy beam. Wider, stronger, and burns for 3 seconds']],
  msl: ['Homing missiles', 'One per launch', ['Two per launch', 'Three per launch, spread over your targets', 'A swarm of five per launch']],
  shd: ['Energy shield', 'None', ['Soaks up 35 damage, then recharges', 'Soaks up 65 damage', 'Soaks up 100 damage']],
  eng: ['Ion engine', 'Standard turning', ['Turns 8% faster', 'Turns 16% faster', 'Turns 24% faster']],
  hul: ['Armor', 'Standard hull', ['25 more hull', '50 more hull', '75 more hull']],
  flr: ['Flares', 'Standard flares', ['One extra flare', 'Two extra flares', 'Three extra, and each drop sends a pulse that destroys missiles']],
};
function build() { const j = JETS[save.jet], u = save.up; return { ...j, hull: j.hull + 25 * u.hul, flares: j.flares + u.flr, turn: j.turn * (1 + .08 * u.eng), shield: [0, 35, 65, 100][u.shd], gun: u.gun, vol: [1, 2, 3, 5][u.msl], msl: 3 }; }
function dress() { const j = G.jet = build(); body.geometry = j.geo; trim.geometry = j.trim; trim.visible = j.gun > 0; trimM.color.set(['#fff', '#b9a0ff', '#37d9ff', '#ffffff'][j.gun]); flameM.color.set(save.up.eng ? '#57c8ff' : '#ffa060'); return j; }
const earn = n => { save.cash += n; G.cash = (G.cash || 0) + n; store(); };
function buy(k) {
  const l = save.up[k]; if (l >= 3 || save.cash < PRICE[l]) return false; const was = build(); save.cash -= PRICE[l]; save.up[k]++; store(); const j = dress();
  if (G.on) { G.hull += j.hull - was.hull; G.fl += j.flares - was.flares; G.sh = j.shield; } tone(520, .3, .18, 1560, 'triangle'); shop(); return true;
}

/* ---------- rounds ---------- */
const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
const VALLEY = [ // rounds 1 to 10: type, jets, region, sky, weather
  ['fight', 1, 0, 0], ['fight', 2, 0, 1], ['race', 0, 1, 5], ['fight', 3, 1, 6, 'sand'], ['fight', 3, 0, 4], ['strike', 2, 2, 7], ['escort', 3, 2, 8, 'snow'], ['fight', 5, 3, 9], ['race', 2, 3, 10, 'rain'], ['fight', 4, 0, 4]];
const SKY = [ // rounds 11 to 20, then round again with more enemies
  ['fight', 2, 0, 2], ['defend', 1, 1, 5], ['fight', 3, 1, 6, 'sand'], ['strike', 2, 2, 7], ['fight', 2, 0, 4], ['escort', 3, 3, 9], ['fight', 4, 3, 10, 'rain'], ['defend', 2, 2, 8, 'snow'], ['race', 0, 0, 3], ['fight', 3, 0, 4]];
function plan(n) {
  const air = n > 10 ? 1 : 0, lap = air ? Math.floor((n - 11) / 10) : 0, [type, jets, reg, sky, wx] = air ? SKY[(n - 11) % 10] : VALLEY[n - 1], boss = n % 5 === 0;
  return { type, air, boss, jets: type === 'race' ? jets : Math.min(6, jets + lap), reg, sky, wx, lap, sam: (n === 4 || n > 5 && type !== 'race') && !(air && n < 13), plasma: n >= 3, gates: type === 'race' ? 12 : 0, need: type === 'race' ? (air ? 12 : 8) : type === 'strike' ? (air ? 4 : 5) : 0, bombers: type === 'defend' ? 3 + (n > 12 ? 1 : 0) + lap : 0 };
}
const jetsText = (p, n) => p.jets ? `${NUM[p.jets]} enemy jet${p.jets > 1 ? 's' : ''}` : '';
function brief(n) { // one line on where you are and what to do
  const p = plan(n), at = [REGIONS[p.reg].name, { sand: 'sandstorm', snow: 'blizzard', rain: 'thunderstorm' }[p.wx]].filter(Boolean).join(' ');
  const what = { race: p.air ? 'Night race. Fly through all 12 gates before time runs out' : `Canyon race. Fly through ${p.need} of 12 gates`, strike: `Base strike. Destroy ${p.need} targets`, escort: `Escort. Protect the transport from ${jetsText(p).toLowerCase()}`, defend: `Defend the city. Stop ${NUM[p.bombers].toLowerCase()} bombers` }[p.type]
    || `${p.air ? 'Dogfight. ' : ''}${jetsText(p)}${p.boss ? ' and the Dreadnought' : n === 11 ? ' in the open sky' : p.sam && !p.air ? ', launchers on the ground' : ''}`;
  return at ? `${at}. ${what}` : what;
}
// seconds to beat for the Fast medal
const par = n => { const p = plan(n); return p.type === 'race' ? (p.air ? 55 : 28) : p.type === 'strike' ? (p.air ? 80 : 32) : p.type === 'defend' ? 45 + 12 * p.bombers : p.type === 'escort' ? 12 + 13 * p.jets : p.air ? 14 + 15 * p.jets + (p.boss ? 60 : 0) : 8 + 9 * p.jets + (p.boss ? 40 : 0); };
function startRound(n) {
  clear(); const p = G.plan = plan(n); Object.assign(G, { round: n, phase: 'intro', pt: 0, queue: p.jets, bossDue: p.boss, next: 0, sam: 5, fl: G.jet.flares, ms: G.jet.msl, sh: G.jet.shield, lz: 0, lc: 0, slow: 0, roll: 0, rollCd: 0, boost: 0, rt: 0, shot: 0, hits: 0, hurtR: 0, have: 0, gi: 0, gates: [], ally: null, city: 100, bq: p.bombers, bt: 0, dn: 0, ds: 0, clock: p.type === 'race' && p.air ? 100 : 0, medals: null, nj: 0 });
  time = p.sky; setWorld(p.air, p.reg); setWeather(p.wx); save.reach = Math.max(save.reach, n); store();
  if (p.type === 'race') {
    if (p.air) { Object.assign(P, { x: 0, y: 220, s: -1800, yaw: 0, pitch: 0, yr: 0 }); camYaw = 0; }
    for (let i = 0; i < 12; i++) {
      const g = { ok: 0 }; if (p.air) { const a = i * .5236, r = 1230 + 130 * Math.sin(i * 1.7); g.x = Math.sin(a) * r; g.s = -Math.cos(a) * r; g.y = Math.max(0, arenaH(g.x, -g.s)) + 110 + 55 * Math.sin(i * 1.1); g.yaw = i ? a + Math.PI / 2 : .5; } // round the city
      else { g.s = Math.ceil((P.s + 700) / LEN) * LEN + i * LEN * 2; g.x = C(g.s) + Math.sin(i * 1.9 + n) * W(g.s) * .42; g.y = 66 + 30 * Math.sin(i * 1.3 + n * 2); g.yaw = Math.atan(slope(g.s)); }
      const m = gateMesh[i]; m.visible = true; m.material = i ? gateLater : gateNext; m.scale.setScalar(p.air ? 2.7 : 1.4); m.position.set(g.x, g.y, -g.s); m.rotation.set(0, -g.yaw, 0); g.m = m; G.gates.push(g);
    }
  }
  if (p.type === 'escort') { G.ally = { hp: 100, p: V().set(P.x, P.y + 20, -P.s - 200), v: V(), f: V().set(0, 0, -1), yaw: 0, sp: 150, a: 0, t: 0 }; ally.visible = true; }
  say(`Round ${n}`, brief(n), p.type === 'fight' && n !== 11 ? 3 : 4.4); tone(440, .3, .15, 880, 'triangle');
}
const alive = k => foes.filter(f => f.k === k && !f.dead).length;
const left = () => G.queue + (G.bossDue ? 1 : 0) + foes.filter(f => (f.k === 'jet' || f.k === 'boss') && !f.dead).length;
function goal() { // the line under the round number
  if (G.phase === 'clear') return 'Clear'; if (G.phase === 'failed') return 'Failed'; const p = G.plan;
  return p.type === 'race' ? (p.air ? `${G.have} of 12, ${Math.max(0, Math.ceil(G.clock))} s` : `${G.have} of ${p.need} gates`) : p.type === 'strike' ? `${Math.max(0, p.need - G.have)} targets left` : p.type === 'defend' ? `${G.bq + alive('bmb')} bombers left` : `${left()} left`;
}
const charge = x => { if (G.slow > 0) return; const was = G.sm; G.sm = Math.min(1, G.sm + x); if (was < 1 && G.sm === 1) { tone(880, .3, .16, 1760, 'triangle'); if (!(save.tip & 2)) { save.tip |= 2; store(); say('', 'Slow-mo is ready', 2); } } };
function roll(d) { // quick dodge that turns plasma back on whoever fired it
  if (!G.on || G.paused || G.dead || G.rollCd > 0) return; G.roll = ROLL; G.rollCd = 1.3; G.rdir = d < 0 ? -1 : 1; hiss(.45, 1800, .4, 300);
}
const ROLL = .55;
function slowmo() { if (!G.on || G.paused || G.dead || G.slow > 0) return; if (G.sm < 1) { tone(180, .12, .15); return; } G.sm = 0; G.slow = 5; G.msCd = 0; tone(700, .8, .25, 120, 'sine'); }
function gateStep(ps) { // called as you move, for races
  if (!G.gates || !G.gates.length || G.phase === 'failed' || G.phase === 'clear') return; const air = G.plan.air;
  while (G.gi < 12) {
    const g = G.gates[G.gi], hit = air ? v1.set(P.x, P.y, -P.s).distanceTo(g.m.position) < 40 : ps < g.s && P.s >= g.s; if (!hit) break; const ok = air || Math.hypot(P.x - g.x, P.y - g.y) < 23; g.ok = ok; G.gi++; g.m.visible = false; if (G.gi < 12) G.gates[G.gi].m.material = gateNext;
    if (ok) { G.have++; G.boost = 1; charge(.08); points(120, 'Gate'); tone(660 + G.have * 60, .22, .2, 1500, 'triangle'); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28; glow.add(v2.set(g.x + Math.cos(a) * 19, g.y + Math.sin(a) * 19, -g.s), v3.set(Math.cos(a) * 30, Math.sin(a) * 30, -P.vs * .9), .6, 7, 1, HOT); } } else { say('', 'Missed', .9); tone(220, .2, .15); }
  }
}
function allyStep(dt) {
  const a = G.ally; if (!a || a.hp <= 0) return; a.t += dt; v1.copy(a.p);
  if (world) { a.a += dt * 118 / 1250; a.p.set(Math.sin(a.a) * 1250, 300 + 25 * Math.sin(a.t * .3), Math.cos(a.a) * 1250); a.yaw = a.a + Math.PI / 2; ally.rotation.set(0, -a.yaw, .15); }
  else { const s = P.s + 165 + 25 * Math.sin(a.t * .4), w = W(s); let u = Math.sin(a.t * .55) * w * .3; a.p.set(lerp(a.p.x, C(s) + u, ease(2, dt)), lerp(a.p.y, 98 + 12 * Math.sin(a.t * .7), ease(1.5, dt)), -s); a.yaw = Math.atan(slope(s)); ally.rotation.set(0, -a.yaw, 0); }
  if (a.t > dt * 1.5) a.v.copy(a.p).sub(v1).multiplyScalar(1 / dt); a.f.set(Math.sin(a.yaw), 0, -Math.cos(a.yaw)); a.sp = world ? 118 : P.v; ally.position.copy(a.p);
  if (a.hp < 45) smoke.add(a.p, v2.copy(a.v).multiplyScalar(.6), 1, 3, 14, DK, .5, 1);
}
function strikeAlly(n) { const a = G.ally; if (!a || a.hp <= 0 || G.phase !== 'fight') return; a.hp -= n; if (a.hp <= 0) { a.hp = 0; ally.visible = false; boom(a.p, 2.4, world ? 0 : -P.vs * .7); hiss(1.6, 1300, .9, 50); } }
const RANKS = ['Fast', 'Untouched', 'Sharp'];
function judge() { // up to three medals for the round
  const p = G.plan, q = par(G.round), acc = G.shot ? Math.min(1, G.hits / G.shot) : 1, race = p.type === 'race', sharp = race ? (p.air ? G.clock >= 60 : G.have === 12) : acc >= .3;
  const got = [G.rt <= q, !G.hurtR, sharp], why = [`${G.rt.toFixed(0)} s, target ${q} s`, got[1] ? 'No hull damage' : 'You took hull damage', race ? (p.air ? `${Math.floor(G.clock)} s to spare, target 60` : `${G.have} of 12 gates`) : G.shot ? `${Math.round(acc * 100)}% of cannon shots hit, target 30%` : 'No cannon shots wasted'];
  save.med[G.round] = (save.med[G.round] || 0) | got.reduce((a, g, i) => a | (g ? 1 << i : 0), 0); G.medals = { got, why }; const n = got.filter(Boolean).length; G.mc += n; return n;
}
const bits = b => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1), medalCount = () => Object.values(save.med).reduce((a, b) => a + bits(b), 0);
function endRound(ok, why) {
  if (G.phase !== 'fight') return; G.phase = ok ? 'clear' : 'failed'; G.pt = 0; G.slow = 0; for (const m of rockets) if (!m.mine) { boom(m.p, .6, -P.vs * .5); m.boomed = 2; } orbs = []; for (const m of gateMesh) m.visible = false;
  if (ok) { const n = 50 + 25 * G.round, m = judge(); earn(n + m * 30); points(200 * G.round); say(`Round ${G.round} clear`, `${n + m * 30} salvage, ${m || 'no'} medal${m === 1 ? '' : 's'}`, 3); tone(660, .5, .2, 1320, 'triangle'); }
  else { say('Mission failed', why, 3); tone(300, .8, .2, 90, 'sawtooth'); }
}
function rounds(dt, df) {
  G.pt += dt; if (G.dead) return; const p = G.plan;
  if (G.phase === 'intro') { if (G.pt > 2.2) { G.phase = 'fight'; G.pt = 0; if (G.round >= 2 && !(save.tip & 1)) { save.tip |= 1; store(); say('', touch ? (useTilt() ? 'Swipe sideways to barrel roll' : 'Double-tap to barrel roll') : 'Press R to barrel roll', 3); } } }
  else if (G.phase === 'fight') {
    G.rt += dt; G.next -= dt; if (G.next <= 0) { if (G.bossDue) { G.bossDue = false; spawn('boss'); G.next = 2; } else if (G.queue && alive('jet') < (world ? 5 : 4)) { G.queue--; spawn('jet'); G.next = 1.5; } }
    if (p.sam && (G.sam -= dt) <= 0) { G.sam = R(10, 6) * df.gap * (p.type === 'strike' ? 1.5 : 1); if (!world || alive('sam') < 2) spawn('sam'); }
    if (p.type === 'strike') { if (world) while (G.dn < 6) spawn('dep'); else { G.ds = Math.max(G.ds, P.s + 700); while (G.dn < 14 && G.ds < P.s + 1700) { spawn('dep'); G.ds += 430; } } if (G.have >= p.need) endRound(true); else if (!world && G.dn >= 14 && !alive('dep')) endRound(false, 'Too many targets got past you'); }
    else if (p.type === 'race') { if (G.have >= 12 || G.gi >= 12 && G.have >= p.need) endRound(true); else if (G.gi >= 12) endRound(false, `You needed ${p.need} gates`); else if (p.air && (G.clock -= dt) <= 0) endRound(false, 'Out of time'); }
    else if (p.type === 'defend') { if (G.bq && (G.bt -= dt) <= 0) { G.bq--; G.bt = 9 * df.gap; spawn('bmb'); } if (G.city <= 0) endRound(false, 'The city was lost'); else if (!G.bq && !alive('bmb')) endRound(true); }
    else if (p.type === 'escort' && G.ally.hp <= 0) endRound(false, 'The transport was shot down');
    else if (!left()) endRound(true);
  } else { P.safe = Math.max(P.safe, .5); if (G.pt > 2.6) { const ok = G.phase === 'clear'; G.paused = true; inp.fire = false; inp.drag = null; for (const b of mine2) b.off(); shopFrom = ok ? 'round' : 'failed'; G.hull = Math.min(G.jet.hull, G.hull + 35); shop(); show('shop'); if (eng) eng.gain.value = 0; } }
}
function nextRound() { dress(); if (gy.live) { pickAngle(); level(); } inp.mouse = inp.drag = null; inp.keys = {}; G.paused = false; P.safe = 2; startRound(G.round + (shopFrom === 'failed' ? 0 : 1)); show('play'); }

function spawn(k) {
  const s = P.s + (k === 'sam' ? 1500 : 820), w = W(s);
  const f = { k, s, u: R(w * .4, -w * .4), y: R(115, 45), t: 0, age: 0, v: V(), p: V(), fire: R(2.4, 1.2), ph: R(9), hit: 0 };
  if (k === 'dep') { // ground target
    const i = G.dn++; if (world) { const a = Math.floor(i / 2) * 2.09 + .7; for (let q = 0; q < 60; q++) { const d = R(1650, 950), b = a + R(.35, -.35); f.p.set(Math.cos(b) * d, 0, Math.sin(b) * d); f.p.y = arenaH(f.p.x, f.p.z); if (f.p.y > 3 && f.p.y < 100) break; } f.p.y += 6; f.s = -f.p.z; } else { f.s = G.ds; f.u = (i % 2 ? 1 : -1) * W(f.s) * R(.48, .28); f.y = Math.max(0, H(C(f.s) + f.u, f.s)) - .5; }
    const m = make('dep', depGeos[0], 1.7); m.geometry = depGeos[i % 2]; Object.assign(f, { hp: world ? 12 : 8, r: world ? 27 : 21, m, pts: 250, ammo: 0, fire: 1e9 }); f.max = f.hp; foes.push(f); return f;
  }
  if (world) { // anywhere round the player, or on the ground out of town
    let a = P.yaw + R(2.2, -2.2), d = R(1150, 850); f.p.set(P.x + Math.sin(a) * d, clamp(P.y + R(90, -60), 150, 380), -P.s - Math.cos(a) * d); const l = Math.hypot(f.p.x, f.p.z); if (l > EDGE - 200) f.p.multiplyScalar((EDGE - 200) / l).setY(230);
    if (k === 'sam') { for (let i = 0; i < 40; i++) { a = R(6.283); d = R(1700, CITY + 200); f.p.set(Math.cos(a) * d, 0, Math.sin(a) * d); f.p.y = arenaH(f.p.x, f.p.z); if (f.p.y > 3 && f.p.y < 90) break; } f.p.y += 6; }
    Object.assign(f, { yaw: Math.atan2(P.x - f.p.x, f.p.z + P.s), pit: 0, yr: 0, st: 'chase', stT: R(2, 1), ct: 0, ev: 0, dir: 1, a: R(6.28) });
  }
  if (k === 'jet') Object.assign(f, { hp: world ? JHP2 + (G.round - 10) * 3 : JHP + G.round * 3, r: 13, pl: R(4, 2.5), bst: 0, gap: R(290, 170), m: make('jet', foeGeo, 1.9), pts: 300 });
  if (k === 'sam') { if (!world) { f.u = (Math.random() < .5 ? -1 : 1) * w * .62; f.y = Math.max(0, H(C(s) + f.u, s)) + .3; } Object.assign(f, { hp: 6, r: 12, m: make('sam', samGeo, 1.35), pts: 200, ammo: 2, fire: .2 }); }
  if (k === 'bmb') { const a = R(6.283); f.p.set(Math.cos(a) * 2050, 300, Math.sin(a) * 2050); Object.assign(f, { yaw: Math.atan2(-f.p.x, f.p.z), hp: 40 + G.round * 1.5, r: 20, drop: 1, m: make('bmb', bossGeo, .85), pts: 500 }); }
  if (k === 'jet' && G.ally) { f.hunt = G.nj++ % 3 !== 2; }
  if (k === 'boss') Object.assign(f, { u: 0, y: 92, hp: BHP + G.round * 26, r: 24, gap: 270, lz: 'wait', lt: 4, tx: 0, ty: 0, m: make('boss', bossGeo, 1.35), pts: 2000 });
  f.max = f.hp; foes.push(f); return f;
}
function launch(p, rear, carry = 0) {
  const r = { p: p.clone(), d: V(), sp: rear ? P.v + 95 : 105, turn: rear ? 1.5 : .62, life: 9, rear, carry, m: make('rk', rocketGeo, 1.7), t: 0, tr: 0 };
  r.d.copy(pos).sub(p).normalize(); if (!rear) { r.d.y += .28; r.d.normalize(); } rockets.push(r); hiss(.7, 2400, .3, 300);
  if (!save.seen) { save.seen = 1; store(); say('Missile inbound', 'Tap Flares when its ring turns solid', 3.4); }
}
function dropFlares() {
  if (!G.on || G.paused || G.dead || G.fl < 1 || G.flCd > 0) { if (G.on && G.fl < 1) tone(180, .12, .15); return; }
  G.fl--; G.flCd = .45; hiss(.5, 5200, .4, 700); if (save.up.flr > 2) pulse();
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, f = { p: pos.clone(), v: V().set(Math.cos(a) * R(52, 30), Math.sin(a) * R(36, 18) + 12, -P.vs * R(1.06, .92)), l: 2.3 }; f.v.x += P.vx; flares.push(f); }
  let n = 0; for (const r of rockets) if (!r.mine && !r.lure && !r.boomed && r.p.distanceTo(pos) < FR) { r.lure = flares[flares.length - 1 - (n++ % 8)]; r.turn = 6; }
  if (!n && rockets.some(r => !r.mine && !r.lure && !r.boomed)) say('', 'Too early, let it get closer', 1.2);
}
function pulse() { // electromagnetic burst from fully upgraded flares
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; glow.add(pos, v1.set(Math.cos(a) * 190, Math.sin(a) * 60, Math.sin(a * 3) * 40 - P.vs), .7, 10, 3, [.4, .85, 1]); } tone(1900, .5, .2, 90, 'sawtooth');
  for (const r of rockets) if (!r.mine && !r.boomed && r.p.distanceTo(pos) < 520) shotDown(r); orbs = orbs.filter(o => o.p.distanceTo(pos) > 420);
}
function shotDown(r) { if (r.boomed) return; r.boomed = 2; G.decoy++; charge(.08); boom(r.p, .7, -P.vs * .6); points(150, 'Missile destroyed'); }
function laser() { // the Laser button: one tap fires a full burst, then it recharges
  if (!G.on || G.paused || G.dead || G.lz > 0) return; if (G.lc > 0) { tone(180, .12, .15); return; }
  G.lz = LASER.burst[G.jet.gun]; G.lg = 0; tone(500, .22, .2, 1900, 'sawtooth');
}
function salvo() { // the Missiles button
  if (!G.on || G.paused || G.dead || G.msCd > 0) return; const free4 = G.slow > 0; if (G.ms < 1 && !free4) { tone(180, .12, .15); say('', 'Missiles reloading', 1); return; }
  const list = foes.filter(f => !f.dead && (world || f.s > P.s + 15) && f.p.distanceTo(pos) < 1150).map(f => [f, v1.copy(f.p).sub(pos).angleTo(fwd) - (f === G.tgt ? 2 : 0)]).filter(a => a[1] < (free4 ? 1.35 : 1)).sort((a, b) => a[1] - b[1]).map(a => a[0]);
  if (!list.length) { say('', 'No target ahead', 1); tone(260, .1, .1); return; }
  if (!free4) G.ms--; G.msCd = free4 ? .3 : .4; const n = free4 ? Math.max(5, G.jet.vol) : G.jet.vol, spread = n > 2;
  for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) * 2 - 1 : (G.side *= -1), o = v1.set(k * 5 + (n > 1 ? 0 : 0), -1, 1).applyEuler(body.rotation).add(pos).clone(), d = fwd.clone(); d.x += k * (spread ? .55 : .2) * Math.cos(P.yaw); d.y += spread ? .22 : .08; d.normalize(); rockets.push({ mine: list[spread ? i % list.length : 0], p: o, d, sp: P.v + 90, turn: 4.2, life: 6, m: make('rk', rocketGeo, 1.2), t: 0, tr: 0 }); }
  hiss(.9, 3200, .45, 260); tone(300, .3, .1, 900, 'sawtooth');
}
function hurt(d, why) {
  if (!G.on || G.dead) return; G.shT = 0;
  if (G.sh > 0) { const a = Math.min(G.sh, d); G.sh -= a; d -= a; G.bub = 1; tone(900, .25, .2, 200, 'sawtooth'); if (d < .5) { G.shake = Math.min(1, G.shake + .2); return; } }
  if (G.phase === 'fight' || G.phase === 'intro') G.hurtR = 1; G.hull -= d; G.flash = 1; G.shake = Math.min(1.4, G.shake + d / 28); hiss(.45, 900, .6, 80); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
  if (G.hull <= 0) { G.hull = 0; G.dead = .001; G.why = why; boom(pos, 1.7, -P.vs * .7); hiss(1.6, 1400, 1, 50); }
}
function points(n, what) { const x = 1 + Math.min(G.chain, 6) * .5; G.score += Math.round(n * x); if (what) say('', `${what} +${Math.round(n * x)}`, 1.1); }
function kill(f) {
  f.dead = 1; earn({ jet: 40, sam: 25, boss: 300, dep: 30, bmb: 60 }[f.k]); charge({ jet: .22, sam: .12, boss: 1, dep: .12, bmb: .25 }[f.k]); if (f.k === 'dep') G.have++; boom(f.p, f.k === 'boss' ? 3 : f.k === 'bmb' || f.k === 'dep' ? 2 : 1.2, f.k === 'sam' || f.k === 'dep' ? 0 : -P.vs * .6); hiss(f.k === 'boss' ? 2 : .9, 1200, .8, 60); G.kills++; G.chainT = 7;
  points(f.pts, { jet: 'Jet down', sam: 'Launcher destroyed', boss: 'Dreadnought destroyed', dep: 'Target destroyed', bmb: 'Bomber down' }[f.k]); G.chain++; G.shake += f.k === 'boss' ? .8 : .15; if (f.k === 'boss') { G.hull = Math.min(G.jet.hull, G.hull + 35); }
}
let msgT = 0;
function say(big, small, t = 2) { if (!big && msgT > 1.3 && $('msg').firstChild?.nodeName === 'B') return; $('msg').textContent = ''; if (big) { const b = document.createElement('b'); b.textContent = big; $('msg').append(b); } $('msg').append(small || ''); msgT = t; }

/* ---------- a flight ---------- */
function clear() { for (const f of foes) free(f.k, f.m); for (const r of rockets) free('rk', r.m); foes = []; rockets = []; shots = []; flares = []; orbs = []; for (const b of [...mine2, bossBeam]) b.off(); bubble.material.opacity = 0; ally.visible = false; for (const m of gateMesh) m.visible = false; G.ally = null; G.gates = []; }
function begin() {
  clear(); setWorld(0); inp.mouse = inp.drag = null; const j = dress(); Object.assign(P, { s: 0, x: C(0), y: 62, yaw: 0, pitch: 0, roll: 0, yr: 0, v: 150, push: 0, safe: 3, vx: 0, vy: 0, vs: 150 });
  Object.assign(G, { on: true, paused: false, attract: false, dead: 0, hull: j.hull, flT: 0, flCd: 0, msT: 0, msCd: 0, lz: 0, lc: 0, lg: 0, sm: 0, slow: 0, roll: 0, rollCd: 0, rdir: 1, boost: 0, mc: 0, shT: 9, bub: 0, score: 0, cash: 0, kills: 0, decoy: 0, rings: 0, chain: 0, chainT: 0, dist: 0, tail: 0, shake: 0, flash: 0, gun: 0, side: 1, lock: 0, tgt: null, radar: 0, beep: 0, t: 0, low: 0, why: '', w: null });
  terrain(true); camYaw = 0; body.visible = true; if (gy.live) { pickAngle(); level(); } startRound(clamp(save.start, 1, save.reach)); light(1); show('play');
}
function finish() { // ends the flight once, then the valley scene carries on behind the results
  G.on = false; G.dead = 0; G.shake = 0; G.attract = true; body.visible = true; clear(); setWeather(); G.slow = G.roll = 0; setWorld(0, REGIONS.indexOf(RG)); tracer.count = 0; P.push = P.roll = P.pitch = 0; const old = save.best, sc = Math.floor(G.score); save.best = Math.max(old, sc); store();
  $('rank').textContent = sc > 60000 ? 'Ace of the valley' : sc > 30000 ? 'Squadron leader' : sc > 12000 ? 'Flight lead' : sc > 4000 ? 'Wingman' : 'Cadet';
  $('final').textContent = sc.toLocaleString(); const u = JETS.find(j => j.need > old && j.need <= sc);
  $('unl').textContent = [G.why, sc > old ? 'New best score.' : `Best ${save.best.toLocaleString()}.`, u ? `${u.name} unlocked in the hangar.` : ''].filter(Boolean).join(' ');
  $('stats').innerHTML = [['Distance', (G.dist / 1000).toFixed(1) + ' km'], ['Round', G.round], ['Salvage', G.cash], ['Medals', G.mc], ['Targets', G.kills], ['Missiles fooled', G.decoy], ['Rings', G.rings]].map(a => `<div><dt>${a[0]}</dt><dd>${a[1]}</dd></div>`).join(''); show('over');
}
let camYaw = 0, camP = 0; const look = V();
function supply(j, x, y, z) {
  G.hull = Math.min(j.hull, G.hull + 18); G.fl = j.flares; G.ms = j.msl; G.sh = j.shield; if (G.lz <= 0) G.lc = 0; G.rings++; earn(10); points(150, 'Resupplied'); tone(620, .28, .2, 1500, 'triangle');
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; glow.add(v1.set(x + Math.cos(a) * 14, y + Math.sin(a) * 14, z), v2.set(Math.cos(a) * 30 + P.vx, Math.sin(a) * 30, -P.vs * .9), .7, 7, 1, TEAL); }
}
function step(dt) {
  const real = dt; if (G.on && G.slow > 0) { G.slow = Math.max(0, G.slow - dt); dt *= .35; } const kt = G.on && G.slow > 0 ? 1.7 : 1;
  U.t.value += dt; const auto = G.attract;
  if (auto) { const a = Math.atan(slope(P.s + 60)); inp.x = clamp(((C(P.s + 90) - P.x) / 90 - Math.tan(P.yaw)) * 1.5, -.8, .8); inp.y = clamp((64 + 14 * Math.sin(P.s / 300) - P.y) / 40, -.6, .6); P.yaw += (a - P.yaw) * ease(1, dt); } else steer(dt);
  /* flight */
  const j = G.jet || JETS[save.jet]; P.v = lerp(P.v, (auto ? 120 : Math.min(205, 146 + Math.min(9, G.round || 1) * 6)) * j.speed * (1 + .42 * (G.on ? G.boost || 0 : 0)), ease(G.boost > .2 ? 1.6 : .6, dt)); if (G.boost) G.boost = Math.max(0, G.boost - dt * .45);
  if (G.dead) { G.dead += dt; P.roll += dt * 5; P.pitch = lerp(P.pitch, -.5, ease(1, dt)); P.v = lerp(P.v, 40, ease(1.4, dt)); body.visible = G.dead < .15; if (G.dead > 2.1) { finish(); return; } }
  else if (world) { // free flight: tilt sets how fast the nose swings round, so you can turn all the way about
    let want = inp.x * 1.08 * j.turn * kt; const l = Math.hypot(P.x, P.s); if (l > EDGE + 120) want = clamp(wrap(Math.atan2(-P.x, -P.s) - P.yaw) * 2, -1.6, 1.6);
    P.yr = lerp(P.yr, want, ease(4.2 * kt, dt)); P.yaw += P.yr * dt; P.pitch = lerp(P.pitch, inp.y * .85, ease(2.8 * j.turn * kt, dt)); P.roll = lerp(P.roll, -P.yr * 1.15, ease(6, dt));
  } else {
    const base = Math.atan(slope(P.s + 30)) * (auto ? 1 : .72); P.yaw = lerp(P.yaw, base + inp.x * .82 * Math.min(1.1, j.turn), ease(2.5 * j.turn * kt, dt)); P.pitch = lerp(P.pitch, inp.y * (inp.y > 0 ? .62 : .55), ease(3.1 * j.turn * kt, dt));
    P.roll = lerp(P.roll, -inp.x * 1.15 - (P.yaw - camYaw) * .5, ease(5, dt));
  }
  const cp = Math.cos(P.pitch); fwd.set(Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp); P.vx = fwd.x * P.v + P.push; P.vy = fwd.y * P.v; P.vs = -fwd.z * P.v; P.push *= Math.max(0, 1 - 3 * dt);
  const top = world ? 560 : 300; if (P.y > top - 15) P.vy = Math.min(P.vy, (top - P.y) * 2); P.x += P.vx * dt; P.y += P.vy * dt; const ps = P.s; P.s += P.vs * dt; P.safe -= dt;
  if (G.on) { G.rollCd -= dt; if (G.roll > 0 && !G.dead) { G.roll = Math.max(0, G.roll - dt); const v = 95 * Math.sin(Math.PI * (1 - G.roll / ROLL)) * G.rdir; P.x += Math.cos(P.yaw) * v * dt; P.s -= Math.sin(P.yaw) * v * dt; } gateStep(ps); } weather(dt); if (!G.dead) G.dist = (G.dist || 0) + P.v * dt;
  /* scenery contact */
  const gnd = Math.max(0, H(P.x, P.s)); let side = Math.sign(P.x - C(P.s)) || 1;
  if (P.y < gnd + 2.6) {
    const wall = !world && Math.abs(P.x - C(P.s)) > W(P.s) * .92; if (P.safe <= 0 && !auto && !G.dead) { hurt(wall ? 24 : 12, wall ? 'You hit the valley wall.' : gnd ? 'You hit the ground.' : 'You hit the river.'); P.safe = .9; for (let i = 0; i < 14; i++) { rv(26); v3.y = Math.abs(v3.y) + 10; v3.z -= P.vs * .5; smoke.add(v1.set(P.x, gnd + 1, -P.s), v3, 1, 4, 18, gnd ? [.75, .55, .45] : WHITE, .7, 1); } }
    if (wall) { P.push = -side * 75; for (let i = 0; i < 24 && H(P.x, P.s) > P.y - 3; i++) P.x -= side * 2; P.yaw -= side * .12; } P.y = Math.max(P.y, Math.max(0, H(P.x, P.s)) + 2.8); P.pitch = Math.max(P.pitch, world ? .4 : .16);
  }
  if (world && !G.dead) {
    const t = inTower(P.x, P.y, -P.s, 4); if (t) { const dx = P.x - t.x, dz = -P.s - t.z, px = t.w + 5 - Math.abs(dx), pz = t.d + 5 - Math.abs(dz); if (P.y > t.top - 6) { P.y = t.top + 5; P.pitch = Math.max(P.pitch, .3); } else if (px < pz) P.x += Math.sign(dx) * px; else P.s -= Math.sign(dz) * pz; if (P.safe <= 0) { hurt(28, 'You clipped a tower.'); P.safe = .9; } }
    for (const g of arings) { g.cd -= dt; g.m.visible = g.cd <= 0; g.m.rotation.y += dt * .5; if (g.cd <= 0 && v1.set(P.x, P.y, -P.s).distanceTo(g.m.position) < 27) { g.cd = 18; supply(j, g.m.position.x, g.m.position.y, g.m.position.z); } }
  }
  if (!world && !auto && !G.dead) for (const c of chunks) {
    if (Math.abs(c.i * LEN + 100 - P.s) > 200) continue;
    for (const r of c.pillars) if (Math.abs(r.s - P.s) < r.r + 1 && Math.abs(r.x - P.x) < r.r + 3 && P.y < r.h - 3) { side = Math.sign(P.x - r.x) || 1; P.push = side * 95; P.x = r.x + side * (r.r + 3.2); if (P.safe <= 0) { hurt(26, 'You clipped a rock tower.'); P.safe = .9; } }
    const b = c.bridge; if (b && (ps - b.s) * (P.s - b.s) <= 0 && P.safe <= 0) { const u = Math.abs(P.x - b.x); if (P.y > 60 && P.y < 69 || P.y < 61 && Math.abs(u - 52) < 6.5) { hurt(36, 'You hit the bridge.'); P.safe = 1; if (P.y > 60) P.y = P.y < 64 ? 57 : 72; } else if (P.y <= 60) { points(250, 'Under the bridge'); tone(700, .2, .15, 1400, 'triangle'); } }
    const g = c.rp; if (g && (ps - g.s) * (P.s - g.s) <= 0) { if (Math.hypot(P.x - g.x, P.y - g.y) < 17) supply(j, g.x, g.y, -g.s); c.rp = null; c.ring.visible = false; }
  }
  pos.set(P.x, P.y, -P.s); terrain(false);
  for (const c of chunks) if (c.ring.visible) c.ring.rotation.z += dt;
  /* jet mesh */
  ship.position.copy(pos); body.rotation.set(P.pitch, -P.yaw, P.roll - (G.on && G.roll > 0 ? G.rdir * 6.2832 * smooth(1 - G.roll / ROLL, 0, 1) : 0));
  flames.forEach((f, i) => { f.scale.set(1, 1, R(1.25, .8) * (P.v / 150)); f.position.x = save.jet === 2 && 0 ? 0 : (i ? .72 : -.72); });
  if (!G.dead && Math.abs(P.roll) > .5) for (const x of [-6.2, 6.2]) { v1.set(x, 0, 4.5).applyEuler(body.rotation).add(pos); smoke.add(v1, v2.set(0, 0, -P.vs * .06), .45, .7, 1.4, WHITE, .35); }
  const sg = Math.max(0, H(P.x, P.s)); shade.position.set(P.x, sg + .7, -P.s); shade.rotation.set(0, -P.yaw, 0); shade.scale.setScalar(clamp(1.3 - (P.y - sg) / 260, .5, 1.3)); shade.material.opacity = body.visible ? clamp(.5 - (P.y - sg) / 320, .06, .5) : 0;
  if (G.on) fight(dt, j, real);
  glow.step(dt); smoke.step(dt);
  /* camera */
  const sh = calm ? 0 : (G.shake || 0); if (G.shake) G.shake = Math.max(0, G.shake - dt * 2.2);
  if (auto) { const a = Math.PI - .62 + .34 * Math.sin(U.t.value * .16 + .9), port = vw < vh; v1.set(P.x + Math.sin(a) * 21, P.y + 5 + 3 * Math.sin(a * .7), -P.s + Math.cos(a) * 21 * .9); const g = Math.max(0, H(v1.x, -v1.z)) + 4; if (v1.y < g) v1.y = g; cam.position.copy(v1); cam.up.set(0, 1, 0); cam.lookAt(look.set(P.x, P.y + (port ? -.5 : 0), -P.s)); if (port) cam.rotateX(-.06); else { cam.rotateY(-.3); cam.rotateX(.09); } camYaw = P.yaw; }
  else {
    camYaw = lerp(camYaw, P.yaw, ease(4.5, dt)); camP = lerp(camP, P.pitch, ease(4, dt)); const D = vw < vh ? 25 : 20;
    cam.position.set(P.x - Math.sin(camYaw) * D, P.y + 5.6 - Math.sin(camP) * D * .75, -P.s + Math.cos(camYaw) * D); const g = Math.max(0, H(cam.position.x, -cam.position.z)) + 2.5; if (cam.position.y < g) cam.position.y = g;
    cam.position.x += R(sh, -sh) * 1.3; cam.position.y += R(sh, -sh) * 1.3; const r = P.roll * .32; cam.up.set(-Math.sin(r) * Math.cos(camYaw), Math.cos(r), -Math.sin(r) * Math.sin(camYaw));
    cam.lookAt(look.set(P.x + Math.sin(camYaw) * 90, P.y + 3 + Math.sin(camP) * 80, -P.s - Math.cos(camYaw) * 90));
  }
  cam.updateMatrixWorld(); sky.position.copy(cam.position); water.position.set(C(P.s + 900), 0, -P.s - (auto ? -700 : 1900)); U.eye.value.copy(cam.position); U.star.value = now.star; light(ease(.5, dt));
  if (AC && eng) { eng.gain.value = save.snd && G.on && !G.dead ? .16 + Math.abs(inp.x) * .05 : 0; engF.frequency.value = 260 + P.v * .9 + inp.y * 60; }
}

function fight(dt, j, real = dt) {
  const df = DIFF[save.diff]; G.t += dt; G.flCd -= dt; G.msCd -= dt; if (G.ms < j.msl) { G.msT += dt; if (G.msT > 5) { G.ms++; G.msT = 0; } } G.shT += dt; if (G.shT > 4 && G.sh < j.shield) G.sh = Math.min(j.shield, G.sh + 14 * dt); G.bub = Math.max(0, G.bub - dt * 1.8); bubble.material.opacity = G.bub * .8; bubble.rotation.y += dt; if (G.fl < j.flares) { G.flT += dt; if (G.flT > 6) { G.fl++; G.flT = 0; } }
  if ((G.chainT -= dt) <= 0) G.chain = 0; if (!G.dead) G.score += P.v * dt * .1;
  rounds(dt, df); if (G.paused) return; const lv = Math.min(9, G.round), cap = Math.max(1, 1 + Math.floor(lv / 2) + df.max), hostile = rockets.filter(r => !r.mine).length, calmNow = G.phase !== 'fight', away = G.phase === 'clear' || G.phase === 'failed'; allyStep(dt);
  const high = !world && P.y > 172; G.radar = high && !G.dead ? G.radar + dt : Math.max(0, G.radar - dt * 2);
  if (G.radar > 2.2 && hostile < cap + 1 && !calmNow) { G.radar = .2; launch(v1.set(P.x + R(120, -120), P.y - 20, -P.s + 560), true); }
  if (!G.dead && P.y - Math.max(0, H(P.x, P.s)) < 15 && (world || Math.abs(P.x - C(P.s)) < W(P.s))) { G.low += dt; if (G.low > .8) { G.low = 0; points(40, 'Low pass'); } } else G.low = 0;
  /* enemies */
  G.tail = 0;
  for (const f of foes) {
    f.age += dt; f.t += dt; f.hit -= dt; v1.copy(f.p); const gap = f.s - P.s;
    if (world) airFoe(f, dt, lv, df, cap);
    else if (f.k !== 'sam' && f.k !== 'dep') {
      const stay = 1e9; let v = gap > f.gap ? P.vs - Math.min(170, (gap - f.gap) * .7) : P.vs + (f.gap - gap) * .5; if (G.dead || away) { v = P.vs + 130; f.y += dt * 30; } f.s += Math.max(20, v) * dt;
      const w = W(f.s), amp = f.k === 'boss' ? .3 : .28 + lv * .03, sp = f.k === 'boss' ? .35 : .5 + lv * .05, tu = Math.sin(f.t * sp + f.ph) * w * amp; f.u += (tu - f.u) * ease(1.6, dt);
      const ty = f.k === 'boss' ? 90 + Math.sin(f.t * .4) * 14 : 80 + Math.sin(f.t * sp * .8 + f.ph * 2) * 34; if (f.age < stay) f.y += (ty - f.y) * ease(1.2, dt);
      f.p.set(C(f.s) + f.u, f.y, -f.s); if (f.age > dt * 1.5) f.v.copy(f.p).sub(v1).multiplyScalar(1 / dt); f.m.position.copy(f.p);
      const lat = f.v.x - slope(f.s) * Math.max(20, v); f.m.rotation.set(clamp(f.v.y / 160, -.4, .4), -Math.atan2(f.v.x, Math.max(60, -f.v.z)), clamp(-lat / 55, -1.1, 1.1));
      if (gap < 900) { v2.set(0, 0, f.k === 'boss' ? 9 : 15).applyEuler(f.m.rotation); for (const x of f.k === 'boss' ? [-20, -11, 11, 20] : [0]) { v3.copy(f.p).add(v2); v3.x += x; glow.add(v3, v1.set(f.v.x, f.v.y, f.v.z * .9), .09, f.k === 'boss' ? 8 : 8, 2, PINK); } }
      f.fire -= dt; if (f.fire <= 0 && gap < 780 && gap > 150 && f.age < stay && !G.dead && !away && rockets.filter(r => !r.mine).length < cap) { f.fire = ((f.k === 'boss' ? 3.4 : R(7, 4)) * (1 - lv * .05)) * df.gap; launch(v1.copy(f.p).setY(f.p.y - 4), false, .7); }
      if (G.plan.plasma && !G.dead && G.phase === 'fight' && f.k === 'jet' && gap < 520 && gap > 90) { if (f.bst) { if ((f.bt -= dt) <= 0) { f.bst--; f.bt = .16; plasma(f, G.ally && G.ally.hp > 0 && f.hunt ? G.ally : null); } } else if ((f.pl -= dt) <= 0) { f.pl = R(5, 2.8) * df.gap * (1 - lv * .04); f.bst = 3; f.bt = 0; } }
      if (f.k === 'boss') bossLaser(f, dt, df, gap);
      if (G.dead && gap > 1700) f.dead = 2; else if (gap < -60) f.s = P.s + 820;
    } else {
      f.p.set(C(f.s) + f.u, f.y + 6, -f.s); f.m.position.set(f.p.x, f.y, f.p.z); if (f.k === 'sam') f.m.rotation.y = Math.PI + Math.atan2(P.x - f.p.x, 400) * .8; f.v.set(0, 0, 0); f.fire -= dt;
      if (gap < 860 && gap > 330 && f.ammo && f.fire <= 0 && rockets.filter(r => !r.mine).length < cap && !G.dead && !away) { f.ammo--; f.fire = 2.6; launch(v1.copy(f.p).setY(f.y + 14)); for (let i = 0; i < 8; i++) smoke.add(v1, rv(9), 1.4, 5, 20, SM, .7, 1); }
      if (gap < -40) f.dead = 2;
    }
    if (!f.dead && f.p.distanceTo(pos) < f.r + 5 && P.safe <= 0) { P.safe = 1; hurt(40, 'You collided with an enemy.'); if (f.k !== 'boss' && f.k !== 'bmb') kill(f); else { P.push = (Math.sign(P.x - f.p.x) || 1) * 80; } }
    f.m.scale.setScalar(SCALE[f.k] * (f.hit > 0 ? 1.07 : 1));
  }
  /* lock-on */
  let best = null, bs = .962; if (!G.dead) for (const f of foes) { v1.copy(f.p).sub(pos); const d = v1.length(); if (d > 980 || !world && f.s < P.s) continue; const c = v1.dot(fwd) / d + (f === G.tgt ? .006 : 0); if (c > bs) { bs = c; best = f; } }
  if (best !== G.tgt) { G.tgt = best; G.lock = 0; } else if (best) { const o = G.lock; G.lock = Math.min(1, G.lock + dt / .75); if (o < 1 && G.lock === 1) tone(1250, .14, .12); }
  /* player fire */
  G.gun -= dt; const firing = (inp.fire || inp.keys.Space) && !G.dead;
  const muzzle = (x) => v1.set(x, -.3, -4).applyEuler(body.rotation).add(pos).clone();
  if (firing && G.gun <= 0) { // cannon
    G.gun = 1 / j.rate; G.side *= -1; const o = muzzle(G.side * 1.9), d = fwd.clone(); // straight along the nose, no help
    if (shots.length < TR) shots.push({ p: o, v: d.multiplyScalar(1000), l: 1.15, dmg: 1.4, k: 0 }), G.shot += G.tgt ? 1 : 0; // only shots with an enemy near the crosshair count 
    glow.add(o, v2.set(P.vx, P.vy, -P.vs), .05, 5, 2, HOT); hiss(.07, 3400, .22, 700);
  }
  if (G.lz > 0) { G.lz -= dt; if (G.lz <= 0 || G.dead) { G.lz = 0; G.lc = LASER.wait; } } else if (G.lc > 0 && (G.lc -= real) <= 0) { G.lc = 0; tone(700, .2, .16, 1400, 'triangle'); }
  const lasing = G.lz > 0 && !G.dead;
  if (lasing && j.gun < 2 && (G.lg -= dt) <= 0) { // bolts
    G.lg = 1 / 14; for (const k of j.gun ? [-1, 1] : [0]) { const o = muzzle(k * 3.6), d = fwd.clone(); if (shots.length < TR) shots.push({ p: o, v: d.multiplyScalar(1000), l: 1.15, dmg: LASER.dmg[j.gun], k: j.gun + 1 }); glow.add(o, v2.set(P.vx, P.vy, -P.vs), .05, 7, 2, [.3, .85, 1]); } tone(j.gun ? 1500 : 1900, .09, .11, 320, 'sawtooth');
  }
  if (lasing && j.gun > 1) { // beams
    const d = fwd.clone(), big = j.gun === 3, w = (big ? .95 : .5) + Math.random() * .25; // straight along the nose, no help
    mine2.forEach((b, i) => { const o = muzzle(i ? 3.4 : -3.4); b.set(o, o.clone().addScaledVector(d, 950), w);
      for (const f of foes) if (!f.dead && near2(o, d, 950, f.p) < f.r + (big ? 3 : 0)) { f.hp -= LASER.dmg[j.gun] * dt; f.hit = .06; if (Math.random() < .4) glow.add(f.p, rv(50).add(f.v), .3, 6, 1, [.4, .9, 1]); if (f.hp <= 0) kill(f); }
      for (const r of rockets) if (!r.mine && near2(o, d, 950, r.p) < (big ? 13 : 9)) shotDown(r); });
    if ((G.hum = (G.hum || 0) - dt) <= 0) { G.hum = .08; tone(150, .1, .16, 140, 'sawtooth'); tone(1200, .1, .04, 1150, 'sine'); }
  } else for (const b of mine2) b.off();
  for (const b of shots) {
    b.l -= dt; if (b.k) { const d = v1.copy(b.v).normalize(); for (const r of rockets) if (!r.mine && !r.boomed && near2(b.p, d, 1000 * dt, r.p) < 8) { shotDown(r); b.l = 0; } if (b.l <= 0) continue; } const px = b.p.x, py = b.p.y, pz = b.p.z; b.p.addScaledVector(b.v, dt);
    for (const f of foes) { if (f.dead) continue; const L = b.v.length() * dt, dx = b.v.x * dt / L, dy = b.v.y * dt / L, dz = b.v.z * dt / L, ex = f.p.x - px, ey = f.p.y - py, ez = f.p.z - pz, t = clamp(ex * dx + ey * dy + ez * dz, 0, L); if (Math.hypot(ex - dx * t, ey - dy * t, ez - dz * t) < f.r) { b.l = 0; if (!b.k) G.hits++; f.hp -= b.dmg; f.hit = .06; v1.set(px + dx * t, py + dy * t, pz + dz * t); for (let i = 0; i < 3; i++) glow.add(v1, rv(40).add(f.v), .25, 5, 1, b.k ? [.4, .9, 1] : HOT); tone(R(1000, 700), .04, .06); if (f.hp <= 0) kill(f); break; } }
    if (b.l > 0 && b.p.y < H(b.p.x, -b.p.z)) { b.l = 0; smoke.add(b.p, v2.set(0, 14, 0), .7, 3, 12, [.8, .62, .5], .7); }
  }
  shots = shots.filter(b => b.l > 0); tracer.count = shots.length; shots.forEach((b, i) => { M4.lookAt(v1.set(0, 0, 0), v2.copy(b.v).negate(), v3.set(0, 1, 0)); M4.setPosition(b.p); tracer.setMatrixAt(i, M4); tracer.setColorAt(i, SHOT[b.k]); }); if (tracer.instanceColor) tracer.instanceColor.needsUpdate = true; tracer.instanceMatrix.needsUpdate = true;
  /* flares */
  for (const f of flares) { f.l -= dt; f.v.multiplyScalar(1 - .55 * dt); f.v.y -= 22 * dt; f.p.addScaledVector(f.v, dt); glow.add(f.p, v1.copy(f.v).multiplyScalar(.96), .14, R(4.6, 3.2), 2.4, HOT); if ((f.tr = (f.tr || 0) + dt) > .035) { f.tr = 0; smoke.add(f.p, v1.copy(f.v).multiplyScalar(.75), .9, 2, 8, SM, .55, 1); } } flares = flares.filter(f => f.l > 0);
  /* plasma */
  for (const o of orbs) {
    o.l -= dt; o.p.addScaledVector(o.v, dt); glow.add(o.p, v1.copy(o.v).multiplyScalar(.97), .1, 11, 7, o.back ? TEAL : PINK); const d = o.p.distanceTo(pos);
    if (o.back) { for (const f of foes) if (!f.dead && o.p.distanceTo(f.p) < f.r + 5) { o.l = 0; f.hp -= 8; f.hit = .08; boom(o.p, .4, -P.vs * .6); if (f.hp <= 0) kill(f); break; } continue; }
    if (G.roll > 0 && d < 26 && !G.dead) { // knocked back at the nearest enemy
      const t = foes.filter(f => !f.dead).sort((a, b) => a.p.distanceTo(pos) - b.p.distanceTo(pos))[0]; o.back = 1; o.al = 0; o.l = 2.2; if (t) o.v.copy(t.p).addScaledVector(t.v, Math.min(1.2, t.p.distanceTo(o.p) / 420)).sub(o.p).normalize().multiplyScalar(420); else o.v.negate(); charge(.05); points(60, 'Deflected'); tone(1300, .15, .18, 2400, 'triangle'); continue; }
    if (o.al && G.ally && G.ally.hp > 0 && o.p.distanceTo(G.ally.p) < 17) { o.l = 0; boom(o.p, .5, -P.vs); strikeAlly((world ? 2 : 4.5) * df.dmg / 30); }
    else if (!G.dead && d < (world ? 9 : 6.5)) { o.l = 0; boom(o.p, .35, -P.vs); hurt(9 * df.dmg / 30, 'Plasma fire brought you down.'); }
  } orbs = orbs.filter(o => o.l > 0 && (world || o.back || -o.p.z > P.s - 40));
  /* missiles */
  let near = null, nd = 1e9;
  for (const r of rockets) {
    r.t += dt; r.life -= dt; let aim = null;
    if (r.mine) { if (r.mine.dead) r.mine = foes.filter(f => !f.dead && (world || f.s > P.s)).sort((a, b) => a.p.distanceTo(r.p) - b.p.distanceTo(r.p))[0] || { dead: 1 }; aim = r.mine.p; r.sp = Math.min(P.v + 420, r.sp + 520 * dt); }
    else { if (r.lure && r.lure.l <= 0) r.boomed = 1; aim = r.lure ? r.lure.p : G.dead ? null : pos; if (r.rear && !r.lure) r.sp = P.v + (world ? 75 : 95); if (r.lure) r.sp = Math.max(r.sp, P.v * (r.rear ? 1.6 : .8)); }
    if (aim) { v1.copy(aim).sub(r.p).normalize(); const a = r.d.angleTo(v1); if (a > .0001) r.d.lerp(v1, Math.min(1, r.turn * dt * (r.t < .4 && !r.mine ? .5 : 1) / a)).normalize(); }
    r.p.addScaledVector(r.d, r.sp * dt); if (r.carry) r.p.z -= P.vs * r.carry * dt; r.m.position.copy(r.p); r.m.lookAt(v2.copy(r.p).sub(r.d));
    glow.add(v2.copy(r.p).addScaledVector(r.d, -5), v3.copy(r.d).multiplyScalar(r.sp * .9), .07, r.mine ? 7 : 11, 3, FIRE); if ((r.tr += dt) > .03) { r.tr = 0; smoke.add(v2, v3.set(R(2, -2), R(2, -2), R(2, -2)), 1.5, 2.4, 9, SM, .6, .5); }
    if (r.mine) { if (aim && r.p.distanceTo(aim) < r.mine.r + r.sp * dt) { r.mine.hp -= 10; r.mine.hit = .1; boom(r.p, .7, -P.vs * .7); if (r.mine.hp <= 0 && !r.mine.dead) kill(r.mine); r.boomed = 2; } }
    else if (r.lure) { if (r.p.distanceTo(aim) < 14 + r.sp * dt) r.boomed = 1; if (r.boomed) { boom(r.p, .8, -P.vs * .7); hiss(.7, 1500, .5, 80); G.decoy++; points(150, 'Missile fooled'); r.boomed = 2; } }
    else {
      const d = r.p.distanceTo(pos); if (d < nd && !G.dead) { nd = d; near = r; }
      if (d < 7 + (r.sp + (r.rear ? -P.v : P.v)) * dt * .6 && !G.dead) { hurt(df.dmg, 'A missile got you.'); boom(r.p, .8, -P.vs * .8); r.boomed = 2; }
      else if (!r.rear && -r.p.z < P.s - 25) { r.boomed = 2; if (d < 60 && !G.dead) points(100, 'Dodged'); }
    }
    if (r.life <= 0 || !r.mine && r.p.y < H(r.p.x, -r.p.z) - 2 && r.t > .5) { if (!r.boomed) boom(r.p, .6); r.boomed = 2; }
  }
  for (const r of rockets) if (r.boomed === 2) free('rk', r.m); rockets = rockets.filter(r => r.boomed !== 2);
  for (const f of foes) if (f.dead) { free(f.k, f.m); if (f.k === 'boss') bossBeam.off(); } foes = foes.filter(f => !f.dead); if (G.tgt && G.tgt.dead) G.tgt = null;
  G.near = near; G.nd = nd; const inR = near && nd < FR;
  if (near && (G.beep -= dt) <= 0) { G.beep = inR ? .1 : .34; tone(inR ? 1500 : 950, .06, .14); }
  const ga = P.vx * .85, dang = !G.dead && Math.max(0, H(P.x + ga, P.s + P.vs * .85)) > P.y + P.vy * .85 - 2 || world && !!inTower(P.x + P.vx * .8, P.y + P.vy * .8, -P.s - P.vs * .8, 5), lost = world && Math.hypot(P.x, P.s) > EDGE;
  const bz = foes.find(f => f.k === 'boss' && (f.lz === 'aim' || f.lz === 'burn')), w = bz ? 'Laser lock, move' : near ? (inR ? 'Flares now' : 'Missile inbound') : lost ? 'Turn back to the city' : dang ? 'Pull up' : G.tail ? 'Enemy on your tail' : high ? 'Radar sees you, go lower' : ''; if (w !== G.w) { G.w = w; $('warn').hidden = !w; $('warn').textContent = w; } $('flare').classList.toggle('now', !!inR && G.fl > 0);
}

const SHOT = ['#ffe9a8', '#4fe0ff', '#c0a6ff'].map(col);
function near2(o, d, L, p) { const x = p.x - o.x, y = p.y - o.y, z = p.z - o.z, t = clamp(x * d.x + y * d.y + z * d.z, 0, L); return Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t); }
function plasma(f, a) { // a: the transport, when that is the target
  const o = f.p.clone(), d = a ? a.p.clone().sub(o) : pos.clone().sub(o); if (a) { d.x += R(9, -9); d.y += R(6, -6); } else { d.x += P.vx * .5 + R(9, -9); d.y += P.vy * .4 + R(7, -7); if (world) { const t = o.distanceTo(pos) / 240, b = .5 * P.yr * P.v * t * t * R(1.15, .6); d.set(pos.x - o.x + Math.cos(P.yaw) * b + R(8, -8), pos.y - o.y + R(7, -7), pos.z - o.z + Math.sin(P.yaw) * b + R(8, -8)); } }
  d.normalize().multiplyScalar(world ? 240 : 165); if (a) d.add(world ? a.v : v3.set(0, 0, -P.vs)); else { d.z -= P.vs; if (world) { d.x += P.vx; d.y += P.vy; } } orbs.push({ p: o, v: d, l: 4, al: a ? 1 : 0 }); tone(700, .12, .08, 240, 'square');
}
/* ---------- dogfight pilots ---------- */
const ff = V(), to = V(), want = V();
function airFoe(f, dt, lv, df, cap) {
  to.copy(pos).sub(f.p); const d = to.length() || 1, live = !G.dead && G.phase === 'fight'; f.fire -= dt; const old = f.p.clone();
  const away = G.phase === 'clear' || G.phase === 'failed';
  if (f.k === 'dep') { f.m.position.copy(f.p).setY(f.p.y - 6.5); f.v.set(0, 0, 0); f.s = -f.p.z; return; }
  if (f.k === 'bmb') { // heads for the city, then circles over it dropping bombs
    const l = Math.hypot(f.p.x, f.p.z), aimY = Math.atan2(-f.p.x, f.p.z) + (l < 420 ? 1.45 : 0); f.yaw += clamp(wrap(aimY - f.yaw), -.5 * dt, .5 * dt); const sp = away ? 200 : 84; f.p.x += Math.sin(f.yaw) * sp * dt; f.p.z -= Math.cos(f.yaw) * sp * dt; f.p.y = lerp(f.p.y, away ? 520 : 290, ease(.4, dt)); f.m.position.copy(f.p); f.m.rotation.set(0, -f.yaw, l < 420 ? -.2 : 0);
    for (const x of [-11, 11]) { v2.set(x, 0, 14).applyEuler(f.m.rotation).add(f.p); glow.add(v2, v3.set(0, 0, 0), .1, 7, 2, PINK); }
    if (live && l < 540 && (f.drop -= dt) <= 0) { f.drop = .95; G.city = Math.max(0, G.city - 2.4 * df.dmg / 30); const t = towers.filter(t => Math.hypot(t.x - f.p.x, t.z - f.p.z) < 150)[Math.floor(R(4))]; v2.set(t ? t.x : f.p.x, t ? t.top : 14, t ? t.z : f.p.z); boom(v2.clone(), .9, 0); hiss(.6, 700, .25, 60); }
    if (f.age > dt * 1.5) f.v.copy(f.p).sub(old).multiplyScalar(1 / dt); f.s = -f.p.z; return;
  }
  if (f.k === 'sam') { f.m.position.copy(f.p).setY(f.p.y - 6); f.m.rotation.y = Math.atan2(-to.x, -to.z); if (live && d < 850 && d > 260 && f.fire <= 0 && enemyRockets() < cap) { f.fire = R(9, 6) * df.gap; airShot(v1.copy(f.p).setY(f.p.y + 9)); } f.s = -f.p.z; return; }
  if (f.k === 'boss') { // circles the city; you hunt it
    f.a += dt * 95 / 900; f.p.set(Math.cos(f.a) * 900, 235 + 30 * Math.sin(f.t * .3), Math.sin(f.a) * 900); f.yaw = f.a + Math.PI; f.m.position.copy(f.p); f.m.rotation.set(0, -f.yaw, -.22);
    if (live && f.fire <= 0 && d < 900 && enemyRockets() < cap) { f.fire = 4.2 * df.gap; airShot(v1.copy(f.p).setY(f.p.y - 6)); } airLaser(f, dt, df, d);
  } else {
    const A = f.hunt && G.ally && G.ally.hp > 0 ? G.ally : null, Tf = A ? A.f : fwd, Tv = A ? A.sp : P.v, seen = Math.acos(clamp(-to.dot(fwd) / d, -1, 1)) < .4 && d < 700; let dd = d; if (A) { to.copy(A.p).sub(f.p); dd = to.length() || 1; }
    ff.set(Math.sin(f.yaw) * Math.cos(f.pit), Math.sin(f.pit), -Math.cos(f.yaw) * Math.cos(f.pit)); const nose = ff.angleTo(to), hunted = seen, behind = to.dot(Tf) > 0;
    f.stT -= dt; f.ev = hunted ? f.ev + dt : Math.max(0, f.ev - dt); let sp = Tv;
    const busy = foes.filter(o => o !== f && !o.dead && o.k === 'jet' && !o.hunt && (o.st === 'chase' || o.st === 'pass')).length;
    if (f.st !== 'evade' && f.ev > .9 && !(f.st === 'lead' && f.stT > 4)) { f.st = 'evade'; f.stT = R(4.5, 3); f.dir = Math.random() < .5 ? -1 : 1; }
    if (f.st === 'evade') { if (Math.floor(f.stT / 1.7) !== Math.floor((f.stT + dt) / 1.7)) f.dir *= -1; want.set(Math.sin(f.yaw + f.dir * 1.2), .28 * Math.sin(f.t * 1.4 + f.ph), -Math.cos(f.yaw + f.dir * 1.2)); sp = P.v * .84; if (f.stT <= 0) { f.st = A || busy < 2 ? 'chase' : 'circle'; f.stT = R(6, 4); f.ev = f.ct = 0; } }
    else if (f.st === 'chase') { // get on the player's tail and stay there a while
      want.copy(to).addScaledVector(Tf, -40); sp = Tv * (dd > 900 ? 1.7 : dd > 380 ? 1.3 : dd > 170 ? 1.02 : .8); if (!A && behind && d < 520) f.ct += dt; if (f.ct > 5) { f.st = 'pass'; f.stT = 11; f.ct = 0; f.dir = Math.random() < .5 ? -1 : 1; } if (A) { if (dd < 90) want.y += 90; } else if (!behind && d < 260 && Math.abs(wrap(f.yaw - P.yaw)) < .9) { f.st = 'lead'; f.stT = 11; f.ct = 0; } else if (d < 85 && !behind) { f.st = 'circle'; f.stT = 1.5; f.dir = Math.random() < .5 ? -1 : 1; } }
    else if (f.st === 'pass') { // overtakes, and only settles once it is really in front, so now you can chase it
      const ahead = -to.dot(fwd); want.copy(to).addScaledVector(fwd, 420); want.x += f.dir * 55 * Math.cos(P.yaw); want.z += f.dir * 55 * Math.sin(P.yaw); want.y += 14; sp = P.v * 1.95; if (ahead > 150) { f.st = 'lead'; f.stT = 12; } else if (f.stT <= 0) { f.st = 'chase'; f.ct = 3; } }
    else if (f.st === 'lead') { // holds a weaving line in front of you
      const ahead = -to.dot(fwd), side = -(to.x * Math.cos(P.yaw) + to.z * Math.sin(P.yaw)), a = P.yaw + clamp((65 * Math.sin(f.t * .9 + f.ph) - side) / 130, -.75, .75); want.set(Math.sin(a), clamp((to.y + 22 * Math.sin(f.t * .7)) / 160, -.35, .35), -Math.cos(a)); sp = P.v * (ahead < 150 ? 1.6 : ahead > 260 ? .62 : 1.02); if (f.stT <= 0) { f.st = 'circle'; f.stT = 2.5; } }
    else { const a = f.t * .35 + f.ph; want.set(pos.x + Math.cos(a) * 520 - f.p.x, 260 + 60 * Math.sin(a * 2) - f.p.y, pos.z + Math.sin(a) * 520 - f.p.z); if (f.stT <= 0 && busy < (G.round > 13 ? 3 : 2) + (save.diff > 1 ? 1 : 0)) { f.st = 'chase'; f.stT = 9; f.ct = 0; } }
    if (G.dead || away) { want.copy(pos).sub(f.p).negate(); sp = P.v * 1.6; } if (A && f.st !== 'evade') f.st = 'chase'; if (Math.hypot(f.p.x, f.p.z) > EDGE - 150) want.set(-f.p.x, 0, -f.p.z);
    want.normalize(); const city = Math.hypot(f.p.x + ff.x * 200, f.p.z + ff.z * 200) < CITY + 120, floor = (city ? 205 : 50) + Math.max(0, arenaH(f.p.x, f.p.z), arenaH(f.p.x + ff.x * 260, f.p.z + ff.z * 260)); let wp = Math.asin(clamp(want.y, -.7, .7)); if (f.p.y < floor) wp = clamp((floor - f.p.y) / 60, .15, .6); else if (f.p.y > 470) wp = -.25;
    const mt = Math.min(.95, .76 + (G.round - 10) * .015) * [.85, 1, 1.12][save.diff]; f.yr += (clamp(wrap(Math.atan2(want.x, -want.z) - f.yaw) * 2.2, -mt, mt) - f.yr) * ease(3.5, dt); f.yaw += f.yr * dt; f.pit += clamp(wp - f.pit, -.95 * dt, .95 * dt); f.sp = lerp(f.sp || sp, sp, ease(1.2, dt));
    f.p.x += Math.sin(f.yaw) * Math.cos(f.pit) * f.sp * dt; f.p.y += Math.sin(f.pit) * f.sp * dt; f.p.z -= Math.cos(f.yaw) * Math.cos(f.pit) * f.sp * dt; for (const o of foes) if (o !== f && o.k === 'jet') { const e = f.p.distanceTo(o.p); if (e < 55 && e > .1) f.p.addScaledVector(v2.copy(f.p).sub(o.p), 18 * dt / e); }
    f.m.position.copy(f.p); f.m.rotation.set(f.pit, -f.yaw, -f.yr * 1.35); v2.set(0, 0, 15).applyEuler(f.m.rotation).add(f.p); glow.add(v2, v3.copy(f.v).multiplyScalar(.92), .1, 9, 2, PINK);
    if (Math.abs(f.yr) > .4 || f.st === 'evade') { v2.set(R(1) < .5 ? -11 : 11, 0, 8).applyEuler(f.m.rotation).add(f.p); smoke.add(v2, v3.set(0, 0, 0), 1.1, 1.2, 3, WHITE, .3); }
    if (!A && behind && d < 560 && nose < .3) G.tail = 1;
    if (live) {
      if (f.bst) { if ((f.bt -= dt) <= 0) { f.bst--; f.bt = .16; plasma(f, A); } } else if ((f.pl -= dt) <= 0 && nose < .32 && dd < 580 && dd > 60) { f.pl = R(2.2, 1.2) * df.gap; f.bst = 5; f.bt = 0; }
      if (!A && f.fire <= 0 && nose < .45 && d < 820 && d > 230 && enemyRockets() < cap) { f.fire = R(8, 5) * df.gap; airShot(v1.copy(f.p).setY(f.p.y - 4)); }
    }
  }
  if (f.age > dt * 1.5) f.v.copy(f.p).sub(old).multiplyScalar(1 / dt); f.s = -f.p.z;
}
const enemyRockets = () => rockets.filter(r => !r.mine && !r.lure).length;
function airShot(p) { launch(p, true); const r = rockets[rockets.length - 1]; r.turn = 1.5; r.life = 7; }
function airLaser(f, dt, df, d) { // locks on to where you are heading, so turning gets you clear
  if (G.dead || G.phase !== 'fight' || d > 760) { bossBeam.off(); f.lz = 'wait'; f.lt = Math.max(f.lt, 1); return; } f.lt -= dt;
  if (f.lz === 'wait') { bossBeam.off(); if (f.lt <= 0) { f.lz = 'aim'; f.lt = 1.7; f.aim = pos.clone(); tone(300, 1.6, .16, 1400, 'sawtooth'); } return; }
  if (f.lz === 'aim') { if (f.lt > .5) { f.aim.copy(pos); f.av = new T.Vector3(P.vx, P.vy, -P.vs); } else f.aim.addScaledVector(f.av, dt); if (f.lt <= 0) { f.lz = 'burn'; f.lt = 1; hiss(1, 5000, .5, 400); tone(110, 1, .3, 80, 'sawtooth'); } }
  else { f.aim.addScaledVector(f.av, dt); const m = f.aim.distanceTo(pos); if (m < 10) { G.burn = (G.burn || 0) + dt; if (G.burn > .12) { G.burn = 0; hurt(9 * df.dmg / 30, 'The Dreadnought laser cut you down.'); } } if (f.lt <= 0) { f.lz = 'wait'; f.lt = R(6.5, 4.5) * df.gap; } }
  const o = f.p.clone().setY(f.p.y - 4), e = f.aim.clone().sub(o).multiplyScalar(1.35).add(o); bossBeam.set(o, e, f.lz === 'burn' ? 3 + Math.random() : .22);
}
function bossLaser(f, dt, df, gap) { // aims with a thin line, holds still, then burns
  if (G.dead || G.phase !== 'fight' || gap > 420) { bossBeam.off(); return; } f.lt -= dt; const o = f.p.clone(); o.y -= 2; o.z += 18;
  if (f.lz === 'wait') { bossBeam.off(); if (f.lt <= 0) { f.lz = 'aim'; f.lt = 1.7; f.tx = P.x + R(30, -30); f.ty = P.y + 20; tone(300, 1.6, .16, 1400, 'sawtooth'); } return; }
  if (f.lz === 'aim') { if (f.lt > .5) { const k = ease(5, dt); f.tx += (P.x - f.tx) * k; f.ty += (P.y - f.ty) * k; } if (f.lt <= 0) { f.lz = 'burn'; f.lt = 1; hiss(1, 5000, .5, 400); tone(110, 1, .3, 80, 'sawtooth'); } }
  else { const k = 20 * dt; f.tx += clamp(P.x - f.tx, -k, k); f.ty += clamp(P.y - f.ty, -k, k); if (Math.hypot(P.x - f.tx, P.y - f.ty) < 9) { G.burn = (G.burn || 0) + dt; if (G.burn > .12) { G.burn = 0; hurt(9 * df.dmg / 30, 'The Dreadnought laser cut you down.'); for (let i = 0; i < 6; i++) glow.add(pos, rv(60).setZ(v3.z - P.vs), .3, 7, 1, PINK); } } if (f.lt <= 0) { f.lz = 'wait'; f.lt = R(6.5, 4.5) * df.gap; } }
  const e = v2.set(f.tx, f.ty, -P.s), burn = f.lz === 'burn'; e.sub(o).multiplyScalar(1.35).add(o); bossBeam.set(o, e, burn ? 3 + Math.random() : .22); }

/* ---------- head-up display ---------- */
const pr = V();
function proj(p) { pr.copy(p).applyMatrix4(cam.matrixWorldInverse); const back = pr.z > -1, x = pr.x, y = pr.y; pr.applyMatrix4(cam.projectionMatrix); return { cx: x, x: (pr.x * .5 + .5) * vw, y: (-pr.y * .5 + .5) * vh, off: back || Math.abs(pr.x) > .96 || Math.abs(pr.y) > .94, a: Math.atan2(-y, x) + (back && Math.hypot(x, y) < 40 ? 0 : 0), back }; }
function ink(c, w, fn) { hc.lineWidth = w + 2.5; hc.strokeStyle = '#2a1630a0'; hc.beginPath(); fn(); hc.stroke(); hc.lineWidth = w; hc.strokeStyle = c; hc.beginPath(); fn(); hc.stroke(); }
function word(s, x, y, c) { hc.font = "700 14px 'Saira Semi Condensed',sans-serif"; hc.textAlign = 'center'; hc.lineWidth = 3.5; hc.strokeStyle = '#2a1630b0'; hc.strokeText(s, x, y); hc.fillStyle = c; hc.fillText(s, x, y); }
function arrow(x, y, a, c, k) { hc.save(); hc.translate(x, y); hc.rotate(a); hc.scale(k, k); hc.beginPath(); hc.moveTo(20, 0); hc.lineTo(-10, -14); hc.lineTo(-4, 0); hc.lineTo(-10, 14); hc.closePath(); hc.lineWidth = 4; hc.strokeStyle = '#2a1630b0'; hc.stroke(); hc.fillStyle = c; hc.fill(); hc.restore(); }
let topBox = null;
function map() { // heading-up radar
  if (!topBox || topBox.w !== vw || topBox.h !== vh || topBox.s !== $('shbox').hidden) { const b = $('topl').getBoundingClientRect(); topBox = { w: vw, h: vh, s: $('shbox').hidden, left: b.left, bottom: b.bottom }; } const box = topBox, R0 = clamp((vh - 248) / 2, 26, 46), x0 = box.left + R0 + 2, y0 = box.bottom + R0 + 3, k = R0 / 1500, c = Math.cos(P.yaw), s = Math.sin(P.yaw);
  hc.save(); hc.beginPath(); hc.arc(x0, y0, R0, 0, 7); hc.fillStyle = '#2a1630b0'; hc.fill(); hc.lineWidth = 2; hc.strokeStyle = '#7ff5e8'; hc.stroke(); hc.clip();
  const at = (x, z) => { const dx = x - P.x, dz = z + P.s; return [x0 + (dx * c + dz * s) * k, y0 + (-dx * s + dz * c) * k]; }, dot = (x, z, r, f) => { const q = at(x, z), l = Math.hypot(q[0] - x0, q[1] - y0), m = l > R0 - 4 ? (R0 - 4) / l : 1; hc.fillStyle = f; hc.beginPath(); hc.arc(x0 + (q[0] - x0) * m, y0 + (q[1] - y0) * m, r, 0, 7); hc.fill(); };
  const o = at(0, 0); hc.fillStyle = '#8d7bb0'; hc.beginPath(); hc.arc(o[0], o[1], CITY * k, 0, 7); hc.fill(); hc.strokeStyle = '#ffb060'; hc.lineWidth = 1.5; hc.beginPath(); hc.arc(o[0], o[1], EDGE * k, 0, 7); hc.stroke();
  for (const g of arings) if (g.cd <= 0) dot(g.m.position.x, g.m.position.z, 2.5, '#7ff5e8'); for (const f of foes) dot(f.p.x, f.p.z, f.k === 'boss' || f.k === 'bmb' ? 5 : f.k === 'sam' ? 2.5 : 3.6, f.k === 'sam' || f.k === 'dep' ? '#ffb060' : '#ff4fa3'); if (G.ally) dot(G.ally.p.x, G.ally.p.z, 4, '#fff3e4'); if (G.gates && G.gates[G.gi]) dot(G.gates[G.gi].x, -G.gates[G.gi].s, 4, '#ffd36b'); for (const r of rockets) if (!r.mine && !r.lure) dot(r.p.x, r.p.z, 2.2, '#ff5a36');
  hc.fillStyle = '#fff3e4'; hc.beginPath(); hc.moveTo(x0, y0 - 6); hc.lineTo(x0 + 4, y0 + 5); hc.lineTo(x0 - 4, y0 + 5); hc.fill(); hc.restore();
}
let shown = {};
const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
function drawHud() {
  hc.setTransform(dpr, 0, 0, dpr, 0, 0); hc.clearRect(0, 0, vw, vh); if (!G.on || G.dead) return; const m = Math.min(vw, vh), red = '#ff5a36', cr = '#fff3e4', tl = '#7ff5e8';
  const c = proj(v1.copy(pos).addScaledVector(fwd, 420)), q = m * .045; ink(cr, 2.2, () => { hc.moveTo(c.x - q * 1.6, c.y); hc.lineTo(c.x - q * .5, c.y); hc.moveTo(c.x + q * .5, c.y); hc.lineTo(c.x + q * 1.6, c.y); hc.moveTo(c.x, c.y - q * 1.6); hc.lineTo(c.x, c.y - q * .5); hc.moveTo(c.x, c.y + q * .5); hc.lineTo(c.x, c.y + q * 1.2); hc.moveTo(c.x + 1.5, c.y); hc.arc(c.x, c.y, 1.5, 0, 7); });
  const nd1 = foes.filter(f => f.k === 'dep').sort((a, b) => a.p.distanceTo(pos) - b.p.distanceTo(pos))[0];
  for (const f of foes) {
    const p = proj(f.p), d = f.p.distanceTo(pos); if (p.off) { if (world && f.k !== 'sam' && (f.k !== 'dep' || f === nd1)) { const a = p.back ? Math.PI / 2 - clamp(p.cx / 200, -1.2, 1.2) : p.a, x = vw / 2 + Math.cos(a) * m * .42, y = vh / 2 + Math.sin(a) * m * .36; arrow(x, y, a, f.k === 'dep' ? '#ffb060' : '#ff4fa3', .75); word(Math.round(d) + ' m', x, y - 15, cr); } continue; } if (!world && f.s < P.s) continue; const on = f === G.tgt, z = clamp(f.r * 1.1 * vh / d / (2 * Math.tan(cam.fov * D2R / 2)) * 1.05, 11, m * .3), g = z * .45;
    if (G.slow > 0 && f.k !== 'sam') ink(tl, 2.6, () => { const k = z + 9; hc.moveTo(p.x, p.y - k); hc.lineTo(p.x + k, p.y); hc.lineTo(p.x, p.y + k); hc.lineTo(p.x - k, p.y); hc.closePath(); });
    ink(on ? (G.lock === 1 ? red : tl) : f.k === 'dep' ? '#ffb060' : cr, on ? 2.6 : 1.5, () => { for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { hc.moveTo(p.x + i * z, p.y + k * (z - g)); hc.lineTo(p.x + i * z, p.y + k * z); hc.lineTo(p.x + i * (z - g), p.y + k * z); } });
    if (on) { const l = proj(v1.copy(f.v).multiplyScalar(d / 1000).add(f.p)); ink(tl, 2, () => { hc.moveTo(l.x + 5, l.y); hc.arc(l.x, l.y, 5, 0, 7); }); }
    if (on) { if (G.lock < 1) ink(tl, 3, () => hc.arc(p.x, p.y, z + 7, -1.57, -1.57 + 6.28 * G.lock)); else { ink(red, 2.4, () => { const k = z + 9; hc.moveTo(p.x, p.y - k); hc.lineTo(p.x + k, p.y); hc.lineTo(p.x, p.y + k); hc.lineTo(p.x - k, p.y); hc.closePath(); }); word('Locked', p.x, p.y + z + 25, '#ffd9c8'); } }
    if (f.k !== 'boss' && on) { hc.fillStyle = '#2a1630b0'; hc.fillRect(p.x - 26, p.y - z - 15, 52, 6); hc.fillStyle = red; hc.fillRect(p.x - 25, p.y - z - 14, 50 * Math.max(0, f.hp / f.max), 4); }
  }
  for (const r of rockets) {
    if (r.mine || r.lure) continue; const p = proj(r.p), d = r.p.distanceTo(pos), hot = d < FR, bl = hot && Math.floor(U.t.value * 12) % 2 ? cr : red;
    if (!p.off) { const k = clamp(9 + 9000 / d * .35, 12, 44); ink(bl, hot ? 4.5 : 2, () => { hc.moveTo(p.x + k, p.y); if (hot) hc.arc(p.x, p.y, k, 0, 7); else for (let i = 0; i < 6; i++) { hc.moveTo(p.x + Math.cos(i * 1.047) * k, p.y + Math.sin(i * 1.047) * k); hc.arc(p.x, p.y, k, i * 1.047, i * 1.047 + .6); } }); word(Math.round(d) + ' m', p.x, p.y - k - 8, '#ffd9c8'); }
    else { const a = p.back ? Math.PI / 2 - clamp(p.cx / 120, -1, 1) : p.a, x = vw / 2 + Math.cos(a) * m * .34, y = vh / 2 + Math.sin(a) * m * .34; arrow(x, y, a, bl, 1); word(Math.round(d) + ' m', x, y - 20, '#ffd9c8'); }
  }
  for (const r of rockets) if (r.mine && r.mine.p) { const p = proj(r.mine.p); if (!p.off) ink(tl, 1.6, () => { const k = 7 + 4 * Math.sin(U.t.value * 14); hc.moveTo(p.x, p.y - k); hc.lineTo(p.x + k, p.y); hc.lineTo(p.x, p.y + k); hc.lineTo(p.x - k, p.y); hc.closePath(); }); }
  if (world) map();
  const gt = G.gates && G.gates[G.gi]; if (gt && G.phase !== 'clear' && G.phase !== 'failed') { const p = proj(gt.m.position), d = Math.round(gt.m.position.distanceTo(pos)); if (p.off) { const a = p.back ? Math.PI / 2 - clamp(p.cx / 200, -1.2, 1.2) : p.a, x = vw / 2 + Math.cos(a) * m * .3, y = vh / 2 + Math.sin(a) * m * .28; arrow(x, y, a, '#ffd36b', 1); word('Gate', x, y - 20, '#ffe9b0'); } else word(d + ' m', p.x, p.y, '#ffe9b0'); }
  const al = G.ally; if (al && al.hp > 0) { const p = proj(al.p); if (p.off) { if (world) { const a = p.back ? Math.PI / 2 - clamp(p.cx / 200, -1.2, 1.2) : p.a, x = vw / 2 + Math.cos(a) * m * .3, y = vh / 2 + Math.sin(a) * m * .28; arrow(x, y, a, tl, .9); word('Transport', x, y - 18, tl); } } else word('Transport', p.x, p.y - 22, tl); }
  const bs = foes.find(f => f.k === 'boss'), bar = bs ? ['Dreadnought', bs.hp / bs.max, '#ff4fa3'] : al ? ['Transport', al.hp / 100, tl] : G.plan.type === 'defend' ? ['City', G.city / 100, tl] : null;
  if (bar) { const w = Math.min(280, vw * .5), x = (vw - w) / 2, y = vw < vh ? 152 : 62; hc.fillStyle = '#2a1630c0'; hc.fillRect(x - 2, y - 2, w + 4, 11); hc.fillStyle = bar[2] === tl && bar[1] < .35 ? red : bar[2]; hc.fillRect(x, y, w * Math.max(0, bar[1]), 7); word(bar[0], vw / 2, y + 23, cr); }
  if (inp.drag && !useTilt()) { const o = inp.drag; ink('#fff3e4a0', 2, () => { hc.moveTo(o.x + 46, o.y); hc.arc(o.x, o.y, 46, 0, 7); }); hc.fillStyle = '#fff3e4c0'; hc.beginPath(); const l = Math.hypot(o.dx, o.dy), k = l > 46 ? 46 / l : 1; hc.arc(o.x + o.dx * k, o.y + o.dy * k, 18, 0, 7); hc.fill(); }
}
function panel(dt) {
  put('score', Math.floor(G.score).toLocaleString()); put('chain', G.chain > 0 ? `Chain ×${1 + Math.min(G.chain, 6) * .5}` : ''); put('tele', `${Math.round(P.v * 3.2)} kt   ${Math.round(P.y - Math.max(0, H(P.x, P.s)))} m`);
  const h = Math.round(G.hull / G.jet.hull * 100); if (shown.h !== h) { shown.h = h; $('hull').style.width = h + '%'; $('hull').classList.toggle('low', h < 35); }
  const k = G.fl + '/' + G.jet.flares; if (shown.f !== k) { shown.f = k; $('pips').innerHTML = Array.from({ length: G.jet.flares }, (_, i) => `<i class="${i < G.fl ? 'f' : ''}"></i>`).join(''); $('flare').classList.toggle('out', !G.fl); $('flare').setAttribute('aria-label', `Flares, ${G.fl} left`); }
  const inf = G.slow > 0, m = (inf ? 'all' : G.ms) + '/' + G.jet.msl; if (shown.m !== m) { shown.m = m; $('mpips').innerHTML = Array.from({ length: G.jet.msl }, (_, i) => `<i class="${inf || i < G.ms ? 'f' : ''}"></i>`).join(''); $('missile').classList.toggle('out', !G.ms && !inf); $('missile').setAttribute('aria-label', inf ? 'Homing missiles, unlimited' : `Homing missiles, ${G.ms} left`); }
  const lon = G.lz > 0, ln = lon ? 'Firing' : G.lc > 0 ? Math.ceil(G.lc) + ' s' : 'Laser', lp = lon ? G.lz / LASER.burst[G.jet.gun] : 1 - G.lc / LASER.wait; put('ltxt', ln); const lq = Math.round(lp * 50) * 2 + '%'; if (shown.lq !== lq) { shown.lq = lq; $('laser').style.setProperty('--p', lq); } if (shown.l !== ln) { shown.l = ln; $('laser').classList.toggle('out', !lon && G.lc > 0); $('laser').classList.toggle('hot', lon); $('laser').setAttribute('aria-label', lon ? 'Laser firing' : G.lc > 0 ? 'Laser recharging' : 'Laser ready'); }
  const sh = G.jet.shield ? Math.round(G.sh / G.jet.shield * 100) : -1; if (shown.s !== sh) { shown.s = sh; $('shbox').hidden = sh < 0; $('sh').style.width = Math.max(0, sh) + '%'; }
  put('rnd', `Round ${G.round}`); put('lft', goal());
  const so = G.slow > 0, sr = !so && G.sm >= 1; put('stxt', so ? Math.ceil(G.slow) + ' s' : 'Slow-mo'); const sq = Math.round((so ? G.slow / 5 : G.sm) * 50) * 2 + '%'; if (shown.sq !== sq) { shown.sq = sq; $('slow').style.setProperty('--p', sq); } if (shown.so !== so + '' + sr) { shown.so = so + '' + sr; $('slow').classList.toggle('out', !so && !sr); $('slow').classList.toggle('hot', so); $('slow').classList.toggle('rdy', sr); $('slowv').classList.toggle('on', so); $('slow').setAttribute('aria-label', so ? 'Slow motion on' : sr ? 'Slow motion ready' : 'Slow motion charging'); }
  G.flash = Math.max(0, G.flash - dt * 2.4); const fo = (G.flash * .75).toFixed(2); if (shown.fo !== fo) { shown.fo = fo; $('hit').style.opacity = fo; } if (msgT > 0 && (msgT -= dt) <= 0) $('msg').textContent = '';
}

/* ---------- screens ---------- */
function show(n) { for (const i of ['play', 'menu', 'sheet', 'over', 'shop']) $(i).hidden = i !== n; document.body.classList.toggle('drag', touch && !useTilt()); }
function note(t) { $('note').textContent = t; $('note').hidden = !t; }
function menu() {
  G.on = false; G.dead = 0; G.attract = true; clear(); setWeather(); G.slow = G.roll = 0; setWorld(0); dress(); time = 0; body.visible = true; tracer.count = 0; const j = JETS[save.jet], ok = save.best >= j.need;
  $('jn').textContent = j.name; $('jd').textContent = ok ? j.text : `Score ${j.need.toLocaleString()} to unlock`; $('fly').disabled = !ok; $('fly').textContent = ok ? (skipTilt ? 'Fly with drag' : 'Fly') : 'Locked'; $('best').textContent = [save.best ? `Best ${save.best.toLocaleString()}` : '', medalCount() ? `${medalCount()} medals` : ''].filter(Boolean).join(', ');
  if (!touch) $('how').textContent = 'Steer with the mouse or arrow keys. Space fires, L is the laser, M launches missiles, F drops flares, R rolls, C is slow-mo, P pauses.'; else if (save.mode === 'drag') $('how').textContent = 'Drag on the left of the screen to steer.'; else if (save.mode === 'turn') $('how').textContent = 'Hold the phone up, then tap Fly. Turn left or right to steer, tip its top edge toward you to climb.'; show('menu');
}
$('ver').textContent = `Version ${VERSION}`;
let skipTilt = false, busy = false;
$('fly').onclick = async () => {
  if (busy) return; busy = true; audio();
  if (touch && save.mode !== 'drag' && !gy.live && !skipTilt) {
    const ok = await askTilt(); if (ok === 'again') { busy = false; note('Motion is allowed. Tap Fly once more.'); return; } if (!ok) { busy = false; skipTilt = true; $('fly').textContent = 'Fly with drag'; note('No tilt signal here. The Claude app blocks it, so open this page in Safari and allow motion when asked. Or fly by dragging.'); return; }
  }
  note(''); busy = false; begin();
};
const cyc = d => { save.jet = (save.jet + d + JETS.length) % JETS.length; store(); menu(); }; $('jp').onclick = () => cyc(-1); $('jx').onclick = () => cyc(1);
let shopFrom = 'menu';
function shop() {
  const bad = shopFrom === 'failed', run = shopFrom === 'round' || bad; $('shopt').textContent = bad ? `Round ${G.round} failed` : run ? `Round ${G.round} clear` : 'Upgrades'; const star = g => `<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M11 1.8l2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L11 16.2l-5.7 3.2 1.2-6.4L1.8 8.5l6.4-.8z" fill="${g ? '#ffd36b' : 'none'}" stroke="${g ? '#ffd36b' : '#c9adc4'}" stroke-width="1.6"/></svg>`;
  $('earned').hidden = !(run && !bad && G.medals); if (run && !bad && G.medals) $('earned').innerHTML = RANKS.map((n, i) => `<li>${star(G.medals.got[i])}<b>${n}</b><span>${G.medals.why[i]}</span></li>`).join('');
  $('nexti').hidden = !run; if (run) $('nexti').textContent = bad ? brief(G.round) : `Next: ${brief(G.round + 1)}`; $('wall').hidden = run; if (!run) $('wall').innerHTML = Array.from({ length: save.reach }, (_, i) => `<li><span>Round ${i + 1}</span><i>${[0, 1, 2].map(k => star((save.med[i + 1] || 0) >> k & 1)).join('')}</i></li>`).join(''); $('cash').textContent = save.cash.toLocaleString(); $('next').textContent = bad ? 'Try again' : run ? `Start round ${G.round + 1}` : 'Done'; $('shopquit').hidden = !run;
  $('cards').innerHTML = Object.entries(UPS).map(([k, u]) => { const l = save.up[k], full = l > 2; return `<button class="card" id="up-${k}" ${full || save.cash < PRICE[l] ? 'aria-disabled="true"' : ''}><b>${u[0]}</b><span class="pips">${[0, 1, 2].map(i => `<i class="${i < l ? 'f' : ''}"></i>`).join('')}</span><span>${full ? u[2][2] : u[2][l]}</span><em>${full ? 'Fully upgraded' : PRICE[l] + ' salvage'}</em></button>`; }).join('');
}
const openShop = () => { shopFrom = 'menu'; shop(); show('shop'); };
$('cards').onclick = e => { const c = e.target.closest('.card'); if (c) { audio(); const k = c.id.slice(3); if (buy(k)) $('up-' + k).classList.add('got'); else tone(180, .12, .15); } };
$('next').onclick = () => { audio(); if (shopFrom !== 'menu') nextRound(); else menu(); };
$('shopquit').onclick = () => { G.paused = false; G.why = ''; finish(); }; $('ups').onclick = $('ups2').onclick = () => { audio(); openShop(); };
let fromMenu = false;
function sheet(m) { fromMenu = m; idle = []; $('fpsn').textContent = 'Checking what your phone allows'; $('sheett').textContent = m ? 'Settings' : 'Paused'; $('resume').textContent = m ? 'Done' : 'Resume'; $('quit').hidden = m; $('level').hidden = !gy.live; const st = $('start'); st.innerHTML = Array.from({ length: Math.ceil(save.reach / 5) }, (_, i) => `<option value="${i * 5 + 1}">Round ${i * 5 + 1}</option>`).join(''); $('startl').hidden = !m || save.reach < 6; st.value = save.start; for (const k of ['mode', 'diff', 'sens', 'inv', 'snd']) $(k).value = save[k]; if (eng) eng.gain.value = 0; show('sheet'); }
const pauseIt = () => { if (G.on && !G.paused && !G.dead) { G.paused = true; inp.fire = false; inp.drag = null; sheet(false); } };
$('opts').onclick = () => sheet(true); $('pause').onclick = pauseIt; $('level').onclick = () => { pickAngle(); level(); $('level').textContent = 'Level set'; setTimeout(() => $('level').textContent = 'Set current tilt as level', 1200); };
$('resume').onclick = async () => { audio(); if (fromMenu) return menu(); if (touch && save.mode !== 'drag' && !gy.live) await askTilt(); if (gy.live) { pickAngle(); level(); } G.paused = false; inp.mouse = null; P.safe = 1.5; show('play'); };
$('quit').onclick = () => { G.paused = false; G.why = ''; finish(); }; $('again').onclick = () => { audio(); begin(); }; $('home').onclick = menu;
$('fps').value = save.fps; $('gfx').value = save.gfx; $('gfx').oninput = e => { save.gfx = e.target.value; save.res = 2; store(); pickRes(); size(); }; $('fpsv').hidden = !save.fps; $('fps').oninput = e => { save.fps = +e.target.value; $('fpsv').hidden = !save.fps; store(); };
$('start').oninput = e => { save.start = +e.target.value; store(); };
for (const k of ['mode', 'diff', 'sens', 'inv', 'snd']) $(k).oninput = e => { save[k] = k === 'mode' ? e.target.value : +e.target.value; store(); if (k === 'mode') { skipTilt = false; note(''); } if (k === 'snd' && master) master.gain.value = save.snd ? .5 : 0; };

/* ---------- touches, mouse, keys ---------- */
const hold = (el, dn, up) => { el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {} el.classList.add('on'); dn(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, () => { el.classList.remove('on'); up && up(); }); };
hold($('fire'), () => inp.fire = true, () => inp.fire = false); hold($('flare'), dropFlares); hold($('missile'), salvo); hold($('laser'), laser); hold($('slow'), slowmo);
let sw = null, tapT = 0, tapX = 0;
const flick = (e, t) => { if (e.pointerType === 'mouse') return; if (!useTilt() && t - tapT < 300 && Math.abs(e.clientX - tapX) < 70) roll(Math.abs(inp.x) > .12 ? inp.x : e.clientX - vw / 2); tapT = 0; sw = { id: e.pointerId, x: e.clientX, y: e.clientY, t }; };
const swipe = (e, t) => { if (!sw || sw.id !== e.pointerId || !useTilt()) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; if (t - sw.t > 300) { sw.x = e.clientX; sw.y = e.clientY; sw.t = t; } else if (Math.abs(dx) > 46 && Math.abs(dx) > 1.4 * Math.abs(dy)) { sw = null; roll(dx); } };
cv.addEventListener('pointerdown', e => { flick(e, performance.now()); if (e.pointerType === 'mouse') { if (e.button === 2) dropFlares(); else inp.fire = true; return; } if (!inp.drag) inp.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; });
addEventListener('pointermove', e => { swipe(e, performance.now()); if (e.pointerType === 'mouse') inp.mouse = [e.clientX / vw * 2 - 1, e.clientY / vh * 2 - 1]; else if (inp.drag && inp.drag.id === e.pointerId) { inp.drag.dx = e.clientX - inp.drag.x; inp.drag.dy = e.clientY - inp.drag.y; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (sw && sw.id === e.pointerId) { const t = performance.now(); if (t - sw.t < 220 && Math.hypot(e.clientX - sw.x, e.clientY - sw.y) < 14) { tapT = t; tapX = e.clientX; } sw = null; } if (e.pointerType === 'mouse') inp.fire = false; else if (inp.drag && inp.drag.id === e.pointerId) inp.drag = null; });
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest?.('.sheet')) e.preventDefault(); }, { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('keydown', e => { if (!G.on || G.paused) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (!e.repeat) { if (e.code === 'KeyF' || e.code === 'ShiftLeft') dropFlares(); if (e.code === 'KeyM' || e.code === 'KeyE') salvo(); if (e.code === 'KeyL' || e.code === 'KeyQ') laser(); if (e.code === 'KeyR') roll(inp.x || 1); if (e.code === 'KeyC' || e.code === 'KeyT') slowmo(); if (e.code === 'KeyP' || e.code === 'Escape') pauseIt(); } inp.keys[e.code] = true; }); addEventListener('keyup', e => inp.keys[e.code] = false); addEventListener('blur', () => inp.keys = {});
document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseIt(); if (AC) AC.suspend(); } else if (AC) AC.resume(); });

/* ---------- loop ---------- */
let last = 0, slow = 0, frames = 0, idle = [], cap = 0, boot = 34;
const draw = () => { glow.u.scale.value = smoke.u.scale.value = vh * res / (2 * Math.tan(cam.fov * D2R / 2)); gl.render(scene, cam); drawHud(); };
const capped = () => cap > 27; // the phone itself only offers about 30 frames a second
function capNote() { $('fpsn').textContent = !cap ? 'Checking what your phone allows' : capped() ? `Your phone is holding this page to ${Math.round(1000 / cap)} a second. Turn off Low Power Mode in the iPhone's Battery settings, and let the phone cool if it is warm.${self !== top ? ' Opening the game on its own site, not inside claude.ai, can also help.' : ''}` : `Your phone allows ${Math.round(1000 / cap)} a second here.`; }
function probe(gap) { // with nothing being drawn, the gap between frames is the phone's own limit
  if (gap <= 0 || gap > 200) return; idle.push(gap); if (idle.length < 24) return; const a = idle.slice(4).sort((x, y) => x - y); cap = a[a.length >> 1]; idle = []; capNote();
}
function tune(ms) { // called about once a second in flight
  if (save.gfx !== 'auto' || ms < 21 || capped()) return; const n = STEPS.find(q => q < res - .05); if (n) { res = save.res = n; store(); size(); }
}
function loop(t) {
  requestAnimationFrame(loop); if (self.jetTest) return; const gap = t - last, dt = Math.min(.05, gap / 1000 || .016); last = t;
  if (boot > 0) { boot--; probe(boot < 28 ? gap : 0); return; }
  if (G.paused || !$('sheet').hidden) { probe(gap); frames = slow = 0; return; } idle = [];
  if (gap > 0) { frames++; slow += Math.min(gap, 80); }
  if (frames >= 60) { const ms = slow / frames; if (save.fps) $('fpsv').textContent = Math.round(1000 / ms) + ' fps' + (capped() && ms > 27 ? ', phone limit' : ''); if (G.on) tune(ms); frames = slow = 0; }
  step(dt); if (G.on) panel(dt); draw();
}
self.jet = { G, P, inp, gy, save, step, draw, panel, spawn, begin, setWorld, arenaH, towers, arings, inTower, U, get world() { return world; }, get flares() { return flares; }, dropFlares, salvo, laser, LASER, roll, slowmo, charge, par, brief, probe, tune, get cap() { return cap; }, set cap(v) { cap = v; }, get res() { return res; }, info: gl.info, scene, size, set res(v) { res = v; size(); }, goal, endRound, setRegion, setWeather, REGIONS, get RG() { return RG; }, get wx() { return wx; }, kill, plan, startRound, buy, build, left, hurt, get orbs() { return orbs; }, get shots() { return shots; }, C, H, W, chunks, steer, level, read, get rockets() { return rockets; }, get foes() { return foes; }, time: n => { time = n; light(1); } };

/* ---------- boot, keeping a flight across a page update ---------- */
const KEEP = ['hull', 'fl', 'score', 'kills', 'decoy', 'rings', 'cash'];
function start(d) {
  if (save.gfx === 'auto' && save.res < 2) { save.res = STEPS[Math.max(0, STEPS.indexOf(save.res) - 1)] || 2; pickRes(); size(); } // try one step sharper each visit
  P.s = 700; P.x = C(700); terrain(true); light(1); menu(); requestAnimationFrame(loop);
  if (d && d.run) { save.jet = d.run.jet; begin(); for (const k of KEEP) G[k] = d.run[k]; G.dist = d.run.dist || 0; P.s = d.run.s; P.x = C(P.s); startRound(Math.max(1, d.run.round | 0)); light(1); terrain(true); G.paused = true; step(.001); panel(0); draw(); sheet(false); }
}
const hot = window.claude?.hot; hot?.snapshot?.(() => G.on && !G.dead ? { run: { jet: save.jet, s: world ? 0 : P.s, dist: G.dist, round: G.round + (G.phase === 'clear' ? 1 : 0), ...Object.fromEntries(KEEP.map(k => [k, G[k]])) } } : {});
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
