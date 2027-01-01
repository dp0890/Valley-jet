'use strict';
{
const VERSION = 16; // shown on the menu; raise it together with NAME in sw.js
const T = THREE, $ = i => document.getElementById(i);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const ease = (k, dt) => 1 - Math.exp(-k * dt), R = (a = 1, b = 0) => b + Math.random() * (a - b);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- saved settings ---------- */
const save = { best: 0, jet: 0, mode: 'tilt', diff: 1, sens: 1, inv: 1, snd: 1, seen: 0, cash: 0, reach: 1, start: 1, fps: 0, gfx: 'auto', lv: 3, tk: 1, ld: 1, view: 0, fr: [0, 0, 0], fu: 1, fx: { nrm: 1, rgh: 1, ao: 1, hdr: 1, shd: 1, ref: 1, sss: 1, vol: 1, mb: 1, grd: 1, prt: 1 }, tip: 0, med: {}, up: { gun: 0, msl: 0, shd: 0, eng: 0, hul: 0, flr: 0 } };
try { const old = JSON.parse(localStorage.getItem('valley-jet') || '{}'); Object.assign(save, old, { up: { ...save.up, ...old.up }, fx: { ...save.fx, ...old.fx } }); } catch (e) {}
const store = () => { try { localStorage.setItem('valley-jet', JSON.stringify(save)); } catch (e) {} };

/* ---------- valley shape ---------- */
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  return lerp(lerp(h2(i, j), h2(i + 1, j), f), lerp(h2(i, j + 1), h2(i + 1, j + 1), f), g);
}
const C = s => 235 * Math.sin(s / 860) + 105 * Math.sin(s / 370 + 1.3);          // centre line
const slope = s => (C(s + 4) - C(s - 4)) / 8;
const W = s => 132 + 32 * Math.sin(s / 640 + 2) + 14 * Math.sin(s / 260);         // half width
const riverX = s => 34 * Math.sin(s / 290);
/* ---------- regions ---------- */
const REGIONS = [
  { name: '', pal: ['#c79a6c', '#76823f', '#a58a4c', '#94614f', '#6e4650', '#fff0e2'], snow: 340, river: 27, mesa: 0, trees: 1, tree: [1, 1, 1], stone: [1, 1, 1] },
  { name: 'Desert', pal: ['#dcb06c', '#d39f5c', '#e2ba78', '#c9774a', '#a4543a', '#efca92'], snow: 260, river: 13, mesa: 1, trees: .2, tree: [1.7, 1.35, .9], stone: [1.35, 1.05, .8] },
  { name: 'Arctic', pal: ['#c9d8e3', '#f0f6fa', '#dfeaf2', '#7f95ab', '#5d738b', '#ffffff'], snow: 100, river: 21, mesa: 0, trees: .8, tree: [2.7, 3, 3.5], stone: [1.2, 1.7, 1.9] },
  { name: 'Ocean', pal: ['#e8d6a4', '#4c8a3b', '#7f9e49', '#77705f', '#57605c', '#8aa565'], snow: 900, river: 88, mesa: 0, trees: 1, tree: [1.3, 1.65, 1.05], stone: [.95, 1.15, 1.1], sea: 1 },
];
let RG = REGIONS[0], arenaR = null;
const terrace = (h, k) => { const q = h / 52, f = Math.floor(q); return lerp(h, (f + smooth(q - f, .5, .92)) * 52, k * .9); };
let world = 0; // 0: the endless valley, 1: the open dogfight arena
const H = (x, s) => world ? arenaH(x, -s) : valleyH(x, s); // ground height
function valleyH(x, s) {
  const u = x - C(s), a = Math.abs(u), w = W(s), d = Math.abs(u - riverX(s)), rh = RG.river + 5 * Math.sin(s / 140);
  const bank = smooth(d, rh - 7, rh + 9);
  let h = -6 + 10 * bank + bank * noise(x / 26, s / 26) * 6 + 9 * smooth(a, w * .55, w);
  const e = a - w;
  if (e > 0) {
    const k = Math.min(1, e / 180), n = 1 - Math.abs(2 * noise(x / 270, s / 270) - 1);
    h += 285 * Math.pow(k, 1.25) * (.7 + .6 * noise(x / 140 + 9, s / 140)) + Math.min(1, e / 620) * 480 * n * n
      + k * 34 * noise(x / 30, s / 30) + k * 11 * noise(x / 11, s / 11);
    if (RG.mesa) h = terrace(h, k);
  }
  return h;
}

/* ---------- renderer ---------- */
const cv = $('gl'), hud = $('hud'), hc = hud.getContext('2d');
const gl = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, 1, 8000);
scene.fog = new T.Fog(0xd99a83, 520, 3300);
const sun = new T.DirectionalLight(0xffffff, 1), hemi = new T.HemisphereLight(0xffffff, 0x444444, 1);
const sunDir = new T.Vector3(.55, .42, -.62).normalize(); sun.position.copy(sunDir); scene.add(sun, sun.target, hemi);
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false; sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -210, right: 210, top: 210, bottom: -210, near: 1, far: 900 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .6; sun.shadow.radius = 2; sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.updateProjectionMatrix();
let vw = 1, vh = 1, dpr = 1, res = 1;
// quality levels: Automatic moves between them to hold the frame rate
const LEVELS = [
  { res: 1, post: 0 }, { res: 1.15, post: 1, vol: 1, grd: 1 }, { res: 1.25, post: 1, vol: 1, grd: 1, mb: 5, shd: 1024 }, { res: 1.45, post: 1, vol: 1, grd: 1, mb: 6, shd: 1024, ref: .3, fine: 1 },
  { res: 1.65, post: 1, vol: 1, grd: 1, mb: 7, shd: 1024, ref: .4, fine: 1, ao: 1 }, { res: 2, post: 1, vol: 1, grd: 1, mb: 9, shd: 2048, ref: .5, fine: 1, ao: 1 }];
const FXN = { nrm: 'Normal maps', rgh: 'Roughness maps', ao: 'Ambient occlusion', hdr: 'HDR sky', shd: 'Soft shadows', ref: 'Water reflections', sss: 'Subsurface scattering', vol: 'Volumetric light', mb: 'Motion blur', grd: 'Color grade', prt: 'Extra particles' };
let lv = 4, LQ = LEVELS[4]; const full = () => Math.min(devicePixelRatio || 1, 2);
const pickLevel = () => { lv = save.gfx === 'sharp' ? 5 : save.gfx === 'smooth' ? 1 : clamp(save.lv | 0, 0, 5); LQ = LEVELS[lv]; res = Math.min(full(), LQ.res); }; pickLevel();
let baseFov = 60;
function size() {
  vw = innerWidth || 1; vh = innerHeight || 1; dpr = Math.min(devicePixelRatio || 1, 2);
  gl.setPixelRatio(res); gl.setSize(vw, vh, false); hud.width = vw * dpr; hud.height = vh * dpr;
  cam.aspect = vw / vh; const min = 52 * Math.PI / 180;
  cam.fov = clamp(2 * Math.atan(Math.tan(min / 2) / cam.aspect) * 180 / Math.PI, 56, 84); baseFov = cam.fov; cam.updateProjectionMatrix(); if (ready) resizePost();
}
let ready = false;
addEventListener('resize', () => { size(); setTimeout(pickAngle, 250); });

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
const lit = () => { U.ls.value.copy(now.sun).multiplyScalar(sun.intensity); U.lh.value.copy(now.hs).multiplyScalar(now.hi); U.lg.value.copy(now.hg).multiplyScalar(now.hi); U.near.value = scene.fog.near; };
function light(k) {
  const t = TIMES[time];
  for (const c of ['top', 'hor', 'sun', 'hs', 'hg', 'water']) now[c].lerp(t[c], k);
  for (const c of ['si', 'hi', 'star']) now[c] = lerp(now[c], t[c], k);
  scene.fog.color.copy(now.hor); sun.color.copy(now.sun); sun.intensity = now.si + U.fl.value * 1.2; hemi.color.copy(now.hs); hemi.groundColor.copy(now.hg); hemi.intensity = now.hi; lit();
}
const one = v => ({ value: v });
const U = { top: one(now.top), hor: one(now.hor), sunc: one(now.sun), water: one(now.water), star: one(0), sd: one(sunDir), t: one(0), eye: one(new T.Vector3()), eyeM: one(new T.Vector3()), far: one(3300), near: one(520), fl: one(0),
  ls: one(new T.Color()), lh: one(new T.Color()), lg: one(new T.Color()), env: one(null), det: one(null), wav: one(null), shT: one(null), shE: one(new T.Matrix4()), shPx: one(1 / 1024), refl: one(null), refM: one(new T.Matrix4()), cov: one(.4),
  fN: one(1), fF: one(1), fR: one(1), fA: one(1), fS: one(0), fC: one(1), fV: one(1), fH: one(1), fP: one(0) };

/* ---------- procedural textures: every surface detail is grown from noise ---------- */
function tnoise(x, y, p) { // noise that repeats every p cells
  const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = ((i % p) + p) % p, b = ((j % p) + p) % p, c = (a + 1) % p, d = (b + 1) % p;
  return lerp(lerp(h2(a + 900, b), h2(c + 900, b), f), lerp(h2(a + 900, d), h2(c + 900, d), f), g);
}
function bakeMap(n, height, strength, extra) { // turns a height field into normal (rg), roughness (b) and cavity (a)
  const h = new Float32Array(n * n), d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = height(i / n, j / n);
  const at = (i, j) => h[((j + n) % n) * n + (i + n) % n];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (at(i - 1, j) - at(i + 1, j)) * strength, y = (at(i, j - 1) - at(i, j + 1)) * strength, l = 1 / Math.hypot(x, y, 1), k = (j * n + i) * 4, c = h[j * n + i], cav = clamp(.72 + (c - (at(i - 5, j) + at(i + 5, j) + at(i, j - 5) + at(i, j + 5)) / 4) * 2.6, .25, 1), e = extra ? extra(i / n, j / n, c, l) : [clamp(.95 - c * .35, 0, 1), cav];
    d[k] = 127.5 + 127.5 * x * l; d[k + 1] = 127.5 + 127.5 * y * l; d[k + 2] = 255 * e[0]; d[k + 3] = 255 * e[1];
  }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const fbm = (u, v, p, o, ridge) => { let a = .5, s = 0, q = p; for (let k = 0; k < o; k++) { const n = tnoise(u * q, v * q, q); s += a * (ridge ? 1 - Math.abs(2 * n - 1) : n); a *= .5; q *= 2; } return s; };
U.det.value = bakeMap(256, (u, v) => .6 * fbm(u, v, 5, 6, true) + .5 * fbm(u + .37, v + .11, 9, 5), 5.5); // rock, soil and snow
U.wav.value = bakeMap(256, (u, v) => { const w = (a, b, c) => Math.sin(6.28318 * (a * u + b * v) + c); return .5 + .1 * (w(3, 1, 0) + w(-2, 4, 1.3) + w(5, -3, 2.1) + .6 * w(7, 6, .4) + .5 * w(-9, 5, 3)) + .28 * fbm(u, v, 12, 4); }, 7);
// panel lines, rivets and worn metal for the aircraft
const line = (x, at, w) => { const d = Math.abs(x - at); return 1 - smooth(Math.min(d, 1 - d), 0, w); };
const seams = (u, v) => Math.max(line(u, 0, .012), line(v, 0, .012), line(v, .5, .009) * (u > .3 ? 1 : 0), line(u, .3, .009), line(u, .72, .008) * (v < .5 ? 1 : 0)), rivet = (u, v) => { const x = u * 16 % 1 - .5, y = v * 16 % 1 - .5; return (line(u, .05, .02) || line(u, .95, .02) || line(v, .05, .02) || line(v, .45, .02)) && Math.hypot(x, y) < .22 ? 1 : 0; };
const skinN = bakeMap(256, (u, v) => .5 - .5 * seams(u, v) + .12 * rivet(u, v) + .05 * fbm(u, v, 8, 4), 3, (u, v, c, l) => [l, 1]);
const skinR = (() => { const n = 128, d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n, v = j / n, k = (j * n + i) * 4; d[k] = 255; d[k + 1] = 255 * clamp(.42 + .75 * (fbm(u, v, 4, 5) - .42) + .3 * seams(u, v), .15, 1); d[k + 2] = 255 * clamp(1 - .8 * seams(u, v), 0, 1); d[k + 3] = 255; } const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();

/* ---------- shader pieces ---------- */
const HEAD = `precision highp float;precision highp int;precision highp sampler2D;
uniform vec3 sd,sunc,hor,top,ls,lh,lg,eye,eyeM,water;uniform float near,far,t,fl,star,cov,shPx,fN,fF,fR,fA,fS,fC,fV,fH,fP;uniform sampler2D env,shT,det,wav,refl;uniform mat4 shE,refM;`;
const COMMON = HEAD + `
vec2 skyUV(vec3 v){return vec2(atan(v.x,-v.z)*.15915494+.5,(asin(clamp(v.y,-1.,1.))*.63661977+.16)/1.16);}
vec3 plain(vec3 v){return mix(hor,top,pow(clamp(v.y*1.25,0.,1.),.62));}
vec3 envAt(vec3 v,float lod){if(fH<.5)return plain(v);return textureLod(env,skyUV(vec3(v.x,max(v.y,-.05),v.z)),lod).rgb;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float unp(vec4 v){return dot(v,vec4(5.9371814e-8,1.5199184e-5,3.8909912e-3,.99609375));}
float sunlight(vec3 q){ // soft shadow: five samples on a small spiral, turned a little for every pixel
  if(fS<.5)return 1.;vec3 c=(shE*vec4(q,1.)).xyz;vec2 b=abs(c.xy-.5);float e=max(b.x,b.y);if(e>.49||c.z>1.)return 1.;
  float a=ign(gl_FragCoord.xy)*6.2831853,s=0.,z=c.z-.0016;mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));float r=2.4*shPx;
  s+=step(z,unp(texture2D(shT,c.xy+m*vec2(.25,0.)*r)));s+=step(z,unp(texture2D(shT,c.xy+m*vec2(-.35,.45)*r)));s+=step(z,unp(texture2D(shT,c.xy+m*vec2(-.1,-.75)*r)));s+=step(z,unp(texture2D(shT,c.xy+m*vec2(.85,.35)*r)));s+=step(z,unp(texture2D(shT,c.xy+m*vec2(-.95,-.25)*r)));
  return mix(s*.2,1.,smoothstep(.4,.49,e));}
vec3 haze(vec3 c,vec3 q,float d){ // distance fog that glows toward the sun, thicker near the ground
  float m=max(dot(normalize(q),sd),0.),f=smoothstep(near,far,d);vec3 h=hor+sunc*pow(m,9.)*.2;
  if(fV>.5){float g=(1.-exp(-d*.0009))*exp(-max(q.y+eye.y,0.)*.013)*.5;f=max(f,g);h+=sunc*pow(m,6.)*.1;}return mix(c,h,f);}
float spec(vec3 n,vec3 v,float r){vec3 h=normalize(v+sd);float a=max(r*r,.004),nh=max(dot(n,h),0.),lh2=max(dot(sd,h),0.),d=nh*nh*(a*a-1.)+1.;return min(a*a/(d*d*max(.1,lh2*lh2)*(r*4.+2.)),40.);}
`;
const VERT = `uniform vec3 eye;varying vec3 q;varying float d;`;

/* ---------- high dynamic range sky, painted from noise into a light map ---------- */
const canHDR = !!(gl.getContext().getExtension('EXT_color_buffer_float') || gl.getContext().getExtension('EXT_color_buffer_half_float')), HF = canHDR ? T.HalfFloatType : T.UnsignedByteType;
const skyRT = new T.WebGLRenderTarget(2048, 512, { type: HF, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.ClampToEdgeWrapping });
const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qScene = new T.Scene(); quad.frustumCulled = false; qScene.add(quad);
const pass = (mat, target) => { quad.material = mat; gl.setRenderTarget(target); gl.render(qScene, flat); };
const FS = 'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}';
const skyBake = new T.ShaderMaterial({ uniforms: U, vertexShader: FS, depthTest: false, depthWrite: false, fragmentShader: HEAD + `varying vec2 uv0;
  float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
  void main(){float e=(uv0.y*1.16-.16)*1.5707963,a=(uv0.x-.5)*6.2831853;vec3 v=vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e));float h=v.y;
  vec3 c=mix(hor,top,pow(clamp(h*1.25,0.,1.),.62));float m=max(dot(v,sd),0.);c+=sunc*(pow(m,9.)*.2+pow(m,70.)*.45+pow(m,420.)*1.5);float w=0.;
  if(h>.015){vec2 p=v.xz/(h+.16)*1.15+vec2(3.1,8.7);float n=fb(p),k=1.-cov,den=smoothstep(k*.92,k*.92+.3,n);vec2 l=normalize(sd.xz)*.16;float sh=smoothstep(k*.92,k*.92+.45,fb(p+l))*.75+smoothstep(k*.92,k*.92+.45,fb(p+l*2.4))*.5;
   vec3 lit=sunc*(.62+pow(m,6.)*1.5)+hor*.34,dk=mix(hor,top,.55)*.62;vec3 cl=mix(lit,dk,clamp(sh,0.,1.));w=den*smoothstep(.015,.2,h);c=mix(c,cl,w*.88);}
  if(h<0.)c=mix(c,lg*.8+hor*.2,smoothstep(0.,-.12,h));gl_FragColor=vec4(max(c,0.),w);}` });
U.env.value = skyRT.texture;
const skyFrag = COMMON + `varying vec3 dv;
  float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec3 v=normalize(dv);float h=v.y,a=atan(v.x,-v.z),m=max(dot(v,sd),0.);vec3 c;float w=0.;
  if(fH>.5){vec4 s=textureLod(env,skyUV(vec3(v.x,max(v.y,-.24),v.z)),0.);c=s.rgb;w=s.a;}else{c=plain(v)+sunc*(pow(m,9.)*.28+pow(m,70.)*.4);}
  c+=sunc*smoothstep(.9985,.99915,m)*mix(1.,7.,fH)*(1.-w*.85);
  if(star>.01&&h>.05){vec2 g=vec2(a*60.,h*70.);vec2 i=floor(g);float r=hs(i);c+=star*step(.965,r)*smoothstep(.35,.05,length(fract(g)-.5))*r*(1.-w)*1.4;}
  if(h<.3){float r1=.17+.05*sin(a*4.+1.)+.045*abs(sin(a*9.))+.02*abs(sin(a*23.+2.)),r2=.1+.05*abs(sin(a*6.+2.))+.025*abs(sin(a*17.));
  c=mix(c,mix(hor,top,.3),smoothstep(r1+.004,r1-.004,h)*.75);c=mix(c,mix(hor,top,.14),smoothstep(r2+.004,r2-.004,h)*.85);}
  c+=fl*vec3(.7,.8,1.)*(.3+.7*smoothstep(.7,0.,h));gl_FragColor=vec4(c,1.);}`;
const skyM = new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 dv;void main(){dv=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: skyFrag });
const sky = new T.Mesh(new T.SphereGeometry(6800, 32, 20), skyM); sky.renderOrder = 4; sky.frustumCulled = false; scene.add(sky); // drawn after the land, so only the visible part is painted
const COVER = [.44, .4, .48, .34, .6, .3, .72, .38, .86, .44, .84], envScene = new T.Scene(); envScene.add(new T.Mesh(new T.SphereGeometry(100, 24, 16), skyM)); let pm = null, envRT = null;
function bakeSky() { // once per round: paint the sky, then let it light the aircraft and the city
  const old = gl.getRenderTarget(); U.cov.value = COVER[time]; pass(skyBake, skyRT); gl.setRenderTarget(old);
  if (save.fx.hdr && lv > 0) try { pm = pm || new T.PMREMGenerator(gl); const n = pm.fromScene(envScene, .02, 1, 200); if (envRT) envRT.dispose(); envRT = n; scene.environment = n.texture; } catch (e) { scene.environment = null; } else scene.environment = null;
}

/* ---------- water: mirror image, waves, sun glitter and light through the crests ---------- */
const waterM = new T.ShaderMaterial({ uniforms: U, vertexShader: VERT + 'varying vec4 rp;uniform mat4 refM;void main(){vec4 w=modelMatrix*vec4(position,1.);q=w.xyz-eye;vec4 m=viewMatrix*w;d=-m.z;rp=refM*vec4(q,1.);gl_Position=projectionMatrix*m;}',
  fragmentShader: COMMON + `varying vec3 q;varying float d;varying vec4 rp;
  void main(){vec3 v=-normalize(q);vec2 p=(q+eyeM).xz;float L=length(q),fade=1./(1.+L*.0035);
  vec4 a=texture2D(wav,p*.025+vec2(t*.012,t*.02)),b=texture2D(wav,p*.08+vec2(-t*.03,t*.024));vec2 g=(a.xy-.5)*1.1+(b.xy-.5)*.75;
  vec3 n=normalize(vec3(g.x*fade*mix(.55,1.,fN),1.,g.y*fade*mix(.55,1.,fN)));float nv=max(dot(n,v),0.),f=.13+.87*pow(1.-nv,3.6);
  vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 sk=envAt(r,1.5);
  if(fP>.5){vec2 u=rp.xy/rp.w+n.xz*vec2(.09,.16)*(.35+fade);vec4 s=texture2D(refl,clamp(u,.002,.998));sk=mix(sk,s.rgb,.92);}
  float sh=sunlight(q);vec3 body=water*(.55+.45*(ls+lh)*.8);float crest=clamp((a.a+b.a)*.7-.62,0.,1.);
  if(fC>.5)body+=mix(water,vec3(.1,.75,.62),.5)*(pow(max(dot(-v,sd),0.),3.)*.9+.22)*crest*ls*mix(.5,1.,sh)*1.5;
  vec3 c=mix(body*mix(.78,1.,sh),sk,f);c+=sunc*pow(max(dot(r,sd),0.),mix(90.,420.,fR))*mix(1.,5.,fR)*sh;
  c+=smoothstep(.6,.95,crest+.12*sin(p.x*.4))*.22*fade*lh;gl_FragColor=vec4(haze(c,q,d),1.);}` });
const water = new T.Mesh(new T.PlaneGeometry(2600, 7200).rotateX(-Math.PI / 2), waterM); water.frustumCulled = false; water.renderOrder = 3; scene.add(water);

/* ---------- model builder ---------- */
class Build {
  constructor() { this.p = []; this.c = []; this.o = []; this.ref = null; }
  tri(a, b, c, k) { this.p.push(...a, ...b, ...c); this.o.push(this.ref === 'axis' ? [0, (a[1] + b[1] + c[1]) / 3, 0] : this.ref); const q = col(k); for (let i = 0; i < 3; i++) this.c.push(q.r, q.g, q.b); }
  loft(S, k, n = 10, x = 0) { // S: [z, halfW, halfH, y]
    const ring = s => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832 + .31; return [x + Math.cos(a) * s[1], s[3] + Math.sin(a) * s[2], s[0]]; });
    for (let j = 0; j < S.length - 1; j++) { const A = ring(S[j]), B = ring(S[j + 1]), q = S[j][4] || k; this.ref = [x, (S[j][3] + S[j + 1][3]) / 2, (S[j][0] + S[j + 1][0]) / 2]; for (let i = 0; i < n; i++) { const m = (i + 1) % n; this.tri(A[i], B[i], B[m], q); this.tri(A[i], B[m], A[m], q); } }
    const e = S[S.length - 1], E = ring(e); for (let i = 1; i < n - 1; i++) this.tri(E[0], E[i], E[i + 1], e[4] || k); this.ref = null; return this;
  }
  slab(P, n, k, edge) {
    const A = P.map(p => p.map((v, i) => v + n[i])), B = P.map(p => p.map((v, i) => v - n[i])); this.ref = [0, 1, 2].map(i => P.reduce((a, p) => a + p[i], 0) / P.length);
    for (let i = 1; i < P.length - 1; i++) { this.tri(A[0], A[i], A[i + 1], k); this.tri(B[0], B[i + 1], B[i], k); }
    P.forEach((_, i) => { const m = (i + 1) % P.length; this.tri(A[i], B[i], B[m], edge || k); this.tri(A[i], B[m], A[m], edge || k); }); this.ref = null; return this;
  }
  both(P, n, k, e) { this.slab(P, n, k, e); return this.slab(P.map(p => [-p[0], p[1], p[2]]), [-n[0], n[1], n[2]], k, e); }
  box(x, y, z, a, b, c, k) { return this.slab([[x - a, y, z - c], [x + a, y, z - c], [x + a, y, z + c], [x - a, y, z + c]], [0, b, 0], k); }
  done(crease = 52) {
    const p = this.p, n = new Float32Array(p.length), uv = new Float32Array(p.length / 3 * 2), F = [], at = new Map(), cs = Math.cos(crease * Math.PI / 180);
    for (let i = 0; i < p.length; i += 9) {
      const f = () => { const a = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], b = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]]; return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }; let m = f(); const o = this.o[i / 9];
      if (o && m[0] * ((p[i] + p[i + 3] + p[i + 6]) / 3 - o[0]) + m[1] * ((p[i + 1] + p[i + 4] + p[i + 7]) / 3 - o[1]) + m[2] * ((p[i + 2] + p[i + 5] + p[i + 8]) / 3 - o[2]) < 0) { for (let k = 3; k < 6; k++) { const t = p[i + k]; p[i + k] = p[i + k + 3]; p[i + k + 3] = t; } m = f(); }
      F.push(m); for (let k = 0; k < 3; k++) { const key = p[i + k * 3].toFixed(2) + ',' + p[i + k * 3 + 1].toFixed(2) + ',' + p[i + k * 3 + 2].toFixed(2); (at.get(key) || at.set(key, []).get(key)).push(i / 9); }
    }
    for (let i = 0; i < p.length; i += 3) { // smooth across gentle bends, keep real edges crisp
      const m = F[i / 9 | 0], ml = Math.hypot(...m) || 1, q = [0, 0, 0]; for (const j of at.get(p[i].toFixed(2) + ',' + p[i + 1].toFixed(2) + ',' + p[i + 2].toFixed(2))) { const e = F[j], el = Math.hypot(...e) || 1; if ((e[0] * m[0] + e[1] * m[1] + e[2] * m[2]) / (ml * el) > cs) for (let k = 0; k < 3; k++) q[k] += e[k]; }
      const l = Math.hypot(...q) || 1; for (let k = 0; k < 3; k++) n[i + k] = q[k] / l; const a = m.map(Math.abs), t = i / 3 * 2; if (a[1] >= a[0] && a[1] >= a[2]) { uv[t] = p[i] * .24; uv[t + 1] = p[i + 2] * .24; } else if (a[0] >= a[2]) { uv[t] = p[i + 1] * .24; uv[t + 1] = p[i + 2] * .24; } else { uv[t] = p[i] * .24; uv[t + 1] = p[i + 1] * .24; }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.computeBoundingSphere(); return g;
  }
}
const paint = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .95, metalness: .42, normalMap: skinN, roughnessMap: skinR, metalnessMap: skinR, envMapIntensity: .6 }); paint.normalScale.set(.55, .55);
const matte = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .9, metalness: 0 });
/* ---------- aircraft: one unit is about one metre, nose toward -z ---------- */
// rectangular tube for intakes and square nozzles: [z, half width, half height, y, colour]
Build.prototype.duct = function (S, k, x = 0) {
  const ring = s => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(c => [x + c[0] * s[1], s[3] + c[1] * s[2], s[0]]), cap = (s, c) => { const R = ring(s); this.ref = null; this.tri(R[0], R[1], R[2], c); this.tri(R[0], R[2], R[3], c); };
  for (let j = 0; j < S.length - 1; j++) { const A = ring(S[j]), B = ring(S[j + 1]), q = S[j][4] || k; this.ref = [x, (S[j][3] + S[j + 1][3]) / 2, (S[j][0] + S[j + 1][0]) / 2]; for (let i = 0; i < 4; i++) { const m = (i + 1) % 4; this.tri(A[i], B[i], B[m], q); this.tri(A[i], B[m], A[m], q); } }
  cap([S[0][0] + .12, S[0][1] * .98, S[0][2] * .98, S[0][3]], '#15181b'); cap(S[S.length - 1], S[S.length - 1][4] || k); return this;
};
const NOZ = '#4a4644', TIP = '#2b3034', MSL = '#d9dcdc';
const nozzle = (b, x, y, z, r) => b.loft([[z - .5, r, r, y, NOZ], [z + .4, r * 1.04, r * 1.04, y, '#6a625c'], [z + 1.2, r * .82, r * .82, y, '#1c1a1a']], NOZ, 12, x);
function missile(b, x, y, z, l = 2.9, k = MSL, r = .09) { // the same on both sides
  for (const s of [-x, x]) { b.loft([[z, .02, .02, y, TIP], [z + .35, r, r, y], [z + l, r, r, y]], k, 6, s); b.slab([[s - r * 4, y, z + l - .1], [s, y, z + l - .7], [s + r * 4, y, z + l - .1]], [0, .015, 0], k); b.slab([[s, y - r * 4, z + l - .1], [s, y, z + l - .7], [s, y + r * 4, z + l - .1]], [.015, 0, 0], k); }
}
// paint scheme: 1 soft cloud pattern, 2 digital, 3 splinter. a and b are the extra tones, belly goes underneath
function skin(b, o) {
  const g = b.done(), n = g.attributes.normal.array, c = g.attributes.color.array, N = c.length / 3, B = col(o.body), a = col(o.a || o.body), d = col(o.b || o.a || o.body), u = o.belly && col(o.belly), ca = new Float32Array(N * 3), cb = new Float32Array(N * 3), cs = new Float32Array(N * 2);
  for (let i = 0; i < N; i += 3) {
    if (Math.abs(c[i * 3] - B.r) + Math.abs(c[i * 3 + 1] - B.g) + Math.abs(c[i * 3 + 2] - B.b) > .004) continue; const low = u && n[i * 3 + 1] + n[i * 3 + 4] + n[i * 3 + 7] < -1.05;
    for (let k = i; k < i + 3; k++) { if (low) { c[k * 3] = u.r; c[k * 3 + 1] = u.g; c[k * 3 + 2] = u.b; } else if (o.style) { ca.set([a.r, a.g, a.b], k * 3); cb.set([d.r, d.g, d.b], k * 3); cs[k * 2] = o.style; cs[k * 2 + 1] = o.size || .4; } }
  }
  g.setAttribute('ca', new T.BufferAttribute(ca, 3)); g.setAttribute('cb', new T.BufferAttribute(cb, 3)); g.setAttribute('cs', new T.BufferAttribute(cs, 2)); return g;
}
paint.onBeforeCompile = s => {
  s.vertexShader = 'attribute vec3 ca,cb;attribute vec2 cs;varying vec3 vA,vB,vO;varying vec2 vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=ca;vB=cb;vS=cs;vO=position;');
  s.fragmentShader = `varying vec3 vA,vB,vO;varying vec2 vS;
  float cH(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.85);}
  float cN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cH(i),cH(i+vec2(1.,0.)),f.x),mix(cH(i+vec2(0.,1.)),cH(i+1.),f.x),f.y);}
  float cT(float x){return abs(fract(x)-.5)*2.;}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  if(vS.x>.5){vec2 p=vec2(vO.x+vO.y*.6,vO.z+vO.y*.35);float n,m,w;
    if(vS.x>2.5){p*=vS.y;n=(cT(dot(p,vec2(.31,.22)))+cT(dot(p,vec2(-.19,.37))+.3)+cT(dot(p,vec2(.43,-.07))+.6))*.333;m=(cT(dot(p,vec2(.27,-.29))+.2)+cT(dot(p,vec2(.11,.41))+.7)+cT(dot(p,vec2(-.38,.1))))*.333;w=.012;}
    else{if(vS.x>1.5)p=floor(p*3.2)/3.2;p*=vS.y;n=cN(p+3.7)*.68+cN(p*2.3+9.1)*.32;m=cN(p+21.3)*.68+cN(p*2.1+33.)*.32;w=vS.x>1.5?.001:.035;}
    diffuseColor.rgb=mix(diffuseColor.rgb,vA,smoothstep(.52-w,.52+w,n));diffuseColor.rgb=mix(diffuseColor.rgb,vB,smoothstep(.62-w,.62+w,m));}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.13;'); // a little fill so the paint still reads from behind
};
/* ---------- moving parts: flaps, slats, ailerons, tail planes, rudders, air brakes ---------- */
// each jet keeps a list: which triangles, which hinge, and how the controls move it. Positive turns the back edge down, or a rudder to the right
const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), GAP = '#2b3135';
class Moving extends Build {
  constructor() { super(); this.L = []; }
  part(o, a, f, make) { const i = this.p.length / 3; make(this); const l = Math.hypot(...a); this.L.push({ i, n: this.p.length / 3 - i, o, a: a.map(v => v / l), f, q: 0 }); }
  wedge(h0, h1, e1, e0, n, k, front = .92, back = .28) { // thick at the hinge, thin at the back edge, with a dark face where it meets the wing
    const u = (p, m) => p.map((v, i) => v + n[i] * m), A = [u(h0, front), u(h1, front), u(e1, back), u(e0, back)], B = [u(h0, -front), u(h1, -front), u(e1, -back), u(e0, -back)]; this.ref = mix3(mix3(h0, h1, .5), mix3(e0, e1, .5), .5);
    this.tri(A[0], A[1], A[2], k); this.tri(A[0], A[2], A[3], k); this.tri(B[0], B[2], B[1], k); this.tri(B[0], B[3], B[2], k); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, c = i ? k : GAP; this.tri(A[i], B[i], B[j], c); this.tri(A[i], B[j], A[j], c); } this.ref = null;
  }
}
// a wing or fin [root front, tip front, tip back, (kink), root back] with pieces cut out of it: { a, b: where along it, f: how far back the hinge is, lead: cut from the front, d: what moves it }
function split(b, m, P, n, k, cuts, both = true) {
  for (const s of both ? [1, -1] : [1]) {
    const M = p => [p[0] * s, p[1], p[2]], N = [n[0] * s, n[1], n[2]], up = Math.abs(P[1][1] - P[0][1]) > Math.abs(P[1][0] - P[0][0]), L = t => mix3(P[0], P[1], t), E = t => { if (P.length < 5) return mix3(P[3], P[2], t); const x = L(t)[0], A = P[4], K = P[3], Z = P[2]; return x < K[0] ? mix3(A, K, (x - A[0]) / (K[0] - A[0])) : mix3(K, Z, (x - K[0]) / (Z[0] - K[0])); }, H = (t, f) => mix3(L(t), E(t), f);
    const st = [0, 1, ...cuts.flatMap(c => [c.a, c.b])]; if (P.length > 4) st.push((P[3][0] - P[0][0]) / (P[1][0] - P[0][0])); st.sort((a, c) => a - c);
    for (let i = 0; i < st.length - 1; i++) { const a = st[i], c = st[i + 1]; if (c - a < 1e-4) continue; const on = q => !q.top && q.a <= a + 1e-5 && q.b >= c - 1e-5, x = cuts.find(q => !q.lead && on(q)), y = cuts.find(q => q.lead && on(q)), f0 = y ? y.f : 0, f1 = x ? x.f : 1; b.slab([H(a, f0), H(c, f0), H(c, f1), H(a, f1)].map(M), N, k); }
    for (const c of cuts) { const g = .004, a = c.a + g, e = c.b - g, h0 = M(H(a, c.f)), h1 = M(H(e, c.f)), ax = h1.map((v, i) => (v - h0[i]) * (up ? 1 : s)), f = q => c.d(q, s); if (c.top) { const w = [M(H(a, c.f)), M(H(e, c.f)), M(H(e, c.to)), M(H(a, c.to))].map(p => p.map((v, i) => v + n[i] * (i ? 1.12 : 0))); m.part(w[0], ax, f, o => o.slab(w, [0, .018, 0], k)); } else if (c.lead) m.part(h0, ax, f, o => o.wedge(h0, h1, M(L(e)), M(L(a)), N, k, .96, .4)); else if (c.half) for (const u of [1, -1]) m.part(h0, ax, q => c.d(q, s, u), o => { const v = N.map(q => q * .48 * u), z = p => p.map((q, i) => q + v[i]); o.wedge(z(h0), z(h1), z(M(E(e))), z(M(E(a))), N, k, .44, .12); }); else m.part(h0, ax, f, o => o.wedge(h0, h1, M(E(e)), M(E(a)), N, k)); }
  }
}
const slabTail = (m, P, n, k, d, at = .62) => { for (const s of [1, -1]) { const Q = P.map(p => [p[0] * s, p[1], p[2]]), o = mix3(Q[0], Q[3] && Q.length === 4 ? Q[3] : Q[Q.length - 1], at); m.part(o, [1, 0, 0], q => d(q, s), b => b.slab(Q, n, k)); } };
const plate = (m, P, k, d, s = 1) => m.part(P[0], [1, 0, 0], q => d(q, s), b => b.slab(P, [0, .022, 0], k, GAP));
const plane3 = (b, o, x, m) => ({ geo: skin(b, o), surf: (geo => { for (const k of ['position', 'normal']) geo.attributes[k].setUsage(T.DynamicDrawUsage); return { geo, L: m.L, p: geo.attributes.position.array.slice(), n: geo.attributes.normal.array.slice() }; })(skin(m, o)), noz: x.noz, tip: x.tip, trim: new Build().both([[x.w[0][0], x.w[0][1] + .16, x.w[0][2] + .35], [x.w[1][0], x.w[1][1] + .13, x.w[1][2] + .2], [x.w[1][0], x.w[1][1] + .13, x.w[1][2] + .45], [x.w[0][0], x.w[0][1] + .16, x.w[0][2] + .8]], [0, .02, 0], '#fff').done() });

const hornet = (() => {
  const b = new Build(), m = new Moving(), o = { body: '#87939b', a: '#76828b', belly: '#aab4b9', style: 1, size: .22 }, B = o.body, L = '#98a3aa', w = [[1.3, .1, -1.5], [6.3, .02, 1.3], [6.3, .02, 3.1], [1.3, .1, 3.9]];
  b.loft([[-9.2, .04, .04, -.15, '#6d767c'], [-7.9, .42, .38, -.08, '#7b858c'], [-6.8, .62, .6, 0], [-5, .8, .85, .1], [-3, .92, .92, .15], [0, 1.2, .78, .12], [4, 1.35, .68, .08], [7, 1.25, .58, .05]], B, 14);
  b.loft([[-6.4, .08, .05, .55], [-5.3, .44, .5, .8], [-3.9, .5, .7, .92], [-2.2, .36, .44, .95], [-.8, .08, .1, .9]], '#3b4448', 12); b.loft([[-1.6, .2, .3, .85], [2, .34, .3, .72], [6, .1, .1, .6]], B, 8);
  b.both([[.6, .3, -5.6], [1.35, .26, -4.2], [2.15, .18, -1.9], [2.15, .14, .2], [.6, .2, .4]], [0, .06, 0], B); split(b, m, w, [0, .1, 0], B, [{ a: .15, b: .55, f: .74, d: c => c.flap }, { a: .565, b: .93, f: .74, d: (c, s) => c.flap * .45 - s * c.ail - c.brk * (1 - c.gb) * .2 }, { a: .14, b: .96, f: .075, lead: 1, d: c => -c.slat }]);
  for (const x of [-1.35, 1.35]) { b.duct([[-1.6, .52, .48, -.45], [2, .6, .55, -.35], [5.5, .55, .5, -.1]], L, x); nozzle(b, x * .47, .05, 7.4, .6); }
  split(b, m, [[1.25, .55, 2.9], [2.3, 3.5, 5.2], [2.42, 3.5, 6.6], [1.35, .55, 6.1]], [.07, .02, 0], B, [{ a: .1, b: .74, f: .72, d: (c, s) => c.rud - s * c.brk * .42 }]); for (const s of [1, -1]) plate(m, [[.95 * s, .35, -1.6], [1.75 * s, .29, -1.6], [1.75 * s, .27, -.5], [.95 * s, .33, -.5]], B, c => -c.brk * .95, s); b.both([[2.12, 3, 4.82], [2.3, 3.5, 5.2], [2.42, 3.5, 6.6], [2.24, 3, 6.5]], [.085, .02, 0], '#23405e'); slabTail(m, [[1.25, 0, 5.9], [3.75, -.08, 7.6], [3.75, -.08, 8.8], [1.25, 0, 8.3]], [0, .07, 0], B, (c, s) => -c.ele - s * c.ail * .3);
  missile(b, 6.4, .02, .2); missile(b, 4.6, -.45, .2, 3.3); missile(b, 3.2, -.5, -.3, 3.3); return plane3(b, o, { noz: [[-.63, .05, 8.4], [.63, .05, 8.4]], tip: 6.3, w }, m);
})();
const warthog = (() => {
  const b = new Build(), m = new Moving(), o = { body: '#8b9599', a: '#707b81', belly: '#a0a9ac', style: 1, size: .3 }, B = o.body, w = [[4.2, -.42, -.9], [8.7, .2, -.1], [8.7, .2, 1.3], [4.2, -.42, 2]];
  b.loft([[-8.7, .1, .1, -.5, '#1d2022'], [-7.6, .13, .13, -.45, '#1d2022']], '#1d2022', 8); b.loft([[-8, .2, .22, -.28, '#4c555a'], [-7.4, .5, .55, -.15], [-6, .72, .82, 0], [-4, .8, .95, .05], [0, .8, .9, .02], [4, .66, .7, .2], [8, .22, .3, .55]], B, 14);
  b.loft([[-6.4, .1, .05, .65], [-5.5, .46, .55, .85], [-4.3, .5, .72, .95], [-3.1, .34, .4, .95], [-2.2, .08, .1, .85]], '#46525a', 12);
  split(b, m, [[.6, -.42, -.9], [4.2, -.42, -.9], [4.2, -.42, 2], [.6, -.42, 2]], [0, .19, 0], B, [{ a: .09, b: .49, f: .72, d: c => c.flap * .8 }, { a: .71, b: .985, f: .72, d: c => c.flap * .8 }]); split(b, m, w, [0, .13, 0], B, [{ a: .03, b: .32, f: .7, d: c => c.flap * .8 }, { a: .34, b: .95, f: .66, half: 1, d: (c, s, u) => -s * c.ail - u * c.brk * .85 }]); b.both([[8.6, .2, -.1], [8.95, -.25, .3], [8.95, -.25, 1.2], [8.6, .2, 1.3]], [.05, .05, 0], B);
  for (const x of [-1.42, 1.42]) { b.loft([[.7, .78, .78, 1.3, '#23282b'], [.85, .86, .86, 1.3], [2, .9, .9, 1.3], [3.6, .74, .74, 1.36], [4.5, .55, .55, 1.4, '#2a2726']], B, 14, x); b.loft([[.55, .03, .03, 1.3, '#2b3134'], [1, .62, .62, 1.3, '#2b3134']], '#2b3134', 10, x); b.slab([[x * .4, .6, 1.4], [x * .7, 1.1, 1.4], [x * .7, 1.1, 3.4], [x * .4, .6, 3.4]], [.12, 0, 0], B); }
  split(b, m, [[0, .55, 5.9], [2.85, .55, 6], [2.85, .55, 7.8], [0, .55, 7.8]], [0, .1, 0], B, [{ a: .13, b: .95, f: .6, d: c => -c.ele * 1.25 }]); split(b, m, [[2.9, -.35, 5.9], [2.9, 2.4, 6.6], [2.9, 2.5, 7.8], [2.9, -.35, 7.9]], [.08, 0, 0], B, [{ a: .36, b: .85, f: .64, d: c => c.rud }]); b.both([[2.9, 2.1, 6.5], [2.9, 2.4, 6.6], [2.9, 2.5, 7.8], [2.9, 2.1, 7.8]], [.095, 0, 0], '#8f2f2a');
  b.loft([[-1.6, .1, .1, -.85], [-1, .36, .36, -.85], [1.6, .36, .36, -.85], [2.3, .1, .1, -.8]], B, 8, 2.75).loft([[-1.6, .1, .1, -.85], [-1, .36, .36, -.85], [1.6, .36, .36, -.85], [2.3, .1, .1, -.8]], B, 8, -2.75);
  missile(b, 3.7, -1, -1.3, 2.6, '#6d7363', .17); missile(b, 4.7, -.95, -1.2, 2.6, '#e3e2d8', .16); missile(b, 5.8, -.7, -1, 2.4, '#6d7363', .17); missile(b, 7.2, -.3, -1.1); return plane3(b, o, { noz: [[-1.42, 1.4, 4.3], [1.42, 1.4, 4.3]], tip: 8.7, w }, m);
})();
const falcon = (() => {
  const b = new Build(), m = new Moving(), o = { body: '#828c93', a: '#59636b', belly: '#9aa3a8', style: 1, size: .17 }, B = o.body, w = [[.9, .05, -1.5], [4.65, .02, 1.8], [4.65, .02, 2.8], [.9, .05, 3.2]];
  b.loft([[-8.4, .02, .02, .02, TIP], [-7.6, .04, .04, .02, '#7a8389'], [-6.4, .36, .34, .03, '#7a8389'], [-5.6, .5, .48, .06], [-4, .64, .7, .1], [-1, .9, .85, .08], [3, .95, .86, .02], [6, .74, .72, 0]], B, 14);
  b.loft([[-5.5, .08, .05, .45], [-4.6, .42, .5, .68], [-3.4, .47, .72, .8], [-1.9, .34, .46, .82], [-.8, .08, .1, .8]], '#5c4d2c', 12); b.loft([[-1.8, .2, .4, .7], [1, .3, .32, .7], [3.5, .16, .2, .8]], B, 8);
  b.loft([[-3.3, .66, .4, -.88, '#191c1f'], [-3.15, .74, .48, -.88], [0, .78, .55, -.72], [3.2, .5, .4, -.4]], B, 12); b.both([[.5, .12, -4.4], [.95, .1, -1.6], [.95, .08, .3], [.5, .1, .3]], [0, .05, 0], B); split(b, m, w, [0, .08, 0], B, [{ a: .1, b: .74, f: .76, d: (c, s) => c.flap * .62 - s * c.ail }, { a: .1, b: .96, f: .11, lead: 1, d: c => -c.slat }]);
  b.slab([[0, .75, 1.6], [0, 1.25, 3], [0, 1.25, 5.81], [0, .75, 5.7]], [.09, 0, 0], B); split(b, m, [[0, 1.25, 3], [0, 3.9, 5], [0, 3.9, 6.4], [0, 1.25, 5.81]], [.09, 0, 0], B, [{ a: .03, b: .78, f: .7, d: c => c.rud }], false); for (const s of [1, -1]) for (const u of [1, -1]) plate(m, [[.68 * s, .1 * u, 5.6], [1.16 * s, .1 * u, 5.6], [1.12 * s, .1 * u, 6.95], [.68 * s, .1 * u, 6.95]], B, c => -u * c.brk * .8, s); b.slab([[0, 3.35, 4.58], [0, 3.9, 5], [0, 3.9, 6.4], [0, 3.35, 6.3]], [.105, 0, 0], '#8c2f2c'); slabTail(m, [[1.18, -.05, 4.74], [2.95, -.22, 6], [2.95, -.22, 6.9], [1.18, -.05, 6.82]], [0, .06, 0], B, (c, s) => -c.ele - s * c.ail * .35); b.both([[.5, -.6, 3.4], [.95, -1.5, 4.1], [.95, -1.5, 5.1], [.5, -.6, 5.3]], [.05, .02, 0], B);
  nozzle(b, 0, 0, 6.3, .7); missile(b, 4.72, .02, .7); missile(b, 3.7, -.35, .3, 3.2); for (const x of [-2.1, 2.1]) b.loft([[-1.9, .03, .03, -.62], [-1, .3, .3, -.62], [2.2, .3, .3, -.62], [3.3, .05, .05, -.62]], '#8e979c', 8, x); return plane3(b, o, { noz: [[0, 0, 7.2]], tip: 4.7, w }, m);
})();
const tomcat = (() => {
  const b = new Build(), m = new Moving(), o = { body: '#99a2a6', a: '#8c969b', belly: '#dfe2e0', style: 1, size: .15 }, B = o.body, K = '#20242a', w = [[2.7, .26, -.9], [7.7, .14, 3.5], [7.3, .14, 5], [2.7, .26, 2.9]];
  b.loft([[-10.2, .02, .02, -.1, TIP], [-9.6, .05, .05, -.1, K], [-8, .5, .48, 0, K], [-6.6, .7, .7, .08], [-4.5, .8, .95, .15], [-2, .85, .95, .18], [1, .95, .7, .15], [5, .9, .45, .1], [8.2, .45, .16, .1]], B, 14);
  b.loft([[-7, .08, .05, .7], [-6, .45, .5, .9], [-4.6, .5, .66, 1], [-3, .46, .6, 1.02], [-1.6, .3, .36, 1], [-.5, .08, .1, .9]], '#46545c', 12);
  b.duct([[-1.5, 2.1, .2, .12], [6.6, 2, .16, .1]], B); for (const x of [-1.75, 1.75]) { b.duct([[-2.7, .56, .66, -.22], [0, .66, .7, -.28], [4, .7, .66, -.1], [6, .62, .6, 0]], B, x); nozzle(b, x, 0, 6.6, .68); }
  b.both([[1, .3, -3.7], [2.9, .26, -.6], [2.9, .26, 2.9], [1, .3, 3]], [0, .1, 0], B); split(b, m, w, [0, .1, 0], B, [{ a: .04, b: .93, f: .77, d: c => c.flap }, { a: .04, b: .97, f: .085, lead: 1, d: c => -c.slat }, { a: .1, b: .36, f: .54, to: .74, top: 1, d: (c, s) => -Math.max(0, s * c.ail) * 1.5 - c.gb * .9 }, { a: .38, b: .64, f: .54, to: .74, top: 1, d: (c, s) => -Math.max(0, s * c.ail) * 1.5 - c.gb * .9 }]); plate(m, [[-.44, .56, 5.5], [.44, .56, 5.5], [.36, .36, 7.3], [-.36, .36, 7.3]], B, c => -c.brk * .9); split(b, m, [[1.75, .5, 3.4], [2, 3.3, 5.9], [2.02, 3.3, 7.4], [1.8, .5, 7]], [.07, 0, 0], K, [{ a: .1, b: .7, f: .72, d: c => c.rud }]); b.both([[1.92, 2.5, 5.2], [1.95, 2.8, 5.45], [1.98, 2.8, 7.32], [1.95, 2.5, 7.28]], [.085, 0, 0], '#d9b23c'); slabTail(m, [[2.3, 0, 4.7], [5.1, -.08, 7.2], [5.1, -.08, 8.3], [2.3, 0, 7.4]], [0, .07, 0], B, (c, s) => -c.ele - s * c.ail * .55);
  missile(b, 3, -.55, -1.2, 3); missile(b, .5, -.9, -2.6, 4, '#e3e5e3', .18); return plane3(b, o, { noz: [[-1.75, 0, 7.5], [1.75, 0, 7.5]], tip: 7.6, w }, m);
})();
const raptor = (() => {
  const b = new Build(), m = new Moving(), o = { body: '#7e888e', a: '#616b72', b: '#8f999e', belly: '#9ba4a8', style: 1, size: .24 }, B = o.body, w = [[1.7, .12, -2.1], [6.75, .02, 2.8], [6.75, .02, 3.8], [5.2, .05, 4.6], [1.7, .12, 4]];
  b.loft([[-9.5, .04, .03, 0, '#8d979c'], [-7.8, .58, .42, .05, '#8d979c'], [-6, .9, .68, .1], [-3.4, 1.25, .9, .12], [0, 1.75, .8, .1], [4, 1.8, .62, .1], [6.6, 1.5, .42, .1]], B, 10);
  b.loft([[-6.9, .08, .05, .55], [-5.8, .45, .5, .75], [-4.4, .5, .68, .88], [-2.8, .36, .42, .92], [-1.6, .08, .1, .88]], '#6e5626', 12); b.both([[.2, .06, -9], [.85, .06, -7], [1.9, .08, -3.2], [.2, .08, -3]], [0, .05, 0], B);
  for (const x of [-1.6, 1.6]) { b.duct([[-3.5, .5, .5, -.12], [0, .6, .52, -.15], [4, .4, .4, -.05]], B, x); b.duct([[5.6, .62, .46, .08], [7.2, .62, .4, .08, '#5a5856'], [8.5, .6, .16, .08, '#2a2827']], B, x * .47); }
  split(b, m, w, [0, .1, 0], B, [{ a: .13, b: .66, f: .78, d: (c, s) => c.flap * .8 - s * c.ail * .4 + c.brk * .3 }, { a: .71, b: .96, f: .72, d: (c, s) => c.flap * .3 - s * c.ail - c.brk * .5 }, { a: .13, b: .96, f: .075, lead: 1, d: c => -c.slat }]); split(b, m, [[1.85, .45, 2.3], [3.35, 3.15, 4.4], [3.45, 3.15, 5.8], [2, .45, 6.2]], [.08, .03, 0], B, [{ a: .1, b: .82, f: .72, d: (c, s) => c.rud + s * c.brk * .42 }]); slabTail(m, [[1.55, .06, 4.9], [4.35, .02, 6.9], [4.35, .02, 7.8], [3, .04, 8.9], [1.55, .06, 8.1]], [0, .07, 0], B, (c, s) => -c.ele - s * c.ail * .3); return plane3(b, o, { noz: [[-.75, .08, 8.2], [.75, .08, 8.2]], tip: 6.7, w }, m);
})();
const mig21 = (() => {
  const b = new Build(), o = { body: '#bfa47a', a: '#7e6a47', b: '#6c7850', belly: '#a6bac6', style: 1, size: .5 }, B = o.body;
  b.loft([[-8.8, .02, .02, -.3], [-6.4, .05, .05, -.35]], '#8f9698', 6); b.loft([[-7.5, .02, .02, 0, '#4b6a52'], [-6.4, .3, .3, 0, '#1b1e20'], [-6, .4, .4, 0, '#1b1e20']], '#1b1e20', 12); b.loft([[-6.7, .46, .46, 0, '#b9bfc2'], [-6.45, .5, .5, 0], [-4.5, .62, .64, 0], [0, .7, .74, .02], [4, .68, .72, .02], [6.3, .52, .54, 0]], B, 14); nozzle(b, 0, 0, 6.4, .46);
  b.loft([[-5, .08, .05, .5], [-4.2, .36, .42, .62], [-3, .38, .46, .7], [-2, .26, .32, .75]], '#5b7078', 10); b.loft([[-2.6, .28, .34, .7], [1, .26, .3, .72], [5, .1, .1, .6]], B, 8);
  b.both([[.62, -.12, -1.9], [3.55, -.2, 2.6], [3.55, -.2, 3], [.62, -.12, 3.2]], [0, .06, 0], B); b.slab([[0, .55, 1.5], [0, 1.1, 2.7], [0, 3.1, 5], [0, 3.1, 6.6], [0, .55, 6.1]], [.07, 0, 0], B); b.both([[.5, 0, 4.4], [1.95, -.04, 6.2], [1.95, -.04, 6.9], [.5, 0, 6.3]], [0, .05, 0], B); b.slab([[0, -.6, 3.2], [0, -1.15, 3.9], [0, -1.15, 5.4], [0, -.6, 5.7]], [.05, 0, 0], B); missile(b, 2.1, -.55, -.4, 2.8); return skin(b, o);
})();
const mig29 = (() => {
  const b = new Build(), o = { body: '#97a29c', a: '#5d7065', b: '#7b8a86', belly: '#b9c4c9', style: 2, size: .34 }, B = o.body;
  b.loft([[-9.4, .02, .02, -.05, TIP], [-8.6, .05, .05, -.05, '#d5d9d9'], [-7.2, .46, .44, 0, '#d5d9d9'], [-6, .62, .62, .08], [-4, .76, .85, .18], [-1, .9, .75, .25], [3, .9, .5, .2], [7.6, .3, .16, .15]], B, 14); b.loft([[-6.4, .08, .05, .55], [-5.4, .42, .46, .8], [-4, .46, .6, .95], [-2.4, .32, .4, 1], [-.6, .12, .2, .85]], '#4a5a60', 12);
  b.both([[.5, .3, -5.4], [1.5, .26, -3], [2.2, .22, -1.2], [2.2, .18, 4.6], [.5, .25, 5]], [0, .14, 0], B); for (const x of [-1.35, 1.35]) { b.duct([[-2.4, .5, .55, -.62], [1, .6, .62, -.5], [5, .58, .55, -.1]], B, x); nozzle(b, x, 0, 5.9, .6); }
  b.both([[2, .2, -1], [5.75, .05, 1.9], [5.75, .05, 2.9], [2, .2, 3.5]], [0, .09, 0], B); b.both([[1.75, .4, 2.4], [2.15, 3.1, 5], [2.18, 3.1, 6.3], [1.8, .4, 5.9]], [.07, 0, 0], B); b.both([[2, .05, 5], [4.1, 0, 7.1], [4.1, 0, 7.8], [2, .05, 7.5]], [0, .06, 0], B); missile(b, 3.4, -.35, -.2, 3.2); missile(b, 4.7, -.25, .4); return skin(b, o);
})();
const su35 = (() => {
  const b = new Build(), o = { body: '#7f9db4', a: '#4d6f8c', b: '#b4c3cb', belly: '#a5bfd0', style: 3, size: .55 }, B = o.body;
  b.loft([[-11.6, .02, .02, -.45, TIP], [-10.8, .06, .06, -.42, '#e1e4e3'], [-9, .55, .52, -.22, '#e1e4e3'], [-7.6, .74, .72, -.02], [-5.4, .9, 1, .2], [-2.4, 1, .95, .32], [2, 1.1, .6, .25], [7, .6, .36, .2], [10, .2, .2, .2, '#dfe2e0']], B, 14); b.loft([[-8, .08, .05, .5], [-6.8, .46, .5, .8], [-5.2, .52, .7, 1], [-3.4, .36, .44, 1.1], [-1.4, .14, .2, 1]], '#5e5030', 12);
  b.both([[.6, .34, -6.2], [1.6, .3, -4], [2.7, .26, -1.6], [2.7, .2, 6], [.6, .28, 6.4]], [0, .16, 0], B); for (const x of [-1.75, 1.75]) { b.duct([[-2.6, .58, .7, -.75], [1, .7, .76, -.6], [6, .7, .66, -.1]], B, x); nozzle(b, x, 0, 7.2, .72); }
  b.both([[2.5, .24, -1.5], [7.5, .06, 2.7], [7.5, .06, 4.1], [2.5, .24, 4.7]], [0, .1, 0], B); b.both([[2.5, .4, 3.2], [2.62, 4.1, 6.3], [2.62, 4.1, 7.8], [2.5, .4, 7.3]], [.08, 0, 0], B); b.both([[2.6, .05, 6.2], [5.2, 0, 8.6], [5.2, 0, 9.6], [2.6, .05, 9]], [0, .07, 0], B); missile(b, 7.55, .05, .9); missile(b, 6, -.3, .6); missile(b, 4.4, -.4, -.5, 3.8); return skin(b, o);
})();
const su57 = (() => {
  const b = new Build(), o = { body: '#8d989e', a: '#4d585f', b: '#6d7980', belly: '#aeb8bd', style: 2, size: .26 }, B = o.body;
  b.loft([[-10.2, .04, .03, -.05, '#a9b2b6'], [-8.6, .52, .4, 0, '#a9b2b6'], [-6.8, .85, .68, .08], [-4, 1.05, .85, .16], [0, 1.3, .7, .2], [5, 1, .4, .18], [9.4, .22, .2, .15]], B, 12); b.loft([[-7.6, .08, .05, .5], [-6.4, .45, .48, .75], [-4.9, .5, .64, .88], [-3.2, .34, .4, .92], [-1.6, .1, .12, .88]], '#665226', 12);
  b.both([[.4, .1, -8.6], [1.5, .1, -5.2], [3, .14, -2.4], [3, .14, 5.4], [.4, .2, 6]], [0, .14, 0], B); for (const x of [-1.7, 1.7]) { b.duct([[-3, .62, .55, -.42], [1, .7, .58, -.35], [6, .62, .5, 0]], B, x); nozzle(b, x, .05, 7, .66); }
  b.both([[2.8, .14, -2.6], [7.05, .02, 2.8], [7.05, .02, 4], [2.8, .14, 5]], [0, .1, 0], B); b.both([[2.7, .4, 4], [3.6, 2.2, 5.9], [3.68, 2.2, 7], [2.8, .4, 7]], [.07, .02, 0], B); b.both([[2.8, .08, 5.2], [5.3, .04, 7.6], [5.3, .04, 8.6], [2.8, .08, 8.4]], [0, .07, 0], B); return skin(b, o);
})();
const bearGeo = (() => { // Tu-95: swept wings and four big propellers
  const b = new Build(), o = { body: '#b4babe', a: '#a5acb1', belly: '#c6cbcd', style: 1, size: .12 }, B = o.body, D = '#4c565c', w = x => -4.6 + (x - 1.4) * .62;
  b.loft([[-24.5, .1, .1, -.1, '#7d868b'], [-23.4, 1, 1, -.1, '#51656f'], [-21.5, 1.4, 1.45, 0], [-14, 1.5, 1.55, .05], [10, 1.45, 1.5, .1], [18, 1, 1.1, .5], [23, .5, .6, .8, '#51656f'], [24, .2, .2, .8]], B, 14); b.loft([[-22.2, .3, .1, 1.1], [-20.8, .8, .45, 1.25], [-19.2, .5, .3, 1.4]], '#33434b', 8);
  b.both([[1.2, .5, -5.4], [13, .3, 2.4], [13, .3, 6.6], [6, .4, 3.6], [1.2, .5, 2.4]], [0, .3, 0], B); b.both([[13, .3, 2.4], [25, 0, 10.4], [25, 0, 12.2], [13, .3, 6.6]], [0, .2, 0], B);
  for (const x of [-13.4, -6.2, 6.2, 13.4]) { const z = w(Math.abs(x)); b.loft([[z - 5.6, .1, .1, -.1, '#8d9499'], [z - 4.8, .5, .5, -.1], [z - 3, .8, .85, -.2], [z + 2, .85, .95, -.25], [z + 6.5, .3, .35, .1]], B, 10, x); for (let q = 0; q < 2; q++) for (let i = 0; i < 4; i++) { const a = i * 1.5708 + q * .785, c = Math.cos(a), s = Math.sin(a), zz = z - 4.9 + q * .8; b.slab([[x + c * .4 - s * .16, -.1 + s * .4 + c * .16, zz], [x + c * 2.9 - s * .22, -.1 + s * 2.9 + c * .22, zz], [x + c * 2.9 + s * .22, -.1 + s * 2.9 - c * .22, zz], [x + c * .4 + s * .16, -.1 + s * .4 - c * .16, zz]], [0, 0, .06], D); } }
  b.slab([[0, 1.4, 12], [0, 8.4, 19], [0, 8.4, 22], [0, 1.2, 21]], [.2, 0, 0], B); b.slab([[0, 7, 17.6], [0, 8.4, 19], [0, 8.4, 22], [0, 7, 21.8]], [.23, 0, 0], '#9c2f2b'); b.both([[.6, 1.2, 15], [7.4, 1.5, 19.6], [7.4, 1.5, 21.4], [.6, 1.2, 20]], [0, .14, 0], B); return skin(b, o);
})();
const bossGeo = (() => { // Tu-160: white swing-wing bomber
  const b = new Build(), o = { body: '#e4e8ea', a: '#d6dbde', belly: '#c3cacf', style: 1, size: .1 }, B = o.body, G2 = '#aab2b7';
  b.loft([[-29, .05, .05, -1, '#3a4247'], [-27.6, .35, .35, -.9, '#c2c9cd'], [-24, 1.15, 1.15, -.5], [-19, 1.6, 1.65, 0], [-10, 2.1, 1.8, .2], [2, 2.6, 1.6, .2], [13, 1.7, 1.4, .5], [25, .3, .4, 1.1]], B, 16); b.loft([[-23.6, .3, .1, .7], [-22, .95, .5, .95], [-20, .9, .45, 1.3], [-18.5, .3, .15, 1.6]], '#28343b', 10);
  b.both([[1.2, .3, -19], [4.4, .25, -9], [8.8, .2, -1.4], [8.8, .2, 9], [1.2, .3, 11]], [0, .4, 0], B); b.both([[8, .25, -2.2], [25, 0, 8.4], [25, 0, 10.9], [8, .25, 6.6]], [0, .26, 0], B);
  for (const x of [-5.3, 5.3]) { b.duct([[-2, 2.2, 1, -1.6], [6, 2.3, 1.15, -1.6], [13, 2.2, 1, -1.4]], G2, x); for (const q of [-1.25, 1.25]) nozzle(b, x + q, -1.4, 13.6, 1.02); }
  b.slab([[0, 1.4, 12], [0, 4.4, 16.8], [0, 10, 22], [0, 10, 25.6], [0, 1.4, 25]], [.3, 0, 0], B); b.both([[.2, 4.6, 17], [7, 4.8, 22.6], [7, 4.8, 24.8], [.2, 4.6, 24]], [0, .18, 0], B); b.loft([[14, .1, .1, -1.6, '#ff3a1c'], [15, .5, .5, -1.8, '#3a1c22'], [16.6, .5, .5, -1.8, '#ff4fa3'], [17, .3, .3, -1.8, '#ff4fa3']], '#3a1c22', 10); return skin(b, o);
})();
const linerGeos = [['#1d5796', '#e9a23b'], ['#a8242d', '#39434b'], ['#0e7c76', '#f1c24d']].map(([A, C]) => { // twin-engine airliner in made-up airline colours
  const b = new Build(), B = '#f4f5f3', D = '#27323a', w = [[1.6, -.9, -5.2], [5.6, -.75, -1.8], [17.2, .5, 5], [17.2, .5, 6.4], [6, -.75, 2.6], [1.6, -.9, 2.9]];
  b.loft([[-19.2, .2, .25, -.6], [-18.3, .95, .95, -.4], [-16.6, 1.6, 1.65, -.1], [-14, 1.95, 2.02, .05], [8.5, 1.95, 2.02, .05, B], [14, 1.25, 1.4, .65, A], [19, .28, .35, 1.35, '#6b747a']], B, 18); for (const s of [-1, 1]) { b.slab([[s * .15, 1, -17.5], [s * 1.05, .75, -17.1], [s * 1.25, 1.1, -16.2], [s * .15, 1.55, -16.5]], [0, .06, .04], D); for (let z = -13.2; z < 9; z += .82) b.slab([[s * 1.93, .35, z], [s * 1.93, .35, z + .4], [s * 1.86, .85, z + .4], [s * 1.86, .85, z]], [s * .05, 0, 0], D); b.slab([[s * 1.95, -.35, -15], [s * 1.95, -.35, 9], [s * 1.98, -.05, 9], [s * 1.98, -.05, -15]], [s * .03, 0, 0], C); for (const z of [-14.4, 9.4]) b.slab([[s * 1.95, -.6, z], [s * 1.95, -.6, z + .8], [s * 1.8, 1.1, z + .8], [s * 1.8, 1.1, z]], [s * .04, 0, 0], '#c9ced0'); }
  b.both(w, [0, .22, 0], '#cfd4d6'); b.both([[17.1, .5, 5], [17.8, 2.4, 6.4], [17.8, 2.4, 7.2], [17.1, .5, 6.4]], [.07, 0, 0], A); b.duct([[-6, 1.5, .5, -1.4], [4, 1.5, .5, -1.4]], '#dfe3e4');
  for (const x of [-5.9, 5.9]) { b.loft([[-5.9, .95, .95, -2.1, '#dfe3e4'], [-5.4, 1.1, 1.1, -2.1, A], [-3, 1.12, 1.12, -2.1, A], [-.9, .75, .75, -2, '#6b747a'], [.2, .35, .35, -2, '#3c4246']], A, 14, x); b.loft([[-6, .05, .05, -2.1, '#8a9397'], [-5.3, .92, .92, -2.1, D]], D, 12, x); b.slab([[x, -1.2, -4.4], [x, -.8, -1.6], [x, -.8, 1], [x, -1.6, -.8]], [.12, 0, 0], '#cfd4d6'); }
  b.slab([[0, 1.9, 9.6], [0, 7.6, 15.6], [0, 7.6, 18.2], [0, 1.4, 17.4]], [.18, 0, 0], A); b.slab([[0, 4.2, 12.02], [0, 5.2, 13.07], [0, 5.2, 17.85], [0, 4.2, 17.72]], [.2, 0, 0], C); b.both([[.5, 1.2, 14.2], [6.4, 1.6, 17.6], [6.4, 1.6, 18.8], [.5, 1.2, 17.6]], [0, .12, 0], '#cfd4d6'); return b.done();
});
const FOES = { 'MiG-21': { geo: mig21, sc: 2.2, z: 7.4 }, 'MiG-29': { geo: mig29, sc: 1.95, z: 7 }, 'Su-35': { geo: su35, sc: 1.7, z: 8.4 }, 'Su-57': { geo: su57, sc: 1.75, z: 8 } };
const JETS = [
  { name: 'F/A-18E Super Hornet', text: 'Balanced, four flares', need: 0, hull: 100, flares: 4, turn: 1, speed: 1, rate: 13, ...hornet },
  { name: 'A-10C Thunderbolt II', text: 'Tough hull, six flares, heavy in turns', need: 10000, hull: 150, flares: 6, turn: .84, speed: .95, rate: 15, ...warthog },
  { name: 'F-16C Fighting Falcon', text: 'Fast and nimble, thin hull', need: 30000, hull: 80, flares: 4, turn: 1.22, speed: 1.12, rate: 19, ...falcon },
  { name: 'F-14D Tomcat', text: 'Fast, strong hull, five flares', need: 45000, hull: 115, flares: 5, turn: 1.04, speed: 1.12, rate: 15, ...tomcat },
  { name: 'F-22A Raptor', text: 'The best all-rounder', need: 60000, hull: 110, flares: 5, turn: 1.25, speed: 1.15, rate: 18, ...raptor },
];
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
  const b = new Build(), B = '#949da2', D = '#4a5359', A = '#7f898f'; b.loft([[-13, .2, .2, .2, D], [-11, 1.7, 1.5, .4], [-7, 2.7, 2.6, .6], [5, 2.7, 2.6, .6], [12, 1.1, 1.2, 1.6], [15, .3, .4, 2.2]], B, 12); b.loft([[-11.8, .4, .2, 1.3], [-10.2, 1.1, .6, 1.8], [-8.4, .8, .4, 2.5]], '#2a4a55', 8);
  b.both([[2.2, 2.4, -3], [19, 2, 1.4], [19, 2, 4], [2.2, 2.4, 4]], [0, .3, 0], B, D); b.both([[16, 2.05, .6], [19.3, 1.98, 1.4], [19.3, 1.98, 4], [16, 2.05, 4]], [0, .36, 0], A); b.both([[.5, 7.4, 11], [6.5, 7.6, 13.5], [6.5, 7.6, 15.5], [.5, 7.4, 15]], [0, .2, 0], B); b.slab([[0, 2.6, 8], [0, 7.6, 12], [0, 7.6, 15.4], [0, 2.4, 14.5]], [.3, 0, 0], A);
  for (const x of [-12, -6.5, 6.5, 12]) b.loft([[-3, .8, .8, 1.1, D], [-2.6, 1, 1, 1.1], [2.4, .7, .7, 1.1]], D, 8, x); return b.done();
})();
const rocketGeo = (() => { const b = new Build(); b.loft([[-3.4, .03, .03, 0, '#ff3a1c'], [-2.4, .32, .32, 0, '#fff3e4'], [2.4, .32, .32, 0, '#fff3e4']], '#fff3e4', 8); for (const n of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.slab([[n[0] * .3, n[1] * .3, 1], [n[0] * 1.2, n[1] * 1.2, 2.2], [n[0] * 1.2, n[1] * 1.2, 2.8], [n[0] * .3, n[1] * .3, 2.6]], [n[1] * .06, n[0] * .06, 0], '#ff3a1c'); return b.done(); })();
const treeGeo = (() => { // three ragged tiers and a trunk
  const b = new Build(); b.ref = 'axis'; const N = 7, tier = (y, r, h, k, tw) => { for (let i = 0; i < N; i++) { const f = j => { const a = (j % N) / N * 6.2832 + tw, q = r * (.82 + .36 * h2(j % N, y * 10 | 0)); return [Math.cos(a) * q, y - .35 * h2(j % N, 3), Math.sin(a) * q]; }; b.tri(f(i), f(i + 1), [0, y + h, 0], k); } };
  for (let i = 0; i < 4; i++) { const a = i * 1.5708, c = a + 1.5708; b.tri([Math.cos(a) * .32, -.6, Math.sin(a) * .32], [Math.cos(c) * .32, -.6, Math.sin(c) * .32], [0, 2.6, 0], '#5a4334'); }
  tier(1, 2.35, 3.6, '#29452f', 0); tier(2.9, 1.85, 3.3, '#31513a', .5); tier(4.7, 1.25, 3.4, '#3d6146', .2); return b.done(20);
})();
const rockGeo = (() => { // unit pillar, y 0..1
  const b = new Build(); b.ref = 'axis'; const n = 9, L = 7, pt = (i, j) => { const a = i / n * 6.2832, r = (1.25 - .45 * j / L) * (.8 + .4 * h2(i % n, j)); return [Math.cos(a) * r, j / L, Math.sin(a) * r]; };
  const K = ['#7a4f4a', '#94614f', '#85544c', '#a8735a', '#8a5a50', '#b07f63', '#c9997a'];
  for (let j = 0; j < L; j++) for (let i = 0; i < n; i++) { b.tri(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), K[j]); b.tri(pt(i, j), pt(i + 1, j + 1), pt(i, j + 1), K[j]); }
  for (let i = 0; i < n; i++) b.tri(pt(i, L), pt(i + 1, L), [0, 1.02, 0], '#d9b08c'); return b.done(75);
})();
function bridgeGeo(half) {
  const b = new Build(), S = '#cdb09a', D = '#8d6a62'; b.box(0, 64, 0, half, 1.6, 5, S).box(0, 66.6, -4.6, half, 1, .4, D).box(0, 66.6, 4.6, half, 1, .4, D);
  for (let x = 52; x < half; x += 104) for (const k of [-1, 1]) b.box(k * x, 28, 0, 4, 35, 4, S);
  for (let x = -52 - 104 * Math.ceil((half - 52) / 104); x < half; x += 104) for (let i = 0; i < 10; i++) { const p = t => { const a = Math.PI * t / 10; return [x + 52 - Math.cos(a) * 48, 40 + Math.sin(a) * 21]; }, A = p(i), B = p(i + 1); if (Math.abs(A[0]) < half) b.slab([[A[0], A[1], -4], [B[0], B[1], -4], [B[0], 62.6, -4], [A[0], 62.6, -4]], [0, 0, .5], D).slab([[A[0], A[1], 4], [B[0], B[1], 4], [B[0], 62.6, 4], [A[0], 62.6, 4]], [0, 0, .5], D); }
  return b.done();
}

/* ---------- valley chunks ---------- */
const LEN = 300, ROWS = 24, AHEAD = 11;
const COLS = [-1900, -1451, -1151, -941, -791, -676, -586, -513, -453, -403, -361, -325, -294, -267, -243, -221, -201, -182, -164, -147, -130, -113, -96, -79, -63, -49, -36, -24, -12, 0, 12, 24, 36, 49, 63, 79, 96, 113, 130, 147, 164, 182, 201, 221, 243, 267, 294, 325, 361, 403, 453, 513, 586, 676, 791, 941, 1151, 1451, 1900];
const NC = COLS.length, NV = NC * (ROWS + 1), idx = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < NC - 1; c++) { const a = r * NC + c; idx.push(a, a + 1, a + NC, a + 1, a + NC + 1, a + NC); }
const ringGeo = new T.TorusGeometry(14, .75, 6, 24), ringMat = new T.MeshBasicMaterial({ color: 0x7ff5e8 });
const PK = ['sand', 'grass', 'dry', 'rock', 'rock2', 'snow'], pal = {}, tc = new T.Color(); for (const g of REGIONS) g.pal = Object.fromEntries(g.pal.map((c, i) => [PK[i], col(c)])); Object.assign(pal, RG.pal);
const surface = (kind, mul) => new T.ShaderMaterial({
  uniforms: { ...U, mul: one(mul || new T.Color(1, 1, 1)) }, defines: { [kind]: 1 }, side: kind === 'LAND' ? T.FrontSide : T.DoubleSide,
  vertexShader: VERT + `attribute vec3 color;varying vec3 c,n;varying float o;
  #ifdef LAND
  attribute float occ;
  #endif
  void main(){c=color;vec4 l=vec4(position,1.);vec3 m=normal;
  #ifdef USE_INSTANCING
  l=instanceMatrix*l;m=mat3(instanceMatrix)*m;
  #endif
  vec4 w=modelMatrix*l;q=w.xyz-eye;n=mat3(modelMatrix)*m;o=1.;
  #ifdef LAND
  o=occ;
  #endif
  #ifdef TREE
  o=clamp(.35+position.y*.11,.35,1.);
  #endif
  vec4 p=viewMatrix*w;d=-p.z;gl_Position=projectionMatrix*p;}`,
  fragmentShader: COMMON + `varying vec3 c,n,q;varying float d,o;uniform vec3 mul;
  void main(){vec3 N=normalize(n),v=-normalize(q),p=q+eyeM;float y=q.y+eye.y;
  #ifdef TREE
  N=normalize(cross(dFdx(q),dFdy(q)));
  #endif
  vec3 b=abs(N);b*=b;b*=b;b/=b.x+b.y+b.z;
  vec4 X=texture2D(det,p.zy*.04),Y=texture2D(det,p.xz*.04),Z=texture2D(det,p.xy*.04);
  if(fF>.5){X=(X+texture2D(det,p.zy*.16))*.5;Y=(Y+texture2D(det,p.xz*.16))*.5;Z=(Z+texture2D(det,p.xy*.16))*.5;}
  vec4 T=X*b.x+Y*b.y+Z*b.z;vec3 G=vec3(0.,X.y-.5,X.x-.5)*b.x+vec3(Y.x-.5,0.,Y.y-.5)*b.y+vec3(Z.x-.5,Z.y-.5,0.)*b.z;
  vec3 A=c*mul;float snow=smoothstep(.62,.86,min(A.r,A.b)),k=1.-.62*snow,cav=mix(1.,T.a,fA*k),r=.85;
  #ifdef TREE
  k=.7;
  #endif
  if(fN>.5){N=normalize(N+G*2.6*k*mix(1.,.45,smoothstep(300.,1500.,d)));A*=mix(1.,.62+.62*T.a,k);}
  if(fR>.5)r=mix(clamp(T.b*1.05,.3,1.),.5,snow*.7);
  #ifdef LAND
  float wet=smoothstep(4.6,1.2,y)*fR;A*=1.-.32*wet;r=mix(r,.24,wet);
  #endif
  float nl=dot(N,sd),sh=sunlight(q),D=max(nl,0.);vec3 S=ls*D*sh;
  if(fC>.5){ // light that enters and scatters: blue-white in snow, green-gold through leaves
    S=mix(S,ls*sh*vec3(max((nl+.18)/1.18,0.),max((nl+.3)/1.3,0.),max((nl+.45)/1.45,0.)),snow*.85);
    #ifdef TREE
    float tr=pow(max(dot(-v,sd),0.),3.);S+=ls*vec3(1.05,1.05,.5)*(tr*.75+max(-nl,0.)*.2)*mix(.35,1.,sh);
    #endif
  }
  vec3 amb=(mix(lg,lh,N.y*.5+.5)*1.16+hor*.07+ls*.05*max(0.,-nl))*mix(1.,.35+.65*o,fA)*mix(1.,cav,.75),C=A*(S+amb);
  if(fR>.5){float F=.04+.5*pow(1.-max(dot(N,v),0.),5.)*(1.-r);C+=ls*sh*D*spec(N,v,r)*F*1.6;C+=envAt(reflect(-v,N),r*6.)*F*(1.-r)*1.1*o;}
  gl_FragColor=vec4(haze(C,q,d),1.);}` });
const treeM = surface('TREE'), stoneM = surface('STONE'), landM = surface('LAND');
const bridgeG = bridgeGeo(310), GH = new Float32Array(NC * (ROWS + 3)), chunks = [], M4 = new T.Matrix4(), V = () => new T.Vector3(), v1 = V(), v2 = V(), v3 = V(), Q = new T.Quaternion(), E = new T.Euler();
class Chunk {
  constructor() {
    this.g = new T.BufferGeometry(); this.g.setAttribute('position', new T.BufferAttribute(new Float32Array(NV * 3), 3)); this.g.setAttribute('normal', new T.BufferAttribute(new Float32Array(NV * 3), 3)); this.g.setAttribute('color', new T.BufferAttribute(new Float32Array(NV * 3), 3)); this.g.setAttribute('occ', new T.BufferAttribute(new Float32Array(NV), 1)); this.g.setIndex(idx);
    this.m = new T.Mesh(this.g, landM); this.m.frustumCulled = false; this.trees = new T.InstancedMesh(treeGeo, treeM, 140); this.trees.frustumCulled = false;
    this.root = new T.Group(); this.root.add(this.m, this.trees); this.rocks = [0, 1].map(() => { const r = new T.Mesh(rockGeo, stoneM); r.castShadow = true; this.root.add(r); return r; });
    this.ring = new T.Mesh(ringGeo, ringMat); this.root.add(this.ring); scene.add(this.root); this.i = -1e9; this.pillars = [];
  }
  set(i) {
    this.i = i; const s0 = i * LEN, P = this.g.attributes.position.array, K = this.g.attributes.color.array, N = this.g.attributes.normal.array; this.root.position.z = -s0;
    const ds = LEN / ROWS, cc = []; for (let r = -1, m = 0; r <= ROWS + 1; r++) { const s = s0 + r * ds, c = C(s); cc.push(c); for (let k = 0; k < NC; k++) GH[m++] = valleyH(c + COLS[k], s); }
    for (let r = 0, n = 0; r <= ROWS; r++) {
      const s = s0 + r * ds, c = cc[r + 1], w = W(s), dc = cc[r + 2] - cc[r];
      for (let k = 0; k < NC; k++, n += 3) {
        const x = c + COLS[k], m = (r + 1) * NC + k, y = GH[m], ka = Math.max(0, k - 1), kb = Math.min(NC - 1, k + 1), gx = (GH[m - k + kb] - GH[m - k + ka]) / (COLS[kb] - COLS[ka]), gz = (GH[m + NC] - GH[m - NC] - gx * dc) / (2 * ds), st = Math.hypot(gx, gz), q = noise(x / 40, s / 40), a = Math.abs(COLS[k]);
        P[n] = x; P[n + 1] = y; P[n + 2] = -(s - s0); const l = Math.hypot(gx, 1, gz); N[n] = -gx / l; N[n + 1] = 1 / l; N[n + 2] = gz / l;
        tc.copy(pal.sand).lerp(q > .5 ? pal.grass : pal.dry, smooth(y, 1.5, 6)); const strata = Math.sin(y * .1 + q * 3) > 0 ? pal.rock : pal.rock2;
        tc.lerp(strata, Math.max(smooth(st, .55, 1), smooth(a, w + 60, w + 140))); tc.lerp(pal.snow, smooth(y + q * 70, RG.snow, RG.snow + 60) * smooth(st, 3.6, 1.8)); tc.offsetHSL(0, 0, (h2(k, r + i * 31) - .5) * .045);
        K[n] = tc.r; K[n + 1] = tc.g; K[n + 2] = tc.b;
      }
    }
    const O = this.g.attributes.occ.array; for (let r = 0; r <= ROWS; r++) for (let k = 0; k < NC; k++) { // how much sky each point can see across the valley
      const i = r * NC + k, y = P[i * 3 + 1]; let o = 0; for (const j of [3, 7]) { const a = Math.max(0, k - j), b = Math.min(NC - 1, k + j); o += clamp((P[(r * NC + a) * 3 + 1] - y) / Math.max(8, COLS[k] - COLS[a]), 0, 1.6) + clamp((P[(r * NC + b) * 3 + 1] - y) / Math.max(8, COLS[b] - COLS[k]), 0, 1.6); } O[i] = clamp(1.04 - o * .17, .42, 1);
    }
    for (const a of ['position', 'color', 'normal', 'occ']) this.g.attributes[a].needsUpdate = true;
    const rn = k => h2(i * 13 + 7, k); let n = 0;
    for (let k = 0; k < 140 * RG.trees; k++) {
      const s = s0 + rn(k) * LEN, w = W(s), u = (rn(k + 200) < .5 ? -1 : 1) * lerp(w * .42, w + 105, Math.pow(rn(k + 400), .7)), x = C(s) + u, y = valleyH(x, s); if (y < 3) continue;
      const z = .8 + rn(k + 600) * 1.4; M4.compose(v1.set(x, y - .6, -(s - s0)), Q.setFromEuler(E.set(0, rn(k) * 6, 0)), v2.set(z, z * (.9 + rn(k + 800) * .5), z)); this.trees.setMatrixAt(n++, M4);
    }
    this.trees.count = n; this.trees.instanceMatrix.needsUpdate = true;
    if (this.br) { this.root.remove(this.br); this.br = null; } this.bridge = null; this.pillars = [];
    const open = i > 4;
    if (open && i % 10 === 6) { const s = s0 + 100, hf = 310; this.br = new T.Mesh(bridgeG, stoneM); this.br.castShadow = true; this.br.position.set(C(s), 0, -100); this.root.add(this.br); this.bridge = { s, x: C(s), hf }; }
    const np = open && !this.bridge && i % 10 !== 5 ? (rn(1) < .42 ? 1 : 0) + (rn(2) < .16 ? 1 : 0) : 0;
    this.rocks.forEach((m, k) => { m.visible = k < np; if (k >= np) return; const s = s0 + 60 + k * 150, u = (rn(k + 5) < .5 ? -1 : 1) * W(s) * (.12 + .5 * rn(k + 6)), x = C(s) + u, r = 11 + rn(k + 8) * 10, h = 95 + rn(k + 9) * 150; m.position.set(x, -4, -(s - s0)); m.scale.set(r, h, r); m.rotation.y = rn(k) * 6; this.pillars.push({ s, x, r, h }); });
    const has = open && !this.bridge && i % 4 === 1; this.ring.visible = has; this.rp = null;
    if (has) { const s = s0 + 170, x = C(s) + (rn(20) - .5) * W(s) * .9, y = 40 + rn(21) * 100; this.ring.position.set(x, y, -170); this.ring.rotation.y = -Math.atan(slope(s)); this.rp = { s, x, y }; }
  }
}
for (let i = 0; i < AHEAD + 2; i++) chunks.push(new Chunk());
function terrain(all) {
  if (world) return;
  const a = Math.floor((P.s - (G.attract ? 2700 : 120)) / LEN); let done = 0;
  for (let i = a; i <= a + AHEAD + 1; i++) { const c = chunks[((i % chunks.length) + chunks.length) % chunks.length]; if (c.i !== i) { c.set(i); if (!all && ++done > 0) return; } }
}

/* ---------- dogfight arena: a ring of mountains round a city ---------- */
const ASZ = 5760, ACELL = 72, AN = ASZ * 2 / ACELL + 1, EDGE = 4000, CITY = 930, TOP = 1150, TALL = 420, aH = new Float32Array(AN * AN), towers = [], arings = [];
let arena = null;
function arenaShape(x, z) {
  const d = Math.hypot(x, z), town = smooth(d, CITY + 320, CITY), lake = smooth(Math.hypot(x + 2150, z - 600), 960, 620), hill = noise(x / 800 + 7, z / 800 + 3);
  let h = 9 + 34 * noise(x / 340, z / 340) + 260 * smooth(hill, .55, .95); if (RG.mesa) h = terrace(h, 1); if (RG.sea) h -= 34; h = lerp(h, 10, town); h = lerp(h, -9, lake);
  const ax = Math.abs(x - HX), az = Math.abs(z - HZ), lane = smooth(ax, 780, 340); if (RG.sea) h = lerp(h, Math.min(h, -14), lane * smooth(az, 3000, 2500)); else { h = lerp(h, Math.min(h, 12 + Math.max(0, az - 900) * .03), lane); h = lerp(h, 12, smooth(ax, 540, 345) * smooth(az, 1250, 950)); } // level ground and clear air for the runway
  const n = 1 - Math.abs(2 * noise(x / 720 + 40, z / 720) - 1); return h + smooth(d, EDGE, ASZ * .95) * (620 + 860 * n * n + 110 * noise(x / 170, z / 170));
}
function arenaH(x, z) { // reads the same triangles that are drawn
  const u = clamp((x + ASZ) / ACELL, 0, AN - 1.001), w = clamp((z + ASZ) / ACELL, 0, AN - 1.001), i = u | 0, j = w | 0, f = u - i, g = w - j, k = j * AN + i, a = aH[k], b = aH[k + 1], c = aH[k + AN], d = aH[k + AN + 1];
  return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);
}
const inTower = (x, y, z, m) => { if (Math.abs(x - HX) < 330 && Math.abs(z - HZ) < 760) { for (const t of HOME.boxes) if (Math.abs(x - t.x) < t.w + m && Math.abs(z - t.z) < t.d + m && y < t.top + m) return t; return null; } if (Math.abs(x) > CITY + 60 || Math.abs(z) > CITY + 60 || y > TALL) return null; for (const t of towers) if (Math.abs(x - t.x) < t.w + m && Math.abs(z - t.z) < t.d + m && y < t.top + m) return t; return null; };
let land, lakeM, grove;
function paintArena() { // ground, colours, trees and rings for the current region
  arenaR = RG; const pos = land.geometry.attributes.position.array, co = land.geometry.attributes.color.array;
  for (let j = 0; j < AN; j++) for (let i = 0; i < AN; i++) aH[j * AN + i] = arenaShape(i * ACELL - ASZ, j * ACELL - ASZ);
  for (let j = 0, n = 0; j < AN; j++) for (let i = 0; i < AN; i++, n++) {
    const x = i * ACELL - ASZ, z = j * ACELL - ASZ, y = aH[n], st = Math.hypot((aH[j * AN + Math.min(AN - 1, i + 1)] - y) / ACELL, (aH[Math.min(AN - 1, j + 1) * AN + i] - y) / ACELL), q = noise(x / 170, z / 170), d = Math.hypot(x, z);
    pos[n * 3] = x; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z; tc.copy(pal.sand).lerp(q > .5 ? pal.grass : pal.dry, smooth(y, 1, 7)).lerp(Math.sin(y * .045 + q * 4) > 0 ? pal.rock : pal.rock2, smooth(st, .4, .8)).lerp(pal.snow, smooth(y + q * 80, RG.snow + 260, RG.snow + 400)).lerp(col('#4a3a55'), smooth(d, CITY + 90, CITY - 20) * .85); tc.offsetHSL(0, 0, (h2(i, j) - .5) * .05); co[n * 3] = tc.r; co[n * 3 + 1] = tc.g; co[n * 3 + 2] = tc.b;
  }
  const g = land.geometry, O = g.attributes.occ.array; for (let j = 0; j < AN; j++) for (let i = 0; i < AN; i++) { const at = (a, b) => aH[clamp(b, 0, AN - 1) * AN + clamp(a, 0, AN - 1)], y = at(i, j); let o = 0; for (const q of [1, 3]) for (const [a, b] of [[q, 0], [-q, 0], [0, q], [0, -q]]) o += clamp((at(i + a, j + b) - y) / (q * ACELL), 0, 1.5); O[j * AN + i] = clamp(1.03 - o * .16, .45, 1); }
  g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.occ.needsUpdate = true; g.computeVertexNormals();
  lakeM.scale.set(RG.sea ? 5.2 : 1, 1, RG.sea ? 5.2 : 1); lakeM.position.set(RG.sea ? 0 : -2150, 0, RG.sea ? 0 : 600); let k = 0;
  for (let i = 0; k < 760 * RG.trees && i < 6000; i++) { const a = h2(i, 5) * 6.283, d = CITY + 150 + Math.pow(h2(i, 6), .75) * 3000, x = Math.cos(a) * d, z = Math.sin(a) * d, y = arenaH(x, z), c = 1.9 + h2(i, 7) * 2.6; if (y > 4 && y < 220 && !nearHome(x, z, 0)) { M4.compose(v1.set(x, y - 1, z), Q.identity(), v2.set(c, c, c)); grove.setMatrixAt(k++, M4); } }
  grove.count = k; grove.instanceMatrix.needsUpdate = true; for (const g of arings) g.m.position.y = Math.max(0, arenaH(g.m.position.x, g.m.position.z)) + 150; setHome();
}
function buildArena() {
  arena = new T.Group(); const ix = []; for (let j = 0, n = 0; j < AN; j++) for (let i = 0; i < AN; i++, n++) if (i < AN - 1 && j < AN - 1) ix.push(n, n + AN, n + 1, n + 1, n + AN, n + AN + 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(AN * AN * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(AN * AN * 3), 3)); g.setAttribute('occ', new T.BufferAttribute(new Float32Array(AN * AN), 1)); g.setIndex(ix); land = new T.Mesh(g, landM); land.frustumCulled = false; arena.add(land);
  const lake = new T.Mesh(new T.PlaneGeometry(2300, 2300).rotateX(-Math.PI / 2), waterM); lake.frustumCulled = false; lake.renderOrder = 3; arena.add(lake); lakeM = lake;
  for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) { const x = a * 100, z = b * 100, d = Math.hypot(x, z), k = h2(a + 50, b + 80); if (d > CITY - 30 || k < .24 || a === 0 || b === 0) continue; const h = 30 + 330 * Math.pow(1 - d / CITY, 1.05) * (.3 + .8 * h2(a + 9, b + 31)) + k * 22; towers.push({ x, z, w: 16 + 11 * h2(a, b + 7), d: 16 + 11 * h2(a + 3, b), top: 8 + h, h }); }
  const cn = document.createElement('canvas'); cn.width = 64; cn.height = 256; const x2 = cn.getContext('2d'); x2.fillStyle = '#000'; x2.fillRect(0, 0, 64, 256); for (let y = 4; y < 252; y += 8) for (let x = 4; x < 60; x += 8) { const k = h2(x, y); if (k > .5) { x2.fillStyle = k > .93 ? '#ff6fb5' : k > .8 ? '#7ff5e8' : '#ffd9a0'; x2.globalAlpha = .35 + .65 * h2(y, x); x2.fillRect(x, y, 4, 5); } }
  const glowT = new T.CanvasTexture(cn), wall = new T.MeshStandardMaterial({ color: 0x6b5a7c, emissive: 0xffffff, emissiveMap: glowT, emissiveIntensity: 1.25, roughness: .38, metalness: .55, envMapIntensity: .9 }), box = new T.BoxGeometry(1, 1, 1), tm = new T.InstancedMesh(box, wall, towers.length), cap = new T.InstancedMesh(box, new T.MeshBasicMaterial({ color: 0xffffff }), towers.length);
  towers.forEach((t, i) => { M4.compose(v1.set(t.x, 8 + t.h / 2 - 3, t.z), Q.identity(), v2.set(t.w * 2, t.h + 6, t.d * 2)); tm.setMatrixAt(i, M4); M4.compose(v1.set(t.x, t.top + .6, t.z), Q, v2.set(t.w * 2 + 1.4, 1.5, t.d * 2 + 1.4)); cap.setMatrixAt(i, M4); cap.setColorAt(i, col(['#5fe3d6', '#ff4fa3', '#ffb060'][i % 3])); });
  tm.frustumCulled = cap.frustumCulled = false; tm.castShadow = tm.receiveShadow = true; arena.add(tm, cap);
  grove = new T.InstancedMesh(treeGeo, treeM, 760); grove.frustumCulled = false; arena.add(grove);
  for (const [x, z] of [[1800, -1050], [-600, -2050], [350, 1900], [-1900, 650], [2700, -1500], [-2500, -1500]]) { const m = new T.Mesh(ringGeo, ringMat); m.scale.setScalar(2); m.position.set(x, 95, z); arena.add(m); arings.push({ m, cd: 0 }); }
  scene.add(arena); paintArena();
}
/* ---------- home bases: an airport on land, an aircraft carrier at sea ---------- */
const HX = 1800, HZ = 500, RUN = { n: -200, s: 1200, hw: 27, y: 12.5 }, GHT = 2.35, GLIDE = .061; // runway ends, half width, height; wheels to jet; glide slope
const DECK = [[-20, -212], [20, -212], [27, -150], [40, -60], [48, -20], [48, 130], [40, 150], [34, 214], [-34, 214], [-46, 150], [-52, 110], [-56, -40], [-44, -70], [-30, -110], [-24, -160]], ANG = -.157;
const HOME = { ship: false, y: RUN.y, boxes: [], air: null, sea: null };
const inDeck = (x, z) => { let c = false; for (let i = 0, j = DECK.length - 1; i < DECK.length; j = i++) { const a = DECK[i], b = DECK[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
function padY(x, z) { // height of the runway or flight deck under this point, or null
  if (!world || Math.abs(x - HX) > 60 || Math.abs(z - HZ) > 720) return null; if (HOME.ship) return inDeck(x - HX, z - HZ) ? HOME.y : null; return Math.abs(x - HX) < RUN.hw && z > RUN.n && z < RUN.s ? RUN.y : null;
}
const floorY = (x, s, y) => { const g = Math.max(0, H(x, s)), d = padY(x, -s); return d !== null && y > d - 7 ? Math.max(g, d) : g; };
const nearHome = (x, z, m) => Math.abs(x - HX) < 360 + m && Math.abs(z - HZ) < 1000 + m;
// the approach: touchdown point, heading, distance still to run, and how far off the line you are
const ap = { h: 0, x: 0, z: 0, d: 0, l: 0, e: 0, ok: false };
function approach(x = P.x, z = -P.s, yaw = P.yaw) {
  if (HOME.ship) { ap.h = ANG; ap.x = HX + 4; ap.z = HZ + 125; } else { ap.h = z > RUN.s - 180 ? 0 : z < RUN.n + 180 ? Math.PI : Math.abs(wrap(yaw)) < 1.57 ? 0 : Math.PI; ap.x = HX; ap.z = ap.h ? RUN.n + 180 : RUN.s - 180; }
  const dx = x - ap.x, dz = z - ap.z, s = Math.sin(ap.h), c = Math.cos(ap.h); ap.d = -(dx * s - dz * c); ap.l = dx * c + dz * s; ap.e = wrap(ap.h - yaw); ap.ok = ap.d > (HOME.ship ? -60 : -700) && ap.d < 3000 && Math.abs(ap.l) < 90 + ap.d * .3 && Math.abs(ap.e) < .8; return ap;
}
const sheetTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 8; return t; };
const speckle = (g, w, h, a) => { for (let i = 0; i < w * h / 26; i++) { g.fillStyle = h2(i, 1) > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.6})`; const r = 1 + h2(i, 4) * 3; g.fillRect(h2(i, 2) * w, h2(i, 3) * h, r, r * 2); } };
const onTop = o => new T.MeshStandardMaterial({ roughness: .88, metalness: .05, envMapIntensity: .5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12, ...o });
function wheels(b, x, z, y0, y1, r, two) { const K = '#1b1d1f', S = '#c9ced1'; for (const s of x ? [-x, x] : [0]) { b.slab([[s - .12, y0, z], [s + .12, y0, z], [s + .12, y1 + r, z], [s - .12, y1 + r, z]], [0, 0, .12], S); for (const q of two ? [-.38, .38] : [0]) b.slab(Array.from({ length: 10 }, (_, i) => [s + q, y1 + r + Math.sin(i * .628) * r, z + Math.cos(i * .628) * r]), [two ? .2 : .17, 0, 0], K); } return b; }
const gearGeo = wheels(wheels(new Build(), 0, -4.8, -.3, -GHT, .36), 1.75, 1.6, -.2, -GHT, .48).done(), linerGear = wheels(wheels(new Build(), 0, -13, -1.6, -3.7, .5, 1), 3.3, 1.4, -1, -3.7, .62, 1).done(), hookGeo = new Build().slab([[-.07, -.5, 4.4], [.07, -.5, 4.4], [.07, -2.1, 7.6], [-.07, -2.1, 7.6]], [.02, .07, 0], '#e8e4da').done();
const LG = 3.7 * 1.3; // airliner wheels to centre
function lights(list) { // little bright boxes: runway edges, ends and approach
  const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), list.length), C2 = new T.Color(); list.forEach((q, i) => { M4.compose(v1.set(q[0], q[1], q[2]), Q.identity(), v2.set(q[4] || .9, .7, q[4] || .9)); m.setMatrixAt(i, M4); m.setColorAt(i, C2.setRGB(...q[3])); }); m.frustumCulled = false; return m;
}
const WL = [2.6, 2.3, 1.7], GL2 = [.5, 2.8, .9], RL = [3, .4, .25], BL = [.35, .8, 3];
function buildAirport() {
  const g = new T.Group(), L = RUN.s - RUN.n, mid = (RUN.s + RUN.n) / 2, put3 = (geo, mat, x, y, z, ry = 0, sc = 1) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(sc); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const run = sheetTex(256, 2048, (c, w, h) => { // asphalt, tyre marks and painted markings
    const X = w / 54, Y = h / L; c.fillStyle = '#4b4d50'; c.fillRect(0, 0, w, h); speckle(c, w, h, .05); c.fillStyle = 'rgba(15,15,18,.16)'; for (const e of [0, 1]) for (let i = 0; i < 70; i++) { const y = (110 + h2(i, 7) * 190) * Y, l = (30 + h2(i, 8) * 70) * Y, x = w / 2 + (h2(i, 9) - .5) * 15 * X; c.fillRect(x, e ? h - y - l : y, 2.4, l); }
    c.fillStyle = '#e9e7df'; c.fillRect(1.5 * X, 0, 1 * X, h); c.fillRect(w - 2.5 * X, 0, 1 * X, h); for (let y = 95; y < L - 95; y += 50) c.fillRect(w / 2 - .55 * X, y * Y, 1.1 * X, 30 * Y);
    for (const e of [0, 1]) { c.save(); if (!e) { c.translate(w, h); c.rotate(Math.PI); } for (let i = 0; i < 12; i++) c.fillRect((i < 6 ? 5 + i * 3.6 : 9 + i * 3.6) * X, 6 * Y, 1.9 * X, 34 * Y); for (const q of [-1, 1]) { c.fillRect(w / 2 + (q * 10 - 3) * X, 180 * Y, 6 * X, 46 * Y); for (const k of [110, 260]) for (let i = 0; i < 2; i++) c.fillRect(w / 2 + (q * (8 + i * 3.4) - 1) * X, k * Y, 2 * X, 22 * Y); } c.translate(w / 2, 64 * Y); c.scale(X, Y); c.rotate(Math.PI); c.font = "700 21px 'Saira Semi Condensed',sans-serif"; c.textAlign = 'center'; c.fillText(e ? '18' : '36', 0, 8); c.restore(); }
  });
  const r = new T.Mesh(new T.PlaneGeometry(54, L).rotateX(-Math.PI / 2), onTop({ map: run })); r.position.set(HX, RUN.y, mid); r.receiveShadow = true; g.add(r);
  const conc = sheetTex(128, 128, (c, w, h) => { c.fillStyle = '#77797a'; c.fillRect(0, 0, w, h); speckle(c, w, h, .06); c.strokeStyle = 'rgba(30,30,34,.3)'; c.lineWidth = 1.5; c.strokeRect(0, 0, w, h); }); conc.wrapS = conc.wrapT = T.RepeatWrapping;
  const flatG = []; for (const [x0, x1, z0, z1] of [[1879, 1901, -140, 1172], [1826, 1880, 370, 392], [1826, 1880, 1150, 1172], [1826, 1880, -140, -118], [1900, 2034, 230, 860], [1900, 2012, -80, 190]]) flatG.push([x0, 12.3, z0, x1, 12.3, z1, x1, 12.3, z0, x0, 12.3, z0, x0, 12.3, z1, x1, 12.3, z1]);
  const fg = new T.BufferGeometry(), fp = flatG.flat(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setAttribute('uv', new T.Float32BufferAttribute(fp.filter((_, i) => i % 3 !== 1).map(v => v / 22), 2)); fg.setAttribute('normal', new T.Float32BufferAttribute(fp.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const apron = new T.Mesh(fg, onTop({ map: conc, side: T.DoubleSide, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })); apron.receiveShadow = true; g.add(apron);
  const b = new Build(), W1 = '#b5b2a8', GLS = '#35586b', ST = '#8b9398', RF = '#8f999e';
  b.box(2056, 21, 545, 20, 9, 250, W1); b.box(2035.5, 21, 545, .6, 6, 244, GLS); for (let z = 305; z < 790; z += 12) b.box(2035, 21, z, .7, 6.5, .35, W1); // terminal
  for (let i = 0; i < 6; i++) { const a = [-1, -.62, -.22, .22, .62, 1]; if (i < 5) b.slab([[2056 + a[i] * 27, 30 + 7 * (1 - a[i] * a[i]), 288], [2056 + a[i + 1] * 27, 30 + 7 * (1 - a[i + 1] * a[i + 1]), 288], [2056 + a[i + 1] * 27, 30 + 7 * (1 - a[i + 1] * a[i + 1]), 802], [2056 + a[i] * 27, 30 + 7 * (1 - a[i] * a[i]), 802]], [0, .45, 0], RF); }
  for (const z of [340, 455, 570, 685]) b.box(2024, 19, z - 11, 13, 1.7, 2, ST).box(2012, 15, z - 11, 1, 3, 1, ST); // jet bridges
  b.box(2040, 33, 915, 5, 21, 5, W1); b.slab([[2030, 54, 905], [2050, 54, 905], [2050, 54, 925], [2030, 54, 925]], [0, .8, 0], ST); b.box(2040, 58, 915, 8.6, 3.4, 8.6, GLS); for (const [q, w] of [[-8.6, -8.6], [8.6, -8.6], [8.6, 8.6], [-8.6, 8.6]]) b.box(2040 + q, 58, 915 + w, .5, 3.4, .5, W1); b.box(2040, 62, 915, 10, .7, 10, W1); b.box(2040, 69, 915, .3, 7, .3, '#d8452f'); // control tower
  for (const z of [-50, 10, 70, 130]) { b.box(2048, 20, z, 24, 8, 25, '#a9b0ac'); b.box(2023.6, 18.5, z, .5, 6.3, 20, '#3d4649'); b.slab([[2022, 28, z - 26], [2048, 33, z - 26], [2048, 33, z + 26], [2022, 28, z + 26]], [0, .5, 0], '#6f7c7a'); b.slab([[2048, 33, z - 26], [2074, 28, z - 26], [2074, 28, z + 26], [2048, 33, z + 26]], [0, .5, 0], '#6f7c7a'); } // hangars
  for (const z of [985, 1015, 1045]) b.box(2050, 17, z, 11, 5, 11, '#a9aeac'); for (let z = 300; z < 820; z += 130) { b.box(1912, 24, z, .35, 12, .35, ST); b.box(1912, 36, z, .6, .5, 3, '#fff3d0'); } b.box(1850, 16, 1090, .2, 4, .2, '#eeeeee'); b.slab([[1850, 20.6, 1090], [1850, 19, 1090], [1856, 19.3, 1091], [1856, 20.2, 1091]], [0, 0, .5], '#ff7a2a');
  put3(b.done(30), matte, 0, 0, 0); [340, 455, 570, 685].forEach((z, i) => { put3(linerGeos[i % 3], paint, 1985, 12.3 + LG, z, -Math.PI / 2, 1.3); put3(linerGear, paint, 1985, 12.3 + LG, z, -Math.PI / 2, 1.3); }); [[falcon, -48], [hornet, -22], [raptor, 12], [falcon, 72], [hornet, 98]].forEach(([j, z]) => { put3(j.geo, paint, 1992, 12.3 + GHT, z, Math.PI / 2); put3(gearGeo, paint, 1992, 12.3 + GHT, z, Math.PI / 2); });
  const q = []; for (let z = RUN.n; z <= RUN.s; z += 50) for (const s of [-1, 1]) q.push([HX + s * 29, 12.9, z, WL]); for (let i = -6; i <= 6; i++) q.push([HX + i * 4, 12.9, RUN.s + 4, GL2], [HX + i * 4, 12.9, RUN.n - 4, GL2], [HX + i * 4, 12.9, RUN.s + 7, RL], [HX + i * 4, 12.9, RUN.n - 7, RL]); for (let k = 1; k < 9; k++) for (const e of [RUN.s + k * 35, RUN.n - k * 35]) for (let i = -1; i <= 1; i++) q.push([HX + i * (k === 5 ? 9 : 3), 13, e, WL, 1.3]); for (let z = -130; z < 1170; z += 40) q.push([1877, 12.6, z, BL, .6], [1903, 12.6, z, BL, .6]); g.add(lights(q));
  HOME.airBoxes = [{ x: 2056, z: 545, w: 21, d: 251, top: 37 }, { x: 2040, z: 915, w: 10, d: 10, top: 63 }, { x: 2048, z: 40, w: 25, d: 116, top: 32 }]; arena.add(g); return g;
}
function buildShip() {
  const g = new T.Group(), HU = '#59646b', deckT = sheetTex(512, 2048, (c, w, h) => { // non-skid deck with landing area, catapults and number
    c.fillStyle = '#3c4145'; c.fillRect(0, 0, w, h); speckle(c, w, h, .045); c.translate(w / 2, h / 2); c.scale(w / 120, h / 440); // now in metres, bow up
    c.save(); c.translate(4, 125); c.rotate(ANG); c.fillStyle = 'rgba(12,12,14,.28)'; c.fillRect(-9, -130, 18, 190); c.fillStyle = '#ecebe4'; c.fillRect(-14.5, -215, .9, 320); c.fillRect(13.6, -215, .9, 320); for (let y = -210; y < 90; y += 18) { c.fillStyle = '#ecebe4'; c.fillRect(-.45, y, .9, 10); } c.fillStyle = '#f0b93a'; for (let y = -205; y < 90; y += 12) { c.fillRect(-15.6, y, .6, 6); c.fillRect(15, y, .6, 6); } c.restore();
    c.fillStyle = '#16181a'; for (const [x, y, l, a] of [[8, -205, 145, 0], [-9, -207, 130, .05]]) { c.save(); c.translate(x, y); c.rotate(a); c.fillRect(-.5, 0, 1, l); c.fillStyle = '#ecebe4'; c.fillRect(-4, 0, .4, l); c.fillRect(3.6, 0, .4, l); c.fillStyle = '#16181a'; c.restore(); }
    c.fillStyle = '#b8b6ae'; c.font = "700 26px 'Saira Semi Condensed',sans-serif"; c.textAlign = 'center'; c.fillText('12', 0, -168); c.strokeStyle = '#c9a53a'; c.lineWidth = .7; for (const [x, y, a, d] of [[34, -12, 20, 26], [37, 92, 18, 28]]) c.strokeRect(x - a / 2, y - d / 2, a, d); });
  deckT.wrapS = deckT.wrapT = T.RepeatWrapping; deckT.repeat.set(1 / 120, 1 / 440); deckT.offset.set(.5, .5);
  const sh = new T.Shape(DECK.map(p => new T.Vector2(p[0], -p[1]))), d = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false }).rotateX(-Math.PI / 2), [new T.MeshStandardMaterial({ map: deckT, roughness: .9, metalness: .1, envMapIntensity: .4 }), new T.MeshStandardMaterial({ color: 0x6a747a, roughness: .8 })]); d.position.y = -3; d.castShadow = d.receiveShadow = true; g.add(d);
  const b = new Build(), D = '#39464f', R2 = '#7a2f2a'; b.duct([[-200, 1, 10, -12], [-165, 12, 10.5, -12.5], [-90, 24, 10.5, -12.5], [140, 27, 10.5, -12.5], [204, 24, 10.5, -12.5]], HU); b.duct([[-196, 1.2, 1.6, -22], [-165, 12.3, 1.6, -22], [-90, 24.3, 1.6, -22], [140, 27.3, 1.6, -22], [205, 24.3, 1.6, -22]], R2);
  b.slab([[-27, -3, 100], [-50, -3, 90], [-52, -3, -30], [-26, -3, -60]], [0, 2.4, 0], HU).slab([[26, -3, 120], [45, -3, 115], [45, -3, -10], [26, -3, -50]], [0, 2.4, 0], HU); for (const z of [-12, 92]) b.box(46, -6, z, 2.4, 5, 13, '#2c3338');
  b.box(39, 7, 38, 5.5, 7, 24, HU); b.box(39, 17, 34, 4.8, 3.4, 15, HU); b.box(39, 16.9, 27, 5.2, 1.3, 9, D); b.box(39, 23, 36, 4.2, 2.8, 11, HU); b.box(39, 23.2, 32, 4.6, 1.1, 8, D); b.box(39, 11.6, 38, 5.8, 1, 22, D); b.box(39.5, 32, 42, .8, 8, .8, '#9aa4a9'); b.box(39.5, 34, 42, 4.4, .35, .35, '#9aa4a9'); b.slab([[35, 28, 30], [43, 28, 30], [43, 32, 31], [35, 32, 31]], [0, 0, .4], '#58646b'); b.box(40, 15, 56, 3.6, 5, 4.5, '#5d676d'); b.loft([[20, 1.6, 1.6, 28], [22, 2.4, 2.4, 28], [25, 1.2, 1.2, 28]], '#dfe3e4', 10, 39);
  const isl = new T.Mesh(b.done(30), matte); isl.castShadow = isl.receiveShadow = true; g.add(isl);
  const wire = new Build(); for (let i = 0; i < 4; i++) { const k = 28 - i * 13, x = 4 + Math.sin(ANG) * -k, z = 125 + k; wire.slab([[x - 13.6, .12, z + 2.1], [x + 13.6, .12, z - 2.1], [x + 13.6, .12, z - 1.85], [x - 13.6, .12, z + 2.35]], [0, .07, 0], '#c8c2b2'); } g.add(new T.Mesh(wire.done(), matte));
  for (const [x, z, a] of [[29, -62, .5], [27, -84, .5], [24, -106, .5], [38, 75, .9], [38, 94, .9], [36, 168, .7], [30, 186, .7]]) for (const q of [hornet.geo, gearGeo]) { const m = new T.Mesh(q, paint); m.position.set(x, GHT, z); m.rotation.y = a; m.castShadow = m.receiveShadow = true; g.add(m); }
  const esc = new Build(); esc.duct([[-78, .6, 4.5, 5], [-50, 6, 4, 4.4], [60, 8.4, 3.4, 3.8], [76, 7.6, 3.2, 3.6]], HU); esc.box(0, 12, -14, 6.4, 5, 15, '#68747a'); esc.box(0, 19, -18, 5, 2.5, 8, '#68747a'); esc.box(0, 19.3, -24, 5.2, .8, 3, D); esc.box(0, 27, -12, .5, 7, .5, '#a9b2b6'); esc.box(0, 29, -12, 3.6, .3, .3, '#a9b2b6'); esc.box(0, 12, 20, 4, 5, 6, '#6d777d'); esc.box(0, 10, 42, 6, 3, 9, '#68747a'); esc.box(0, 9.6, -48, 1.8, 1.4, 2.6, '#a3adb2'); esc.box(0, 10.2, -53, .2, .2, 4, D); const eg = esc.done(30);
  HOME.esc = [[-330, 330], [360, -260]].map(([x, z]) => { const m = new T.Mesh(eg, matte); m.castShadow = true; m.position.set(HX + x, 0, HZ + z); m.scale.setScalar(1.25); return m; });
  const wk = sheetTex(64, 512, (c, w, h) => { for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const u = Math.abs(x / w - .5) * 2, v = y / h, n = fbm(x / w, v * 4, 9, 4), a = Math.max(0, n * 1.5 - .35 - v * .35) * (1 - u ** 3) * (1 - v) * (.55 + .45 * smooth(u, .2, .7)); c.fillStyle = `rgba(240,252,255,${Math.min(.85, a * 1.5)})`; c.fillRect(x, y, 2, 2); } }), wm = new T.MeshBasicMaterial({ map: wk, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 }), grp = new T.Group(), wake = (x, z, w, l) => { const m = new T.Mesh(new T.PlaneGeometry(w, l).rotateX(-Math.PI / 2), wm); m.position.set(HX + x, .5, HZ + z + l / 2); m.renderOrder = 4; grp.add(m); };
  wake(0, 196, 62, 620); wake(-330, 420, 26, 330); wake(360, -170, 26, 330); const q = []; for (let k = -95; k < 205; k += 20) for (const s of [-1, 1]) { const x = 4 + Math.sin(ANG) * k + s * 16, z = 125 - k; if (inDeck(x, z)) q.push([x, .2, z, WL, .55]); } q.push([39.5, 41, 42, RL, 1.2]); g.add(lights(q));
  g.position.set(HX, HOME.y, HZ); HOME.deck = g; HOME.seaBoxes = [{ x: HX, z: HZ + 5, w: 27, d: 208, top: 15, ship: 1 }, { x: HX + 39, z: HZ + 38, w: 6.5, d: 25, top: 50, ship: 1 }]; grp.add(g, ...HOME.esc); arena.add(grp); return grp;
}
function setHome() { // which base this region has
  HOME.ship = !!RG.sea; if (HOME.ship) { if (!(HOME.y > 18)) HOME.y = 22; if (!HOME.sea) HOME.sea = buildShip(); } else { HOME.y = RUN.y; if (!HOME.air) HOME.air = buildAirport(); } if (HOME.air) HOME.air.visible = !HOME.ship; if (HOME.sea) HOME.sea.visible = HOME.ship; HOME.boxes = HOME.ship ? HOME.seaBoxes : HOME.airBoxes;
}
function setRegion(i) {
  const g = REGIONS[i]; if (g === RG) return; RG = g; Object.assign(pal, g.pal); treeM.uniforms.mul.value.setRGB(...g.tree); stoneM.uniforms.mul.value.setRGB(...g.stone); for (const c of chunks) c.i = -1e9; if (!world) terrain(true);
}
function setWorld(n, reg = 0) {
  setRegion(reg); if (n && !arena) buildArena(); else if (n && arenaR !== RG) paintArena(); const was = world; world = n; if (arena) arena.visible = !!n; water.visible = !n; for (const c of chunks) c.root.visible = !n; if (was === n) return;
  Object.assign(P, n ? { x: 0, y: 330, s: -2700, yaw: 0 } : { x: C(700), y: 95, s: 700, yaw: 0 }, { pitch: 0, roll: 0, yr: 0, push: 0, safe: 3 }); camYaw = 0; camP = 0; for (const f of foes) f.dead = 2; if (!n) terrain(true);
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
  const k = ease(.9, dt); fk[0] = lerp(fk[0], wx.far, k); fk[1] = lerp(fk[1], wx.near, k); scene.fog.far = U.far.value = (world ? 5600 : 3300) * fk[0]; scene.fog.near = (world ? 1100 : 520) * fk[1];
  wxU.a.value = lerp(wxU.a.value, wx.a, k); wxM.visible = wxU.a.value > .02; U.fl.value *= Math.exp(-6 * dt); if (U.fl.value < .01) U.fl.value = 0; bolt.visible = U.fl.value > .16;
  if (!wx.a) return; const w = wx.wind, o = wxU.off.value; o.set((o.x + w[0] * dt) % BOX, (o.y + w[1] * dt) % BOX, (o.z + w[2] * dt) % BOX); wxU.cam.value.copy(cam.position); wxU.streak.value.set(w[0] - P.vx, w[1] - P.vy, w[2] + P.vs).multiplyScalar(wx.len);
  if (G.on && !G.dead) P.x += Math.sin(U.t.value * .7) * Math.sin(U.t.value * 1.9 + 1) * wx.gust * dt;
  if (wx === WX.rain && G.on && (boltT -= dt) <= 0) { // one soft flash, never a strobe
    boltT = R(10, 5); U.fl.value = calm ? 0 : .42; const a = camYaw + R(.7, -.7), d = 1100, x = cam.position.x + Math.sin(a) * d, z = cam.position.z - Math.cos(a) * d, q = bolt.geometry.attributes.position; let bx = x + R(120, -120);
    for (let i = 0; i < 14; i++) { q.setXYZ(i, bx, 620 - i * 46, z); bx += R(46, -46); } q.needsUpdate = true; setTimeout(() => hiss(2, 420, .5, 50), 500);
  }
}

/* ---------- particles ---------- */
const SV = one(new T.Vector3(0, 0, 1)); // the sun as the camera sees it
class Puffs {
  constructor(n, add) {
    this.n = n; this.k = 0; this.d = Array.from({ length: n }, () => ({ l: 0 })); this.a = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.z = new Float32Array(n);
    const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.a, 3)); g.setAttribute('tint', new T.BufferAttribute(this.c, 4)); g.setAttribute('sz', new T.BufferAttribute(this.z, 1));
    this.u = { scale: { value: 400 }, det: U.det, sv: SV, sunc: U.sunc, lh: U.lh, fP2: U.fN }; const sd = new Float32Array(n); for (let i = 0; i < n; i++) sd[i] = Math.random(); g.setAttribute('seed', new T.BufferAttribute(sd, 1));
    const m = new T.Points(g, new T.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: 'attribute vec4 tint;attribute float sz,seed;varying vec4 c;varying float sr;uniform float scale;void main(){c=tint;sr=seed;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(sz*scale/max(-p.z,1.),300.);gl_Position=projectionMatrix*p;if(sz<=0.)gl_Position=vec4(9.,9.,9.,1.);}',
      fragmentShader: 'precision highp float;varying vec4 c;varying float sr;uniform sampler2D det;uniform vec3 sv,sunc,lh;uniform float fP2;' + (add ? 'void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-d);float n=mix(1.,.55+texture2D(det,gl_PointCoord*.5+sr*7.).a*.75,fP2);float k=a*a;gl_FragColor=vec4(mix(c.rgb,vec3(1.),k*k*.8)*(.55+k*k*1.9)*n,c.a*k*(.55+a*.6));}'
        : 'void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p),k=sr*6.2831853;vec2 u=mat2(cos(k),sin(k),-sin(k),cos(k))*p*.17+sr*9.;float n=mix(.7,texture2D(det,u).a*.75+texture2D(det,u*2.3+.4).a*.35,fP2);float a=smoothstep(1.,.15,d+(1.-n)*.75)*c.a;if(a<.004)discard;vec3 N=normalize(vec3(p.x,-p.y,sqrt(max(0.,1.-d*d))+.35)+(n-.6)*.5);float l=clamp(dot(N,sv)*.6+.42,0.,1.),b=pow(clamp(-sv.z,0.,1.),2.)*(1.-a)*.8;gl_FragColor=vec4((c.rgb*1.1+.05)*(lh*.62+sunc*(l*.72+b)),a);}')
    })); m.frustumCulled = false; m.renderOrder = add ? 6 : 5; this.m = m; scene.add(m);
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
const glow = new Puffs(1000, true), smoke = new Puffs(1000, false);
const FIRE = [1, .45, .12], HOT = [1, .8, .45], SM = [.93, .86, .82], PINK = [1, .22, .6], DK = [.24, .16, .2], TEAL = [.4, 1, .9], WHITE = [1, .95, .85];
const rv = (n) => v3.set(R(n, -n), R(n, -n), R(n, -n));
function boom(p, k = 1, vz = 0) {
  glow.add(p, v1.set(0, 0, vz), .35, 30 * k, 95 * k, HOT, 1);
  for (let i = 0; i < 20 * k; i++) { rv(48 * k); v3.z += vz; glow.add(p, v3, R(.9, .35), 11 * k, 3, i % 3 ? FIRE : HOT, 1, 1.5); }
  for (let i = 0; i < 12 * k; i++) { rv(24 * k); v3.z += vz; v3.y += 8; smoke.add(p, v3, R(2, 1), 9 * k, 34 * k, DK, .75, 1.2, -3); }
  for (let i = 0; i < 12; i++) { rv(110 * k); v3.z += vz; glow.add(p, v3, R(.8, .3), 2.4, 1, HOT, 1, .6, 40); }
  if (save.fx.prt && lv > 1) { for (let i = 0; i < 22 * Math.min(k, 2); i++) { rv(70 * k); v3.z += vz; v3.y += 14; glow.add(p, v3, R(1.9, .8), 1.5, .5, i % 2 ? FIRE : HOT, 1, .9, 26); } for (let i = 0; i < 6 * Math.min(k, 2); i++) { rv(60 * k); v3.z += vz; smoke.add(p, v3, R(1.5, .7), 3 * k, 14 * k, SM, .5, 1.6, 6); } }
}
let moteT = 0, wakeT = 0;
function airborne(dt) { // floating motes, and whatever the jet kicks up when it flies low
  if (!save.fx.prt || lv < 2) return; const g = Math.max(0, H(P.x, P.s)), low = P.y - g;
  if ((moteT += dt) > .05) { moteT = 0; const a = R(1, -1); smoke.add(v1.set(P.x + R(60, -60), P.y + R(34, -26), -P.s - R(190, 60)), v2.set(R(4, -4), R(3, -1), 0), 1.3, .22, .3, WHITE, .5, .2); }
  if (low < 24 && !G.dead && body.visible && (wakeT += dt) > .025) { wakeT = 0; const wet = g < .5, k = 1 - low / 24, c = wet ? WHITE : RG.name === 'Desert' ? [.93, .72, .48] : RG.name === 'Arctic' ? [1, 1, 1] : [.78, .66, .5];
    for (const x of [-1, 1]) smoke.add(v1.set(P.x + x * R(5, 1), g + 1, -P.s + R(12, 4)), v2.set(x * R(14, 5), R(16, 6) * (.4 + k), -P.vs * .25), R(1.1, .6), 1.6, 8 + 6 * k, c, .55 * k + .12, 1.4, 16); }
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
const inp = { x: 0, y: 0, rx: 0, ry: 0, fire: false, keys: {}, drag: null, mouse: null, held: new Set(), th: 0 };
const pressing = () => { if (inp.keys.KeyB || inp.keys.ShiftRight) return true; for (const id of inp.held) if (useTilt() || !inp.drag || inp.drag.id !== id) return true; return false; }; // with drag steering the first finger steers, a second one boosts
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
  { const k = inp.keys, d = (k.Equal || k.PageUp || k.NumpadAdd ? 1 : 0) - (k.Minus || k.PageDown || k.NumpadSubtract ? 1 : 0); if (d) inp.th = clamp(inp.th + d * dt * .7, 0, 1); }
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
const ship = new T.Group(), body = new T.Mesh(JETS[0].geo, paint); body.rotation.order = 'YXZ'; body.castShadow = body.receiveShadow = true; ship.add(body); scene.add(ship);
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
let foes = [], rockets = [], shots = [], flares = [], orbs = [], pool = { jet: [], sam: [], boss: [], rk: [], dep: [], bmb: [], air: [] };
const make = (k, g, sc) => { let m = pool[k].pop(); if (!m) { m = new T.Mesh(g, paint); m.rotation.order = 'YXZ'; m.castShadow = true; m.receiveShadow = true; scene.add(m); } m.geometry = g; m.scale.setScalar(sc); m.visible = true; return m; };
const free = (k, m) => { m.visible = false; pool[k].push(m); };
const SCALE = { jet: 1.9, sam: 1.35, boss: 1.15, dep: 1.7, bmb: .95 };
const ally = new T.Mesh(allyGeo, paint); ally.rotation.order = 'YXZ'; ally.castShadow = ally.receiveShadow = true; ally.visible = false; ally.scale.setScalar(1.25); scene.add(ally);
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
const surfM = new T.Mesh(JETS[0].surf.geo, paint); surfM.castShadow = surfM.receiveShadow = true; surfM.frustumCulled = false; body.add(surfM);
const CS = { ail: 0, ele: 0, rud: 0, flap: 0, slat: 0, brk: 0, gb: 0, v: 0, r: 0 };
function controls(dt) { // the stick, the speed and the brakes move the panels, each at the pace of a real actuator
  const go = (k, to, rate) => { const d = clamp(to - CS[k], -rate * dt, rate * dt); CS[k] += Math.abs(to - CS[k]) < .0005 ? 0 : d * (rate > 1 ? Math.min(1, .35 + Math.abs(to - CS[k]) * 3) : 1); }; if (dt <= 0) return;
  const rr = clamp(wrap(P.roll - CS.r) / dt, -3, 3), a = clamp((P.v - CS.v) / dt, -40, 40); CS.r = P.roll; CS.v = P.v; CS.a = lerp(CS.a || 0, a, ease(3, dt)); const q = P.gnd ? 1 : clamp(135 / Math.max(60, P.v), .5, 1), x = clamp(inp.x, -1, 1), y = clamp(inp.y, -1, 1), slow = world && !P.gnd ? 1 - smooth(P.v, 78, 118) : 0, turn = P.gnd ? 0 : Math.abs(x);
  go('ail', clamp(x * .3 * q + (P.gnd ? x * .12 : -rr * .17), -.46, .46), 3.2); go('ele', clamp(y * .34 * q + turn * .05, -.4, .4), 2.4); go('rud', clamp(x * (P.gnd ? .44 : .3 * q), -.46, .46), 2.2);
  go('flap', P.gnd ? G.svc === 2 ? .42 : .7 : P.gt ? .7 * smooth(P.v, 158, 108) + .12 * P.gear : P.air < 5 ? .42 * (1 - smooth(P.air, 1.5, 5)) : Math.max(slow * .5, turn * .13), .34); go('slat', P.gnd || P.gt ? .42 : Math.max(slow * .42, turn * .2, P.air < 5 ? .3 : 0), .6);
  go('brk', G.dead ? 0 : P.gnd ? P.v > 12 && G.svc !== 2 && !holding() ? 1 : 0 : smooth(-CS.a, 2.5, 8), 1.7); go('gb', P.gnd && P.v > 12 && G.svc !== 2 && !holding() ? 1 : 0, 2.6); set3(surfM, CS);
}
function set3(m, c) { // turns each panel about its own hinge line
  const S = m.userData.S, g = S.geo, p = g.attributes.position, n = g.attributes.normal, P0 = S.p, N0 = S.n; let any = false; for (const s of S.L) {
    const q = s.f(c); if (Math.abs(q - s.q) < .0012) continue; s.q = q; any = true; const C = Math.cos(q), I = Math.sin(q), K = 1 - C, [x, y, z] = s.a, [ox, oy, oz] = s.o, a = C + x * x * K, b = x * y * K - z * I, d = x * z * K + y * I, e = y * x * K + z * I, f = C + y * y * K, h = y * z * K - x * I, i = z * x * K - y * I, j = z * y * K + x * I, k = C + z * z * K;
    for (let t = s.i * 3, E = t + s.n * 3; t < E; t += 3) { const u = P0[t] - ox, v = P0[t + 1] - oy, w = P0[t + 2] - oz; p.array[t] = ox + a * u + b * v + d * w; p.array[t + 1] = oy + e * u + f * v + h * w; p.array[t + 2] = oz + i * u + j * v + k * w; const l = N0[t], r = N0[t + 1], o = N0[t + 2]; n.array[t] = a * l + b * r + d * o; n.array[t + 1] = e * l + f * r + h * o; n.array[t + 2] = i * l + j * r + k * o; }
  } if (any) p.needsUpdate = n.needsUpdate = true;
}
surfM.userData.S = JETS[0].surf;
function dress() { const j = G.jet = build(); body.geometry = j.geo; surfM.geometry = j.surf.geo; surfM.userData.S = j.surf; trim.geometry = j.trim; trim.visible = j.gun > 0; trimM.color.set(['#fff', '#b9a0ff', '#37d9ff', '#ffffff'][j.gun]); flameM.color.set(save.up.eng ? '#57c8ff' : '#ffa060'); return j; }
const earn = n => { save.cash += n; G.cash = (G.cash || 0) + n; store(); };
function buy(k) {
  const l = save.up[k]; if (l >= 3 || save.cash < PRICE[l]) return false; const was = build(); save.cash -= PRICE[l]; save.up[k]++; store(); const j = dress();
  if (G.on) { G.hull += j.hull - was.hull; G.fl += j.flares - was.flares; G.sh = j.shield; } tone(520, .3, .18, 1560, 'triangle'); shop(); return true;
}

/* ---------- rounds ---------- */
const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
const VFOE = ['MiG-21', 'MiG-29', 'MiG-21', 'MiG-21', 'MiG-29', 'Su-35', 'Su-35', 'Su-35', 'MiG-29', 'Su-57'], SFOE = ['MiG-29', 'MiG-21', 'MiG-29', 'Su-57', 'Su-35', 'Su-35', 'Su-35', 'Su-57', 'MiG-29', 'Su-57'], BOSS = 'Tu-160 Blackjack';
const VALLEY = [ // rounds 1 to 10: type, jets, region, sky, weather
  ['fight', 1, 0, 0], ['fight', 2, 0, 1], ['race', 0, 1, 5], ['fight', 3, 1, 6, 'sand'], ['fight', 3, 0, 4], ['strike', 2, 2, 7], ['escort', 3, 2, 8, 'snow'], ['fight', 5, 3, 9], ['race', 2, 3, 10, 'rain'], ['fight', 4, 0, 4]];
const SKY = [ // rounds 11 to 20, then round again with more enemies
  ['fight', 2, 0, 2], ['defend', 1, 1, 5], ['fight', 3, 1, 6, 'sand'], ['strike', 2, 2, 7], ['fight', 2, 0, 4], ['escort', 3, 3, 9], ['fight', 4, 3, 10, 'rain'], ['defend', 2, 2, 8, 'snow'], ['race', 0, 0, 3], ['fight', 3, 0, 4]];
function plan(n) {
  const air = n > 10 ? 1 : 0, lap = air ? Math.floor((n - 11) / 10) : 0, [type, jets, reg, sky, wx] = air ? SKY[(n - 11) % 10] : VALLEY[n - 1], boss = n % 5 === 0;
  return { foe: air ? SFOE[(n - 11) % 10] : VFOE[n - 1], type, air, boss, jets: type === 'race' ? jets : Math.min(6, jets + lap), reg, sky, wx, lap, sam: (n === 4 || n > 5 && type !== 'race') && !(air && n < 13), plasma: n >= 3, gates: type === 'race' ? 12 : 0, need: type === 'race' ? (air ? 12 : 8) : type === 'strike' ? (air ? 4 : 5) : 0, bombers: type === 'defend' ? 3 + (n > 12 ? 1 : 0) + lap : 0 };
}
const jetsText = (p, n) => p.jets ? `${NUM[p.jets]} ${p.foe} jet${p.jets > 1 ? 's' : ''}` : '';
function brief(n) { // one line on where you are and what to do
  const p = plan(n), at = [REGIONS[p.reg].name, { sand: 'sandstorm', snow: 'blizzard', rain: 'thunderstorm' }[p.wx]].filter(Boolean).join(' ');
  const what = { race: p.air ? 'Night race. Fly through all 12 gates before time runs out' : `Canyon race. Fly through ${p.need} of 12 gates`, strike: `Base strike. Destroy ${p.need} targets`, escort: `Escort. Protect the C-17 from ${NUM[p.jets].toLowerCase()} ${p.foe} jets`, defend: `Defend the city. Stop ${NUM[p.bombers].toLowerCase()} Tu-95 bombers` }[p.type]
    || `${p.air ? 'Dogfight. ' : ''}${jetsText(p)}${p.boss ? ' and a Tu-160 bomber' : n === 11 ? ' in the open sky' : p.sam && !p.air ? ', launchers on the ground' : ''}`;
  return at ? `${at}. ${what}` : what;
}
// seconds to beat for the Fast medal
const par = n => { const p = plan(n); return p.type === 'race' ? (p.air ? 74 : 40) : p.type === 'strike' ? (p.air ? 115 : 42) : p.type === 'defend' ? 58 + 13 * p.bombers : p.type === 'escort' ? 30 + 13 * p.jets : p.air ? 30 + 16 * p.jets + (p.boss ? 60 : 0) : 16 + 11 * p.jets + (p.boss ? 40 : 0); };
function startRound(n) {
  const was = world, gnd = P.gnd, based = G.based; clear(); const p = G.plan = plan(n); Object.assign(G, { round: n, phase: 'intro', pt: 0, queue: p.jets, bossDue: p.boss, next: 0, sam: 5, fl: G.jet.flares, ms: G.jet.msl, sh: G.jet.shield, lz: 0, lc: 0, slow: 0, roll: 0, rollCd: 0, boost: 0, rt: 0, bf: 1, bl: 0, tank: 1, tl: 0, shot: 0, hits: 0, hurtR: 0, have: 0, gi: 0, gates: [], ally: null, city: 100, bq: p.bombers, bt: 0, dn: 0, ds: 0, clock: p.type === 'race' && p.air ? 125 : 0, ln: [], lnT: n === 1 ? 1.5 : R(6, 3), lnN: n, lw: '', medals: null, nj: 0 });
  time = p.sky; setWorld(p.air, p.reg); setWeather(p.wx); light(1); bakeSky(); save.reach = Math.max(save.reach, n); store(); G.based = G.skip = false; breeze(); P.set = 0; if (gnd || P.v < 60) P.v = 150; if (p.air && p.type !== 'race' && (gnd || save.tk && (based || !was))) park();
  if (p.type === 'race') {
    if (p.air) { Object.assign(P, { x: 0, y: 300, s: -2900, yaw: 0, pitch: 0, yr: 0 }); camYaw = 0; }
    for (let i = 0; i < 12; i++) {
      const g = { ok: 0 }; if (p.air) { const a = i * .5236, r = 1780 + 220 * Math.sin(i * 1.7); g.x = Math.sin(a) * r; g.s = -Math.cos(a) * r; g.y = Math.max(0, arenaH(g.x, -g.s)) + 190 + 110 * Math.sin(i * 1.1); g.yaw = i ? a + Math.PI / 2 : .5; } // round the city
      else { g.s = Math.ceil((P.s + 700) / LEN) * LEN + i * LEN * 2; g.x = C(g.s) + Math.sin(i * 1.9 + n) * W(g.s) * .42; g.y = 115 + 55 * Math.sin(i * 1.3 + n * 2); g.yaw = Math.atan(slope(g.s)); }
      const m = gateMesh[i]; m.visible = true; m.material = i ? gateLater : gateNext; m.scale.setScalar(p.air ? 3.1 : 1.6); m.position.set(g.x, g.y, -g.s); m.rotation.set(0, -g.yaw, 0); g.m = m; G.gates.push(g);
    }
  }
  if (p.type === 'escort') { G.ally = { hp: 100, p: V().set(P.x, P.y + 20, -P.s - 200), v: V(), f: V().set(0, 0, -1), yaw: 0, sp: 150, a: 0, t: 0 }; ally.visible = true; if (world) { G.ally.p.set(0, 420, 1700); G.ally.a = 0; } }
  G.queue = 0; G.bossDue = false; G.bq = 0; pos.set(P.x, P.y, -P.s); populate();
  say(`Round ${n}`, brief(n), p.type === 'fight' && n !== 11 ? 3 : 4.4); tone(440, .3, .15, 880, 'triangle');
}
const alive = k => foes.filter(f => f.k === k && !f.dead).length;
const left = () => G.queue + (G.bossDue ? 1 : 0) + foes.filter(f => (f.k === 'jet' || f.k === 'boss') && !f.dead).length;
function goal() { // the line under the round number
  if (G.free) return `${(G.dist / 1000).toFixed(1)} km flown`; if (G.phase === 'drill') return `${G.landed || 0} landing${G.landed === 1 ? '' : 's'}`; if (G.phase === 'home') return 'Return to base'; if (P.gnd && G.phase === 'intro') return 'Take off'; if (G.phase === 'clear') return 'Clear'; if (G.phase === 'failed') return 'Failed'; const p = G.plan;
  return p.type === 'race' ? (p.air ? `${G.have} of 12, ${Math.max(0, Math.ceil(G.clock))} s` : `${G.have} of ${p.need} gates`) : p.type === 'strike' ? `${Math.max(0, p.need - G.have)} targets left` : p.type === 'defend' ? `${G.bq + alive('bmb')} bombers left` : `${left()} left`;
}
const charge = x => { if (G.slow > 0) return; const was = G.sm; G.sm = Math.min(1, G.sm + x); if (was < 1 && G.sm === 1) { tone(880, .3, .16, 1760, 'triangle'); if (!(save.tip & 2)) { save.tip |= 2; store(); say('', 'Slow-mo is ready', 2); } } };
function roll(d) { if (P.gnd || P.gt) return; // quick dodge that turns plasma back on whoever fired it
  if (!G.on || G.paused || G.dead || G.rollCd > 0) return; G.roll = ROLL; G.rollCd = 1.3; G.rdir = d < 0 ? -1 : 1; hiss(.45, 1800, .4, 300);
}
const ROLL = .55;
function slowmo() { if (!G.on || G.paused || G.dead || G.slow > 0) return; if (G.sm < 1) { tone(180, .12, .15); return; } G.sm = 0; G.slow = 5; G.msCd = 0; tone(700, .8, .25, 120, 'sine'); }
function gateStep(ps) { // called as you move, for races
  if (!G.gates || !G.gates.length || G.phase === 'failed' || G.phase === 'clear') return; const air = G.plan.air;
  while (G.gi < 12) {
    const g = G.gates[G.gi], hit = air ? v1.set(P.x, P.y, -P.s).distanceTo(g.m.position) < 46 : ps < g.s && P.s >= g.s; if (!hit) break; const ok = air || Math.hypot(P.x - g.x, P.y - g.y) < 26; g.ok = ok; G.gi++; g.m.visible = false; if (G.gi < 12) G.gates[G.gi].m.material = gateNext;
    if (ok) { G.have++; G.boost = 1; charge(.08); points(120, 'Gate'); tone(660 + G.have * 60, .22, .2, 1500, 'triangle'); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28; glow.add(v2.set(g.x + Math.cos(a) * 19, g.y + Math.sin(a) * 19, -g.s), v3.set(Math.cos(a) * 30, Math.sin(a) * 30, -P.vs * .9), .6, 7, 1, HOT); } } else { say('', 'Missed', .9); tone(220, .2, .15); }
  }
}
function allyStep(dt) {
  const a = G.ally; if (!a || a.hp <= 0) return; a.t += dt; v1.copy(a.p);
  if (world) { a.a += dt * 118 / 1700; a.p.set(Math.sin(a.a) * 1700, 420 + 40 * Math.sin(a.t * .3), Math.cos(a.a) * 1700); a.yaw = a.a + Math.PI / 2; ally.rotation.set(0, -a.yaw, .15); }
  else { const s = P.s + 165 + 25 * Math.sin(a.t * .4), w = W(s); let u = Math.sin(a.t * .55) * w * .3; a.p.set(lerp(a.p.x, C(s) + u, ease(2, dt)), lerp(a.p.y, 128 + 18 * Math.sin(a.t * .7), ease(1.5, dt)), -s); a.yaw = Math.atan(slope(s)); ally.rotation.set(0, -a.yaw, 0); }
  if (a.t > dt * 1.5) a.v.copy(a.p).sub(v1).multiplyScalar(1 / dt); a.f.set(Math.sin(a.yaw), 0, -Math.cos(a.yaw)); a.sp = world ? 118 : P.v; ally.position.copy(a.p);
  if (a.hp < 45) smoke.add(a.p, v2.copy(a.v).multiplyScalar(.6), 1, 3, 14, DK, .5, 1);
}
function strikeAlly(n) { const a = G.ally; if (!a || a.hp <= 0 || G.phase !== 'fight') return; a.hp -= n; if (a.hp <= 0) { a.hp = 0; ally.visible = false; boom(a.p, 2.4, world ? 0 : -P.vs * .7); hiss(1.6, 1300, .9, 50); } }
/* ---------- airliners: fly round them, never hit them ---------- */
const LSC = 1.3, BALLS = []; for (let z = -17; z <= 17; z += 4.25) BALLS.push([0, 0, z, 2.6]); for (const x of [4.5, 8, 11.5, 15.5]) for (const q of [-1, 1]) BALLS.push([q * x, -.5, -4 + x * .55, 1.9]);
const L1 = V(), CIV = '#a8d4ff', rel = V();
function nearLiner(a, o, d, L, pad) { // does this line, or point when L is 0, touch the plane
  const x = o.x - a.p.x, y = o.y - a.p.y, z = o.z - a.p.z, m = clamp(-(x * d.x + y * d.y + z * d.z), 0, L); if (Math.hypot(x + d.x * m, y + d.y * m, z + d.z * m) > 27 + pad) return false;
  const c = Math.cos(a.yaw), s = Math.sin(a.yaw); for (const q of BALLS) if (near2(o, d, L, L1.set(a.p.x + (q[0] * c - q[2] * s) * LSC, a.p.y + q[1] * LSC, a.p.z + (q[0] * s + q[2] * c) * LSC)) < q[3] * LSC + pad) return true; return false;
}
function hitLiner(a, n, bump) {
  if (G.phase !== 'fight' || G.dead || a.hp <= 0) return; a.hp -= n; a.hurt = 1; if (a.hp <= 0) { say('', '', 0); endRound(false, bump ? 'You flew into an airliner. It is limping home' : 'You hit an airliner. It is limping home'); return; }
  if (a.wt <= 0) { a.wt = .7; G.score = Math.max(0, G.score - 150); G.chain = 0; $('msg').textContent = ''; say('Hold fire', 'Airliner \u2212150', 1.6); tone(240, .35, .22, 150, 'square'); }
}
function addLiner(ahead = 3600, back = G.round > 3 && Math.random() < .5) {
  const a = { p: V(), v: V(), hp: 14, wt: 0, t: 0, tr: 0, yaw: 0, m: make('air', linerGeos[G.lnN++ % 3], LSC) };
  if (world) { const lo = G.ally ? 560 : 440 + (G.ln.length % 5) * 95; spot(a.p, 1500, 700, EDGE - 700, lo, lo + 60); a.wp = spot(V(), 0, 500, EDGE - 900, lo, lo + 60); a.yaw = Math.atan2(a.wp.x - a.p.x, a.p.z - a.wp.z); a.sp = 112; a.yr = 0; a.alt = a.p.y; } // circles between far-off points
  else { a.back = back; a.s = P.s + ahead; a.u = R(45, -45); a.y = G.ally ? 172 : R(175, 108); a.sp = back ? -78 : R(92, 76); a.p.set(C(a.s) + a.u, a.y, -a.s); a.yaw = Math.atan(slope(a.s)) + (back ? Math.PI : 0); }
  if (!a.m.children.length) { const g = new T.Mesh(linerGear, paint); g.castShadow = true; a.m.add(g); } a.m.children[0].visible = false; G.ln.push(a); return a;
}
function linerStep(dt) {
  G.lw = ''; if (G.noair) return; const on = G.phase === 'fight' && !G.dead;
  if (on && !world && G.ln.filter(a => a.s > P.s).length < 2 && (G.lnT -= dt) <= 0) { G.lnT = R(9, 4); addLiner(); } // joins the valley beyond where you can see
  if (world) tower(dt);
  for (const a of G.ln) {
    a.t += dt; a.wt -= dt; const low = a.hp <= 0, ox = a.p.x, oy = a.p.y, oz = a.p.z; let bank = 0;
    if (world && a.job && !low) bank = job(a, dt); else if (world && low && a.g) bank = 0; else if (world) { a.job = null; a.g = false; a.pt = 0; if (!low) { a.p.y += clamp(a.alt - a.p.y, -10 * dt, 10 * dt); a.sp += clamp(112 - a.sp, -5 * dt, 5 * dt); if (Math.hypot(a.wp.x - a.p.x, a.wp.z - a.p.z) < 500) spot(a.wp, 0, 500, EDGE - 900, a.alt, a.alt); a.yr = lerp(a.yr, clamp(wrap(Math.atan2(a.wp.x - a.p.x, a.p.z - a.wp.z) - a.yaw) * .5, -.13, .13), ease(.8, dt)); a.yaw += a.yr * dt; bank = -a.yr * 2.2; } a.p.x += Math.sin(a.yaw) * a.sp * dt; a.p.z -= Math.cos(a.yaw) * a.sp * dt; if (low) a.p.y += 9 * dt; if (Math.max(arenaH(a.p.x, a.p.z), arenaH(a.p.x + Math.sin(a.yaw) * 1000, a.p.z - Math.cos(a.yaw) * 1000)) > a.p.y - 110) a.p.y += 34 * dt; if (low && a.p.distanceTo(pos) > 3000) a.out = 1; }
    else {
      a.s += (low ? P.vs * .75 + 70 : a.sp) * dt; let w = a.u; if (low) a.y += 26 * dt; // climbs away when it has been hit
      else for (const c of chunks) for (const q of c.pillars) { const e = (q.s - a.s) * (a.back ? -1 : 1); if (e > -30 && e < 330 && q.h > a.y - 14) { const k = q.x - C(q.s); w = -Math.sign(k) * Math.max(0, 56 - Math.abs(k)); } }
      const m = clamp((w - (a.o === undefined ? a.u : a.o)) * ease(.9, dt), -26 * dt, 26 * dt); if (a.o === undefined) a.o = a.u; a.o += m; bank = clamp(-m / dt / 70, -.3, .3) * (a.back ? -1 : 1);
      a.p.set(C(a.s) + a.o, a.y, -a.s); const y = Math.atan(slope(a.s)); a.yaw = a.back ? y + Math.PI : y; if (a.s < P.s - 700 || a.s > P.s + 5000) a.out = 1;
    }
    a.v.set(a.p.x - ox, a.p.y - oy, a.p.z - oz).multiplyScalar(1 / dt); a.m.position.copy(a.p); a.m.rotation.set(low && !a.g ? .12 : a.pt || 0, -a.yaw, bank); a.m.children[0].visible = !!a.g || a.job === 'final' || a.job === 'turn';
    if (a.out) continue; const far = a.p.distanceTo(pos); if (!a.hurt && on) { if (far < 1400 && !(save.tip & 4)) { save.tip |= 4; store(); say('Airliner ahead', 'Fly around it and hold your fire', 3.6); } if (far < 450) a.cl = 1; if (world ? !a.job && a.cl && far > 900 : !a.sf && a.s < P.s - 60) { a.cl = 0; a.sf = 1; points(200, 'Airliner safe'); } }
    if (!a.g && (a.tr += dt) > .07) { a.tr = 0; for (const x of [-7.7, 7.7]) { v1.set(x, -2.6, 2).applyEuler(a.m.rotation).add(a.p); smoke.add(v1, v2.copy(a.v).multiplyScalar(.12), low ? 1.6 : 1, 1.1, low ? 9 : 2.6, low ? DK : WHITE, low ? .5 : .28, 1); } }
    const bl = (a.t * .9) % 1 < .12; for (const [x, c] of [[-23, [1, .12, .1]], [23, [.15, 1, .3]]]) { v1.set(x, .8, 8).applyEuler(a.m.rotation).add(a.p); glow.add(v1, a.v, .03, bl ? 5 : 2.4, 1, bl ? WHITE : c, .9); }
    if (low || !on || P.gnd) continue;
    v1.copy(a.p).sub(pos); const d = v1.length(); rel.set(P.vx, P.vy, -P.vs).sub(a.v); const t = clamp(v1.dot(rel) / Math.max(1, rel.lengthSq()), 0, 3.4), cl = v2.copy(v1).addScaledVector(rel, -t).length();
    if (cl < 38 && d > 20 && t > 0) { G.lw = 'Airliner, steer clear'; if ((G.lb = (G.lb || 0) - dt) <= 0) { G.lb = .5; tone(620, .12, .12, 620, 'square'); } } else if (!G.lw && d < 1000 && nearLiner(a, pos, fwd, 1000, 5)) G.lw = 'Airliner, hold fire';
    if (P.safe <= 0 && nearLiner(a, pos, fwd, 0, 3.2)) { P.safe = 1.3; P.push = (Math.sign(P.x - a.p.x) || 1) * 90; boom(pos, .5, -P.vs); hurt(45, 'You flew into an airliner.'); hitLiner(a, 9, 1); }
    for (const f of foes) if (f.k === 'jet' || f.k === 'boss') { const e = f.p.distanceTo(a.p); if (e < 62 && Math.abs(f.p.y - a.p.y) < 26) { const k = (f.p.y < a.p.y ? -1 : 1) * 55 * dt; if (world) f.p.y += k; else f.y += k; } } // enemies keep clear of it too
  }
  for (const a of G.ln) if (a.out) free('air', a.m); G.ln = G.ln.filter(a => !a.out);
}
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
  if (G.phase === 'drill') return; if (G.phase === 'home') { if (G.pt > 7 && G.pt - dt <= 7 && !P.gnd && !P.gt) say('', 'Or tap Skip landing', 2); return; }
  if (G.phase === 'intro') { if (P.gnd || P.set > 0) G.pt = Math.min(G.pt, 2.1); else if (G.pt > 2.2) { G.phase = 'fight'; G.pt = 0; if (!(save.tip & 8)) { save.tip |= 8; store(); say('', touch ? (useTilt() ? 'Press and hold the screen to boost' : 'Hold a second finger down to boost') : 'Hold B to boost', 3.6); } else if (G.round >= 2 && !(save.tip & 1)) { save.tip |= 1; store(); say('', touch ? (useTilt() ? 'Swipe sideways to barrel roll' : 'Double-tap to barrel roll') : 'Press R to barrel roll', 3); } } }
  else if (G.phase === 'fight') {
    G.rt += dt; 
    if (p.sam && !world && (G.sam -= dt) <= 0) { G.sam = R(10, 6) * df.gap * (p.type === 'strike' ? 1.5 : 1); spawn('sam'); }
    if (p.type === 'strike') { if (world) while (G.dn < 6) spawn('dep'); else { G.ds = Math.max(G.ds, P.s + 700); while (G.dn < 14 && G.ds < P.s + 3300) { spawn('dep'); G.ds += 560; } } if (G.have >= p.need) endRound(true); else if (!world && G.dn >= 14 && !alive('dep')) endRound(false, 'Too many targets got past you'); }
    else if (p.type === 'race') { if (G.have >= 12 || G.gi >= 12 && G.have >= p.need) endRound(true); else if (G.gi >= 12) endRound(false, `You needed ${p.need} gates`); else if (p.air && (G.clock -= dt) <= 0) endRound(false, 'Out of time'); }
    else if (p.type === 'defend') { if (G.city <= 0) endRound(false, 'The city was lost'); else if (!G.bq && !alive('bmb')) endRound(true); }
    else if (p.type === 'escort' && G.ally.hp <= 0) endRound(false, 'The C-17 was shot down');
    else if (!left()) endRound(true);
  } else { P.safe = Math.max(P.safe, .5); if (G.pt > 2.6) { const ok = G.phase === 'clear'; if (ok && world && save.tk && !G.based && !G.skip) { if (P.gnd && G.svc) G.based = true; else { G.phase = 'home'; G.pt = 0; say('Return to base', HOME.ship ? 'Land on the carrier for repairs' : 'Land at the airport for repairs', 3); return; } } G.paused = true; inp.fire = false; inp.drag = null; for (const b of mine2) b.off(); shopFrom = ok ? 'round' : 'failed'; G.hull = Math.min(G.jet.hull, G.hull + 35); shop(); show('shop'); if (eng) eng.gain.value = 0; } }
}
function nextRound() { dress(); if (gy.live) { pickAngle(); level(); } inp.mouse = inp.drag = null; inp.held.clear(); inp.keys = {}; G.paused = false; P.safe = 2; startRound(G.round + (shopFrom === 'failed' ? 0 : 1)); show('play'); }

const engaged = () => foes.filter(f => f.k === 'jet' && f.on && !f.dead).length;
function spot(out, min, r0, r1, lo, hi) { // somewhere in the open sky, well away from you
  let best = -1; for (let i = 0; i < 40 && best < min; i++) { const a = R(6.283), q = Math.sqrt(R(r1 * r1, r0 * r0)), x = Math.cos(a) * q, z = Math.sin(a) * q, d = Math.min(Math.hypot(x - P.x, z + P.s), G.ally ? Math.hypot(x - G.ally.p.x, z - G.ally.p.z) + 200 : 1e9); if (d > best) { best = d; out.set(x, R(hi, lo), z); } } return out;
}
function populate() { // everything in the air is already out there, flying its own route
  const p = G.plan; let s = P.s + 2300;
  for (let i = 0; i < p.jets; i++) { const f = spawn('jet'); f.on = 0; if (world) { spot(f.p, 2000, 900, EDGE - 500, 380, 900); f.wp = spot(V(), 0, 600, EDGE - 600, 380, 900); f.st = 'patrol'; f.psp = R(135, 105); f.yaw = Math.atan2(f.wp.x - f.p.x, f.p.z - f.wp.z); } else { f.s = s; f.psp = R(85, 62); f.py = R(330, 140); f.y = f.py; s += R(800, 450); } }
  if (p.boss) { const f = spawn('boss'); if (world) f.a = Math.atan2(-P.s, P.x) + Math.PI + R(.8, -.8), f.p.set(Math.cos(f.a) * 1350, 380, Math.sin(f.a) * 1350); else { f.s = s + 200; f.psp = 74; } }
  for (let i = 0; i < p.bombers; i++) { const f = spawn('bmb'); f.wait = i * 9 * DIFF[save.diff].gap; for (let k = 0; k < 30; k++) { const a = R(6.283); f.p.set(Math.cos(a) * 3400, 520, Math.sin(a) * 3400); if (f.p.distanceTo(pos) > 2000) break; } f.yaw = Math.atan2(-f.p.x, f.p.z) + 1.5; }
  if (p.sam) for (let i = 0; i < (world ? 3 : 1); i++) spawn('sam', P.s + 1700);
  if (!G.noair) { if (world) { for (let i = 0; i < 5; i++) addLiner(); if (!HOME.ship) { const [a, b] = G.ln; a.job = 'hold'; a.sp = 0; a.yaw = Math.PI; a.p.set(1890, RUN.y + LG, 1085); b.job = 'down'; b.leg = 0; b.p.set(2950, 380, -2300); b.yaw = Math.PI; G.tw = 40; } } else { addLiner(1900, 0); addLiner(G.round > 3 ? 3600 : 3400, G.round > 3); } }
}
const foeType = () => { const name = G.plan.foe, t = FOES[name]; return { name, sc: t.sc, tz: t.z * t.sc, m: make('jet', t.geo, t.sc) }; };
function spawn(k, s = P.s + (k === 'sam' ? 3400 : 820)) {
  const w = W(s);
  const f = { k, s, u: R(w * .4, -w * .4), y: R(170, 60), t: 0, age: 0, v: V(), p: V(), fire: R(2.4, 1.2), ph: R(9), hit: 0, on: 1, psp: 80 };
  if (k === 'dep') { // ground target
    const i = G.dn++; if (world) { const a = Math.floor(i / 2) * 2.09 + .7; for (let q = 0; q < 60; q++) { const d = R(2500, 1350), b = a + R(.35, -.35); f.p.set(Math.cos(b) * d, 0, Math.sin(b) * d); f.p.y = arenaH(f.p.x, f.p.z); if (f.p.y > 3 && f.p.y < 130 && !nearHome(f.p.x, f.p.z, 200)) break; } f.p.y += 6; f.s = -f.p.z; } else { f.s = G.ds; f.u = (i % 2 ? 1 : -1) * W(f.s) * R(.36, .2); f.y = Math.max(0, H(C(f.s) + f.u, f.s)) - .5; }
    const m = make('dep', depGeos[0], 1.7); m.geometry = depGeos[i % 2]; Object.assign(f, { hp: world ? 12 : 8, r: world ? 27 : 25, m, pts: 250, ammo: 0, fire: 1e9 }); f.max = f.hp; foes.push(f); return f;
  }
  if (world) { // anywhere round the player, or on the ground out of town
    let a = P.yaw + R(2.2, -2.2), d = R(1150, 850); f.p.set(P.x + Math.sin(a) * d, clamp(P.y + R(130, -90), 230, 760), -P.s - Math.cos(a) * d); const l = Math.hypot(f.p.x, f.p.z); if (l > EDGE - 200) f.p.multiplyScalar((EDGE - 200) / l).setY(380);
    if (k === 'sam') { for (let i = 0; i < 40; i++) { a = R(6.283); d = R(3200, CITY + 200); f.p.set(Math.cos(a) * d, 0, Math.sin(a) * d); f.p.y = arenaH(f.p.x, f.p.z); if (i < 30 && Math.hypot(f.p.x - P.x, f.p.z + P.s) < 1200) continue; const l2 = Math.hypot(f.p.x, f.p.z); if (f.p.y > 3 && f.p.y < 140 && l2 > CITY + 150 && l2 < EDGE - 100 && !nearHome(f.p.x, f.p.z, 250)) break; } f.p.y += 6; }
    Object.assign(f, { yaw: Math.atan2(P.x - f.p.x, f.p.z + P.s), pit: 0, yr: 0, st: 'chase', stT: R(2, 1), ct: 0, ev: 0, dir: 1, a: R(6.28) });
  }
  if (k === 'jet') Object.assign(f, { hp: world ? JHP2 + (G.round - 10) * 3 : JHP + G.round * 3, r: 13, pl: R(4, 2.5), bst: 0, gap: R(290, 170), ...foeType(), pts: 300 });
  if (k === 'sam') { if (!world) { f.u = (Math.random() < .5 ? -1 : 1) * w * .62; f.y = Math.max(0, H(C(s) + f.u, s)) + .3; } Object.assign(f, { hp: 6, r: 12, m: make('sam', samGeo, 1.35), pts: 200, ammo: 2, fire: .2 }); }
  if (k === 'bmb') { const a = R(6.283); f.p.set(Math.cos(a) * 3000, 520, Math.sin(a) * 3000); Object.assign(f, { yaw: Math.atan2(-f.p.x, f.p.z), hp: 40 + G.round * 1.5, r: 20, drop: 1, m: make('bmb', bearGeo, SCALE.bmb), pts: 500 }); }
  if (k === 'jet' && G.ally) { f.hunt = G.nj++ % 3 !== 2; }
  if (k === 'boss') Object.assign(f, { u: 0, y: 130, hp: BHP + G.round * 26, r: 24, gap: 270, lz: 'wait', lt: 4, tx: 0, ty: 0, m: make('boss', bossGeo, SCALE.boss), pts: 2000 });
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
  if (G.hull <= 0 && world && save.tk | G.drill && (G.phase === 'intro' || G.drill && (P.set > 0 || P.gnd && G.svc !== 1)) && (P.gnd || P.set > 0)) { boom(pos, .8, -P.vs * .5); G.hull = G.jet.hull; G.sh = G.jet.shield; G.flash = 0; G.hurtR = 0; breeze(); park(1); say('Crashed on takeoff', 'Try it again', 2.4); return; }
  if (G.hull <= 0 && (G.drill || G.phase === 'home')) { boom(pos, .8, -P.vs * .5); $('msg').textContent = ''; $('fade').classList.add('on'); setTimeout(() => $('fade').classList.remove('on'), 120); if (G.drill) { G.hull = G.jet.hull; G.flash = 0; if (G.free) { aloft(); say('Crashed', 'Back in the air', 2.4); } else { start2(); say('Crashed', 'Try that approach again', 2.4); } } else { G.hull = 1; G.skip = true; G.phase = 'clear'; G.pt = 1; P.safe = 9; say('Crash landing', 'The crew pulled you clear', 2); } return; }
  if (G.hull <= 0) { G.hull = 0; G.dead = .001; G.why = why; boom(pos, 1.7, -P.vs * .7); hiss(1.6, 1400, 1, 50); }
}
function points(n, what) { const x = 1 + Math.min(G.chain, 6) * .5; G.score += Math.round(n * x); if (what) say('', `${what} +${Math.round(n * x)}`, 1.1); }
function kill(f) {
  f.dead = 1; earn({ jet: 40, sam: 25, boss: 300, dep: 30, bmb: 60 }[f.k]); charge({ jet: .22, sam: .12, boss: 1, dep: .12, bmb: .25 }[f.k]); if (f.k === 'dep') G.have++; boom(f.p, f.k === 'boss' ? 3 : f.k === 'bmb' || f.k === 'dep' ? 2 : 1.2, f.k === 'sam' || f.k === 'dep' ? 0 : -P.vs * .6); hiss(f.k === 'boss' ? 2 : .9, 1200, .8, 60); G.kills++; G.chainT = 7;
  points(f.pts, { jet: `${f.name} down`, sam: 'Launcher destroyed', boss: 'Tu-160 destroyed', dep: 'Target destroyed', bmb: 'Tu-95 down' }[f.k]); G.chain++; G.shake += f.k === 'boss' ? .8 : .15; if (f.k === 'boss') { G.hull = Math.min(G.jet.hull, G.hull + 35); }
}
let msgT = 0;
function say(big, small, t = 2) { if (!big && msgT > 1.3 && $('msg').firstChild?.nodeName === 'B') return; $('msg').textContent = ''; if (big) { const b = document.createElement('b'); b.textContent = big; $('msg').append(b); } $('msg').append(small || ''); msgT = t; }

/* ---------- taking off and landing ---------- */
const gearM = new T.Mesh(gearGeo, paint), hookM = new T.Mesh(hookGeo, paint); gearM.castShadow = true; gearM.visible = hookM.visible = false; body.add(gearM, hookM);
// how much you fly yourself: 0 easy (the jet holds the line and the speed), 1 normal, 2 hard
const VR = 88, HELP = () => save.ld ? save.ld > 1 ? 0 : .08 : [1, .6, .25][save.diff], HOOK = () => [60, 42, 30][save.ld], power = () => save.ld > 0 && P.gt && !P.gnd && !G.dead,
  breeze = () => { G.wn = save.ld ? (Math.random() < .5 ? -1 : 1) * (save.ld > 1 ? R(11, 7) : R(6, 3)) : 0; G.bn = 0; }, gust = () => (G.wn || 0) * (1 + (save.ld > 1 ? .4 : .15) * Math.sin(U.t.value * .9) * Math.sin(U.t.value * 2.3 + 1)),
  lift = (t, k) => { P.gnd = false; P.gt = 0; G.svc = 0; if (G.free) inp.th = Math.max(.6, inp.th); P.air = 0; P.yr = P.gs || 0; P.set = P.st = t; P.sk = k; P.safe = Math.max(P.safe, .6); tone(520, .25, .12, 980, 'triangle'); };
// the power slider: shown on the ground, on the way in, and all the time in free flight
const canThr = () => !!world && G.on && !G.dead && (P.gnd || P.air < 2.6 || !!P.gt && save.ld > 0 || !!G.free && !(P.gt && !save.ld)), thr = () => G.tank <= 0 ? 0 : inp.keys.KeyB ? 1 : inp.th, holding = () => thr() > (HOME.ship && P.gnd ? .6 : .08),
  vOf = t => 50 + 110 * Math.pow(t, 1.3), tOf = v => Math.pow(clamp((v - 50) / 110, 0, 1), 1 / 1.3), cOf = v => clamp((v - 60) / 155, 0, 1), VA = () => HOME.ship ? 74 : 86, homeD = () => Math.hypot(P.x - HX, P.s + HZ);
function park(msg) { // lined up and ready to go: end of the runway, or on the catapult
  Object.assign(P, HOME.ship ? { x: HX + 8, s: -(HZ - 60), yaw: 0 } : { x: HX, s: -(RUN.s - 70), yaw: 0 }, { y: HOME.y + GHT, v: 0, vx: 0, vy: 0, vs: 0, pitch: 0, roll: 0, yr: 0, ac: 0, gs: 0, air: 99, push: 0, gnd: true, gear: 1, gt: 1, wire: 0, up: 0, set: 0 }); pos.set(P.x, P.y, -P.s); camYaw = P.yaw; camP = 0; G.svc = 2; G.stop = 0; inp.th = 0; G.tank = 1; inp.held.clear(); if (msg) $('fade').classList.add('on'), setTimeout(() => $('fade').classList.remove('on'), 60);
}
function gear(d) { if (!world || P.gnd || G.dead || d === P.gt) return; P.gt = d; if (d) inp.th = save.ld ? tOf(P.v) : 0; else if (G.free) inp.th = Math.max(.55, cOf(P.v)); hiss(.5, 500, .25, 260); tone(d ? 300 : 420, .18, .1, d ? 220 : 560, 'triangle'); }
const canLand = () => world && G.on && !G.dead && !P.gnd && P.up <= 0 && P.air > 4 && (G.phase === 'fight' || G.phase === 'home' || G.phase === 'drill') && homeD() < 3200;
function touch1() { // wheels meet the runway or the deck
  const a = approach(), sink = -P.vy, off = Math.abs(a.l), er = Math.abs(a.e), ship = HOME.ship, L = save.ld, tough = L > 1 ? .8 : 1, bank = Math.abs(P.roll), puff = () => { for (const x of [-1.8, 1.8]) for (let i = 0; i < 6; i++) smoke.add(v1.set(P.x + x * Math.cos(P.yaw), P.y - 2, -P.s + x * Math.sin(P.yaw)), rv(6), 1.1, 1.5, 7, [.8, .8, .82], .55, 1); };
  const slam = L ? (ship ? 15 : 12.5) * tough : ship ? 17 : 15, hardAt = L ? (ship ? 10 : 7.5) * tough : ship ? 11 : 9, hard = sink > hardAt, fast = P.v - VA();
  G.shake = Math.min(1, .15 + sink / 18); hiss(.35, 2600, .5, 900); puff(); if (sink > slam) hurt(L ? 55 : 40, 'You hit the ground too hard.'); else if (hard) hurt(L ? 18 : 12, 'You hit the ground too hard.'); if (L && bank > .32) hurt(20, 'The wing hit the ground.'); if (G.dead || !P.gt) return;
  if (L && !ship && (fast > 15 || hard)) { G.bn = (G.bn || 0) + 1; P.y += .6; P.pitch = .075; P.up = .55; P.safe = Math.max(P.safe, .8); say('Bounced', fast > 15 ? 'Too fast. Slide the power down' : 'Too steep. Lift the nose sooner', 1.8); return; }
  P.gnd = true; P.roll = 0; P.yr = P.gs = P.ac = 0; P.air = 99; P.bolt = 0; G.svc = 0; G.stop = 0; const early = ship && a.d >= 50; P.wire = 0; if (ship) hookWire(a);
  G.gr = !ship && off > RUN.hw - 3 ? 0 : hard || L && (bank > .32 || er > .2 || G.bn > 1) ? 1 : sink < (L ? (ship ? 6 : 3.4) * tough : 5.2) && off < (ship ? 5 : 7) * (L ? .8 : 1) && er < .12 && (!L || !G.bn && Math.abs(fast) < 9) && (ship ? !early : Math.abs(a.d) < 190) ? 3 : 2; P.pitch = .03; }
function hookWire(a) { if (Math.abs(a.l) < [15, 12, 9][save.ld] && Math.abs(a.e) < .35 && a.d < 50 && a.d > -HOOK()) { P.wire = 1; tone(140, .7, .25, 60, 'sawtooth'); hiss(.8, 700, .5, 120); G.shake = Math.max(G.shake, .6); } else if (a.d <= -HOOK() && !P.bolt) { P.bolt = 1; G.gr = 0; say('Missed the wires', save.ld ? 'Full power and lift the nose' : 'Climb away and try again', 2.4); } }
const GRADE2 = ['Off the line', 'Rough landing', 'Good landing', 'Perfect landing'];
function roll2(dt) { // on the wheels: hold to go, let go to brake
  const ship = HOME.ship, go = holding(), A = HELP(), a = approach(), on = padY(P.x, -P.s) !== null, cat = ship && !P.wire && G.svc === 2; if (on) P.safe = Math.max(P.safe, .3);
  if (ship && !P.wire && !G.svc) hookWire(a); const pw = thr(); if (G.svc === 1) P.v = 0; else if (P.wire) P.v = Math.max(0, P.v - 42 * dt); else if (cat) { if (go && P.v < 1) { hiss(1.2, 1600, .8, 200); tone(90, 1, .3, 220, 'sawtooth'); } if (go || P.v > 1) { P.ac = lerp(P.ac || 0, 37, ease(4, dt)); P.v += P.ac * dt; G.shake = Math.max(G.shake, P.v < 14 ? .16 : .045); for (let i = 0; i < 2; i++) smoke.add(v1.set(P.x + R(3, -3), HOME.y + .4, -P.s + R(8)), rv(5), 1, 1.5, 7, WHITE, .5, 1); } }
  else if (ship) P.v = save.ld ? Math.max(58, P.v + (go ? 22 : -4) * dt) : Math.max(P.v, 78); else { const nose = clamp((inp.y - .25) / .35, 0, 1) * clamp((VR - 12 - P.v) / 10, 0, 1), ta = save.ld ? !on ? -24 : go ? lerp(13, 5.5, nose) * pw - 1.5 : -11 : go ? 21 * pw : on ? -17 : -32; P.ac = lerp(P.ac || 0, ta, ease(3, dt)); P.v = clamp(P.v + P.ac * dt, 0, 200); }
  if (save.ld && !ship && !on) { G.gr = 0; G.svc = G.svc === 2 ? 0 : G.svc; if (P.v > 22) { G.shake = Math.max(G.shake, .4); if ((P.rut = (P.rut || 0) - dt) <= 0) { P.rut = .5; P.safe = 0; say('Off the runway', 'Slide the power down', 1.4); hurt(9, 'You ran off the runway.'); if (G.dead || !P.gnd || G.svc === 2) return; } } }
  if (!cat) { P.gs = lerp(P.gs || 0, inp.x * (save.ld ? .34 : .5) * Math.min(1, P.v / 30), ease(7, dt)); P.yaw += (P.gs - (ship ? 0 : gust() * .0062 * smooth(P.v, 8, 30))) * dt; if (on && !ship) { const h = Math.abs(wrap(P.yaw)) < 1.57 ? 0 : Math.PI, l = (P.x - HX) * Math.cos(h); P.yaw += clamp(wrap(h - clamp(l / 90, -.25, .25) - P.yaw), -.3, .3) * (save.ld ? A : .5 + A) * (1 - Math.abs(inp.x) * .7) * Math.min(1, P.v / 20) * dt; } }
  P.roll = lerp(P.roll, 0, ease(6, dt)); P.pitch = lerp(P.pitch, ship ? save.ld ? clamp(inp.y, 0, .5) * .2 * clamp((P.v - 40) / 40, 0, 1) : 0 : save.ld ? clamp(inp.y, 0, .6) * .26 * smooth(P.v, VR - 28, VR - 4) : go ? .1 * smooth(P.v, 58, 76) : 0, ease(2.4, dt)); const over = padY(P.x, -P.s) === null && ship;
  if (save.ld) { if (!P.wire && over) { lift(2.6, 14); return; } if (!ship && on && P.v > VR && P.pitch > .045 && inp.y > .15) { lift(1.6, 0); return; } } else
  if (!P.wire && (over || !ship && P.v > 74 && go && (inp.y > .1 || P.v > 92))) { P.gnd = false; P.up = 2.6; P.gt = 0; G.svc = 0; P.air = 0; P.yr = P.gs || 0; if (G.free) inp.th = Math.max(.6, inp.th); G.bf = Math.max(G.bf, .6); tone(520, .25, .12, 980, 'triangle'); return; }
  if (P.v < 1.2 && (!go || ship || save.ld && !on) && !G.svc) { P.v = 0; if ((G.stop += dt) > .5) service(); }
}
function service() { // ground crew: full repair, full load
  G.svc = 1; P.wire = 0; inp.th = 0; const j = G.jet, g = G.gr | 0; breeze(); Object.assign(G, { hull: j.hull, sh: j.shield, fl: j.flares, ms: j.msl, bf: 1, bl: 0, lc: 0 }); const cash = Math.round([0, 25, 50, 80][g] * [1, 1.5, 2][save.ld]); G.landed = (G.landed || 0) + (g ? 1 : 0); if (G.phase !== 'drill') { if (cash) earn(cash); G.score += [0, 150, 300, 500][g]; }
  $('msg').textContent = ''; say(GRADE2[g], cash && G.phase !== 'drill' ? `Repaired, rearmed, refueled. ${cash} salvage` : 'Repaired, rearmed, refueled', 2.6); tone(620, .3, .2, 1400, 'triangle'); G.wait = 2;
}
function apart(dt) { // airliners on crossing routes change height to keep clear of each other
  const L = G.ln; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.g || b.g || a.hurt || b.hurt) continue; const y = a.p.y - b.p.y; if (Math.abs(y) > 130 || Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) > 620) continue; const u = y >= 0 ? 1 : -1; for (const [o, k] of [[a, u], [b, -u]]) if (!o.job && (k > 0 ? o.p.y < 1000 : o.p.y > 260)) { const m = k * 17 * dt; o.p.y += m; if (o.alt !== undefined) o.alt += m; } }
}
function baseStep(dt) { if (!G.attract) apart(dt); // gear, moving deck, landing lights
  P.up = Math.max(0, (P.up || 0) - dt); P.air = P.gnd ? 99 : Math.min(99, P.air + dt); P.set = Math.max(0, (P.set || 0) - dt); if (HOME.ship && HOME.deck) { HOME.y = 22 + (save.ld > 1 ? 1.7 : .8) * Math.sin(U.t.value * .55) + .35 * Math.sin(U.t.value * .93); HOME.deck.position.y = HOME.y; HOME.esc.forEach((m, i) => { m.position.y = .5 * Math.sin(U.t.value * .8 + i * 2); m.rotation.z = .02 * Math.sin(U.t.value * .6 + i); }); }
  P.gear = clamp(P.gear + Math.sign(P.gt - P.gear) * dt * (P.gt ? 1.4 : .65), 0, 1); if (Math.abs(P.gt - P.gear) < dt * 1.5) P.gear = P.gt; gearM.visible = P.gear > .02; gearM.scale.set(1, Math.max(.05, P.gear), 1); hookM.visible = HOME.ship && P.gear > .5 && !(P.gnd && G.svc);
  if (G.wait > 0 && (G.wait -= dt) <= 0) { if (G.phase === 'home') { G.based = true; G.phase = 'clear'; G.pt = 9; } else if (P.gnd) { park(1); cueTake(3); } }
  if (homeD() < 4200 && !G.attract) { const a = approach(), w = (P.y - HOME.y - GHT) / Math.max(60, a.d), rx = Math.cos(a.h), rz = Math.sin(a.h); for (let i = 0; i < 4; i++) { const o = -(HOME.ship ? 20 : 34) - i * 3.4, up = w > GLIDE + (i - 1.5) * .012; v1.set(a.x + rx * o, HOME.y + .8, a.z + rz * o); glow.add(v1, v2.set(0, 0, 0), .03, clamp(a.d / 260, 1.4, 6), 1, up ? [1, 1, 1] : [1, .1, .08], .9); } } // white means high, red means low
}
const GO = () => touch ? 'Slide the power up to take off' : 'Slide the power up, or hold B, to take off', cueTake = t => say('', GO(), t);
function cue() { // one line of advice, or nothing
  if (!world || G.dead || G.phase === 'clear' || G.phase === 'failed') return ''; if (save.ld) { if (P.gnd && P.v > 2 && G.svc !== 1 && !P.wire) { if (HOME.ship) return G.svc === 2 ? 'Lift the nose' : ''; if (!holding()) return G.svc === 2 ? 'Slide the power up' : 'Braking'; if (!G.svc && thr() < .6) return 'Slide the power down to brake'; return P.v > VR ? 'Lift the nose now' : P.v > VR - 14 ? 'Get ready' : inp.y > .35 ? 'Too early. Nose down' : 'Steer straight'; } if (P.set > 0 && !P.gnd) return inp.y > .25 ? '' : 'Lift the nose'; if (P.gt && !P.gnd) { const v = P.v - VA(), d = approach().d; if (v < -8) return G.tank > 0 ? 'Too slow. Add power' : 'Too slow. Nose down'; if (v > 14 && d < 1000) return 'Too fast. Less power'; } }
  if (P.gnd) return G.svc === 2 && P.v < 2 ? GO() : P.v > 2 && !G.svc && !P.wire && !HOME.ship && !holding() ? 'Braking' : '';
  if (P.gt) { const a = approach(), y = P.y - HOME.y - GHT; if (!a.ok) return 'Turn toward the runway marker'; if (a.d < 60) return y > 25 ? save.ld ? 'Too far along. Tap Go around' : 'Too far along. Hold to go around' : 'Lift the nose gently'; const h = y - a.d * GLIDE, k = a.l + Math.sin(-a.e) * a.d * .25; return Math.abs(k) > 14 + a.d * .04 ? (k > 0 ? 'Go left' : 'Go right') : h > 12 + a.d * .025 ? 'Too high' : h < -8 - a.d * .018 ? 'Too low' : 'On course'; }
  if (G.tank <= 0 && !P.gt) return P.v < 80 ? 'Nose down to keep your speed' : 'Out of fuel. Glide to the base'; if (G.free) return P.v < 76 && P.set <= 0 && P.air > 4 ? 'Too slow. Add power' : ''; return G.phase === 'home' || G.phase === 'drill' ? homeD() < 3200 ? 'Tap Land when you are ready' : 'Fly back to base' : '';
}
// airliners use the same runway: land, taxi back, take off again
const TAXI = [[1832, 381], [1890, 400], [1890, 1085]], clearRw = () => !(P.gnd || P.gt || G.phase === 'home') && G.phase !== 'intro';
function job(a, dt) {
  const go = (x, z, r, v, k) => { const t = wrap(Math.atan2(x - a.p.x, a.p.z - z) - a.yaw); a.yr = lerp(a.yr, clamp(t * 1.4, -r, r), ease(a.g ? 5 : 1.2, dt)); a.yaw += a.yr * dt; a.sp += clamp(v - a.sp, -(k || 6) * dt, (k || 6) * dt); }, gy2 = RUN.y + LG, climb = (y, r) => { a.p.y += clamp(y - a.p.y, -r * dt, r * dt); }; a.pt = 0; a.g = false;
  if (a.job === 'down') { const w = a.leg ? [3000, 2450, 230] : [3000, -400, 330]; go(w[0], w[1], .2, 105); climb(w[2], 9); if (Math.hypot(a.p.x - w[0], a.p.z - w[1]) < 220 || a.leg && a.p.z > 2450) { if (a.leg) { a.job = 'turn'; } else a.leg = 1; } }
  else if (a.job === 'turn') { a.yr = lerp(a.yr, .165, ease(1.2, dt)); a.yaw += a.yr * dt; a.sp += clamp(96 - a.sp, -4 * dt, 4 * dt); climb(150, 7); if (Math.abs(wrap(a.yaw)) < .35) a.job = 'final'; }
  else if (a.job === 'final') { const d = a.p.z - (RUN.s - 180); go(HX, a.p.z - Math.max(180, Math.min(420, d)), .2, 82, 4); climb(gy2 + Math.max(0, d) * GLIDE, 9); a.pt = d < 90 ? .05 : .01; if (d > 250 && !clearRw() || d < -70 && a.p.y > gy2 + .4) { a.job = null; a.g = false; } else if (a.p.y <= gy2 + .4) { a.p.y = gy2; a.job = 'roll'; for (const x of [-4, 4]) for (let i = 0; i < 5; i++) smoke.add(v1.set(a.p.x + x, RUN.y + .5, a.p.z), rv(6), 1.2, 2, 9, [.8, .8, .82], .5, 1); } }
  else if (a.job === 'roll') { a.g = true; a.p.y = gy2; go(HX, a.p.z - 200, .1, 17, 6.5); if (a.p.z < 440) { a.job = 'taxi'; a.leg = 0; } }
  else if (a.job === 'taxi') { a.g = true; a.p.y = gy2 - .2; const w = TAXI[a.leg]; go(w[0], w[1], .6, a.leg === 1 || a.leg === 2 && a.p.z < 1040 ? 21 : 11, 4); if (Math.hypot(a.p.x - w[0], a.p.z - w[1]) < 22 && ++a.leg >= TAXI.length) a.job = 'hold'; }
  else if (a.job === 'hold') { a.g = true; a.p.y = gy2 - .2; a.sp = Math.max(0, a.sp - 8 * dt); a.yr = 0; if (clearRw() && G.pt > 6 && !(homeD() < 1500 && P.y < 250) && !G.ln.some(o => o !== a && /final|roll|line|tko/.test(o.job) && (o.job !== 'final' || o.p.z < 2200))) { a.job = 'line'; a.leg = 0; } }
  else if (a.job === 'line') { a.g = true; a.p.y = gy2; if (!a.leg) { go(1877, 1157, .6, 10, 4); if (Math.hypot(a.p.x - 1877, a.p.z - 1157) < 20) a.leg = 1; } else if (a.p.x > HX + 24 || Math.abs(wrap(a.yaw)) > .5) { go(HX - 2, a.p.z - 28, .6, 9, 4); } else { go(HX, a.p.z - 120, .3, 9, 4); if (Math.abs(wrap(a.yaw)) < .06) a.job = 'tko'; } }
  else if (a.job === 'tko') { a.g = a.p.y < gy2 + 1; go(HX, a.p.z - 300, .1, 105, 8); if (a.sp > 76) { a.p.y += Math.min(13, (a.sp - 74) * .8) * dt; a.pt = .16; } if (a.p.y > 190) { a.job = null; spot(a.wp, 0, 500, EDGE - 900, a.alt, a.alt); } }
  a.p.x += Math.sin(a.yaw) * a.sp * dt; a.p.z -= Math.cos(a.yaw) * a.sp * dt; return a.g ? 0 : -a.yr * 1.7;
}
function tower(dt) { // sends the next airliner in
  if (HOME.ship || !G.ln.length) return; if ((G.tw = (G.tw || 0) - dt) > 0 || !clearRw() || G.ln.filter(a => a.job).length > 1) return; const a = G.ln.filter(a => !a.job && !a.hurt).sort((p, q) => Math.hypot(p.p.x - 3000, p.p.z + 400) - Math.hypot(q.p.x - 3000, q.p.z + 400))[0]; if (a) { a.job = 'down'; a.leg = 0; G.tw = 45; }
}
/* ---------- landing practice: no enemies, no score ---------- */
function drill(ship) {
  clear(); G.round = 0; begin(1); const p = G.plan = { type: 'drill', foe: 'MiG-29', air: 1, jets: 0, bombers: 0, boss: false, sam: false, reg: ship ? 3 : 0, sky: ship ? 9 : 0, lap: 0, need: 0 };
  Object.assign(G, { phase: 'drill', drill: ship ? 2 : 1, pt: 0, city: 100, medals: null, landed: 0, ln: [], lnN: 0, lw: '', fl: G.jet.flares, ms: G.jet.msl, sh: G.jet.shield }); time = p.sky; setWorld(1, p.reg); setWeather(); light(1); bakeSky(); start2(); populate(); say(ship ? 'Carrier landing' : 'Runway landing', save.ld ? 'Use the slider for speed' : 'Fly through the boxes', 4); show('play');
}
function start2() { const a = approach(HX, HZ + 2500, 0), d = 2300; Object.assign(P, { x: a.x - Math.sin(a.h) * d, s: -(a.z + Math.cos(a.h) * d), y: HOME.y + 150, yaw: a.h, pitch: 0, roll: 0, yr: 0, v: 130, push: 0, safe: 1, air: 99, gnd: false, gear: 0, gt: 0, up: 0, wire: 0, set: 0 }); camYaw = P.yaw; camP = 0; G.svc = 0; G.tank = 1; breeze(); }

/* ---------- free flight: no enemies, no clock ---------- */
const SKIES = [['Clear day', [1, 5, 7, 9]], ['Sunrise', [0, 0, 0, 0]], ['Sunset', [2, 2, 2, 2]], ['Night', [3, 3, 3, 3]], ['Storm', [10, 6, 8, 10], ['rain', 'sand', 'snow', 'rain']]];
function wander(reg = save.fr[0], sk = save.fr[1], air = save.fr[2]) {
  clear(); G.round = 0; begin(1); const S = SKIES[sk] || SKIES[0], p = G.plan = { type: 'drill', foe: 'MiG-29', air: 1, jets: 0, bombers: 0, boss: false, sam: false, reg, sky: S[1][reg], lap: 0, need: 0 };
  Object.assign(G, { phase: 'drill', drill: 3, free: 1, pt: 0, city: 100, medals: null, landed: 0, ln: [], lnN: 0, lw: '', fl: G.jet.flares, ms: G.jet.msl, sh: G.jet.shield }); time = p.sky; setWorld(1, reg); setWeather(S[2] && S[2][reg]); light(1); bakeSky(); breeze(); if (air) aloft(); else park(); populate(); say('Free flight', air ? 'Go anywhere. The slider sets your speed' : touch ? 'Slide the power up to take off' : GO(), 4); show('play');
}
function aloft() { Object.assign(P, { x: 0, s: -2800, y: 360, yaw: 0, pitch: 0, roll: 0, yr: 0, v: 150, push: 0, safe: 2, air: 99, gnd: false, gear: 0, gt: 0, up: 0, wire: 0, set: 0 }); pos.set(P.x, P.y, -P.s); camYaw = camP = 0; G.svc = 0; G.tank = 1; inp.th = cOf(150); }

/* ---------- the view from the seat ---------- */
// built at four times life size round the eye, so the near edge of the view never cuts into it
const CK = new T.Group(), CKS = 4, EYES = [[0, 1.12, -4.5], [0, 1.28, -5], [0, 1.2, -4.1], [0, 1.25, -5.3], [0, 1.2, -5.1]]; CK.visible = false; scene.add(CK);
const inSeat = () => !!save.view && G.on && !G.dead && !G.attract;
const mfd = (() => { const c = document.createElement('canvas'); c.width = 576; c.height = 192; const t = new T.CanvasTexture(c); t.minFilter = T.LinearFilter; t.generateMipmaps = false; return { c, g: c.getContext('2d'), t, w: 0 }; })();
const bows = [];
{ // dashboard: a hood with a raised middle, and the panel under it
  const N = 28, q = [], cl = [], ix = [], lip = x => -.198 + .022 * (1 - smooth(Math.abs(x), .16, .34)) - .05 * x * x - .035 * smooth(Math.abs(x), .5, 1), HOOD = [.030, .032, .034], EDG = [.055, .058, .062], PAN = [.085, .095, .105], LOW = [.05, .055, .06];
  const rows = x => { const y = lip(x), z = -.74 - .05 * (1 - x * x * .5); return [[y - .012, -1.55, HOOD], [y + .004, z - .25, HOOD], [y, z, EDG], [y - .022, z + .012, EDG], [y - .03, z - .05, LOW], [y - .3, z - .02, PAN], [y - .75, z + .12, LOW]]; };
  for (let i = 0; i <= N; i++) { const x = (i / N * 2 - 1) * 1.25; for (const r of rows(x)) { q.push(x, r[0], r[1]); cl.push(...r[2]); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j, b = a + 7; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cl, 3)); g.setIndex(ix); g.computeVertexNormals(); CK.add(new T.Mesh(g, matte));
  class Fine extends Build { tri(a, b, c, k) { const r = this.ref, m = v => v.map(n => n * 20); if (Array.isArray(r)) this.ref = m(r); super.tri(m(a), m(b), m(c), k); this.ref = r; } done() { return super.done().scale(.05, .05, .05); } }
  const b = new Fine(), D = '#15181a', F = '#3a4045', K = '#23282c';
  for (const s of [-1, 1]) { b.slab([[s * .66, -.4, -1.35], [s * .9, -.36, -1.35], [s * .86, -.34, .3], [s * .6, -.38, .3]], [0, .07, 0], K); b.slab([[s * .672, -.33, -1.35], [s * .7, -.325, -1.35], [s * .66, -.305, .3], [s * .632, -.31, .3]], [0, .02, 0], F); b.slab([[s * .118, -.19, -.785], [s * .128, -.19, -.785], [s * .128, .1, -.845], [s * .118, .1, -.845]], [0, 0, .016], D); }
  b.slab([[-.13, -.196, -.8], [.13, -.196, -.8], [.13, -.196, -.66 - .1], [-.13, -.196, -.76]], [0, .02, 0], D); for (const x of [-.285, 0, .285]) { b.box(x, -.335, -.762, .116, .1, .006, D); for (let i = 0; i < 5; i++) for (const y of [-.2425, -.4275]) b.box(x - .08 + i * .04, y, -.755, .009, .0045, .004, '#59626a'); }
  const m = new T.Mesh(b.done(), matte); CK.add(m);
  [-.285, 0, .285].forEach((x, i) => { const p = new T.PlaneGeometry(.2, .165), u = p.attributes.uv; for (let k = 0; k < 4; k++) u.setX(k, (u.getX(k) + i) / 3); const s = new T.Mesh(p, new T.MeshBasicMaterial({ map: mfd.t })); s.position.set(x, -.335, -.7545); CK.add(s); });
  const gl2 = new T.Mesh(new T.PlaneGeometry(.236, .29), new T.MeshBasicMaterial({ color: 0x6dffb0, transparent: true, opacity: .045, depthWrite: false, side: T.DoubleSide })); gl2.position.set(0, -.045, -.815); gl2.rotation.x = -.2; CK.add(gl2);
  const arch = (w, h, y, z, t, tilt) => { const a = new T.Mesh(new T.TorusGeometry(1, t, 6, 44, Math.PI), new T.MeshStandardMaterial({ color: 0x23282c, roughness: .8, metalness: .1 })); a.scale.set(w, h, .9); a.position.set(0, y, z); a.rotation.x = tilt; return a; };
  const set = (...a) => { const g = new T.Group(); g.add(...a); CK.add(g); bows.push(g); return g; };
  set(arch(.74, .7, -.3, -1.02, .034, .25)); const pst = new Fine(); for (const s of [-1, 1]) pst.slab([[s * .3, -.2, -1.1], [s * .33, -.2, -1.1], [s * .285, .62, -.9], [s * .255, .62, -.9]], [0, 0, .03], '#2c3236'); set(arch(.72, .68, -.3, -.98, .05, .2), new T.Mesh(pst.done(), matte)); set(arch(.8, .98, -.36, -.34, .02, .1)); set(arch(.7, .7, -.3, -1.08, .038, .35)); set(arch(.84, .98, -.36, -.3, .02, .1));
  CK.traverse(o => { o.frustumCulled = false; });
}
function screens() { // three little displays: engines, horizon, radar
  const g = mfd.g, H1 = '#7dffb2', A1 = '#ffc46b', D1 = '#04100c'; g.fillStyle = D1; g.fillRect(0, 0, 576, 192); const txt = (s, x, y, c = H1, z = 26, a = 'center') => { g.font = `700 ${z}px 'Saira Semi Condensed',sans-serif`; g.textAlign = a; g.fillStyle = c; g.fillText(s, x, y); };
  const pw = P.gnd || G.free || P.gt ? clamp(canThr() ? thr() : .35, 0, 1) : G.ab ? 1.2 : .7; const col2 = (x, n, k, f) => { txt(n, x, 34, H1, 18); g.strokeStyle = H1; g.lineWidth = 3; g.strokeRect(x - 12, 46, 24, 120); const h = clamp(k, 0, 1) * 114; g.fillStyle = f; g.fillRect(x - 9, 163 - h, 18, h); }; col2(30, 'PWR', G.tank > 0 ? pw : 0, pw > 1 ? A1 : H1); col2(78, 'FUEL', G.tank, G.tank <= .25 ? '#ff6b4a' : A1);
  txt('SPEED', 144, 34, H1, 20); txt(Math.round(P.v * 3.2), 144, 72, '#fff', 34); txt('HULL', 144, 112, H1, 20); const hp = Math.max(0, Math.round(G.hull / G.jet.hull * 100)); txt(hp + '%', 144, 148, hp < 35 ? '#ff6b4a' : '#fff', 32); txt(P.gt ? 'WHEELS' : '', 144, 180, A1, 20);
  g.save(); g.beginPath(); g.rect(194, 2, 188, 188); g.clip(); g.translate(288, 96); g.rotate(P.roll); const py = P.pitch * 190; g.fillStyle = '#2f7fc4'; g.fillRect(-170, -420 + py, 340, 420); g.fillStyle = '#7a4f2c'; g.fillRect(-170, py, 340, 420); g.fillStyle = '#fff'; g.fillRect(-170, py - 1.5, 340, 3); for (const a of [-20, -10, 10, 20]) g.fillRect(a % 20 ? -22 : -38, py - a * D2R * 190 - 1, a % 20 ? 44 : 76, 2); g.restore(); g.fillStyle = A1; g.fillRect(226, 94, 42, 5); g.fillRect(308, 94, 42, 5); g.fillRect(284, 93, 8, 8);
  g.save(); g.beginPath(); g.rect(386, 2, 188, 188); g.clip(); const cx = 480, cy = 128, k = 88 / 2300, c = Math.cos(P.yaw), s = Math.sin(P.yaw); g.strokeStyle = '#2c8f62'; g.lineWidth = 2; for (const r of [45, 88, 132]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); } const dot = (x, z, r, f) => { const dx = x - P.x, dz = z + P.s; g.fillStyle = f; g.beginPath(); g.arc(cx + (dx * c + dz * s) * k, cy + (-dx * s + dz * c) * k, r, 0, 7); g.fill(); };
  if (world) dot(HX, HZ, 7, '#fff'); for (const a of G.ln) dot(a.p.x, a.p.z, 5, '#7cc4ff'); for (const f of foes) dot(f.p.x, f.p.z, 6, '#ff5f8f'); g.fillStyle = H1; g.beginPath(); g.moveTo(cx, cy - 11); g.lineTo(cx + 8, cy + 8); g.lineTo(cx - 8, cy + 8); g.fill(); g.restore(); mfd.t.needsUpdate = true;
}
function seat(dt, sh) { // puts the eye in the jet
  const e = EYES[save.jet], rl = body.rotation.z; qS.setFromEuler(body.rotation); cam.position.set(e[0], e[1], e[2]).applyQuaternion(qS).add(pos); eS.set(P.pitch, -P.yaw, calm ? P.roll * .35 : Math.abs(rl - P.roll) > .01 ? rl : P.roll * .85, 'YXZ'); cam.quaternion.setFromEuler(eS); cam.up.set(0, 1, 0); camYaw = P.yaw; camP = P.pitch;
  const t = dt > 0 ? ease(6, dt) : 1, n = sh * .012; hd[0] = lerp(hd[0], calm ? 0 : clamp(P.yr * .018, -.03, .03), t); hd[1] = lerp(hd[1], calm ? 0 : clamp(-inp.y * .014 + (P.gnd && P.v > 15 ? Math.sin(U.t.value * 31) * .002 : 0), -.03, .03), t); if (n) { cam.rotateX(R(n, -n)); cam.rotateY(R(n, -n)); }
}
const qS = new T.Quaternion(), eS = new T.Euler(), hd = [0, 0];
function seatIn() { // just before the picture is drawn: swap the jet for its cockpit
  CK.visible = true; body.visible = false; const k = Math.tan(cam.fov * D2R / 2) / Math.tan(baseFov * D2R / 2); CK.quaternion.copy(cam.quaternion); CK.scale.set(CKS * k, CKS * k, CKS); CK.position.set(hd[0] * CKS, hd[1] * CKS, 0).applyQuaternion(cam.quaternion).add(cam.position); bows.forEach((b, i) => b.visible = i === save.jet); if (U.t.value - mfd.w > .11 || U.t.value < mfd.w) { mfd.w = U.t.value; screens(); }
}
function glass() { // green lines on the glass: pitch ladder, speed and height
  const f = vh / 2 / Math.tan(cam.fov * D2R / 2), gw = Math.max(58, f * .17), gh = f * .19, cx = vw / 2, cy = vh / 2, c = '#8dffb8'; hc.save(); hc.beginPath(); hc.rect(cx - gw, cy - gh, gw * 2, gh * 2.05); hc.clip(); hc.strokeStyle = c; hc.fillStyle = c; hc.globalAlpha = .85; hc.font = "700 11px 'Saira Semi Condensed',sans-serif"; hc.textAlign = 'left';
  const a0 = Math.round(P.pitch / D2R / 5) * 5; for (let a = a0 - 15; a <= a0 + 15; a += 5) { const ray = y => { const r = a * D2R, q = P.yaw + y; return proj(v1.set(Math.sin(q) * Math.cos(r), Math.sin(r), -Math.cos(q) * Math.cos(r)).multiplyScalar(900).add(cam.position)); }, l = ray(-.02), r = ray(.02), dx = r.x - l.x, dy = r.y - l.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, mx = (l.x + r.x) / 2, my = (l.y + r.y) / 2, o = a ? gw * .36 : gw * .3, w = a ? gw * .24 : gw * .7; hc.lineWidth = a ? 1.5 : 2; hc.setLineDash(a < 0 ? [5, 4] : []); hc.beginPath(); for (const s of [-1, 1]) { hc.moveTo(mx + ux * o * s, my + uy * o * s); hc.lineTo(mx + ux * (o + w) * s, my + uy * (o + w) * s); } hc.stroke(); if (a) hc.fillText(Math.abs(a), mx + ux * (o + w + 3), my + uy * (o + w + 3) + 4); }
  hc.restore(); const bx = (x, t, al) => { hc.font = "700 15px 'Saira Semi Condensed',sans-serif"; hc.textAlign = al; hc.lineWidth = 3; hc.strokeStyle = '#06281ab0'; hc.strokeText(t, x, cy + 5); hc.fillStyle = c; hc.fillText(t, x, cy + 5); }; bx(cx - gw - 7, `${Math.round(P.v * 3.2)}`, 'right'); bx(cx + gw + 7, `${Math.max(0, Math.round(P.y - floorY(P.x, P.s, P.y) - (P.gt || P.gnd ? GHT : 0)))}`, 'left');
}
const view = n => { save.view = n === undefined ? save.view ? 0 : 1 : n; store(); const on = !!save.view; $('view').classList.toggle('on', on); $('view').setAttribute('aria-label', on ? 'Show the jet from behind' : 'Show the cockpit'); hd[0] = hd[1] = 0; prevPos.set(1e9, 0, 0); };

/* ---------- a flight ---------- */
function clear() { Object.assign(P, { gnd: false, gear: 0, gt: 0, wire: 0, up: 0 }); gearM.visible = hookM.visible = false; G.wait = 0; for (const f of foes) free(f.k, f.m); for (const r of rockets) free('rk', r.m); foes = []; rockets = []; shots = []; flares = []; orbs = []; for (const b of [...mine2, bossBeam]) b.off(); bubble.material.opacity = 0; ally.visible = false; for (const m of gateMesh) m.visible = false; G.ally = null; G.gates = []; for (const a of G.ln || []) free('air', a.m); G.ln = []; }
function begin(dr) {
  clear(); setWorld(0); inp.mouse = inp.drag = null; inp.held.clear(); const j = dress(); Object.assign(P, { s: 0, x: C(0), y: 62, yaw: 0, pitch: 0, roll: 0, yr: 0, v: 150, push: 0, air: 99, safe: 3, vx: 0, vy: 0, vs: 150 });
  Object.assign(G, { on: true, paused: false, attract: false, dead: 0, hull: j.hull, flT: 0, flCd: 0, msT: 0, msCd: 0, lz: 0, lc: 0, lg: 0, sm: 0, slow: 0, roll: 0, rollCd: 0, rdir: 1, boost: 0, bf: 1, bl: 0, tank: 1, tl: 0, bw: 0, bk: 0, ab: false, cr: 150, mc: 0, shT: 9, bub: 0, score: 0, cash: 0, kills: 0, decoy: 0, rings: 0, chain: 0, chainT: 0, dist: 0, tail: 0, shake: 0, flash: 0, gun: 0, side: 1, lock: 0, tgt: null, radar: 0, beep: 0, t: 0, low: 0, why: '', w: null });
  terrain(true); camYaw = 0; body.visible = true; if (gy.live) { pickAngle(); level(); } G.based = G.skip = false; G.drill = G.free = 0; if (dr) return; startRound(clamp(save.start, 1, save.reach)); light(1); show('play');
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
  G.hull = Math.min(j.hull, G.hull + 18); G.fl = j.flares; G.ms = j.msl; G.sh = j.shield; G.tank = Math.min(1, G.tank + .4); if (G.lz <= 0) G.lc = 0; G.rings++; earn(10); points(150, 'Resupplied'); tone(620, .28, .2, 1500, 'triangle');
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; glow.add(v1.set(x + Math.cos(a) * 14, y + Math.sin(a) * 14, z), v2.set(Math.cos(a) * 30 + P.vx, Math.sin(a) * 30, -P.vs * .9), .7, 7, 1, TEAL); }
}
const FUEL = 360; // seconds of ordinary flying in a full tank
function burn(dt, ab) {
  if (!save.fu) { G.tank = 1; return; } if (G.svc === 1 && P.gnd) { G.tank = Math.min(1, G.tank + dt / 1.5); return; } if (G.phase === 'clear' || G.phase === 'failed') return;
  const t = thr(), k = ab ? 5 : P.gnd ? t > .04 ? .2 + 1.3 * t : 0 : power() ? .35 + .9 * t : G.free ? .35 + 1.1 * t : 1, old = G.tank; G.tank = Math.max(0, G.tank - dt * k / FUEL); if (G.tank > .3) G.tl = 0;
  if (G.tank <= .25 && !G.tl) { G.tl = 1; say('Low fuel', world ? 'Land, or fly through a teal ring' : 'Fly through a teal ring', 3); tone(420, .25, .16, 330, 'square'); } if (!G.tank && old > 0) { say('Out of fuel', world ? 'Nose down and glide to the base' : 'Fly through a teal ring', 3.4); hiss(1.1, 900, .5, 90); tone(300, .6, .2, 110, 'sawtooth'); }
}
function step(dt) {
  const real = dt; if (G.on && G.slow > 0) { G.slow = Math.max(0, G.slow - dt); dt *= .35; } const kt = G.on && G.slow > 0 ? 1.7 : 1;
  U.t.value += dt; const auto = G.attract;
  if (auto) { const a = Math.atan(slope(P.s + 60)); inp.x = clamp(((C(P.s + 90) - P.x) / 90 - Math.tan(P.yaw)) * 1.5, -.8, .8); inp.y = clamp((88 + 22 * Math.sin(P.s / 400) - P.y) / 40, -.6, .6); P.yaw += (a - P.yaw) * ease(1, dt); } else steer(dt);
  /* flight */
  const j = G.jet || JETS[save.jet]; const want = G.on && !G.dead && !G.paused && !(canThr() && !(G.free && !P.gt && !P.gnd)) && pressing(); if (!want) G.bl = 0; if (want && P.gt && !P.gnd && P.gear > .9 && !save.ld) gear(0); const ab = want && !P.gnd && !power() && !G.bl && G.bf > 0 && G.tank > 0; // afterburner: six seconds, then nine to refill
  if (ab !== !!G.ab) { G.ab = ab; if (ab) { hiss(.9, 900, .5, 2600); if (!calm) G.shake = Math.max(G.shake || 0, .35); } }
  if (ab) { G.bf = Math.max(0, G.bf - dt / 6); G.bw = .7; if (!G.bf) G.bl = 1; } else if (G.on && (G.bw = (G.bw || 0) - dt) <= 0) G.bf = Math.min(1, G.bf + dt / 9); G.bk = lerp(G.bk || 0, ab ? 1 : P.gnd ? G.svc !== 1 && !P.wire && holding() ? thr() : 0 : power() ? .7 * thr() : Math.max(G.free ? .35 * thr() : 0, P.air < 4 ? .95 * (1 - P.air / 4) : 0), ease(ab ? 3.4 : 2.2, dt));
  if (G.on && !G.dead) burn(dt, ab); const v0 = P.v, dry = !G.tank && G.on && !auto; G.cr = (auto ? 120 : Math.min(205, 146 + Math.min(9, G.round || 1) * 6)) * j.speed; if (dry && !P.gnd) P.v = clamp(P.v + clamp(((world ? 64 - fwd.y * 260 : 95) - P.v) * .14, -9, 9) * dt, 44, 200); else if (power() && !auto) P.v = clamp(P.v + clamp((vOf(thr()) - P.v) * .5, -10, 12) * dt, 48, 210); else if (!P.gnd) P.v = lerp(P.v, P.gt && !auto ? VA() : (G.free ? 60 + 155 * thr() : G.cr) * (1 + .42 * (G.on ? G.boost || 0 : 0) + (ab ? .8 : 0)), ease(ab ? 1.9 : G.boost > .2 ? 1.6 : G.bk > .1 ? 1.1 : .6, dt)); if (P.air < 3.5 && P.v > v0) P.v = Math.min(P.v, v0 + lerp(HOME.ship ? 24 : 12, 70, smooth(P.air, .2, 3.5)) * (ab ? 1.6 : 1) * dt); if (G.boost) G.boost = Math.max(0, G.boost - dt * .45);
  if (G.dead) { G.dead += dt; P.roll += dt * 5; P.pitch = lerp(P.pitch, -.5, ease(1, dt)); P.v = lerp(P.v, 40, ease(1.4, dt)); body.visible = G.dead < .15; if (G.dead > 2.1) { finish(); return; } }
  else if (P.gnd) roll2(dt);
  else if (world) { // free flight: tilt sets how fast the nose swings round, so you can turn all the way about
    let want = inp.x * 1.08 * j.turn * kt * (P.gt ? .62 : 1), pt = inp.y * .85; if (P.up > 0 && !save.ld) pt = Math.max(pt, .15); if (P.gt) { // wheels down: gentler controls, and some help holding the line
      const a = approach(), A = HELP(); pt = inp.y * .45; if (a.ok && a.d > (HOME.ship ? -40 : -700)) { const des = a.h - clamp(a.l / (220 + Math.max(0, a.d) * .3), -.45, .45), y = P.y - HOME.y - GHT; let q = clamp(-GLIDE + (Math.max(0, a.d) * GLIDE - y) / 170, -.22, .14); if (y < 6 && !HOME.ship) q = Math.max(q, -.045); want += clamp(wrap(des - P.yaw) * 1.7, -.5, .5) * A * (1 - Math.abs(inp.x) * .75); pt += q * A * (1 - Math.abs(inp.y) * .8); if (y < 9 && !save.ld) pt = Math.max(pt, -.1); } if (save.ld && P.v < VA() * .76) { pt = Math.min(pt, -.22); G.shake = Math.max(G.shake, .3); } }
    const l = Math.hypot(P.x, P.s); if (l > EDGE + 120) want = clamp(wrap(Math.atan2(-P.x, -P.s) - P.yaw) * 2, -1.6, 1.6);
    P.yr = lerp(P.yr, want, ease(4.2 * kt, dt)); P.yaw += P.yr * dt; P.pitch = lerp(P.pitch, pt, ease(2.8 * j.turn * kt * (HOME.ship ? 1 : lerp(.4, 1, smooth(P.air, 0, 2.4))), dt)); P.roll = lerp(P.roll, -P.yr * 1.15, ease(lerp(2, 6, smooth(P.air, 0, 2)), dt));
  } else {
    const base = Math.atan(slope(P.s + 30)) * (auto ? 1 : .72); P.yaw = lerp(P.yaw, base + inp.x * .82 * Math.min(1.1, j.turn), ease(2.5 * j.turn * kt, dt)); P.pitch = lerp(P.pitch, inp.y * (inp.y > 0 ? .62 : .55), ease(3.1 * j.turn * kt, dt));
    const over = Math.abs(P.x - C(P.s)) - W(P.s) - 420; if (over > 0) { P.yaw = lerp(P.yaw, base - Math.sign(P.x - C(P.s)) * .9, ease(3, dt)); if (over > 260) P.x -= Math.sign(P.x - C(P.s)) * (over - 260); } // past the ridge line you are turned back to the valley
    P.roll = lerp(P.roll, -inp.x * 1.15 - (P.yaw - camYaw) * .5, ease(5, dt));
  }
  const cp = Math.cos(P.pitch); fwd.set(Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp); P.vx = fwd.x * P.v + P.push; P.vy = fwd.y * P.v; P.vs = -fwd.z * P.v; P.push *= Math.max(0, 1 - 3 * dt);
  const top = world ? TOP : 700; if (P.y > top - 15) P.vy = Math.min(P.vy, (top - P.y) * 2); if (dry && world && !P.gnd) P.vy -= 2; if ((G.free || dry && world) && !P.gt && !P.gnd && P.air > 4 && P.v < 76) P.vy -= (76 - P.v) * .7; if (P.air < 1.5 && !HOME.ship) P.vy *= smooth(P.air, -.15, 1.5); if (P.gnd) P.vy = 0; else if (world && save.ld && G.on && !G.dead) { if (P.set > 0 && P.sk) P.vy -= P.sk * smooth(P.st - P.set, 0, .5) * smooth(P.set, 0, .6); if (P.gt) { P.vy -= clamp((VA() - P.v) * .42, -5, 16); const h = HOME.ship ? ANG : 0, g = gust() * P.gear; P.x += Math.cos(h) * g * dt; P.s -= Math.sin(h) * g * dt; } } P.x += P.vx * dt; P.y += P.vy * dt; const ps = P.s; P.s += P.vs * dt; P.safe -= dt;
  if (G.on) { G.rollCd -= dt; if (G.roll > 0 && !G.dead) { G.roll = Math.max(0, G.roll - dt); const v = 95 * Math.sin(Math.PI * (1 - G.roll / ROLL)) * G.rdir; P.x += Math.cos(P.yaw) * v * dt; P.s -= Math.sin(P.yaw) * v * dt; } gateStep(ps); } weather(dt); if (!P.gnd) airborne(dt); if (world) baseStep(dt); if (!G.dead) G.dist = (G.dist || 0) + P.v * dt;
  /* scenery contact */
  if (P.gnd) { if (!HOME.ship || padY(P.x, -P.s) !== null) P.y = floorY(P.x, P.s, P.y) + GHT; } else if (world && !G.dead && P.up <= 0 && P.gt && P.gear > .8) { const d = padY(P.x, -P.s); if (d !== null && P.y <= d + 2.75 && P.y > d - 5 && (!save.ld || P.vy < 1.5 && P.y > d + .6 || P.y > d + 1.6)) { touch1(); P.y = d + GHT; } }
  const gnd = P.gnd ? -99 : floorY(P.x, P.s, P.y); let side = Math.sign(P.x - C(P.s)) || 1;
  if (world && !P.gnd && !G.dead && (P.up > 0 || P.set > 0) && (HOME.ship ? padY(P.x, -P.s) !== null : gnd < HOME.y + 1.5)) P.y = Math.max(P.y, gnd + GHT); // just off the wheels: the runway holds the jet up, it does not kick it
  else if (P.y < gnd + 2.6) {
    const wall = !world && Math.abs(P.x - C(P.s)) > W(P.s) * .92; if (P.safe <= 0 && !auto && !G.dead) { hurt(wall ? 24 : world && (dry || save.ld && (P.gt || P.set > 0)) ? 45 : 12, wall ? 'You hit the valley wall.' : gnd ? 'You hit the ground.' : world ? 'You hit the water.' : 'You hit the river.'); P.safe = .9; for (let i = 0; i < 14; i++) { rv(26); v3.y = Math.abs(v3.y) + 10; v3.z -= P.vs * .5; smoke.add(v1.set(P.x, gnd + 1, -P.s), v3, 1, 4, 18, gnd ? [.75, .55, .45] : WHITE, .7, 1); } }
    if (wall) { P.push = -side * 75; for (let i = 0; i < 24 && H(P.x, P.s) > P.y - 3; i++) P.x -= side * 2; P.yaw -= side * .12; } P.y = Math.max(P.y, floorY(P.x, P.s, P.y) + 2.8); P.pitch = Math.max(P.pitch, world ? .4 : .16);
  }
  if (world && !G.dead) {
    const t = inTower(P.x, P.y, -P.s, 4); if (t) { const dx = P.x - t.x, dz = -P.s - t.z, px = t.w + 5 - Math.abs(dx), pz = t.d + 5 - Math.abs(dz); if (P.y > t.top - 6) { P.y = t.top + 5; P.pitch = Math.max(P.pitch, .3); } else if (px < pz) P.x += Math.sign(dx) * px; else P.s -= Math.sign(dz) * pz; if (P.safe <= 0) { hurt(28, t.ship ? 'You hit the ship.' : t.h ? 'You clipped a tower.' : 'You hit a building.'); P.safe = .9; } }
    for (const g of arings) { g.cd -= dt; g.m.visible = g.cd <= 0; g.m.rotation.y += dt * .5; if (g.cd <= 0 && v1.set(P.x, P.y, -P.s).distanceTo(g.m.position) < 32) { g.cd = 18; supply(j, g.m.position.x, g.m.position.y, g.m.position.z); } }
  }
  if (!world && !auto && !G.dead) for (const c of chunks) {
    if (Math.abs(c.i * LEN + 100 - P.s) > 200) continue;
    for (const r of c.pillars) if (Math.abs(r.s - P.s) < r.r + 1 && Math.abs(r.x - P.x) < r.r + 3 && P.y < r.h - 3) { side = Math.sign(P.x - r.x) || 1; P.push = side * 95; P.x = r.x + side * (r.r + 3.2); if (P.safe <= 0) { hurt(26, 'You clipped a rock tower.'); P.safe = .9; } }
    const b = c.bridge; if (b && (ps - b.s) * (P.s - b.s) <= 0 && P.safe <= 0) { const u = Math.abs(P.x - b.x); if (P.y > 60 && P.y < 69 || P.y < 61 && (Math.abs(u - 52) < 6.5 || Math.abs(u - 156) < 6.5)) { hurt(36, 'You hit the bridge.'); P.safe = 1; if (P.y > 60) P.y = P.y < 64 ? 57 : 72; } else if (P.y <= 60) { points(250, 'Under the bridge'); tone(700, .2, .15, 1400, 'triangle'); } }
    const g = c.rp; if (g && (ps - g.s) * (P.s - g.s) <= 0) { if (Math.hypot(P.x - g.x, P.y - g.y) < 17) supply(j, g.x, g.y, -g.s); c.rp = null; c.ring.visible = false; }
  }
  pos.set(P.x, P.y, -P.s); terrain(false);
  for (const c of chunks) if (c.ring.visible) c.ring.rotation.z += dt;
  /* jet mesh */
  controls(dt); ship.position.copy(pos); body.rotation.set(P.pitch, -P.yaw, P.roll - (G.on && G.roll > 0 ? G.rdir * 6.2832 * smooth(1 - G.roll / ROLL, 0, 1) : 0));
  flames.forEach((f, i) => { f.scale.set(1 + .3 * (G.bk || 0), 1 + .3 * (G.bk || 0), R(1.25, .8) * (P.v / 150) * (1 + .9 * (G.bk || 0))); const q = j.noz[i % j.noz.length]; f.visible = i < j.noz.length && !dry; f.position.set(q[0], q[1], q[2]); });
  if (!G.dead && Math.abs(P.roll) > .5) for (const x of [-j.tip, j.tip]) { v1.set(x, 0, 4.5).applyEuler(body.rotation).add(pos); smoke.add(v1, v2.set(0, 0, -P.vs * .06), .45, .7, 1.4, WHITE, .35); }
  const sg = floorY(P.x, P.s, P.y); shade.position.set(P.x, sg + .7, -P.s); shade.rotation.set(0, -P.yaw, 0); shade.scale.setScalar(clamp(1.3 - (P.y - sg) / 260, .5, 1.3)); shade.material.opacity = (U.fS.value > .5 ? .45 : 1) * (body.visible ? clamp(.5 - (P.y - sg) / 320, .06, .5) : 0);
  if (G.on) fight(dt, j, real);
  glow.step(dt); smoke.step(dt);
  /* camera */
  const sh = calm ? 0 : (G.shake || 0); if (G.shake) G.shake = Math.max(0, G.shake - dt * 2.2);
  if (auto) { const a = Math.PI - .62 + .34 * Math.sin(U.t.value * .16 + .9), port = vw < vh; v1.set(P.x + Math.sin(a) * 21, P.y + 5 + 3 * Math.sin(a * .7), -P.s + Math.cos(a) * 21 * .9); const g = Math.max(0, H(v1.x, -v1.z)) + 4; if (v1.y < g) v1.y = g; cam.position.copy(v1); cam.up.set(0, 1, 0); cam.lookAt(look.set(P.x, P.y + (port ? -.5 : 0), -P.s)); if (port) cam.rotateX(-.06); else { cam.rotateY(-.3); cam.rotateX(.09); } camYaw = P.yaw; }
  else if (inSeat()) seat(dt, sh);
  else {
    camYaw = lerp(camYaw, P.yaw, ease(4.5, dt)); camP = lerp(camP, P.pitch, ease(4, dt)); const D = vw < vh ? 25 : 20;
    cam.position.set(P.x - Math.sin(camYaw) * D, P.y + 5.6 - Math.sin(camP) * D * .75, -P.s + Math.cos(camYaw) * D); const g = floorY(cam.position.x, -cam.position.z, cam.position.y) + 2.5; if (cam.position.y < g) cam.position.y = g;
    cam.position.x += R(sh, -sh) * 1.3; cam.position.y += R(sh, -sh) * 1.3; const r = P.roll * .32; cam.up.set(-Math.sin(r) * Math.cos(camYaw), Math.cos(r), -Math.sin(r) * Math.sin(camYaw));
    cam.lookAt(look.set(P.x + Math.sin(camYaw) * 90, P.y + 3 + Math.sin(camP) * 80, -P.s - Math.cos(camYaw) * 90));
  }
  const fv = baseFov + (auto || calm ? 0 : 11 * (G.bk || 0)); if (Math.abs(fv - cam.fov) > .02) { cam.fov = fv; cam.updateProjectionMatrix(); }
  if (G.bk > .5 && G.on && !G.dead) for (const x of [-j.tip, j.tip]) { v1.set(x, 0, 4.5).applyEuler(body.rotation).add(pos); smoke.add(v1, v2.set(0, 0, -P.vs * .06), .4, .6, 1.8, WHITE, .3); }
  cam.updateMatrixWorld(); sky.position.copy(cam.position); water.position.set(C(P.s + 900), 0, -P.s - (auto ? -1100 : 2700)); U.eye.value.copy(cam.position); U.star.value = now.star; light(ease(.5, dt));
  if (AC && eng) { eng.gain.value = save.snd && G.on && !G.dead ? dry ? .03 : .16 + Math.abs(inp.x) * .05 + .16 * (G.bk || 0) : 0; engF.frequency.value = 260 + P.v * .9 + inp.y * 60; }
}

function fight(dt, j, real = dt) {
  const df = DIFF[save.diff]; G.t += dt; G.flCd -= dt; G.msCd -= dt; if (G.ms < j.msl) { G.msT += dt; if (G.msT > 5) { G.ms++; G.msT = 0; } } G.shT += dt; if (G.shT > 4 && G.sh < j.shield) G.sh = Math.min(j.shield, G.sh + 14 * dt); G.bub = Math.max(0, G.bub - dt * 1.8); bubble.material.opacity = G.bub * .8; bubble.rotation.y += dt; if (G.fl < j.flares) { G.flT += dt; if (G.flT > 6) { G.fl++; G.flT = 0; } }
  if ((G.chainT -= dt) <= 0) G.chain = 0; if (!G.dead) G.score += P.v * dt * .1;
  rounds(dt, df); if (G.paused) return; linerStep(dt); const lv = Math.min(9, G.round), cap = Math.max(1, 1 + Math.floor(lv / 2) + df.max), hostile = rockets.filter(r => !r.mine).length, calmNow = G.phase !== 'fight', away = G.phase === 'clear' || G.phase === 'failed' || G.phase === 'home'; allyStep(dt);
  const high = !world && P.y > 330; G.radar = high && !G.dead ? G.radar + dt : Math.max(0, G.radar - dt * 2);
  if (G.radar > 2.2 && hostile < cap + 1 && !calmNow) { G.radar = .2; launch(v1.set(P.x + R(120, -120), P.y - 20, -P.s + 560), true); }
  if (!G.dead && !P.gnd && !P.gt && P.up <= 0 && P.y - Math.max(0, H(P.x, P.s)) < 15 && (world || Math.abs(P.x - C(P.s)) < W(P.s))) { G.low += dt; if (G.low > .8) { G.low = 0; points(40, 'Low pass'); } } else G.low = 0;
  /* enemies */
  G.tail = 0;
  for (const f of foes) {
    f.age += dt; f.t += dt; f.hit -= dt; v1.copy(f.p); const gap = f.s - P.s;
    if (world) airFoe(f, dt, lv, df, cap);
    else if (f.k !== 'sam' && f.k !== 'dep') {
      const stay = 1e9, cr = G.cr; if (!f.on && (gap < 950 || f.hp < f.max) && (f.k === 'boss' || engaged() < 4)) { f.on = 1; f.fire = Math.max(f.fire, 1); }
      if (gap < -40 && !f.sd) f.sd = Math.random() < .5 ? -1 : 1; else if (gap > 130) f.sd = 0;
      let v = !f.on ? (gap < 900 ? Math.max(f.psp, Math.min(P.vs, cr * 1.1)) : f.psp) : f.sd ? cr * (gap < -500 ? 1.55 : 1.32) : Math.min(cr * 1.22, gap > f.gap ? P.vs - Math.min(170, (gap - f.gap) * .7) : P.vs + (f.gap - gap) * .5); if (G.dead || away) { v = P.vs + 130; f.y += dt * 30; } f.s += Math.max(20, v) * dt;
      const w = W(f.s), amp = f.k === 'boss' ? .3 : .28 + lv * .03, sp = f.k === 'boss' ? .35 : .5 + lv * .05, tu = f.sd ? clamp(P.x - C(P.s) + f.sd * 58, -w * .85, w * .85) : !f.on ? Math.sin(f.t * .3 + f.ph) * w * .5 : Math.sin(f.t * sp + f.ph) * w * amp; f.u += (tu - f.u) * ease(1.6, dt);
      const ty = f.sd ? Math.max(P.y + 22, 70) : !f.on && f.py ? f.py + 22 * Math.sin(f.t * .4) : f.k === 'boss' ? 130 + Math.sin(f.t * .4) * 24 : 116 + Math.sin(f.t * sp * .8 + f.ph * 2) * 58; if (f.age < stay) f.y += (ty - f.y) * ease(1.2, dt);
      f.p.set(C(f.s) + f.u, f.y, -f.s); if (f.age > dt * 1.5) f.v.copy(f.p).sub(v1).multiplyScalar(1 / dt); f.m.position.copy(f.p);
      const lat = f.v.x - slope(f.s) * Math.max(20, v); f.m.rotation.set(clamp(f.v.y / 160, -.4, .4), -Math.atan2(f.v.x, Math.max(60, -f.v.z)), clamp(-lat / 55, -1.1, 1.1));
      if (gap < 900) { v2.set(0, f.k === 'boss' ? -1.8 : 0, f.k === 'boss' ? 17 : f.tz + 1).applyEuler(f.m.rotation); for (const x of f.k === 'boss' ? [-7.6, -4.7, 4.7, 7.6] : [0]) { v3.copy(f.p).add(v2); v3.x += x; glow.add(v3, v1.set(f.v.x, f.v.y, f.v.z * .9), .09, f.k === 'boss' ? 6 : 7, 2, FIRE); } }
      f.fire -= dt; if (f.on && f.fire <= 0 && gap < 780 && gap > 150 && f.age < stay && !G.dead && !away && rockets.filter(r => !r.mine).length < cap) { f.fire = ((f.k === 'boss' ? 3.4 : R(7, 4)) * (1 - lv * .05)) * df.gap; launch(v1.copy(f.p).setY(f.p.y - 4), false, .7); }
      if (f.on && f.k === 'jet' && gap < -60 && gap > -900 && !G.dead && !away) { G.tail = 1; if (f.fire <= 0 && gap < -170 && rockets.filter(r => !r.mine).length < cap) { f.fire = R(8, 5) * df.gap; airShot(v1.copy(f.p).setY(f.p.y - 4)); } }
      if (f.on && G.plan.plasma && !G.dead && G.phase === 'fight' && f.k === 'jet' && gap < 520 && gap > 90) { if (f.bst) { if ((f.bt -= dt) <= 0) { f.bst--; f.bt = .16; plasma(f, G.ally && G.ally.hp > 0 && f.hunt ? G.ally : null); } } else if ((f.pl -= dt) <= 0) { f.pl = R(5, 2.8) * df.gap * (1 - lv * .04); f.bst = 3; f.bt = 0; } }
      if (f.k === 'boss') bossLaser(f, dt, df, gap);
      if (G.dead && gap > 3000) f.dead = 2;
    } else {
      f.p.set(C(f.s) + f.u, f.y + 6, -f.s); f.m.position.set(f.p.x, f.y, f.p.z); if (f.k === 'sam') f.m.rotation.y = Math.PI + Math.atan2(P.x - f.p.x, 400) * .8; f.v.set(0, 0, 0); f.fire -= dt;
      if (gap < 860 && gap > 330 && f.ammo && f.fire <= 0 && rockets.filter(r => !r.mine).length < cap && !G.dead && !away) { f.ammo--; f.fire = 2.6; launch(v1.copy(f.p).setY(f.y + 14)); for (let i = 0; i < 8; i++) smoke.add(v1, rv(9), 1.4, 5, 20, SM, .7, 1); }
      if (gap < -40) f.dead = 2;
    }
    if (!f.dead && f.p.distanceTo(pos) < f.r + 5 && P.safe <= 0) { P.safe = 1; hurt(40, 'You collided with an enemy.'); if (f.k !== 'boss' && f.k !== 'bmb') kill(f); else { P.push = (Math.sign(P.x - f.p.x) || 1) * 80; } }
    f.m.scale.setScalar((f.sc || SCALE[f.k]) * (f.hit > 0 ? 1.07 : 1));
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
      for (const r of rockets) if (!r.mine && near2(o, d, 950, r.p) < (big ? 13 : 9)) shotDown(r); for (const a of G.ln) if (nearLiner(a, o, d, 950, big ? 1 : 0)) hitLiner(a, 9 * dt); });
    if ((G.hum = (G.hum || 0) - dt) <= 0) { G.hum = .08; tone(150, .1, .16, 140, 'sawtooth'); tone(1200, .1, .04, 1150, 'sine'); }
  } else for (const b of mine2) b.off();
  for (const b of shots) {
    b.l -= dt; if (b.k) { const d = v1.copy(b.v).normalize(); for (const r of rockets) if (!r.mine && !r.boomed && near2(b.p, d, 1000 * dt, r.p) < 8) { shotDown(r); b.l = 0; } if (b.l <= 0) continue; } const px = b.p.x, py = b.p.y, pz = b.p.z; b.p.addScaledVector(b.v, dt);
    for (const f of foes) { if (f.dead) continue; const L = b.v.length() * dt, dx = b.v.x * dt / L, dy = b.v.y * dt / L, dz = b.v.z * dt / L, ex = f.p.x - px, ey = f.p.y - py, ez = f.p.z - pz, t = clamp(ex * dx + ey * dy + ez * dz, 0, L); if (Math.hypot(ex - dx * t, ey - dy * t, ez - dz * t) < f.r) { b.l = 0; if (!b.k) G.hits++; f.hp -= b.dmg; f.hit = .06; v1.set(px + dx * t, py + dy * t, pz + dz * t); for (let i = 0; i < 3; i++) glow.add(v1, rv(40).add(f.v), .25, 5, 1, b.k ? [.4, .9, 1] : HOT); tone(R(1000, 700), .04, .06); if (f.hp <= 0) kill(f); break; } }
    if (b.l > 0 && G.ln.length) { v2.copy(b.v).normalize(); v3.set(px, py, pz); for (const a of G.ln) if (nearLiner(a, v3, v2, 1000 * dt, 0)) { b.l = 0; glow.add(v3.addScaledVector(v2, 8), a.v, .25, 5, 1, HOT); hitLiner(a, b.dmg); break; } }
    if (b.l > 0 && b.p.y < H(b.p.x, -b.p.z)) { b.l = 0; smoke.add(b.p, v2.set(0, 14, 0), .7, 3, 12, [.8, .62, .5], .7); }
  }
  shots = shots.filter(b => b.l > 0); tracer.count = shots.length; shots.forEach((b, i) => { M4.lookAt(v1.set(0, 0, 0), v2.copy(b.v).negate(), v3.set(0, 1, 0)); M4.setPosition(b.p); tracer.setMatrixAt(i, M4); tracer.setColorAt(i, SHOT[b.k]); }); if (tracer.instanceColor) tracer.instanceColor.needsUpdate = true; tracer.instanceMatrix.needsUpdate = true;
  /* flares */
  for (const f of flares) { f.l -= dt; f.v.multiplyScalar(1 - .55 * dt); f.v.y -= 22 * dt; f.p.addScaledVector(f.v, dt); glow.add(f.p, v1.copy(f.v).multiplyScalar(.96), .14, R(4.6, 3.2), 2.4, HOT); if ((f.tr = (f.tr || 0) + dt) > .035) { f.tr = 0; smoke.add(f.p, v1.copy(f.v).multiplyScalar(.75), .9, 2, 8, SM, .55, 1); } } flares = flares.filter(f => f.l > 0);
  /* plasma */
  for (const o of orbs) {
    o.l -= dt; o.p.addScaledVector(o.v, dt); glow.add(o.p, v1.copy(o.v).multiplyScalar(.97), .1, 11, 7, o.back ? TEAL : PINK); const d = o.p.distanceTo(pos);
    if (o.back) { if (o.to && !o.to.dead) o.v.lerp(v2.copy(o.to.p).addScaledVector(o.to.v, o.p.distanceTo(o.to.p) / 420).sub(o.p).normalize().multiplyScalar(420), ease(5, dt)); for (const f of foes) if (!f.dead && o.p.distanceTo(f.p) < f.r + 5) { o.l = 0; f.hp -= 8; f.hit = .08; boom(o.p, .4, -P.vs * .6); if (f.hp <= 0) kill(f); break; } continue; }
    if (G.roll > 0 && d < 26 && !G.dead) { // knocked back at the nearest enemy
      const t = foes.filter(f => !f.dead).sort((a, b) => a.p.distanceTo(pos) - b.p.distanceTo(pos))[0]; o.back = 1; o.al = 0; o.l = 2.2; o.to = t; if (t) { let k = 0; for (let i = 0; i < 5; i++) k = Math.min(2, v2.copy(t.p).addScaledVector(t.v, k).distanceTo(o.p) / 420); o.v.copy(t.p).addScaledVector(t.v, k).sub(o.p).normalize().multiplyScalar(420); } else o.v.negate(); charge(.05); points(60, 'Deflected'); tone(1300, .15, .18, 2400, 'triangle'); continue; }
    if (o.al && G.ally && G.ally.hp > 0 && o.p.distanceTo(G.ally.p) < 17) { o.l = 0; boom(o.p, .5, -P.vs); strikeAlly((world ? 2 : 4.5) * df.dmg / 30); }
    else if (!G.dead && d < (world ? 9 : 6.5)) { o.l = 0; boom(o.p, .35, -P.vs); hurt(9 * df.dmg / 30, 'Plasma fire brought you down.'); }
  } orbs = orbs.filter(o => o.l > 0 && (world || o.back || -o.p.z > P.s - 40));
  /* missiles */
  let near = null, nd = 1e9;
  for (const r of rockets) {
    r.t += dt; r.life -= dt; let aim = null;
    if (r.mine) { if (r.mine.dead) r.mine = foes.filter(f => !f.dead && (world || f.s > P.s)).sort((a, b) => a.p.distanceTo(r.p) - b.p.distanceTo(r.p))[0] || { dead: 1 }; aim = r.mine.p; r.sp = Math.min(P.v + 420, r.sp + 520 * dt); }
    else { if (r.lure && r.lure.l <= 0) r.boomed = 1; aim = r.lure ? r.lure.p : G.dead ? null : pos; if (r.rear && !r.lure) r.sp = Math.min(P.v, G.cr * 1.1) + (world ? 75 : 95); if (r.lure) r.sp = Math.max(r.sp, P.v * (r.rear ? 1.6 : .8)); }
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
  const bz = foes.find(f => f.k === 'boss' && (f.lz === 'aim' || f.lz === 'burn')), w = bz ? 'Laser lock, move' : inR ? 'Flares now' : G.lw.includes('clear') ? G.lw : near ? 'Missile inbound' : G.lw ? G.lw : lost ? 'Turn back to the city' : dang ? 'Pull up' : G.tail ? 'Enemy on your tail' : high ? 'Radar sees you, go lower' : ''; if (w !== G.w) { G.w = w; $('warn').hidden = !w; $('warn').textContent = w; } $('flare').classList.toggle('now', !!inR && G.fl > 0);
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
  const away = G.phase === 'clear' || G.phase === 'failed' || G.phase === 'home';
  if (f.k === 'dep') { f.m.position.copy(f.p).setY(f.p.y - 6.5); f.v.set(0, 0, 0); f.s = -f.p.z; return; }
  if (f.k === 'bmb') { // heads for the city, then circles over it dropping bombs
    const l = Math.hypot(f.p.x, f.p.z), aimY = Math.atan2(-f.p.x, f.p.z) + (G.phase === 'intro' || G.rt < f.wait ? 1.55 : l < 600 ? 1.45 : 0); f.yaw += clamp(wrap(aimY - f.yaw), -.5 * dt, .5 * dt); const sp = away ? 200 : l < 900 ? 90 : 118; f.p.x += Math.sin(f.yaw) * sp * dt; f.p.z -= Math.cos(f.yaw) * sp * dt; f.p.y = lerp(f.p.y, away ? 760 : 470, ease(.4, dt)); f.m.position.copy(f.p); f.m.rotation.set(0, -f.yaw, l < 600 ? -.2 : 0);
    if ((f.tr = (f.tr || 0) + dt) > .09) { f.tr = 0; for (const x of [-12.7, -5.9, 5.9, 12.7]) { v2.set(x, 0, 9).applyEuler(f.m.rotation).add(f.p); smoke.add(v2, v3.set(0, 0, 0), 1.6, 1, 4, DK, .22, .5); } }
    if (live && l < 780 && (f.drop -= dt) <= 0) { f.drop = .95; G.city = Math.max(0, G.city - 2.4 * df.dmg / 30); const t = towers.filter(t => Math.hypot(t.x - f.p.x, t.z - f.p.z) < 150)[Math.floor(R(4))]; v2.set(t ? t.x : f.p.x, t ? t.top : 14, t ? t.z : f.p.z); boom(v2.clone(), .9, 0); hiss(.6, 700, .25, 60); }
    if (f.age > dt * 1.5) f.v.copy(f.p).sub(old).multiplyScalar(1 / dt); f.s = -f.p.z; return;
  }
  if (f.k === 'sam') { f.m.position.copy(f.p).setY(f.p.y - 6); f.m.rotation.y = Math.atan2(-to.x, -to.z); if (live && !P.gnd && d < 850 && d > 260 && f.fire <= 0 && enemyRockets() < cap) { f.fire = R(9, 6) * df.gap; airShot(v1.copy(f.p).setY(f.p.y + 9)); } f.s = -f.p.z; return; }
  if (f.k === 'boss') { // circles the city; you hunt it
    f.a += dt * 95 / 1350; f.p.set(Math.cos(f.a) * 1350, 380 + 60 * Math.sin(f.t * .3), Math.sin(f.a) * 1350); f.yaw = f.a + Math.PI; f.m.position.copy(f.p); f.m.rotation.set(0, -f.yaw, -.22);
    if (live && !P.gnd && f.fire <= 0 && d < 900 && enemyRockets() < cap) { f.fire = 4.2 * df.gap; airShot(v1.copy(f.p).setY(f.p.y - 6)); } airLaser(f, dt, df, d);
  } else {
    const A = f.hunt && G.ally && G.ally.hp > 0 ? G.ally : null, Tf = A ? A.f : fwd, Tv = A ? A.sp : Math.min(P.v, G.cr * 1.08), seen = Math.acos(clamp(-to.dot(fwd) / d, -1, 1)) < .4 && d < 700; let dd = d; if (A) { to.copy(A.p).sub(f.p); dd = to.length() || 1; }
    ff.set(Math.sin(f.yaw) * Math.cos(f.pit), Math.sin(f.pit), -Math.cos(f.yaw) * Math.cos(f.pit)); const nose = ff.angleTo(to), hunted = seen, pv = Math.min(P.v, G.cr * 1.08), behind = to.dot(Tf) > 0;
    if (f.st === 'patrol') { if (A || (d < 1250 && !P.gnd || f.hp < f.max) && engaged() < 5 && live) { f.on = 1; f.st = 'chase'; f.stT = R(3, 1); f.fire = Math.max(f.fire, 1.5); } } else if (!A && (d > 2600 || P.gnd && f.st !== 'evade')) { f.on = 0; f.st = 'patrol'; f.psp = R(135, 105); f.wp = spot(f.wp || V(), 0, 600, EDGE - 600, 380, 900); }
    f.stT -= dt; f.ev = hunted ? f.ev + dt : Math.max(0, f.ev - dt); let sp = Math.min(Tv, G.cr * 1.08);
    const busy = foes.filter(o => o !== f && !o.dead && o.k === 'jet' && !o.hunt && (o.st === 'chase' || o.st === 'pass')).length;
    if (f.st !== 'evade' && f.st !== 'patrol' && f.ev > .9 && !(f.st === 'lead' && f.stT > 4)) { f.st = 'evade'; f.stT = R(4.5, 3); f.dir = Math.random() < .5 ? -1 : 1; }
    if (f.st === 'patrol') { if (Math.hypot(f.wp.x - f.p.x, f.wp.z - f.p.z) < 350) spot(f.wp, 0, 600, EDGE - 600, 380, 900); want.copy(f.wp).sub(f.p); sp = f.psp; }
    else if (f.st === 'evade') { if (Math.floor(f.stT / 1.7) !== Math.floor((f.stT + dt) / 1.7)) f.dir *= -1; want.set(Math.sin(f.yaw + f.dir * 1.2), .28 * Math.sin(f.t * 1.4 + f.ph), -Math.cos(f.yaw + f.dir * 1.2)); sp = pv * .84; if (f.stT <= 0) { f.st = A || busy < 2 ? 'chase' : 'circle'; f.stT = R(6, 4); f.ev = f.ct = 0; } }
    else if (f.st === 'chase') { // get on the player's tail and stay there a while
      want.copy(to).addScaledVector(Tf, -40); sp = Tv * (dd > 900 ? 1.7 : dd > 380 ? 1.3 : dd > 170 ? 1.02 : .8); if (!A && behind && d < 520) f.ct += dt; if (f.ct > 5) { f.st = 'pass'; f.stT = 11; f.ct = 0; f.dir = Math.random() < .5 ? -1 : 1; } if (A) { if (dd < 90) want.y += 90; } else if (!behind && d < 260 && Math.abs(wrap(f.yaw - P.yaw)) < .9) { f.st = 'lead'; f.stT = 11; f.ct = 0; } else if (d < 85 && !behind) { f.st = 'circle'; f.stT = 1.5; f.dir = Math.random() < .5 ? -1 : 1; } }
    else if (f.st === 'pass') { // overtakes, and only settles once it is really in front, so now you can chase it
      const ahead = -to.dot(fwd); want.copy(to).addScaledVector(fwd, 420); want.x += f.dir * 55 * Math.cos(P.yaw); want.z += f.dir * 55 * Math.sin(P.yaw); want.y += 14; sp = pv * 1.95; if (ahead > 150) { f.st = 'lead'; f.stT = 12; } else if (f.stT <= 0) { f.st = 'chase'; f.ct = 3; } }
    else if (f.st === 'lead') { // holds a weaving line in front of you
      const ahead = -to.dot(fwd), side = -(to.x * Math.cos(P.yaw) + to.z * Math.sin(P.yaw)), a = P.yaw + clamp((65 * Math.sin(f.t * .9 + f.ph) - side) / 130, -.75, .75); want.set(Math.sin(a), clamp((to.y + 22 * Math.sin(f.t * .7)) / 160, -.35, .35), -Math.cos(a)); sp = pv * (ahead < 150 ? 1.6 : ahead > 260 ? .62 : 1.02); if (f.stT <= 0) { f.st = 'circle'; f.stT = 2.5; } }
    else { const a = f.t * .35 + f.ph; want.set(pos.x + Math.cos(a) * 520 - f.p.x, clamp(P.y, 300, 850) + 90 * Math.sin(a * 2) - f.p.y, pos.z + Math.sin(a) * 520 - f.p.z); if (f.stT <= 0 && busy < (G.round > 13 ? 3 : 2) + (save.diff > 1 ? 1 : 0)) { f.st = 'chase'; f.stT = 9; f.ct = 0; } }
    if (G.dead || away) { want.copy(pos).sub(f.p).negate(); sp = P.v * 1.6; } if (A && f.st !== 'evade' && f.st !== 'patrol') f.st = 'chase'; if (Math.hypot(f.p.x, f.p.z) > EDGE - 150) want.set(-f.p.x, 0, -f.p.z);
    want.normalize(); const city = Math.hypot(f.p.x + ff.x * 200, f.p.z + ff.z * 200) < CITY + 120, floor = (city ? 400 : 55) + Math.max(0, arenaH(f.p.x, f.p.z), arenaH(f.p.x + ff.x * 260, f.p.z + ff.z * 260)); let wp = Math.asin(clamp(want.y, -.7, .7)); if (f.p.y < floor) wp = clamp((floor - f.p.y) / 60, .15, .6); else if (f.p.y > TOP - 130) wp = -.25;
    const mt = f.st === 'patrol' ? .3 : Math.min(.95, .76 + (G.round - 10) * .015) * [.85, 1, 1.12][save.diff]; f.yr += (clamp(wrap(Math.atan2(want.x, -want.z) - f.yaw) * 2.2, -mt, mt) - f.yr) * ease(3.5, dt); f.yaw += f.yr * dt; f.pit += clamp(wp - f.pit, -.95 * dt, .95 * dt); f.sp = lerp(f.sp || sp, sp, ease(1.2, dt));
    f.p.x += Math.sin(f.yaw) * Math.cos(f.pit) * f.sp * dt; f.p.y += Math.sin(f.pit) * f.sp * dt; f.p.z -= Math.cos(f.yaw) * Math.cos(f.pit) * f.sp * dt; for (const o of foes) if (o !== f && o.k === 'jet') { const e = f.p.distanceTo(o.p); if (e < 55 && e > .1) f.p.addScaledVector(v2.copy(f.p).sub(o.p), 18 * dt / e); }
    f.m.position.copy(f.p); f.m.rotation.set(f.pit, -f.yaw, -f.yr * 1.35); v2.set(0, 0, f.tz + 1).applyEuler(f.m.rotation).add(f.p); glow.add(v2, v3.copy(f.v).multiplyScalar(.92), .1, 8, 2, FIRE);
    if (Math.abs(f.yr) > .4 || f.st === 'evade') { v2.set(R(1) < .5 ? -11 : 11, 0, 8).applyEuler(f.m.rotation).add(f.p); smoke.add(v2, v3.set(0, 0, 0), 1.1, 1.2, 3, WHITE, .3); }
    if (!A && behind && d < 560 && nose < .3) G.tail = 1;
    if (live && f.st !== 'patrol' && (A || !P.gnd)) {
      if (f.bst) { if ((f.bt -= dt) <= 0) { f.bst--; f.bt = .16; plasma(f, A); } } else if ((f.pl -= dt) <= 0 && nose < .32 && dd < 580 && dd > 60) { f.pl = R(2.2, 1.2) * df.gap; f.bst = 5; f.bt = 0; }
      if (!A && f.fire <= 0 && nose < .45 && d < 820 && d > 230 && enemyRockets() < cap) { f.fire = R(8, 5) * df.gap; airShot(v1.copy(f.p).setY(f.p.y - 4)); }
    }
  }
  if (f.age > dt * 1.5) f.v.copy(f.p).sub(old).multiplyScalar(1 / dt); f.s = -f.p.z;
}
const enemyRockets = () => rockets.filter(r => !r.mine && !r.lure).length;
function airShot(p) { launch(p, true); const r = rockets[rockets.length - 1]; r.turn = 1.5; r.life = 7; }
function airLaser(f, dt, df, d) { if (P.gnd) d = 1e4; // locks on to where you are heading, so turning gets you clear
  if (G.dead || G.phase !== 'fight' || d > 760) { bossBeam.off(); f.lz = 'wait'; f.lt = Math.max(f.lt, 1); return; } f.lt -= dt;
  if (f.lz === 'wait') { bossBeam.off(); if (f.lt <= 0) { f.lz = 'aim'; f.lt = 1.7; f.aim = pos.clone(); tone(300, 1.6, .16, 1400, 'sawtooth'); } return; }
  if (f.lz === 'aim') { if (f.lt > .5) { f.aim.copy(pos); f.av = new T.Vector3(P.vx, P.vy, -P.vs); } else f.aim.addScaledVector(f.av, dt); if (f.lt <= 0) { f.lz = 'burn'; f.lt = 1; hiss(1, 5000, .5, 400); tone(110, 1, .3, 80, 'sawtooth'); } }
  else { f.aim.addScaledVector(f.av, dt); const m = f.aim.distanceTo(pos); if (m < 10) { G.burn = (G.burn || 0) + dt; if (G.burn > .12) { G.burn = 0; hurt(9 * df.dmg / 30, 'The Tu-160 laser cut you down.'); } } if (f.lt <= 0) { f.lz = 'wait'; f.lt = R(6.5, 4.5) * df.gap; } }
  const o = f.p.clone().setY(f.p.y - 4), e = f.aim.clone().sub(o).multiplyScalar(1.35).add(o); bossBeam.set(o, e, f.lz === 'burn' ? 3 + Math.random() : .22);
}
function bossLaser(f, dt, df, gap) { // aims with a thin line, holds still, then burns
  if (G.dead || G.phase !== 'fight' || gap > 420 || gap < 60) { bossBeam.off(); return; } f.lt -= dt; const o = f.p.clone(); o.y -= 2; o.z += 18;
  if (f.lz === 'wait') { bossBeam.off(); if (f.lt <= 0) { f.lz = 'aim'; f.lt = 1.7; f.tx = P.x + R(30, -30); f.ty = P.y + 20; tone(300, 1.6, .16, 1400, 'sawtooth'); } return; }
  if (f.lz === 'aim') { if (f.lt > .5) { const k = ease(5, dt); f.tx += (P.x - f.tx) * k; f.ty += (P.y - f.ty) * k; } if (f.lt <= 0) { f.lz = 'burn'; f.lt = 1; hiss(1, 5000, .5, 400); tone(110, 1, .3, 80, 'sawtooth'); } }
  else { const k = 20 * dt; f.tx += clamp(P.x - f.tx, -k, k); f.ty += clamp(P.y - f.ty, -k, k); if (Math.hypot(P.x - f.tx, P.y - f.ty) < 9) { G.burn = (G.burn || 0) + dt; if (G.burn > .12) { G.burn = 0; hurt(9 * df.dmg / 30, 'The Tu-160 laser cut you down.'); for (let i = 0; i < 6; i++) glow.add(pos, rv(60).setZ(v3.z - P.vs), .3, 7, 1, PINK); } } if (f.lt <= 0) { f.lz = 'wait'; f.lt = R(6.5, 4.5) * df.gap; } }
  const e = v2.set(f.tx, f.ty, -P.s), burn = f.lz === 'burn'; e.sub(o).multiplyScalar(1.35).add(o); bossBeam.set(o, e, burn ? 3 + Math.random() : .22); }

/* ---------- head-up display ---------- */
const pr = V();
function proj(p) { pr.copy(p).applyMatrix4(cam.matrixWorldInverse); const back = pr.z > -1, x = pr.x, y = pr.y; pr.applyMatrix4(cam.projectionMatrix); return { cx: x, x: (pr.x * .5 + .5) * vw, y: (-pr.y * .5 + .5) * vh, off: back || Math.abs(pr.x) > .96 || Math.abs(pr.y) > .94, a: Math.atan2(-y, x) + (back && Math.hypot(x, y) < 40 ? 0 : 0), back }; }
function ink(c, w, fn) { hc.lineWidth = w + 2.5; hc.strokeStyle = '#2a1630a0'; hc.beginPath(); fn(); hc.stroke(); hc.lineWidth = w; hc.strokeStyle = c; hc.beginPath(); fn(); hc.stroke(); }
function word(s, x, y, c) { hc.font = "700 14px 'Saira Semi Condensed',sans-serif"; hc.textAlign = 'center'; hc.lineWidth = 3.5; hc.strokeStyle = '#2a1630b0'; hc.strokeText(s, x, y); hc.fillStyle = c; hc.fillText(s, x, y); }
function arrow(x, y, a, c, k) { hc.save(); hc.translate(x, y); hc.rotate(a); hc.scale(k, k); hc.beginPath(); hc.moveTo(20, 0); hc.lineTo(-10, -14); hc.lineTo(-4, 0); hc.lineTo(-10, 14); hc.closePath(); hc.lineWidth = 4; hc.strokeStyle = '#2a1630b0'; hc.stroke(); hc.fillStyle = c; hc.fill(); hc.restore(); }
function fuel() {
  if (!save.fu || G.dead) return; const R0 = clamp((vh - 248) / 2, 26, 46), r = clamp(R0 * .66, 23, 30), x = topBox.left + (world ? R0 * 2 + 12 : 2) + r, y = topBox.bottom + r + 3, q = clamp(G.tank, 0, 1), A = -Math.PI * 1.16, W = Math.PI * 1.32, low = q <= .25, on = low && Math.floor(U.t.value * 3) % 2, c = '#fff3e4', red = '#ff5a36'; hc.save(); hc.translate(x, y);
  hc.beginPath(); hc.arc(0, 0, r, 0, 7); hc.fillStyle = '#2a1630c0'; hc.fill(); hc.lineWidth = 2; hc.strokeStyle = low ? on ? red : '#ffb060' : '#7ff5e8'; hc.stroke(); const arc = (a, b, k, l) => { hc.beginPath(); hc.arc(0, 0, r - 5, A + W * a, A + W * b); hc.strokeStyle = k; hc.lineWidth = l; hc.stroke(); }; arc(0, 1, '#fff3e440', 3); arc(0, .25, red, 3); if (q > .25) arc(.25, q, '#ffb060', 3);
  hc.font = `700 ${Math.round(r * .4)}px 'Saira Semi Condensed',sans-serif`; hc.textAlign = 'center'; hc.fillStyle = c; hc.fillText('E', -r * .5, r * .22); hc.fillText('F', r * .5, r * .22); hc.save(); hc.rotate(A + W * q + Math.PI / 2); hc.beginPath(); hc.moveTo(-1.8, 2); hc.lineTo(0, -r + 7); hc.lineTo(1.8, 2); hc.closePath(); hc.fillStyle = low ? '#ff8a66' : c; hc.fill(); hc.restore(); hc.beginPath(); hc.arc(0, 0, 3, 0, 7); hc.fillStyle = c; hc.fill();
  hc.translate(-r * .05, r * .6); hc.scale(r / 30, r / 30); hc.fillStyle = low ? red : c; hc.fillRect(-5, -6, 8, 12); hc.fillStyle = '#2a1630'; hc.fillRect(-3.2, -4.2, 4.4, 3.4); hc.strokeStyle = low ? red : c; hc.lineWidth = 1.6; hc.beginPath(); hc.moveTo(3, 0); hc.lineTo(5.4, 0); hc.lineTo(5.4, 4); hc.lineTo(7.6, 4); hc.lineTo(7.6, -3); hc.lineTo(5.2, -5.4); hc.stroke(); hc.restore();
}
function corner() { if (!topBox || topBox.w !== vw || topBox.h !== vh || topBox.s !== $('shbox').hidden) { const b = $('topl').getBoundingClientRect(); topBox = { w: vw, h: vh, s: $('shbox').hidden, left: b.left, bottom: b.bottom }; } }
let topBox = null;
function map() { // heading-up radar
  const box = topBox, R0 = clamp((vh - 248) / 2, 26, 46), x0 = box.left + R0 + 2, y0 = box.bottom + R0 + 3, k = R0 / 2300, c = Math.cos(P.yaw), s = Math.sin(P.yaw);
  hc.save(); hc.beginPath(); hc.arc(x0, y0, R0, 0, 7); hc.fillStyle = '#2a1630b0'; hc.fill(); hc.lineWidth = 2; hc.strokeStyle = '#7ff5e8'; hc.stroke(); hc.clip();
  const at = (x, z) => { const dx = x - P.x, dz = z + P.s; return [x0 + (dx * c + dz * s) * k, y0 + (-dx * s + dz * c) * k]; }, dot = (x, z, r, f) => { const q = at(x, z), l = Math.hypot(q[0] - x0, q[1] - y0), m = l > R0 - 4 ? (R0 - 4) / l : 1; hc.fillStyle = f; hc.beginPath(); hc.arc(x0 + (q[0] - x0) * m, y0 + (q[1] - y0) * m, r, 0, 7); hc.fill(); };
  const o = at(0, 0); hc.fillStyle = '#8d7bb0'; hc.beginPath(); hc.arc(o[0], o[1], CITY * k, 0, 7); hc.fill(); hc.strokeStyle = '#ffb060'; hc.lineWidth = 1.5; hc.beginPath(); hc.arc(o[0], o[1], EDGE * k, 0, 7); hc.stroke();
  { const a = HOME.ship ? [at(HX - 34, HZ - 215), at(HX + 34, HZ + 215)] : [at(HX, RUN.n), at(HX, RUN.s)], l = Math.hypot(a[0][0] - x0, a[0][1] - y0); if (l > R0) dot(HX, HZ, 3.2, '#fff3e4'); else { hc.strokeStyle = '#fff3e4'; hc.lineWidth = 2.6; hc.beginPath(); hc.moveTo(...a[0]); hc.lineTo(...a[1]); hc.stroke(); } }
  for (const g of arings) if (g.cd <= 0) dot(g.m.position.x, g.m.position.z, 2.5, '#7ff5e8'); for (const f of foes) dot(f.p.x, f.p.z, f.k === 'boss' || f.k === 'bmb' ? 5 : f.k === 'sam' ? 2.5 : 3.6, f.k === 'sam' || f.k === 'dep' ? '#ffb060' : '#ff4fa3'); for (const a of G.ln) dot(a.p.x, a.p.z, 3.4, CIV); if (G.ally) dot(G.ally.p.x, G.ally.p.z, 4, '#fff3e4'); if (G.gates && G.gates[G.gi]) dot(G.gates[G.gi].x, -G.gates[G.gi].s, 4, '#ffd36b'); for (const r of rockets) if (!r.mine && !r.lure) dot(r.p.x, r.p.z, 2.2, '#ff5a36');
  hc.fillStyle = '#fff3e4'; hc.beginPath(); hc.moveTo(x0, y0 - 6); hc.lineTo(x0 + 4, y0 + 5); hc.lineTo(x0 - 4, y0 + 5); hc.fill(); hc.restore();
}
function baseHud(m) { // the way in: boxes down the glide path, a marker, and one line of advice
  const t = msgT > 0 ? '' : cue(), need = G.phase === 'home' || P.gt || G.phase === 'drill' && !P.gnd && !G.free || !G.free && G.hull < G.jet.hull * .4; if (t) { hc.save(); hc.translate(vw / 2, vh * (vw < vh ? .3 : .3)); hc.scale(1.35, 1.35); word(t, 0, 0, t === 'On course' ? '#7ff5e8' : '#fff3e4'); hc.restore(); } if (save.ld && !G.dead && G.phase !== 'clear' && G.phase !== 'failed') { const big = (t, c) => { hc.save(); hc.translate(vw / 2, vh * .3 + 24); hc.scale(1.12, 1.12); word(t, 0, 0, c); hc.restore(); }, wd = Math.round(Math.abs(G.wn) * 1.94), ws = `Wind ${G.wn > 0 ? '→' : '←'} ${wd}`; if (power()) { const d = P.v - VA(), g = Math.abs(d) < 9; if (msgT <= 0) big(`${Math.round(P.v * 3.2)} kt, aim for ${Math.round(VA() * 3.2)}   ${ws}`, g ? '#7ff5e8' : '#ffe2a8'); } else if (P.gnd && !HOME.ship && G.svc !== 1 && msgT <= 0) big(P.v > 2 ? `${Math.round(P.v * 3.2)} kt, lift off at ${Math.round(VR * 3.2)}   ${ws}` : ws, P.v > VR ? '#7ff5e8' : '#fff3e4'); } if (!need || P.gnd || G.phase === 'clear' || G.phase === 'failed') return;
  const a = approach(), sn = Math.sin(a.h), cs = Math.cos(a.h), at = (d, x, y, o) => o.set(a.x - sn * d + cs * x, HOME.y + GHT + Math.max(0, d) * GLIDE + y, a.z + cs * d + sn * x), lined = a.ok && a.d > 0;
  if (lined || a.d > 0 && Math.abs(a.l) < 1200) for (const d of [120, 330, 600, 920, 1290, 1710, 2180]) { if (d > a.d - 20 && lined || save.ld > 1 && d < 900) continue; const k = 15 + d * .012, q = [[-1, -.62], [1, -.62], [1, .62], [-1, .62]].map(c => proj(at(d, c[0] * k, c[1] * k + (d < 200 ? 4 : 0), v1))); if (q.some(c => c.back)) continue; hc.globalAlpha = clamp(1.15 - d / 3000, .35, 1); ink(P.gt ? '#7ff5e8' : '#fff3e4', 2, () => { q.forEach((c, i) => i ? hc.lineTo(c.x, c.y) : hc.moveTo(c.x, c.y)); hc.closePath(); }); hc.globalAlpha = 1; }
  at(lined ? 0 : 1710, 0, 0, v1); const d = v1.distanceTo(pos), p = proj(v1), s = `Base ${d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'}`; if (p.off) { const q = p.back ? Math.PI / 2 - clamp(p.cx / 200, -1.2, 1.2) : p.a, x = vw / 2 + Math.cos(q) * m * .3, y = vh / 2 + Math.sin(q) * m * .28; arrow(x, y, q, '#7ff5e8', 1); word(s, x, y - 20, '#fff3e4'); } else if (d > 260) word(s, p.x, p.y - 20, '#fff3e4');
}
let shown = {};
const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
function drawHud() {
  hc.setTransform(dpr, 0, 0, dpr, 0, 0); hc.clearRect(0, 0, vw, vh); if (!G.on || G.dead) return; const m = Math.min(vw, vh), red = '#ff5a36', cr = '#fff3e4', tl = '#7ff5e8';
  if (inSeat()) glass(); const c = proj(v1.copy(pos).addScaledVector(fwd, 420)), q = m * .045; ink(cr, 2.2, () => { hc.moveTo(c.x - q * 1.6, c.y); hc.lineTo(c.x - q * .5, c.y); hc.moveTo(c.x + q * .5, c.y); hc.lineTo(c.x + q * 1.6, c.y); hc.moveTo(c.x, c.y - q * 1.6); hc.lineTo(c.x, c.y - q * .5); hc.moveTo(c.x, c.y + q * .5); hc.lineTo(c.x, c.y + q * 1.2); hc.moveTo(c.x + 1.5, c.y); hc.arc(c.x, c.y, 1.5, 0, 7); });
  const nf = foes.filter(f => f.k !== 'dep' && f.k !== 'sam' && (world || f.s > P.s)).sort((a, b) => a.p.distanceTo(pos) - b.p.distanceTo(pos)).slice(0, 3), nd1 = foes.filter(f => f.k === 'dep').sort((a, b) => a.p.distanceTo(pos) - b.p.distanceTo(pos))[0];
  for (const f of foes) {
    const p = proj(f.p), d = f.p.distanceTo(pos); if (p.off) { if (world && (f === nd1 || nf.includes(f))) { const a = p.back ? Math.PI / 2 - clamp(p.cx / 200, -1.2, 1.2) : p.a, x = vw / 2 + Math.cos(a) * m * .42, y = vh / 2 + Math.sin(a) * m * .36; arrow(x, y, a, f.k === 'dep' ? '#ffb060' : '#ff4fa3', .75); if (G.phase !== 'intro') word(d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m', x, y - 15, cr); } continue; } if (!world && f.s < P.s) continue; const on = f === G.tgt, z = clamp(f.r * 1.1 * vh / d / (2 * Math.tan(cam.fov * D2R / 2)) * 1.05, 11, m * .3), g = z * .45;
    if (G.slow > 0 && f.k !== 'sam') ink(tl, 2.6, () => { const k = z + 9; hc.moveTo(p.x, p.y - k); hc.lineTo(p.x + k, p.y); hc.lineTo(p.x, p.y + k); hc.lineTo(p.x - k, p.y); hc.closePath(); });
    ink(on ? (G.lock === 1 ? red : tl) : f.k === 'dep' ? '#ffb060' : cr, on ? 2.6 : 1.5, () => { for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { hc.moveTo(p.x + i * z, p.y + k * (z - g)); hc.lineTo(p.x + i * z, p.y + k * z); hc.lineTo(p.x + i * (z - g), p.y + k * z); } });
    if (d > 900 && f === nf[0] && G.phase !== 'intro') word(`${f.name || (f.k === 'bmb' ? 'Tu-95' : 'Tu-160')} ${(d / 1000).toFixed(1)} km`, p.x, p.y - z - 9, cr);
    if (on) { const l = proj(v1.copy(f.v).multiplyScalar(d / 1000).add(f.p)); ink(tl, 2, () => { hc.moveTo(l.x + 5, l.y); hc.arc(l.x, l.y, 5, 0, 7); }); }
    if (on) { if (G.lock < 1) ink(tl, 3, () => hc.arc(p.x, p.y, z + 7, -1.57, -1.57 + 6.28 * G.lock)); else { ink(red, 2.4, () => { const k = z + 9; hc.moveTo(p.x, p.y - k); hc.lineTo(p.x + k, p.y); hc.lineTo(p.x, p.y + k); hc.lineTo(p.x - k, p.y); hc.closePath(); }); word('Locked', p.x, p.y + z + 25, '#ffd9c8'); } }
    if (f.k !== 'boss' && on) { hc.fillStyle = '#2a1630b0'; hc.fillRect(p.x - 26, p.y - z - 15, 52, 6); hc.fillStyle = red; hc.fillRect(p.x - 25, p.y - z - 14, 50 * Math.max(0, f.hp / f.max), 4); if ((f.name || f.k === 'bmb') && p.y - z > 116) word(f.name || 'Tu-95', p.x, p.y - z - 21, cr); }
  }
  for (const r of rockets) {
    if (r.mine || r.lure) continue; const p = proj(r.p), d = r.p.distanceTo(pos), hot = d < FR, bl = hot && Math.floor(U.t.value * 12) % 2 ? cr : red;
    if (!p.off) { const k = clamp(9 + 9000 / d * .35, 12, 44); ink(bl, hot ? 4.5 : 2, () => { hc.moveTo(p.x + k, p.y); if (hot) hc.arc(p.x, p.y, k, 0, 7); else for (let i = 0; i < 6; i++) { hc.moveTo(p.x + Math.cos(i * 1.047) * k, p.y + Math.sin(i * 1.047) * k); hc.arc(p.x, p.y, k, i * 1.047, i * 1.047 + .6); } }); word(Math.round(d) + ' m', p.x, p.y - k - 8, '#ffd9c8'); }
    else { const a = p.back ? Math.PI / 2 - clamp(p.cx / 120, -1, 1) : p.a, x = vw / 2 + Math.cos(a) * m * .34, y = vh / 2 + Math.sin(a) * m * .34; arrow(x, y, a, bl, 1); word(Math.round(d) + ' m', x, y - 20, '#ffd9c8'); }
  }
  for (const r of rockets) if (r.mine && r.mine.p) { const p = proj(r.mine.p); if (!p.off) ink(tl, 1.6, () => { const k = 7 + 4 * Math.sin(U.t.value * 14); hc.moveTo(p.x, p.y - k); hc.lineTo(p.x + k, p.y); hc.lineTo(p.x, p.y + k); hc.lineTo(p.x - k, p.y); hc.closePath(); }); }
  corner(); if (world) { map(); baseHud(m); } fuel();
  for (const a of G.ln) { const p = proj(a.p), d = a.p.distanceTo(pos); if (p.off || !world && a.s < P.s) continue; const k = clamp(27 * vh / d / (2 * Math.tan(cam.fov * D2R / 2)), 15, m * .3); ink(CIV, 2, () => { for (let i = 0; i < 8; i++) { hc.moveTo(p.x + Math.cos(i * .785) * k, p.y + Math.sin(i * .785) * k); hc.arc(p.x, p.y, k, i * .785, i * .785 + .45); } }); if (d < 900) word(`Airliner ${Math.round(d)} m`, p.x, p.y + k + 18, CIV); }
  const gt = G.gates && G.gates[G.gi]; if (gt && G.phase !== 'clear' && G.phase !== 'failed') { const p = proj(gt.m.position), d = Math.round(gt.m.position.distanceTo(pos)); if (p.off) { const a = p.back ? Math.PI / 2 - clamp(p.cx / 200, -1.2, 1.2) : p.a, x = vw / 2 + Math.cos(a) * m * .3, y = vh / 2 + Math.sin(a) * m * .28; arrow(x, y, a, '#ffd36b', 1); word('Gate', x, y - 20, '#ffe9b0'); } else word(d + ' m', p.x, p.y, '#ffe9b0'); }
  const al = G.ally; if (al && al.hp > 0) { const p = proj(al.p); if (p.off) { if (world) { const a = p.back ? Math.PI / 2 - clamp(p.cx / 200, -1.2, 1.2) : p.a, x = vw / 2 + Math.cos(a) * m * .3, y = vh / 2 + Math.sin(a) * m * .28; arrow(x, y, a, tl, .9); word('C-17', x, y - 18, tl); } } else word('C-17', p.x, p.y - 22, tl); }
  const bs = foes.find(f => f.k === 'boss'), bar = bs && (bs.hp < bs.max || bs.p.distanceTo(pos) < 1100) ? [BOSS, bs.hp / bs.max, '#ff4fa3'] : al ? ['C-17', al.hp / 100, tl] : G.plan.type === 'defend' ? ['City', G.city / 100, tl] : null;
  if (bar) { const w = Math.min(280, vw * .5), x = (vw - w) / 2, y = vw < vh ? 152 : 62; hc.fillStyle = '#2a1630c0'; hc.fillRect(x - 2, y - 2, w + 4, 11); hc.fillStyle = bar[2] === tl && bar[1] < .35 ? red : bar[2]; hc.fillRect(x, y, w * Math.max(0, bar[1]), 7); word(bar[0], vw / 2, y + 23, cr); }
  if (inp.drag && !useTilt()) { const o = inp.drag; ink('#fff3e4a0', 2, () => { hc.moveTo(o.x + 46, o.y); hc.arc(o.x, o.y, 46, 0, 7); }); hc.fillStyle = '#fff3e4c0'; hc.beginPath(); const l = Math.hypot(o.dx, o.dy), k = l > 46 ? 46 / l : 1; hc.arc(o.x + o.dx * k, o.y + o.dy * k, 18, 0, 7); hc.fill(); }
}
function panel(dt) {
  put('score', Math.floor(G.score).toLocaleString()); put('chain', G.chain > 0 ? `Chain ×${1 + Math.min(G.chain, 6) * .5}` : ''); put('tele', `${Math.round(P.v * 3.2)} kt   ${Math.max(0, Math.round(P.y - floorY(P.x, P.s, P.y) - (P.gt || P.gnd ? GHT : 0)))} m`);
  const h = Math.round(G.hull / G.jet.hull * 100); if (shown.h !== h) { shown.h = h; $('hull').style.width = h + '%'; $('hull').classList.toggle('low', h < 35); }
  const k = G.fl + '/' + G.jet.flares; if (shown.f !== k) { shown.f = k; $('pips').innerHTML = Array.from({ length: G.jet.flares }, (_, i) => `<i class="${i < G.fl ? 'f' : ''}"></i>`).join(''); $('flare').classList.toggle('out', !G.fl); $('flare').setAttribute('aria-label', `Flares, ${G.fl} left`); }
  const inf = G.slow > 0, m = (inf ? 'all' : G.ms) + '/' + G.jet.msl; if (shown.m !== m) { shown.m = m; $('mpips').innerHTML = Array.from({ length: G.jet.msl }, (_, i) => `<i class="${inf || i < G.ms ? 'f' : ''}"></i>`).join(''); $('missile').classList.toggle('out', !G.ms && !inf); $('missile').setAttribute('aria-label', inf ? 'Homing missiles, unlimited' : `Homing missiles, ${G.ms} left`); }
  const lon = G.lz > 0, ln = lon ? 'Firing' : G.lc > 0 ? Math.ceil(G.lc) + ' s' : 'Laser', lp = lon ? G.lz / LASER.burst[G.jet.gun] : 1 - G.lc / LASER.wait; put('ltxt', ln); const lq = Math.round(lp * 50) * 2 + '%'; if (shown.lq !== lq) { shown.lq = lq; $('laser').style.setProperty('--p', lq); } if (shown.l !== ln) { shown.l = ln; $('laser').classList.toggle('out', !lon && G.lc > 0); $('laser').classList.toggle('hot', lon); $('laser').setAttribute('aria-label', lon ? 'Laser firing' : G.lc > 0 ? 'Laser recharging' : 'Laser ready'); }
  const sh = G.jet.shield ? Math.round(G.sh / G.jet.shield * 100) : -1; if (shown.s !== sh) { shown.s = sh; $('shbox').hidden = sh < 0; $('sh').style.width = Math.max(0, sh) + '%'; }
  const bq = Math.round(G.bf * 100), bc = G.ab ? 2 : G.bl ? 1 : 0; if (shown.bq !== bq) { shown.bq = bq; $('bst').style.width = bq + '%'; } if (shown.bc !== bc) { shown.bc = bc; $('bst').className = ['', 'out', 'hot'][bc]; }
  put('rnd', G.free ? 'Free flight' : G.drill ? 'Practice' : `Round ${G.round}`); put('lft', goal());
  const ld = canLand() ? P.gt ? 2 : 1 : 0, sk = G.phase === 'home' && !P.gnd; if (shown.ld !== ld) { shown.ld = ld; $('land').hidden = !ld; $('land').textContent = ld > 1 ? 'Go around' : 'Land'; $('land').classList.toggle('dn', ld > 1); } if (shown.sk !== sk) { shown.sk = sk; $('skip').hidden = !sk; }
  const tv = canThr(); if (shown.tv !== tv) { shown.tv = tv; $('thr').hidden = !tv; $('play').classList.toggle('pw', tv); if (tv) inp.fire = false; } if (tv) {
    const t = Math.round(inp.th * 200) / 2; if (shown.t !== t) { shown.t = t; $('thr').style.setProperty('--h', t / 100); $('thr').setAttribute('aria-valuenow', Math.round(t)); } put('thrn', Math.round(t) + '%');
    const go = P.gnd && G.svc === 2 && P.v < 2, tg = !P.gnd && P.gt && save.ld === 1 ? VA() : 0, bk = tg + '/' + go; if (shown.bk !== bk) { shown.bk = bk; $('band').hidden = !tg; if (tg) { const a = tOf(tg - 12), b = tOf(tg + 12); $('band').style.bottom = `calc(14px + (100% - 28px) * ${a.toFixed(3)})`; $('band').style.height = `calc((100% - 28px) * ${(b - a).toFixed(3)})`; } $('thr').classList.toggle('nudge', go); } }
  const so = G.slow > 0, sr = !so && G.sm >= 1; put('stxt', so ? Math.ceil(G.slow) + ' s' : 'Slow-mo'); const sq = Math.round((so ? G.slow / 5 : G.sm) * 50) * 2 + '%'; if (shown.sq !== sq) { shown.sq = sq; $('slow').style.setProperty('--p', sq); } if (shown.so !== so + '' + sr) { shown.so = so + '' + sr; $('slow').classList.toggle('out', !so && !sr); $('slow').classList.toggle('hot', so); $('slow').classList.toggle('rdy', sr); $('slowv').classList.toggle('on', so); $('slow').setAttribute('aria-label', so ? 'Slow motion on' : sr ? 'Slow motion ready' : 'Slow motion charging'); }
  G.flash = Math.max(0, G.flash - dt * 2.4); const fo = (G.flash * .75).toFixed(2); if (shown.fo !== fo) { shown.fo = fo; $('hit').style.opacity = fo; } if (msgT > 0 && (msgT -= dt) <= 0) $('msg').textContent = '';
}

/* ---------- screens ---------- */
function show(n) { $('play').classList.toggle('school', !!G.drill); for (const i of ['play', 'menu', 'sheet', 'over', 'shop', 'school', 'roam']) $(i).hidden = i !== n; document.body.classList.toggle('drag', touch && !useTilt()); }
function note(t) { $('note').textContent = t; $('note').hidden = !t; }
function menu() {
  G.on = false; G.dead = 0; G.attract = true; G.drill = G.free = 0; clear(); setWeather(); G.slow = G.roll = 0; setWorld(0); dress(); time = 0; light(1); bakeSky(); body.visible = true; tracer.count = 0; const j = JETS[save.jet], ok = save.best >= j.need;
  $('jn').textContent = j.name; $('jd').textContent = ok ? j.text : `Score ${j.need.toLocaleString()} to unlock`; $('fly').disabled = !ok; $('fly').textContent = ok ? (skipTilt ? 'Fly with drag' : 'Fly') : 'Locked'; $('best').textContent = [save.best ? `Best ${save.best.toLocaleString()}` : '', medalCount() ? `${medalCount()} medals` : ''].filter(Boolean).join(', ');
  if (!touch) $('how').textContent = 'Steer with the mouse or arrow keys. Space fires, L is the laser, M launches missiles, F drops flares, B boosts, R rolls, C is slow-mo, G lowers the wheels near base, plus and minus set the power, V switches the cockpit view, P pauses.'; else if (save.mode === 'drag') $('how').textContent = 'Drag on the left of the screen to steer. Hold a second finger down to boost.'; else if (save.mode === 'turn') $('how').textContent = 'Hold the phone up, then tap Fly. Turn left or right to steer, tip its top edge toward you to climb. Hold the screen to boost.'; show('menu');
}
$('ver').textContent = `Version ${VERSION}`;
let skipTilt = false, busy = false; const begin0 = () => begin();
const fly = async go => {
  if (busy) return; busy = true; audio();
  if (touch && save.mode !== 'drag' && !gy.live && !skipTilt) {
    const ok = await askTilt(); if (ok === 'again') { busy = false; note('Motion is allowed. Tap Fly once more.'); return; } if (!ok) { busy = false; skipTilt = true; $('fly').textContent = 'Fly with drag'; note('No tilt signal here. The Claude app blocks it, so open this page in Safari and allow motion when asked. Or fly by dragging.'); return; }
  }
  note(''); busy = false; go();
};
$('fly').onclick = () => fly(begin0); $('sch').onclick = () => { audio(); $('schn').hidden = true; steps(); show('school'); }; $('schx').onclick = () => menu();
$('fre').onclick = () => { audio(); $('frn').hidden = true; for (let i = 0; i < 3; i++) $('fr' + i).value = save.fr[i]; show('roam'); }; $('frx').onclick = () => menu(); for (let i = 0; i < 3; i++) $('fr' + i).oninput = e => { save.fr[i] = +e.target.value; store(); };
$('frgo').onclick = () => { note(''); fly(() => wander()).then(() => { const t = $('note').textContent; $('frn').hidden = !t; $('frn').textContent = t.replace('Tap Fly once more', 'Tap it once more'); }); };
hold($('view'), () => view());
{ const el = $('thr'), to = e => { const b = el.getBoundingClientRect(); let v = clamp((b.bottom - 14 - e.clientY) / (b.height - 28), 0, 1); inp.th = v < .04 ? 0 : v > .96 ? 1 : v; }; let id = null; el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); id = e.pointerId; try { el.setPointerCapture(id); } catch (x) {} el.classList.add('on'); to(e); }); el.addEventListener('pointermove', e => { if (e.pointerId === id) to(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, e => { if (e.pointerId === id) { id = null; el.classList.remove('on'); } }); el.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); el.addEventListener('keydown', e => { const d = { ArrowUp: .05, ArrowDown: -.05 }[e.code]; if (d) { e.preventDefault(); e.stopPropagation(); inp.th = clamp(inp.th + d, 0, 1); } }); }
for (const [id, sh] of [['d1', 0], ['d2', 1]]) $(id).onclick = () => { const was = $('note').textContent; note(''); fly(() => drill(sh)).then(() => { const t = $('note').textContent; $('schn').hidden = !t; $('schn').textContent = t.replace('Tap Fly once more', 'Tap it once more'); if (!t) note(was && ''); }); };
hold($('land'), () => { if (canLand()) gear(P.gt ? 0 : 1); }); $('skip').onclick = () => { if (G.phase === 'home') { G.skip = true; G.phase = 'clear'; G.pt = 9; } };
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
function sheet(m) { fromMenu = m; $('gfxn').textContent = status(); for (const k in FXN) $('fx-' + k).checked = !!save.fx[k]; idle = []; $('fpsn').textContent = 'Checking what your phone allows'; $('sheett').textContent = m ? 'Settings' : 'Paused'; $('resume').textContent = m ? 'Done' : 'Resume'; $('quit').hidden = m; $('level').hidden = !gy.live; const st = $('start'); st.innerHTML = Array.from({ length: Math.ceil(save.reach / 5) }, (_, i) => `<option value="${i * 5 + 1}">Round ${i * 5 + 1}</option>`).join(''); $('startl').hidden = !m || save.reach < 6; st.value = save.start; for (const k of ['mode', 'diff', 'sens', 'inv', 'snd', 'tk', 'ld', 'fu']) $(k).value = save[k]; if (eng) eng.gain.value = 0; show('sheet'); }
const pauseIt = () => { if (G.on && !G.paused && !G.dead) { G.paused = true; inp.fire = false; inp.drag = null; inp.held.clear(); sheet(false); } };
$('opts').onclick = () => sheet(true); $('pause').onclick = pauseIt; $('level').onclick = () => { pickAngle(); level(); $('level').textContent = 'Level set'; setTimeout(() => $('level').textContent = 'Set current tilt as level', 1200); };
$('resume').onclick = async () => { audio(); if (fromMenu) return menu(); if (touch && save.mode !== 'drag' && !gy.live) await askTilt(); if (gy.live) { pickAngle(); level(); } G.paused = false; inp.mouse = null; P.safe = 1.5; show('play'); };
$('quit').onclick = () => { G.paused = false; G.why = ''; if (G.drill) menu(); else finish(); }; $('again').onclick = () => { audio(); begin(); }; $('home').onclick = menu;
$('fps').value = save.fps; $('gfx').value = save.gfx; $('gfx').oninput = e => { save.gfx = e.target.value; save.lv = 4; store(); pickLevel(); setLevel(lv); bakeSky(); $('gfxn').textContent = status(); };
$('fxs').innerHTML = Object.entries(FXN).map(([k, n]) => `<label><input type="checkbox" id="fx-${k}"><span>${n}</span></label>`).join('');
$('fxs').onchange = e => { save.fx[e.target.id.slice(3)] = e.target.checked ? 1 : 0; store(); applyFx(); bakeSky(); $('gfxn').textContent = status(); }; $('fpsv').hidden = !save.fps; $('fps').oninput = e => { save.fps = +e.target.value; $('fpsv').hidden = !save.fps; store(); };
$('start').oninput = e => { save.start = +e.target.value; store(); };
$('ld2').oninput = e => { save.ld = +e.target.value; $('ld').value = save.ld; store(); steps(); };
const steps = () => { $('ld2').value = save.ld; for (const e of document.querySelectorAll('[data-e]')) e.hidden = (e.dataset.e === '1') !== !save.ld; };
for (const k of ['mode', 'diff', 'sens', 'inv', 'snd', 'tk', 'ld', 'fu']) $(k).oninput = e => { save[k] = k === 'mode' ? e.target.value : +e.target.value; store(); if (k === 'mode') { skipTilt = false; note(''); } if (k === 'snd' && master) master.gain.value = save.snd ? .5 : 0; };

/* ---------- touches, mouse, keys ---------- */
function hold(el, dn, up) { el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {} el.classList.add('on'); dn(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, () => { el.classList.remove('on'); up && up(); }); };
hold($('fire'), () => inp.fire = true, () => inp.fire = false); hold($('flare'), dropFlares); hold($('missile'), salvo); hold($('laser'), laser); hold($('slow'), slowmo);
let sw = null, tapT = 0, tapX = 0;
const flick = (e, t) => { if (e.pointerType === 'mouse') return; if (!useTilt() && t - tapT < 300 && Math.abs(e.clientX - tapX) < 70) roll(Math.abs(inp.x) > .12 ? inp.x : e.clientX - vw / 2); tapT = 0; sw = { id: e.pointerId, x: e.clientX, y: e.clientY, t }; };
const swipe = (e, t) => { if (!sw || sw.id !== e.pointerId || !useTilt()) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; if (t - sw.t > 300) { sw.x = e.clientX; sw.y = e.clientY; sw.t = t; } else if (Math.abs(dx) > 46 && Math.abs(dx) > 1.4 * Math.abs(dy)) { sw = null; roll(dx); } };
cv.addEventListener('pointerdown', e => { flick(e, performance.now()); if (e.pointerType === 'mouse') { if (e.button === 2) dropFlares(); else inp.fire = true; return; } inp.held.add(e.pointerId); if (!inp.drag) inp.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; });
addEventListener('pointermove', e => { swipe(e, performance.now()); if (e.pointerType === 'mouse') inp.mouse = [e.clientX / vw * 2 - 1, e.clientY / vh * 2 - 1]; else if (inp.drag && inp.drag.id === e.pointerId) { inp.drag.dx = e.clientX - inp.drag.x; inp.drag.dy = e.clientY - inp.drag.y; } });
cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // keeps a long press from opening the magnifier
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { inp.held.delete(e.pointerId); if (sw && sw.id === e.pointerId) { const t = performance.now(); if (t - sw.t < 220 && Math.hypot(e.clientX - sw.x, e.clientY - sw.y) < 14) { tapT = t; tapX = e.clientX; } sw = null; } if (e.pointerType === 'mouse') inp.fire = false; else if (inp.drag && inp.drag.id === e.pointerId) inp.drag = null; });
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest?.('.sheet')) e.preventDefault(); }, { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('keydown', e => { if (!G.on || G.paused) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (!e.repeat) { if (e.code === 'KeyF' || e.code === 'ShiftLeft') dropFlares(); if (e.code === 'KeyM' || e.code === 'KeyE') salvo(); if (e.code === 'KeyL' || e.code === 'KeyQ') laser(); if (e.code === 'KeyR') roll(inp.x || 1); if (e.code === 'KeyG' && canLand()) gear(P.gt ? 0 : 1); if (e.code === 'KeyC' || e.code === 'KeyT') slowmo(); if (e.code === 'KeyV') view(); if (e.code === 'KeyP' || e.code === 'Escape') pauseIt(); } inp.keys[e.code] = true; }); addEventListener('keyup', e => inp.keys[e.code] = false); addEventListener('blur', () => { inp.keys = {}; inp.held.clear(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseIt(); if (AC) AC.suspend(); } else if (AC) AC.resume(); });

/* ---------- loop ---------- */
let last = 0, slow = 0, frames = 0, idle = [], cap = 0, boot = 34;

/* ---------- finishing stage: the frame is drawn in high range, then lit, blurred and graded ---------- */
const post = { bad: '', checks: 0, main: null, half: null, q: [], mir: null }, vcam = new T.PerspectiveCamera(), M5 = new T.Matrix4(), prevVP = new T.Matrix4(), curVP = new T.Matrix4(), prevPos = new T.Vector3(), plane = new T.Plane(), clipP = new T.Vector4(), qv = new T.Vector4(), RIGHT = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), sunDir).normalize(), UPV = new T.Vector3().crossVectors(sunDir, RIGHT);
const target = (w, h, type, depth) => new T.WebGLRenderTarget(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)), { type, depthBuffer: !!depth, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
function resizePost() {
  for (const t of [post.main, post.half, post.mir, ...post.q]) if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); } post.main = post.half = post.mir = null; post.q = []; if (!LQ.post || post.bad) return; const w = vw * res, h = vh * res;
  post.main = target(w, h, HF, 1); post.main.depthTexture = new T.DepthTexture(post.main.width, post.main.height, T.UnsignedIntType); post.main.depthTexture.minFilter = post.main.depthTexture.magFilter = T.NearestFilter;
  post.q = [0, 1, 2].map(() => target(w / 4, h / 4, HF)); if (LQ.ao) post.half = target(w / 2, h / 2, T.UnsignedByteType); if (LQ.ref) post.mir = target(w * LQ.ref, h * LQ.ref, HF, 1);
}
const PU = { tC: one(null), tD: one(null), tB: one(null), tR: one(null), tA: one(null), px: one(new T.Vector2()), tn: one(new T.Vector2()), sun2: one(new T.Vector3()), mv: one(new T.Matrix4()), mb: one(0), aoOn: one(0), rayC: one(new T.Color()), dir: one(new T.Vector2()), lo: one(new T.Vector3()), hi: one(new T.Vector3()), g: one(new T.Vector4(1, 1, 0, 0)), tick: one(0) };
const PH = `precision highp float;precision highp sampler2D;varying vec2 uv0;uniform sampler2D tC,tD,tB,tR,tA;uniform vec2 px,tn,dir;uniform vec3 sun2,rayC,lo,hi;uniform mat4 mv;uniform float mb,aoOn,tick;uniform vec4 g;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float lin(float z){return 16000./(8001.-(z*2.-1.)*7999.);}`;
const pmat = f => new T.ShaderMaterial({ uniforms: PU, vertexShader: FS, depthTest: false, depthWrite: false, fragmentShader: PH + f });
const mBright = pmat(`void main(){vec3 c=(texture2D(tC,uv0+px).rgb+texture2D(tC,uv0-px).rgb+texture2D(tC,uv0+vec2(px.x,-px.y)).rgb+texture2D(tC,uv0+vec2(-px.x,px.y)).rgb)*.25;c=clamp(c,0.,12.);float m=max(c.r,max(c.g,c.b));vec2 a=(uv0-sun2.xy)*vec2(tn.x/tn.y,1.);
  gl_FragColor=vec4(c*smoothstep(1.2,2.8,m)*.42,texture2D(tD,uv0).r>.99998?exp(-dot(a,a)*7.)*clamp(m*.75,0.,1.):0.);}`);
const mBlur = pmat(`void main(){vec4 s=texture2D(tB,uv0)*.227;s+=(texture2D(tB,uv0+dir*1.385)+texture2D(tB,uv0-dir*1.385))*.316;s+=(texture2D(tB,uv0+dir*3.231)+texture2D(tB,uv0-dir*3.231))*.0705;gl_FragColor=s;}`);
const mRays = pmat(`void main(){vec2 st=(sun2.xy-uv0)*(.92/22.);vec2 u=uv0+st*ign(gl_FragCoord.xy);float s=0.,w=1.;for(int i=0;i<22;i++){s+=texture2D(tB,clamp(u,0.,1.)).a*w;w*=.955;u+=st;}gl_FragColor=vec4(vec3(s/14.*exp(-length((sun2.xy-uv0)*vec2(tn.x/tn.y,1.))*.9)),1.);}`);
const mAO = pmat(`vec3 P(vec2 u){float z=lin(texture2D(tD,u).r);return vec3((u*2.-1.)*tn*z,-z);}
  void main(){vec3 p=P(uv0);float z=-p.z;if(z>620.){gl_FragColor=vec4(1.);return;}vec3 n=normalize(cross(dFdx(p),dFdy(p)));float R=mix(1.6,9.,smoothstep(20.,160.,z)),rad=clamp(R/(z*tn.y*2.),px.y*3.,.09),a=ign(gl_FragCoord.xy)*6.2831853,o=0.;
  for(int i=0;i<9;i++){float f=(float(i)+.5)/9.;vec2 k=vec2(cos(a+f*14.),sin(a+f*14.))*f*rad*vec2(tn.y/tn.x,1.);vec3 v=P(uv0+k)-p;float L=length(v)+1e-4;o+=max(dot(v,n)/L-.2,0.)*smoothstep(R*2.4,R*.5,L);}
  gl_FragColor=vec4(vec3(clamp(1.-o*.26,.25,1.)),1.);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.),smoothstep(320.,620.,z));}`);
const mFinal = pmat(`vec3 S(vec2 u){return clamp(texture2D(tC,u).rgb,0.,24.);}
  float lm(vec3 c){return dot(min(c,1.2),vec3(.3,.59,.11));}
  vec3 roll(vec3 x){vec3 a=vec3(.74);return mix(x,a+(1.-a)*(1.-exp(-(x-a)/(1.-a))),step(a,x));}
  void main(){float dep=texture2D(tD,uv0).r,z=lin(dep);vec3 c=S(uv0);float bl=0.;
  if(mb>.5&&z>46.){vec4 h=mv*vec4(uv0*2.-1.,dep*2.-1.,1.);vec2 v=(uv0-(h.xy/h.w*.5+.5))*.42;float L=length(v);v*=min(1.,.03/max(L,1e-5));L=length(v/px);
   if(L>1.2){bl=1.;float j=ign(gl_FragCoord.xy+tick)-.5,w=1.;for(int i=0;i<9;i++){if(float(i)>=mb)break;vec2 u=uv0+v*((float(i)+j+.5)/mb-.5);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;float k=step(46.,lin(texture2D(tD,u).r));c+=S(u)*k;w+=k;}c/=w;}}
  if(bl<.5){vec3 a=S(uv0+vec2(-px.x,-px.y)*.6),b=S(uv0+vec2(px.x,-px.y)*.6),e=S(uv0+vec2(-px.x,px.y)*.6),f=S(uv0+px*.6);float la=lm(a),lb=lm(b),le=lm(e),lf=lm(f),l0=lm(c),mx=max(l0,max(max(la,lb),max(le,lf))),mn=min(l0,min(min(la,lb),min(le,lf)));
   if(mx-mn>max(.045,mx*.11)){vec2 dr=vec2(-((la+lb)-(le+lf)),(la+le)-(lb+lf));float rd=max((la+lb+le+lf)*.03,.008),rc=1./(min(abs(dr.x),abs(dr.y))+rd);dr=clamp(dr*rc,-6.,6.)*px;vec3 r1=(S(uv0+dr*-.1667)+S(uv0+dr*.1667))*.5,r2=r1*.5+(S(uv0-dr*.5)+S(uv0+dr*.5))*.25;float l2=lm(r2);c=(l2<mn||l2>mx)?r1:r2;}}
  if(aoOn>.5){vec2 q=px*2.;float o=(texture2D(tA,uv0+q*vec2(.5,1.5)).r+texture2D(tA,uv0+q*vec2(-1.5,.5)).r+texture2D(tA,uv0+q*vec2(1.5,-.5)).r+texture2D(tA,uv0+q*vec2(-.5,-1.5)).r+texture2D(tA,uv0).r)*.2;c*=mix(o,1.,smoothstep(.75,1.4,lm(c))*.8);}
  c+=texture2D(tB,uv0).rgb*1.15;c+=rayC*texture2D(tR,uv0).r*sun2.z;
  if(g.z>.5){float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,g.x);c=max((c-.42)*g.y+.42,0.);l=clamp(l,0.,1.);c*=mix(lo,hi,smoothstep(.05,.85,l));}
  c=roll(c);if(g.z>.5){vec2 e=uv0-.5;c*=1.-dot(e,e)*g.w;vec2 gp=fract((gl_FragCoord.xy+tick*37.)*vec2(.1031,.1030));gp+=dot(gp,gp.yx+33.33);c+=(fract((gp.x+gp.y)*gp.x*17.)-.5)*.016;}gl_FragColor=vec4(max(c,0.),1.);}`);
// colour grade per sky: shadow tint, highlight tint, saturation, contrast, vignette
const GRADE = [[[.93, .97, 1.1], [1.07, 1.01, .93], 1.1, 1.07, .5], [[.95, 1, 1.07], [1.04, 1.01, .96], 1.08, 1.1, .5], [[.92, .92, 1.12], [1.08, 1, .92], 1.04, 1.07, .58], [[.86, .96, 1.18], [.98, 1.02, 1.07], 1.06, 1.1, .7], [[.98, .9, 1.16], [1.06, .98, 1.05], 1.16, 1.12, .7], [[.95, .97, 1.08], [1.05, 1.01, .94], .98, 1.05, .5], [[1.02, .97, .94], [1.07, 1, .88], .96, 1.05, .6], [[.88, .98, 1.14], [1.02, 1.01, 1], 1.04, 1.08, .45], [[.92, 1, 1.1], [1, 1.01, 1.03], .9, 1.04, .5], [[.9, 1.01, 1.08], [1.06, 1.02, .94], 1.14, 1.08, .45], [[.88, .99, 1.12], [1.01, 1.03, 1.04], .92, 1.1, .75]];
function applyFx() {
  const F = save.fx, b = v => v ? 1 : 0, sh = F.shd && LQ.shd; U.fN.value = b(F.nrm && lv > 0); U.fF.value = b(F.nrm && LQ.fine); U.fR.value = b(F.rgh && lv > 0); U.fA.value = b(F.ao); U.fC.value = b(F.sss); U.fV.value = b(F.vol); U.fH.value = b(F.hdr);
  paint.normalScale.setScalar(F.nrm ? .55 : 0); if (!!paint.roughnessMap !== !!F.rgh) { paint.roughnessMap = paint.metalnessMap = F.rgh ? skinR : null; paint.roughness = F.rgh ? .95 : .6; paint.metalness = F.rgh ? .42 : .2; paint.needsUpdate = true; }
  sun.castShadow = !!sh; if (sh && sun.shadow.mapSize.x !== LQ.shd) { sun.shadow.mapSize.set(LQ.shd, LQ.shd); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } U.shPx.value = 1 / LQ.shd; } if (!sh) { U.fS.value = 0; U.shT.value = null; }
}
cv.addEventListener('webglcontextrestored', () => setTimeout(() => { post.checks = 0; for (const t of [U.det.value, U.wav.value, skinN, skinR]) t.needsUpdate = true; pm = null; if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } size(); bakeSky(); }, 50)); // after the phone takes the graphics memory back
function setLevel(n) { lv = clamp(n, 0, 5); LQ = LEVELS[lv]; res = Math.min(full(), LQ.res); applyFx(); size(); }
function status() { // plain words for Settings
  if (post.bad) return post.bad; const off = Object.keys(FXN).filter(k => save.fx[k] && (k === 'ao' ? !LQ.ao : k === 'shd' ? !LQ.shd : k === 'ref' ? !LQ.ref : k === 'mb' ? !LQ.mb && !calm : k === 'nrm' || k === 'rgh' ? !lv : k === 'prt' ? lv < 2 : k === 'vol' || k === 'grd' ? !LQ.post : 0)).map(k => FXN[k].toLowerCase());
  return `Quality ${lv} of 5. ` + (off.length ? `Paused to keep it smooth: ${off.join(', ')}.` : 'Every effect you switched on is running.') + (calm && save.fx.mb ? ' Motion blur stays off because Reduce Motion is on in your phone settings.' : '');
}
function waterAhead() { if (!world) return true; if (RG.sea) return true; v1.set(-2150 - cam.position.x, 0, 600 - cam.position.z); const d = v1.length(); cam.getWorldDirection(v2); return d < 1100 || d < 3600 && v1.dot(v2) / d > .35; }
function eyeAt(p) { U.eye.value.copy(p); const f = x => ((x % 200) + 200) % 200; U.eyeM.value.set(f(p.x), f(p.y), f(p.z)); sky.position.copy(p); }
function shadowAim() { // the shadow map follows the action in whole-texel steps, so edges don't crawl
  const f = G.attract ? 0 : 95, t = v1.set(P.x + Math.sin(camYaw) * f, Math.max(20, P.y - 45), -P.s - Math.cos(camYaw) * f), q = 420 / sun.shadow.mapSize.x, a = Math.round(t.dot(RIGHT) / q) * q, b = Math.round(t.dot(UPV) / q) * q, c = t.dot(sunDir);
  sun.target.position.set(0, 0, 0).addScaledVector(RIGHT, a).addScaledVector(UPV, b).addScaledVector(sunDir, c); sun.position.copy(sun.target.position).addScaledVector(sunDir, 450); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.updateMatrices(sun); for (const c of chunks) c.trees.castShadow = Math.abs(c.i * LEN + 100 - P.s) < 330; if (grove) grove.castShadow = true;
}
const shadowFor = p => U.shE.value.copy(sun.shadow.matrix).multiply(M5.makeTranslation(p.x, p.y, p.z));
function mirror() { // draws the world again from under the water
  const c = vcam; c.copy(cam); c.position.set(cam.position.x, -cam.position.y, cam.position.z); v1.set(0, 0, -1).applyQuaternion(cam.quaternion); v2.set(0, 1, 0).applyQuaternion(cam.quaternion); v1.y *= -1; v2.y *= -1; c.up.copy(v2); c.lookAt(v3.copy(c.position).add(v1)); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(cam.projectionMatrix);
  const keep = c.projectionMatrix.clone(); plane.setComponents(0, 1, 0, .15).applyMatrix4(c.matrixWorldInverse); clipP.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = c.projectionMatrix.elements; qv.set((Math.sign(clipP.x) + e[8]) / e[0], (Math.sign(clipP.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clipP.multiplyScalar(2 / clipP.dot(qv)); e[2] = clipP.x; e[6] = clipP.y; e[10] = clipP.z + 1; e[14] = clipP.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const hide = [water, lakeM, smoke.m, wxM, shade, bubble].filter(o => o && o.visible), fF = U.fF.value, fP = U.fP.value; for (const o of hide) o.visible = false; U.fF.value = 0; U.fP.value = 0; U.refl.value = null; eyeAt(c.position); shadowFor(c.position);
  gl.setRenderTarget(post.mir); gl.render(scene, c); for (const o of hide) o.visible = true; U.fF.value = fF; U.refl.value = post.mir.texture; U.fP.value = 1;
  U.refM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(keep).multiply(c.matrixWorldInverse).multiply(M5.makeTranslation(cam.position.x, cam.position.y, cam.position.z));
}
function draw() {
  for (const c of chunks) { const d = c.i * LEN - P.s; c.trees.visible = d < 1900 && d > (G.attract ? -1900 : -LEN - 60); } // far trees are smaller than a dot
  if (!ready) { ready = true; size(); } const F = save.fx, on = LQ.post && !post.bad && post.main; glow.u.scale.value = smoke.u.scale.value = vh * res / (2 * Math.tan(cam.fov * D2R / 2)); SV.value.copy(sunDir).transformDirection(cam.matrixWorldInverse); cam.updateMatrixWorld();
  if (sun.castShadow) { shadowAim(); gl.shadowMap.needsUpdate = true; if (sun.shadow.map) { U.shT.value = sun.shadow.map.texture; U.fS.value = 1; } }
  if (on && post.mir && F.ref && waterAhead()) mirror(); else { U.fP.value = 0; U.refl.value = null; }
  eyeAt(cam.position); if (sun.castShadow) shadowFor(cam.position); const st = inSeat(), bv = body.visible; if (st) seatIn(); gl.setRenderTarget(on ? post.main : null); gl.render(scene, cam); if (st) { CK.visible = false; body.visible = bv; }
  if (on) {
    const m = post.main, w = m.width, h = m.height, t2 = Math.tan(cam.fov * D2R / 2); PU.tC.value = m.texture; PU.tD.value = m.depthTexture; PU.tn.value.set(t2 * cam.aspect, t2); PU.px.value.set(1 / w, 1 / h); PU.tick.value = calm ? 0 : (PU.tick.value + 1) % 64;
    v1.copy(cam.position).addScaledVector(sunDir, 1000).project(cam); const face = v2.set(0, 0, -1).applyQuaternion(cam.quaternion).dot(sunDir), ray = F.vol && LQ.vol ? smooth(face, .15, .6) * (wx === WX.none ? .62 : .4) * (time === 3 ? .5 : 1) : 0; PU.sun2.value.set(v1.x * .5 + .5, v1.y * .5 + .5, ray); PU.rayC.value.copy(now.sun).multiplyScalar(.62 + now.si * .2);
    const [a, b, c] = post.q; pass(mBright, a); if (ray > .01) { PU.tB.value = a.texture; pass(mRays, c); PU.tR.value = c.texture; } else PU.tR.value = a.texture; PU.tB.value = a.texture; PU.dir.value.set(1 / a.width, 0); pass(mBlur, b); PU.tB.value = b.texture; PU.dir.value.set(0, 1 / a.height); pass(mBlur, a); PU.tB.value = a.texture;
    PU.aoOn.value = post.half && F.ao ? 1 : 0; if (PU.aoOn.value) { pass(mAO, post.half); PU.tA.value = post.half.texture; }
    curVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); PU.mv.value.copy(prevVP).multiply(cam.matrixWorld).multiply(cam.projectionMatrixInverse); PU.mb.value = F.mb && LQ.mb && !calm && prevPos.distanceTo(cam.position) < 25 ? LQ.mb : 0; prevVP.copy(curVP); prevPos.copy(cam.position);
    const q = GRADE[time]; PU.lo.value.fromArray(q[0]); PU.hi.value.fromArray(q[1]); PU.g.value.set(q[2], q[3], F.grd ? 1 : 0, q[4]); pass(mFinal, null);
    if (post.checks < 3) check();
  }
  drawHud();
}
function check() { // if a phone can't run the finishing stage, fall back to drawing straight to the screen
  post.checks++; const c = gl.getContext(), b = new Uint8Array(4); let sum = 0; for (let i = 1; i < 8; i++) { c.readPixels(Math.floor(c.drawingBufferWidth * i / 8), Math.floor(c.drawingBufferHeight * (i % 2 ? .3 : .75)), 1, 1, c.RGBA, c.UNSIGNED_BYTE, b); sum += b[0] + b[1] + b[2]; }
  const broken = gl.info.programs.find(p => p.diagnostics && p.diagnostics.runnable === false); if (sum < 12 && time !== 3 || broken) { post.bad = `This phone could not run the full effects${broken ? ' (shader)' : ' (blank frame)'}, so the game is using the simple picture.`; setLevel(0); }
}
const capped = () => cap > 27; // the phone itself only offers about 30 frames a second
function capNote() { $('fpsn').textContent = !cap ? 'Checking what your phone allows' : capped() ? `Your phone is holding this page to ${Math.round(1000 / cap)} a second. Turn off Low Power Mode in the iPhone's Battery settings, and let the phone cool if it is warm.${self !== top ? ' Opening the game on its own site, not inside claude.ai, can also help.' : ''}` : `Your phone allows ${Math.round(1000 / cap)} a second here.`; }
function probe(gap) { // with nothing being drawn, the gap between frames is the phone's own limit
  if (gap <= 0 || gap > 200) return; idle.push(gap); if (idle.length < 24) return; const a = idle.slice(4).sort((x, y) => x - y); cap = a[a.length >> 1]; idle = []; capNote();
}
function tune(ms) { // called about once a second in flight
  if (save.gfx !== 'auto' || ms < (capped() ? cap * 1.2 : 21) || !lv) return; setLevel(lv - (ms > 34 ? 2 : 1)); save.lv = lv; store();
}
function loop(t) {
  requestAnimationFrame(loop); if (self.jetTest) return; const gap = t - last, dt = Math.min(.05, gap / 1000 || .016); last = t;
  if (boot > 0) { boot--; probe(boot < 28 ? gap : 0); return; }
  if (G.paused || !$('sheet').hidden) { probe(gap); frames = slow = 0; return; } idle = [];
  if (gap > 0) { frames++; slow += Math.min(gap, 80); }
  if (frames >= 60) { const ms = slow / frames; if (save.fps) $('fpsv').textContent = Math.round(1000 / ms) + ' fps' + (capped() && ms > 27 ? ', phone limit' : ''); if (G.on) tune(ms); frames = slow = 0; }
  step(dt); if (G.on) panel(dt); draw();
}
self.jet = { CS, surfM, set3, controls, body, burn, FUEL, smooth, wander, aloft, view, canThr, thr, tOf, vOf, inSeat, CK, mfd, SKIES, breeze, gust, VR, VA, steps, approach, ap, HOME, padY, floorY, park, gear, drill, cue, canLand, holding, DECK, RUN, GHT, service, start2, JETS, FOES, addLiner, nearLiner, linerGeos, bearGeo, bossGeo, make, T, G, P, inp, gy, save, step, draw, panel, spawn, begin, setWorld, arenaH, towers, arings, inTower, U, get world() { return world; }, clear, populate, pressing, EDGE, CITY, TOP, get flares() { return flares; }, dropFlares, salvo, laser, LASER, roll, slowmo, charge, par, brief, probe, tune, get cap() { return cap; }, set cap(v) { cap = v; }, get res() { return res; }, info: gl.info, scene, size,  goal, endRound, setRegion, setWeather, REGIONS, get RG() { return RG; }, get wx() { return wx; }, kill, plan, startRound, buy, build, left, hurt, get orbs() { return orbs; }, get shots() { return shots; }, C, H, W, chunks, steer, level, read, get rockets() { return rockets; }, get foes() { return foes; }, time: n => { time = n; light(1); bakeSky(); }, get lv() { return lv; }, cam, gl, setLevel, post, applyFx, status, U2: () => ({ refl: U.fP.value, sh: U.fS.value }), paint };

/* ---------- boot, keeping a flight across a page update ---------- */
const KEEP = ['hull', 'fl', 'score', 'kills', 'decoy', 'rings', 'cash'];
function start(d) {
  if (save.gfx === 'auto' && save.lv < 5) save.lv = Math.min(5, (save.lv | 0) + 1); pickLevel(); ready = true; setLevel(lv); view(save.view ? 1 : 0); // Automatic tries one step better each visit
  P.s = 700; P.x = C(700); terrain(true); light(1); menu(); requestAnimationFrame(loop);
  if (d && d.run) { save.jet = d.run.jet; begin(); for (const k of KEEP) G[k] = d.run[k]; G.dist = d.run.dist || 0; P.s = d.run.s; P.x = C(P.s); startRound(Math.max(1, d.run.round | 0)); light(1); terrain(true); G.paused = true; step(.001); panel(0); draw(); sheet(false); }
}
const hot = window.claude?.hot; hot?.snapshot?.(() => G.on && !G.dead && !G.drill ? { run: { jet: save.jet, s: world ? 0 : P.s, dist: G.dist, round: G.round + (G.phase === 'clear' ? 1 : 0), ...Object.fromEntries(KEEP.map(k => [k, G[k]])) } } : {});
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
