/* 世界：地形、溪流、樹林、機場、村落、橋、天空 */
THREE.ColorManagement.legacyMode = false;
const V3 = THREE.Vector3, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const LITE = matchMedia('(pointer:coarse)').matches;

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const PERM = new Uint8Array(512); { const r = rng(77), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0;[p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; }
const G2 = [1, 1, -1, 1, 1, -1, -1, -1, 1.4, 0, -1.4, 0, 0, 1.4, 0, -1.4];
function noise(x, y) {
  const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const g = (i, j, a, b) => { const k = (PERM[PERM[(X + i) & 255] + ((Y + j) & 255)] & 7) * 2; return G2[k] * a + G2[k + 1] * b; };
  return lerp(lerp(g(0, 0, fx, fy), g(1, 0, fx - 1, fy), u), lerp(g(0, 1, fx, fy - 1), g(1, 1, fx - 1, fy - 1), u), v);
}
const fbm = (x, y, o) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 5; a *= .5; } return s; };
const ridge = (x, y, o) => { let s = 0, a = .5, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x, y)) * 1.6; n = n * n * w; s += a * n; w = clamp(n * 1.4, 0, 1); x = x * 2.07 + 31; y = y * 2.07 + 11; a *= .5; } return s; };

/* ───── 高山針峰：多層角錐疊出尖峰、刃脊與垂直岩溝 ───── */
function spire(x, y, size, sd) {
  x /= size; y /= size; const X = Math.floor(x), Y = Math.floor(y); let m = 0;
  for (let j = -1; j < 2; j++)for (let i = -1; i < 2; i++) {
    const k = PERM[PERM[(X + i + sd) & 255] + ((Y + j) & 255)], k2 = PERM[k + 37], k3 = PERM[k2 + 91], dx = X + i + .15 + k / 364 - x, dy = Y + j + .15 + k2 / 364 - y, a = k3 * .0245, c = Math.cos(a), q = Math.sin(a), u = dx * c + dy * q, v = dy * c - dx * q;
    const d = Math.max(Math.abs(u) * 1.12, Math.abs(u * .5 + v * .87), Math.abs(u * .5 - v * .8)) * (.85 + k3 / 700), h = (.5 + k3 / 510) * Math.max(0, 1 - d * 1.05); if (h > m) m = h;
  } return m;
}
function alps(x, z) {
  const wx = x + fbm(x / 420, z / 420, 2) * 190, wz = z + fbm(x / 420 + 9, z / 420 + 4, 2) * 190, A = spire(wx, wz, 1250, 3), B = spire(wx, wz, 480, 71), C = spire(x + wx * .3, z, 190, 133), D = spire(x, z + wz * .2, 82, 201);
  return 1180 * Math.pow(A, 1.35) + 900 * Math.pow(B, 1.6) * (.3 + A) + 330 * Math.pow(C, 1.25) * (.2 + A) + 95 * D * (.2 + A);
}
/* 冰磨岩盤：圓滑鼓起、縫隙銳利 */
const slab = (x, z) => Math.abs(noise(x / 105, z / 105)) * 46 + Math.abs(noise(x / 41 + 7, z / 41)) * 17;

/* ───── 航線資料 ───── */
const ROUTES = [
  { id: 'yungu', name: 'Cloud Valley', sub: 'Alpine lakes, sharp peaks and glaciers', L: 8200, top: 980, drop: 420, plateau: 95, fw: 125, wob: 135, ww: 165, wh: 300, mh: 150, slope: .06, A1: 210, A2: 34, prof: 0, trees: 1.15, alp: 1, alpAt: 260, snow: 1, lake: 24,
    grass: 0x5f7a2c, grass2: 0x2c451c, rock: 0x8c877a, rock2: 0x474840, gravel: 0x857f72, strata: .12, water: 0x1b6e66, boulder: 0x8b877c, bridge: 0x8b5a33,
    stops: ['Canyon Mouth Lodge', 'Fern Forest Village', 'Deercall Meadow', 'Old Suspension Bridge', 'Teahouse Bend', 'Starstone Beach', 'Rice Ferry'] },
  { id: 'costa', coast: 1, name: 'Italian Coast', sub: 'Ten forts, coastal strafing', L: 12030, top: 72, drop: 0, plateau: 0, fw: 170, wh: 300, ww: 60, prof: 4, trees: 0, alpAt: 0,
    stops: ['Crescent Point', 'Reef Island', 'Belltower Corner', 'Twin Tower Rocks', 'Sea Gate', 'Olive Hill', 'Pine Cliff', 'White Cove', 'Lonely Reef', 'Crown Cape'] },
  { id: 'nyc', city: 1, name: 'New York Streets', sub: 'Low-level flight through Manhattan', L: 11950, top: 60, drop: 0, plateau: 0, fw: 75, wh: 300, ww: 60, prof: 3, trees: 0, alpAt: 0,
    stops: ['Park South Gate', 'Flatiron Corner', 'Broadway', 'Times Square', 'Theater District', 'East River Bridgehead', 'Brooklyn Bridge'] }
];

function makeField(R) {
  const L = R.L, F0 = R.top - R.plateau, P = R.top;
  const f = { R, L, P, endZ: -L, endX: 48 };
  f.cx = z => { const d = -z, e = smooth(350, 1500, d) * (1 - smooth(L - 1700, L - 750, d)); return e * (Math.sin(d / 520) * R.A1 + Math.sin(d / 195 + 1) * R.A2 + Math.sin(d / 1130 + 2) * R.A1 * .8); };
  f.floor = z => lerp(F0, F0 - R.drop, clamp((-z - 250) / (L - 1000), 0, 1));
  /* 溪水一階一階往下：每 78 公尺一段平水，末端是小瀑布 */
  f.step = (z, a, b) => { const d = -z / 78, i = Math.floor(d); return f.floor(-(i + smooth(a, b, d - i)) * 78); };
  f.casc = z => { const q = -z / 78, k = q - Math.floor(q), dr = f.floor(-Math.floor(q) * 78) - f.floor(-(Math.floor(q) + 1) * 78); return dr < .6 ? 0 : Math.max(smooth(.8, .86, k) * (1 - smooth(.98, 1, k) * .15), .85 * (1 - smooth(0, .3, k)) * smooth(-170, -260, z)); };
  f.fw = z => lerp(lerp(150, R.fw * (1 + .5 * noise(z / 620, 3.3)), smooth(60, 420, -z)), 215, smooth(L - 1250, L - 550, -z));
  f.lake = z => smooth(.02, .3, noise(z / 640 + 2.7, 5.5)) * smooth(500, 900, -z) * (1 - smooth(L - 1500, L - 1200, -z)); /* 平靜的湖段 */
  f.rw = z => 13 + 6 * noise(z / 210, 8.1) + R.lake * f.lake(z);
  f.rc = z => { const e = smooth(L - 1200, L - 600, -z); return f.cx(z) + lerp(Math.sin(z / 240) * f.fw(z) * .3, -95, e); };
  f.E = f.floor(-L) + 6;
  f.alpW = (by, z) => Math.min(1, smooth(R.alpAt, R.alpAt + 950, by - 620 * smooth(-1100, 300, z)) * lerp(1, .6, smooth(-900, 500, z)) + .66 * smooth(1750, 3100, z) + .95 * smooth(L + 1750, L + 2900, -z));
  f.h = (x, z) => {
    const d = -z, u = x - f.cx(z), a = Math.abs(u), fw = f.fw(z), up = 1 - smooth(25, 165, d);
    const base = lerp(f.floor(z), P, up);
    const wob = fbm(x / 170 + 5, z / 170, 3) * R.wob * 1.7;
    const a2 = a + wob * smooth(fw * .3, fw, a), t = clamp((a2 - fw) / R.ww, 0, 1);
    let p = R.prof === 0 ? t * t * (3 - 2 * t) : R.prof === 1 ? Math.pow(smooth(0, 1, t), .7) : (() => { const q = t * 4, i = Math.floor(q); return (i + smooth(.45, .95, q - i)) / 4; })();
    const wh = R.wh * (.8 + .5 * noise(z / 800, 9.7)) * lerp(1, R.prof < 2 ? .22 : .45, up) * lerp(1, .6, smooth(L - 900, L, d));
    const by = Math.max(0, a2 - fw - R.ww * .75);
    let y = base + p * wh + by * R.slope * smooth(0, 500, by) + ridge(x / 1150, z / 1150, 5) * R.mh * smooth(0, 1500, by);
    y += fbm(x / 75, z / 75, 3) * 34 * smooth(.02, .5, t) + 6 * smooth(20, fw, a) * (1 - up);
    if (R.prof < 2) y = lerp(y, base + (y - base) * .55, smooth(-100, 500, z));
    if (R.prof < 2) { const st = smooth(.05, .3, t) * (1 - smooth(.8, 1, t)); y += slab(x, z) * smooth(.75, 1, t) * (1 - up * .4) + (Math.abs(noise(x / 34, z / 34 + y / 60)) - .22) * 42 * st + Math.sin(y / 15 + noise(x / 60, z / 60) * 5) * 5 * st; }
    y += smooth(700, 1500, z) * (70 + ridge(x / 800, z / 800, 4) * 170) * (R.prof < 2 ? .25 : 1);
    const w = f.alpW(by, z); if (w > .002) y += alps(x, z) * w * R.alp;
    if (d > 60) { const rd = Math.abs(x - f.rc(z)) + noise(x / 17, z / 17) * 5, rw = f.rw(z); const bed = f.step(z, .8, 1) - 5 + smooth(rw * .55, rw + 9, rd) * 7; y = lerp(bed, y, Math.max(smooth(rw + 4, rw + 46, rd), up, smooth(L + 1500, L + 1800, d))); }
    /* 跑道整平 */
    const fs = (1 - smooth(45, 110, Math.abs(x))) * smooth(-60, -20, z) * (1 - smooth(600, 760, z)); y = lerp(y, P, fs);
    /* 跑道另一頭留出迴轉進場的開闊盆地 */ { const u = x - f.endX, k = (1 - smooth(700, 960, u)) * smooth(-420, -190, u) * smooth(-L - 3100, -L - 2700, z) * (1 - smooth(-L + 260, -L + 640, z)); if (k > 0) y = lerp(y, Math.min(y, f.E + 5 + 9 * noise(x / 160, z / 160) + 14 * smooth(90, 420, Math.abs(u))), k); }
    const fe = (1 - smooth(38, 80, Math.abs(x - f.endX))) * smooth(-L - 1540, -L - 1440, z) * (1 - smooth(-L + 380, -L + 450, z)); return lerp(y, f.E, fe);
  };
  f.water = z => f.step(z, .84, .97) - .6;
  f.ground = (x, z) => { const y = f.h(x, z); return z < -170 && Math.abs(x - f.rc(z)) < f.rw(z) + 26 ? Math.max(y, f.water(z)) : y; };
  f.onRunway = (x, z) => (Math.abs(x) < 14 && z > -36 && z < 580) ? 1 : (Math.abs(x - f.endX) < 20 && z < -L + 350 && z > -L - 1430) ? 2 : 0;
  /* 七個投遞點 */
  f.stops = R.stops.map((name, i) => { const z = -(1150 + i * (L - 2700) / 6), side = i % 2 ? 1 : -1; const x = f.cx(z) + side * f.fw(z) * .12; return { name, z, x, y: f.floor(z) + 62 + (i % 3) * 14, side }; });
  f.bridges = [.23, .47, .74].map((k, i) => ({ z: -(1150 + k * (L - 2700) + 60), i }));
  if (R.fire) fireField(f);
  return f;
}

/* ───── 共用貼圖 ───── */
const NOISE_TEX = (() => {
  const n = 256, d = new Uint8Array(n * n * 4);
  const tile = (x, y, f, s) => { const g = (a, b) => noise(a * f + s, b * f + s); const u = x, v = y; return g(u, v) * (1 - u) * (1 - v) + g(u - 1, v) * u * (1 - v) + g(u, v - 1) * (1 - u) * v + g(u - 1, v - 1) * u * v; };
  for (let j = 0; j < n; j++)for (let i = 0; i < n; i++) {
    const x = i / n, y = j / n, k = (j * n + i) * 4; let a = 0, b = 0, c = 0, m = .55;
    for (let o = 0; o < 5; o++) { const f = 4 << o; a += tile(x, y, f, 3) * m; b += tile(x, y, f, 60) * m; c += tile(x, y, f * 2, 120) * m; m *= .56; }
    d[k] = clamp(128 + a * 190, 0, 255); d[k + 1] = clamp(128 + b * 190, 0, 255); d[k + 2] = clamp(128 + c * 210, 0, 255); d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
})();
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; }
const PUFF = canvasTex(256, 256, (g, w) => { const r = rng(5); for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = r() * 62, x = 128 + Math.cos(a) * d * 1.05, y = 134 + Math.sin(a) * d * .55, q = 26 + r() * 34, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, 'rgba(255,255,255,.17)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); } });

/* 積雲：團塊狀邊緣、上亮下灰 */
const CUMULUS = canvasTex(256, 256, g => { const r = rng(12), B = []; for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = Math.sqrt(r()); B.push([128 + Math.cos(a) * d * 74, 138 + Math.sin(a) * d * 44, 16 + r() * 30 * (1.15 - d * .5)]); } B.sort((a, b) => b[1] - a[1]); for (const [x, y, q] of B) { const k = clamp((182 - y) / 95, 0, 1), c = v => Math.round(lerp(v[0], v[1], k)), gr = g.createRadialGradient(x - q * .2, y - q * .3, 0, x, y, q), t = `${c([150, 255])},${c([158, 252])},${c([176, 245])}`; gr.addColorStop(0, `rgba(${t},.55)`); gr.addColorStop(.55, `rgba(${t},.3)`); gr.addColorStop(1, `rgba(${t},0)`); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); } });
/* ───── 彩色積木合併器 ───── */
class Bag {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, color, m, shade) {
    g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); const P = g.attributes.position, N = g.attributes.normal, c = new THREE.Color(color);
    for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); const s = shade ? shade(P.getX(i), P.getY(i), P.getZ(i)) : 1; this.c.push(c.r * s, c.g * s, c.b * s); } return this;
  }
  box(w, h, d, c, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, d), c, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)); }
  cyl(r1, r2, h, c, x = 0, y = 0, z = 0, rx = 0, rz = 0, s = 12) { return this.add(new THREE.CylinderGeometry(r1, r2, h, s), c, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(x, y, z)); }
  rod(a, b, r, c, s = 6) { const d = b.clone().sub(a), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()); return this.add(new THREE.CylinderGeometry(r, r, l, s), c, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, new V3(1, 1, 1))); }
  gable(w, h, d, c, x, y, z, ry = 0) { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return this.add(g, c, new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
const MAT_V = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
const MAT_TREE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
/* 枝葉：用雜訊鏤空邊緣並打散色塊 */
MAT_TREE.onBeforeCompile = s => {
  s.uniforms.N = { value: NOISE_TEX }; s.vertexShader = 'varying vec3 vO,vNo;varying float vD;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vNo=normal;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvD=-mvPosition.z;');
  s.fragmentShader = 'varying vec3 vO,vNo;varying float vD;uniform sampler2D N;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {vec3 a=abs(vNo);a/=a.x+a.y+a.z+.001;vec3 t=texture2D(N,vO.zy*.13).rgb*a.x+texture2D(N,vO.xz*.13).rgb*a.y+texture2D(N,vO.xy*.13).rgb*a.z;vec3 u=texture2D(N,vO.zy*.47).rgb*a.x+texture2D(N,vO.xz*.47).rgb*a.y+texture2D(N,vO.xy*.47).rgb*a.z;
  vec3 w=texture2D(N,vO.zy*1.35).rgb*a.x+texture2D(N,vO.xz*1.35).rgb*a.y+texture2D(N,vO.xy*1.35).rgb*a.z;float leaf=step(vO.y<3.?.35:1.7,vO.y),nr=1.-smoothstep(60.,260.,vD);float cut=mix(t.b*.55+u.g*.45,t.b*.3+u.g*.3+w.r*.4,nr);if(leaf>.5&&vD<520.&&cut<mix(mix(.435,.465,nr),.2,smoothstep(120.,520.,vD)))discard;diffuseColor.rgb*=mix(1.,.45+1.1*smoothstep(.38,.62,w.g),nr*leaf);diffuseColor.rgb*=mix(1.,clamp(.35+(cut-.42)*4.6,.3,1.75),leaf*mix(1.,.55,smoothstep(200.,900.,vD)));}`);
};

const radial = g => { const P = g.attributes.position, n = new V3(); for (let i = 0; i < P.count; i++) { n.fromBufferAttribute(P, i).normalize(); n.y += .25; n.normalize(); g.attributes.normal.setXYZ(i, n.x, n.y, n.z); } };
const GEO_PINE = (() => {
  const b = new Bag(), r = rng(3); b.cyl(.16, .3, 3, 0x4a3524, 0, 1.2, 0, 0, 0, 5);
  for (let k = 0; k < 6; k++) {
    const y = 1.6 + k * 1.75, R = 2.7 * (1 - k / 6.7), H = 3.1, g = new THREE.ConeGeometry(R, H, 11, 1, true), P = g.attributes.position;
    for (let i = 0; i < P.count; i++)if (P.getY(i) < 0) { const q = (i % 2 ? 1.16 : .66) * (.9 + r() * .2); P.setX(i, P.getX(i) * q); P.setZ(i, P.getZ(i) * q); P.setY(i, P.getY(i) - (i % 2 ? .35 : 0)); } g.translate(0, y + H / 2, 0); g.computeVertexNormals();
    b.add(g, 0xffffff, null, (x, yy, z) => .42 + .62 * Math.hypot(x, z) / R);
  } return b.geo();
})();
const GEO_LEAF = (() => {
  const b = new Bag(); b.cyl(.18, .34, 4, 0x5a4a38, 0, 1.6, 0, 0, 0, 5);
  [[0, 5.6, 0, 2.6], [1.7, 4.4, .8, 1.9], [-1.6, 4.7, -.5, 2], [.1, 4.2, -1.6, 1.7]].forEach(([x, y, z, s], k) => { const g = new THREE.IcosahedronGeometry(s, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), q = 1 + noise(X * 1.1 + k * 7, Y * 1.1 + Z) * .5; P.setXYZ(i, X * q, Y * q * .82, Z * q); } radial(g); g.translate(x, y, z); b.add(g, 0xffffff, null, (a, h, c) => .36 + .15 * (h - 2.6) + noise(a * 2.2, c * 2.2 + h) * .3); });
  return b.geo();
})();
const GEO_BUSH = (() => { const b = new Bag(), g = new THREE.IcosahedronGeometry(1.5, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = 1 + noise(P.getX(i) * 1.7, P.getZ(i) * 1.7 + P.getY(i)) * .7; P.setXYZ(i, P.getX(i) * q, P.getY(i) * q * .65, P.getZ(i) * q); } radial(g); g.translate(0, .5, 0); b.add(g, 0xffffff, null, (x, y) => .6 + y * .25); return b.geo(); })();
const GEO_ROCK = (() => { const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = 1 + noise(P.getX(i) * 1.3 + 4, P.getZ(i) * 1.3 + P.getY(i) * 1.7) * .6; P.setXYZ(i, P.getX(i) * q * 1.2, P.getY(i) * q * .75, P.getZ(i) * q); } g.computeVertexNormals(); return new Bag().add(g, 0xffffff).geo(); })();
/* 大圓石：削平幾個面再磨圓，頂上長苔 */
const weld = g => { const P = g.attributes.position, N = new Float32Array(P.count * 3), m = new Map(), a = new V3, b = new V3, c = new V3, k = i => `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`; for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); b.sub(a); c.sub(a); b.cross(c); for (let j = 0; j < 3; j++) { const q = k(i + j), v = m.get(q) || [0, 0, 0]; v[0] += b.x; v[1] += b.y; v[2] += b.z; m.set(q, v); } } for (let i = 0; i < P.count; i++) { const v = m.get(k(i)), l = Math.hypot(...v) || 1; N.set([v[0] / l, v[1] / l, v[2] / l], i * 3); } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g; };
const boulder = (sd, det) => { let g = new THREE.IcosahedronGeometry(1, det); if (g.index) g = g.toNonIndexed(); const P = g.attributes.position, r = rng(sd), cuts = [...Array(7)].map(() => [new V3(r() - .5, r() * .9 - .3, r() - .5).normalize(), .62 + r() * .25]), v = new V3; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); for (const [n, d] of cuts) { const q = v.dot(n) - d; if (q > 0) v.addScaledVector(n, -q * .82); } v.multiplyScalar(1 + noise(v.x * 1.5 + sd, v.z * 1.5 + v.y) * .22 + noise(v.x * 5 + sd, v.z * 5 + v.y * 4) * .05); P.setXYZ(i, v.x * 1.25, v.y * .82, v.z); } return weld(g); };
const GEO_BOULDER = [boulder(3, 4), boulder(8, 4), boulder(15, 4)], GEO_STONE = [boulder(4, 1), boulder(9, 1)];
const MAT_ROCK = new THREE.MeshStandardMaterial({ roughness: .92 });
MAT_ROCK.onBeforeCompile = s => {
  s.uniforms.N = { value: NOISE_TEX }; s.vertexShader = 'varying vec3 vP,vNw;varying float vH;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{mat4 im=instanceMatrix;vP=(im*vec4(position,1.)).xyz;vNw=normalize(mat3(im)*normal);vH=(im*vec4(position,0.)).y;}');
  s.fragmentShader = 'varying vec3 vP,vNw;varying float vH;uniform sampler2D N;float gM;vec3 rt(float k){vec3 a=abs(vNw);a*=a;a/=a.x+a.y+a.z;return texture2D(N,vP.zy*k).rgb*a.x+texture2D(N,vP.xz*k).rgb*a.y+texture2D(N,vP.xy*k).rgb*a.z;}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {vec3 a=rt(.055),b=rt(.23),c=rt(.8);float g=a.r*.4+b.g*.35+c.b*.25;diffuseColor.rgb*=mix(.42,1.3,smoothstep(.34,.66,g));diffuseColor.rgb*=1.-.55*(1.-smoothstep(.0,.028,abs(a.g-.5)))*smoothstep(.45,.6,b.b);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.15,.98,.78),smoothstep(.5,.65,b.r)*.5);
  gM=smoothstep(.42,.72,vNw.y*.55+(a.b-.5)*1.5+(b.r-.5)*.7+.1);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.022,.045,.008),vec3(.1,.15,.02),c.g*.6+b.g*.4),gM*.85);diffuseColor.rgb*=mix(.34,1.,smoothstep(-.1,.55,vH+(b.g-.5)*.8));}`)
  .replace('#include <normal_fragment_maps>', `{vec3 a=abs(vNw);vec2 p=a.y>.6?vP.xz:(a.x>a.z?vP.zy:vP.xy);float e=.02,h=texture2D(N,p*.16).g+.6*texture2D(N,p*.6).r;vec2 q=vec2(h-texture2D(N,p*.16+vec2(e,0.)).g-.6*texture2D(N,p*.6+vec2(e,0.)).r,h-texture2D(N,p*.16+vec2(0.,e)).g-.6*texture2D(N,p*.6+vec2(0.,e)).r)*1.9;vec3 w=a.y>.6?vec3(q.x,0.,q.y):(a.x>a.z?vec3(0.,q.y,q.x):vec3(q.x,q.y,0.));normal=normalize(normal+(viewMatrix*vec4(w,0.)).xyz);}`);
};
/* 遠景用的簡化樹 */
const far = (cr, tr) => { const b = new Bag(); cr.forEach(([x, y, z, s, k]) => { const g = k ? new THREE.ConeGeometry(s, k, 7, 1, true) : new THREE.IcosahedronGeometry(s, 0); if (!k) { const h = g.index ? g.toNonIndexed() : g; radial(h); h.scale(1.12, .86, 1.12); h.translate(x, y, z); b.add(h, 0xffffff, null, (a, q) => .42 + .12 * (q - 2.2)); } else { g.translate(x, y, z); b.add(g, 0xffffff, null, (a, q, c) => .45 + .5 * Math.hypot(a, c) / s); } }); return b.geo(); };
const GEO_FAR = [far([[0, 4, 0, 2.7, 5], [0, 7.2, 0, 2, 4.6], [0, 10.4, 0, 1.2, 4.2]]), far([[0, 5.4, 0, 2.7], [1.7, 4.3, .8, 2], [-1.5, 4.5, -.7, 2.1]]), far([[0, .8, 0, 1.55]])];
const GEO_HOUSE = [0x8c3f2c, 0x4a5a60].map(roof => { const b = new Bag(); b.box(8, 4, 10, 0xe6dcc6, 0, 1.4, 0); b.gable(10, 3.4, 11.6, roof, 0, 3.4, 0); b.box(1.5, 2.6, .2, 0x5d4028, -1.4, 1.3, 5.05); b.box(1.6, 1.3, .2, 0xffcf7e, 1.8, 2, 5.05); b.box(.2, 1.3, 1.8, 0xffcf7e, 4.05, 2, 2); b.box(.2, 1.3, 1.8, 0xffcf7e, -4.05, 2, -2); b.box(1, 2.4, 1, 0x8d8579, 2.4, 6.1, -2.6); return b.geo(); });

/* ───── 天色 ───── */
const SKIES = [
  { id: 'day', name: 'Clear', sun: [.62, .5, .46], sunC: 0xffe6c0, sunI: 3.35, hemiS: 0x8fb4ee, hemiG: 0x6d664c, hemiI: 1.12, top: [.13, .34, .64], hor: [.74, .82, .88], fog: .000125, exp: .92, cloud: 1 },
  { id: 'dawn', name: 'Morning mist', ni: .06, sun: [.72, .3, .38], sunC: 0xffd7a3, sunI: 3.1, hemiS: 0xb6cbdc, hemiG: 0x6f6957, hemiI: .95, top: [.33, .5, .67], hor: [.9, .86, .79], fog: .0002, exp: .95, cloud: .85 },
  /* disc＝天上太陽的位置（貼近地平線），sun＝打光方向（稍高，地面才不會全黑） */
  { id: 'dusk', name: 'Sunset', sun: [-.42, .25, -.87], disc: [-.26, .085, -.96], sz: 1, gl: [1, .4, .1, .75], warm: 1, ni: .5, sunC: 0xff9448, sunI: 3.7, hemiS: 0xb0a4cc, hemiG: 0x86604c, hemiI: 1.3, top: [.2, .25, .5], hor: [.97, .62, .38], fog: .00014, exp: 1, cloud: 1.1 },
  { id: 'eve', name: 'Dusk', sun: [-.42, .42, -.8], disc: [-.26, -.07, -.96], gl: [1, .36, .16, .8], nt: .42, ni: .9, sunC: 0xd59ab4, sunI: 1.25, hemiS: 0x7480c4, hemiG: 0x453f56, hemiI: 1.3, top: [.055, .1, .3], hor: [.47, .4, .56], fog: .00012, exp: 1.05, cloud: .95 },
  { id: 'night', name: 'Night', nt: 0, ni: 1, sun: [-.55, .3, -.6], sunC: 0x86a8e0, sunI: 1.15, hemiS: 0x3f6db0, hemiG: 0x232a3a, hemiI: 1.15, top: [.012, .055, .16], hor: [.1, .3, .5], fog: .00011, exp: 1.05, cloud: .95 }
];
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
  uniforms: { top: { value: new V3() }, hor: { value: new V3() }, sun: { value: new V3() }, sc: { value: new V3() }, N: { value: NOISE_TEX }, t: { value: 0 }, cl: { value: 1 }, nt: { value: 1 }, sz: { value: 0 }, gl: { value: new THREE.Vector4() } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 top,hor,sun,sc;uniform sampler2D N;uniform float t,cl,nt,sz;uniform vec4 gl;
  float cloud(vec2 p){return texture2D(N,p*.09+t*.0006).r*.62+texture2D(N,p*.31-t*.0011).g*.27+texture2D(N,p*.93).b*.11;}
  void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.75,h),.62));float s=max(dot(n,sun),0.);
  c+=sc*(pow(s,6.)*.16+pow(s,60.)*.3+smoothstep(.9994,.9998,s)*2.*(1.-sz));
  float az=max(dot(normalize(n.xz+1e-5),normalize(sun.xz)),0.);c=mix(c,gl.rgb,gl.a*exp(-h*7.)*(.18+.82*pow(az,3.)));c+=sz*(vec3(1.,.55,.2)*pow(s,260.)*.55);float disc=sz*smoothstep(.99885,.99905,s);c=mix(c,vec3(1.,.86,.52),disc);
  if(n.y>.015){vec2 p=n.xz/(n.y+.12);float a=cloud(p),b=cloud(p+sun.xz*.22);float m=smoothstep(.485,.62,a)*cl*smoothstep(.01,.13,n.y);float e=clamp(.62+(a-b)*5.2-smoothstep(.58,.78,a)*.5,0.,1.);vec3 lit=mix(mix(vec3(.43,.46,.52),hor*.7,.3),mix(vec3(1.),sc,.45),e);lit*=mix(vec3(.16,.27,.42),vec3(1.),nt);c=mix(c,lit,clamp(m,0.,.96)*(1.-disc*.6));}
  gl_FragColor=vec4(c,1.);}`
});

/* 兩端機場與投遞光環（各地圖共用） */
function airfields(W, add) {
  const { f, g, R } = W;
  /* 跑道 */
  const strip = (cx, y, zs, ze, num1, num2, wd = 24) => {
    const L2 = zs - ze, CH = L2 > 1000 ? 4096 : 2048, k = CH / L2 / 3.37, tex = canvasTex(256, CH, (c, w, h) => { const r = rng(9); c.fillStyle = '#55565a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${r() < .5 ? '20,20,22' : '150,148,140'},${r() * .16})`; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 12); } c.fillStyle = 'rgba(20,20,20,.2)'; c.fillRect(84, 0, 26, h); c.fillRect(146, 0, 26, h); c.fillStyle = '#ece7da'; c.fillRect(8, 0, 5, h); c.fillRect(243, 0, 5, h); for (let y = 190 * k; y < h - 190 * k; y += 74 * k) c.fillRect(125, y, 6, 40 * k); if (L2 > 1000) [y0 => y0, y0 => h - y0 - 60 * k].forEach(q => { [[330, 34], [560, 22], [790, 14]].forEach(([a, b]) => { c.fillRect(62 - b / 2, q(a * k), b, 60 * k); c.fillRect(194 - b / 2, q(a * k), b, 60 * k); }); }); for (let i = 0; i < 8; i++) { const x = 24 + i * 28; c.fillRect(x, 16 * k, 13, 60 * k); c.fillRect(x, h - 76 * k, 13, 60 * k); } c.font = '700 64px sans-serif'; c.textAlign = 'center'; c.save(); c.translate(128, h - 104 * k); c.scale(1, .8 * k); c.fillText(num1, 0, 0); c.restore(); c.save(); c.translate(128, 104 * k); c.rotate(Math.PI); c.scale(1, .8 * k); c.fillText(num2, 0, 0); c.restore(); });
    const p = new THREE.PlaneGeometry(wd, L2); p.rotateX(-Math.PI / 2); const m = new THREE.Mesh(p, new THREE.MeshStandardMaterial({ map: tex, roughness: .9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); m.position.set(cx, y + .12, (zs + ze) / 2); m.receiveShadow = true; g.add(m);
    const b = new Bag(); for (let z = zs; z >= ze; z -= 40)[-wd / 2 - 1.4, wd / 2 + 1.4].forEach(o => { b.cyl(.09, .09, .5, 0xe8e2d2, cx + o, y + .3, z, 0, 0, 6); b.cyl(.2, .2, .22, z > ze + 80 ? 0xffd48a : 0xff5a3c, cx + o, y + .6, z, 0, 0, 8); }); add(b.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: 0x3a2a12 }));
  }; const [N1, N2] = R.nums || ['34', '16']; if (!R.tour) strip(0, f.P, 575, -32, N1, N2); strip(f.endX, f.E, -R.L + 345, -R.L - (R.re || 1420), N1, N2, 34);
  /* 機場建築 */
  const field = (cx, y, z, s) => {
    const b = new Bag(), X = o => cx + s * o; b.box(34, .16, 70, 0x77756e, X(29.5), y + .07, z);
    const hg = (zz, c) => { const a = new THREE.CylinderGeometry(9.4, 9.4, 22, 22, 1, false, 0, Math.PI); a.rotateX(0); a.rotateZ(Math.PI / 2); a.scale(1, .82, 1); const bx = new THREE.Box3().setFromBufferAttribute(a.attributes.position); a.translate(X(56), y + 1.6 - bx.min.y, zz); b.add(a, c); b.box(22, 1.7, 18.6, 0xb9b3a4, X(56), y + .85, zz); b.box(.4, 6.2, 13, 0x2c3233, X(44.9), y + 3.2, zz); b.box(.5, 6.6, .5, 0xe9e0cd, X(44.8), y + 3.3, zz - 6.7); b.box(.5, 6.6, .5, 0xe9e0cd, X(44.8), y + 3.3, zz + 6.7); b.box(.5, .6, 13.8, 0xd98436, X(44.8), y + 6.7, zz); };
    hg(z - 20, 0xa9aeb0); hg(z + 3, 0x8a4b35);
    b.box(5, 9, 5, 0xe9e0cd, X(52), y + 4.5, z + 24); b.box(6.6, 2.6, 6.6, 0x23343a, X(52), y + 10.2, z + 24); b.box(7.4, .5, 7.4, 0xd98436, X(52), y + 11.7, z + 24); b.cyl(.07, .07, 5, 0xdddddd, X(52), y + 14.2, z + 24); b.box(9, 3.6, 7, 0xe9e0cd, X(52), y + 1.8, z + 31); b.gable(8.4, 2.2, 10.4, 0x4a5a60, X(52), y + 3.5, z + 31, Math.PI / 2);
    [[41, 14], [42, 14.6], [41.4, 15.4]].forEach(([a, c]) => b.cyl(.42, .42, 1.2, 0xb8432c, X(a), y + .75, z + c)); b.box(2, 1.1, 1.3, 0xc79a55, X(41), y + .65, z + 18); b.box(1.2, .9, 1.2, 0xe0cda4, X(42.6), y + .55, z + 18.4);
    b.cyl(.1, .13, 7, 0xeeeeee, X(20), y + 3.5, z - 42); add(b.geo(), MAT_V);
    const sg = new THREE.CylinderGeometry(.55, .26, 3.4, 12, 18, true); sg.rotateZ(Math.PI / 2); sg.translate(1.9, 0, 0); const sk = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: 0xf0762b, side: 2, roughness: .8 })); sk.position.set(X(20), y + 6.7, z - 42); g.add(sk); sockLive(W, sk, s > 0, .2, 3.4);
  }; if (!R.tour) R.isle ? hengchunField(W, add) : field(0, f.P, 440, -1); if (!R.mtn) field(f.endX, f.E, -R.L - 80, 1);
}
const ringG = new THREE.TorusGeometry(24, 1.25, 10, 72), ringG2 = new THREE.TorusGeometry(27.500, .4, 6, 72);
function gate(W, i) {
  const { f, g, R } = W, s = f.stops[i];
    const n = f.stops[i + 1] || { x: f.endX, z: -R.L }, ang = Math.atan2(s.x - f.cx(s.z - 90) - (s.x - f.cx(s.z)), 90); const G = new THREE.Group(); G.position.set(s.x, s.y, s.z); G.rotation.y = ang; s.mat = new THREE.MeshBasicMaterial({ color: 0xffb35c, transparent: true, opacity: .95, toneMapped: false }); const r1 = new THREE.Mesh(ringG, s.mat), r2 = new THREE.Mesh(ringG2, s.mat); G.add(r1, r2); g.add(G); s.ring = G; W.tick.push((dt, t) => { r2.scale.setScalar(1 + .05 * Math.sin(t * 2.4 + i)); });
}

/* ───── 建立世界 ───── */
function buildWorld(R) { const W = R.cv ? buildCV(R) : buildWorld0(R); W.g && growWoods(R, W); if (R.cv) { W.socks = []; return W; } windsocks(W); nightLights(W); return W; }
function buildWorld0(R) {
  if (R.city) return buildCity(R);
  if (R.coast) return buildCoast(R);
  if (R.isle) return buildIsle(R);
  if (R.north) return buildNorth(R);
  if (R.tour) return R.gun ? buildGC(R) : R.storm ? buildTyphoon(R) : R.mtn ? buildNepal(R) : R.id === 'tn' ? buildTN(R) : R.id === 'nec' ? buildNEC(R) : R.id === 'fuji' ? buildFuji(R) : R.id === 'ist' ? buildIST(R) : buildSF(R);
  if (R.hyd) return buildBay(R);
  const f = makeField(R), g = new THREE.Group(), W = { f, g, R, tick: [], buckets: [] }, rand = rng(R.L + R.fw);
  const add = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
  /* 地形網格 */
  /* 內側谷地細網格＋兩側高山網格 */
  const z0 = 3300, dz = LITE ? 20 : 14, zN = -R.L - 4300, us = [0]; { let u = 0; while (u < 760) { u += u < 330 ? 7.5 : Math.min(26, 7.5 + (u - 330) * .06); us.push(u); } }
  const FS = LITE ? 46 : 29, uo = []; for (let u = us[us.length - 1] - 30; u < 3900; u += u < 2500 ? FS : FS * 2.2) uo.push(u);
  const grid = (cols, step, sink) => {
    const nc = cols.length, nr = Math.ceil((z0 - zN) / step) + 1, pos = new Float32Array(nr * nc * 3), nor = new Float32Array(nr * nc * 3), riv = new Float32Array(nr * nc), cav = new Float32Array(nr * nc * 2);
    for (let i = 0, k = 0; i < nr; i++) { const z = z0 - i * step, c = f.cx(z), rc = f.rc(z), rw = f.rw(z), fw = f.fw(z); for (let j = 0; j < nc; j++, k++) { const x = c + cols[j]; pos[k * 3] = x; pos[k * 3 + 1] = f.h(x, z) - (sink && (sink > 0 ? j < 1 : j > nc - 2) ? 14 : 0); pos[k * 3 + 2] = z; riv[k] = z > -110 ? 200 : Math.abs(x - rc) - rw; cav[k * 2 + 1] = f.alpW(Math.max(0, Math.abs(cols[j]) - fw - R.ww * .75), z); } }
    const A = new V3, B = new V3, C = new V3, Y = (a, b) => pos[(clamp(a, 0, nr - 1) * nc + clamp(b, 0, nc - 1)) * 3 + 1];
    for (let i = 0; i < nr; i++)for (let j = 0; j < nc; j++) { const at = (a, b, v) => { const k = (clamp(a, 0, nr - 1) * nc + clamp(b, 0, nc - 1)) * 3; return v.set(pos[k], pos[k + 1], pos[k + 2]); }; at(i, j + 1, A).sub(at(i, j - 1, C)); at(i + 1, j, B).sub(at(i - 1, j, C)); A.cross(B).normalize(); if (A.y < 0) A.negate(); const k = i * nc + j; nor[k * 3] = A.x; nor[k * 3 + 1] = A.y; nor[k * 3 + 2] = A.z; const y = Y(i, j); cav[k * 2] = clamp(((Y(i - 1, j) + Y(i + 1, j) + Y(i, j - 1) + Y(i, j + 1)) * .25 - y) / step * .8 + ((Y(i - 3, j) + Y(i + 3, j) + Y(i, j - 3) + Y(i, j + 3)) * .25 - y) / step * .22, -1, 1); }
    return { nc, nr, pos, nor, riv, cav };
  };
  const grids = [grid([...us.slice(1).reverse().map(v => -v), ...us], dz, 0), grid(uo, dz * 2, 1), grid(uo.slice().reverse().map(v => -v), dz * 2, -1)];
  const col = h => new THREE.Color(h);
  const tm = new THREE.MeshStandardMaterial({ roughness: .96 });
  tm.onBeforeCompile = s => {
    Object.assign(s.uniforms, { N: { value: NOISE_TEX }, cG: { value: col(R.grass) }, cG2: { value: col(R.grass2) }, cR: { value: col(R.rock) }, cR2: { value: col(R.rock2) }, cS: { value: col(R.gravel) }, st: { value: R.strata }, uSn: { value: R.snow }, uTop: { value: R.top } });
    s.vertexShader = 'attribute float aR;attribute vec2 aC;varying float vR;varying vec2 vC;varying vec3 vWP,vWN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR;vC=aC;vWP=position;vWN=normal;');
    s.fragmentShader = `varying float vR;varying vec2 vC;varying vec3 vWP,vWN;uniform float uSn,uTop;float gSn,gA;uniform sampler2D N;uniform vec3 cG,cG2,cR,cR2,cS;uniform float st;vec3 gN;float gRock;
    vec3 tri(float k){vec3 a=abs(vWN);a=pow(a,vec3(3.));a/=a.x+a.y+a.z;return texture2D(N,vWP.zy*k).rgb*a.x+texture2D(N,vWP.xz*k).rgb*a.y+texture2D(N,vWP.xy*k).rgb*a.z;}\n`+ s.fragmentShader.replace('#include <map_fragment>', `
    vec3 n1=tri(.0045),n2=tri(.031),n3=tri(.19);float sl=normalize(vWN).y;
    gRock=1.-smoothstep(.62,.8,sl+(n2.r-.5)*.38+(n1.g-.5)*.2);
    gRock=max(gRock,smoothstep(.5,.7,st)*(1.-smoothstep(.84,.965,sl+(n2.g-.5)*.2)));
    float bands=texture2D(N,vec2(.37,vWP.y*.0085+n1.r*.06)).r*.6+texture2D(N,vec2(.71,vWP.y*.034+n2.g*.05)).g*.4;
    vec3 rk=mix(cR2,cR,clamp(.5+(n2.g-.5)*1.7+(n1.b-.5)*1.1+(n3.r-.5)*.7,0.,1.));rk=mix(rk,mix(cR2*.8,cR*1.28,smoothstep(.38,.62,bands)),st);
    rk*=.72+.56*n2.b;rk=mix(rk,cG2*.9,smoothstep(.5,.75,n1.g+(sl-.4)*.5)*.55*(1.-st));
    if(st<.5){vec3 aw=abs(vWN);float hc=aw.x>aw.z?vWP.z:vWP.x;float j1=texture2D(N,vec2(hc*.022,vWP.y*.0035)).r,j2=texture2D(N,vec2(hc*.085,vWP.y*.012)+.4).g;rk=mix(cR2*.55,cR*1.08,smoothstep(.36,.62,j1*.5+j2*.35+n3.b*.15))*(.75+.5*n3.r);rk=mix(rk,cR*vec3(1.12,.92,.72),smoothstep(.55,.7,n2.g)*.35);
    float hang=smoothstep(.5,.6,texture2D(N,vec2(hc*.014,vWP.y*.0075)+.17).b*.6+n2.g*.4+(sl-.35)*.3);rk=mix(rk,mix(cG2,cG,n3.g)*(.55+.6*n3.r),hang*.85);}
    vec3 gr=mix(cG2,cG,clamp(.5+(n1.r-.5)*2.2+(n2.b-.5)*1.3,0.,1.));gr*=.68+.64*n3.g;gr=mix(gr,cS*.72,smoothstep(.6,.74,n2.r)*.4);
    vec3 cc=mix(gr,rk,gRock);float gv=1.-smoothstep(4.,17.,vR+(n2.r-.5)*26.);float pb=texture2D(N,vWP.xz*.42).b,pb2=texture2D(N,vWP.xz*.17+.5).g;vec3 pc=mix(cS*.32,cS*1.12,smoothstep(.36,.62,pb*.6+pb2*.4));pc=mix(pc,vec3(.2,.13,.07),smoothstep(.55,.7,n3.g)*.35);cc=mix(cc,pc,gv*(1.-gRock*.5));
    cc*=mix(.62,1.,smoothstep(-3.,4.,vR));
    /* 高山花崗岩：垂直岩溝、暖面冷影；積雪填在凹溝與緩坡 */
    gA=smoothstep(.03,.3,vC.y);gSn=0.;if(gA>0.){vec3 a=abs(vWN);float h=a.x>a.z?vWP.z:vWP.x;float f1=texture2D(N,vec2(h*.0105,vWP.y*.0012)).r,f2=texture2D(N,vec2(h*.041,vWP.y*.0045)+.3).g,f3=texture2D(N,vec2(h*.15,vWP.y*.021)).b;
    float fl=f1*.45+f2*.35+f3*.2;vec3 gn=mix(vec3(.05,.058,.075),vec3(.33,.29,.24),smoothstep(.36,.64,fl+(n2.g-.5)*.25));gn=mix(gn,vec3(.3,.2,.13),smoothstep(.54,.7,n1.b)*.45);gn*=.72+.5*n3.g;gn*=mix(1.12,.62,smoothstep(-.1,.45,vC.x));
    float lift=smoothstep(uTop+20.,uTop+420.,vWP.y+(n1.r-.5)*260.);float keep=vC.x*1.5+(sl-.56)*2.1+(fl-.5)*1.5+(n2.r-.5)*.7;gSn=smoothstep(.34,.6,keep)*lift*uSn*gA;
    vec3 sn=mix(vec3(.56,.68,.82),vec3(.8,.8,.79),smoothstep(.35,.62,n2.b*.6+n3.r*.4+.06));cc=mix(cc,gn,gA*smoothstep(.0,.35,1.-smoothstep(.72,.93,sl)+lift));cc=mix(cc,sn,gSn);gRock=mix(gRock,1.,gA*(1.-gSn));}
    diffuseColor.rgb=cc;`).replace('#include <fog_fragment>', `
    {float fd=1.-exp(-pow(vFogDepth*fogDensity*2.4,2.));float lm=dot(gl_FragColor.rgb,vec3(.3,.59,.11));gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(vec3(.25,.37,.56),fogColor,.25),fd*.9*(1.-smoothstep(.2,.8,lm)));}
    #include <fog_fragment>`).replace('#include <normal_fragment_maps>', `
    {float e=.018;vec3 a=abs(vWN);vec2 p=a.y>.6?vWP.xz:(a.x>a.z?vWP.zy:vWP.xy);float k1=.028,k2=.14;
    float h0=texture2D(N,p*k1).g+.5*texture2D(N,p*k2).r,hx=texture2D(N,p*k1+vec2(e,0.)).g+.5*texture2D(N,p*k2+vec2(e,0.)).r,hy=texture2D(N,p*k1+vec2(0.,e)).g+.5*texture2D(N,p*k2+vec2(0.,e)).r;
    vec2 q=vec2(h0-hx,h0-hy)*mix(1.6,4.6,gRock)*(1.-gSn*.75);if(gA>.01&&a.y<.8){float hh=a.x>a.z?vWP.z:vWP.x;vec2 fa=vec2(hh*.03,vWP.y*.0034);float g0=texture2D(N,fa).g,gx=texture2D(N,fa+vec2(.012,0.)).g;q.x+=(g0-gx)*7.*gA*(1.-gSn);}vec3 w=a.y>.6?vec3(q.x,0.,q.y):(a.x>a.z?vec3(0.,q.y,q.x):vec3(q.x,q.y,0.));normal=normalize(normal+(viewMatrix*vec4(w,0.)).xyz);}`);
  };
  grids.forEach(({ nc, nr, pos, nor, riv, cav }) => { const cr = 48; for (let s = 0; s < nr - 1; s += cr) {
    const e = Math.min(nr - 1, s + cr), rows = e - s + 1, geo = new THREE.BufferGeometry(), at = (n, a, k) => geo.setAttribute(n, new THREE.BufferAttribute(a.slice(s * nc * k, (e + 1) * nc * k), k)); at('position', pos, 3); at('normal', nor, 3); at('aR', riv, 1); at('aC', cav, 2);
    const ix = new Uint16Array((rows - 1) * (nc - 1) * 6); let q = 0; for (let i = 0; i < rows - 1; i++)for (let j = 0; j < nc - 1; j++) { const a = i * nc + j, b = a + 1, c = a + nc, d = c + 1; if ((i + j) & 1) { ix[q++] = a; ix[q++] = b; ix[q++] = c; ix[q++] = b; ix[q++] = d; ix[q++] = c; } else { ix[q++] = a; ix[q++] = b; ix[q++] = d; ix[q++] = a; ix[q++] = d; ix[q++] = c; } }
    geo.setIndex(new THREE.BufferAttribute(ix, 1)); add(geo, tm, false);
  } });
  /* 溪水 */
  const wp = [], wu = [], wi = [], wa = [], NW = 13, ws = LITE ? 6 : 3.9; let len = 0;
  for (let z = -150, i = 0; z > -R.L - 1700; z -= ws, i++) { const c = f.rc(z), w = f.rw(z) + 17, y = f.water(z), F = f.casc(z), lk = f.lake(z) * (1 - F); len += ws; for (let j = 0; j < NW; j++) { const q = j / (NW - 1) * 2 - 1, x = c + w * q * (.55 + .45 * Math.abs(q)); wp.push(x, y + F * noise(x / 4, z / 4) * .5, z); wu.push(x - c, len); wa.push(lk, F, y - f.h(x, z)); if (i && j) { const k = i * NW + j; wi.push(k - NW - 1, k - NW, k - 1, k - NW, k, k - 1); } } }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(wu, 2)); wg.setAttribute('aW', new THREE.Float32BufferAttribute(wa, 3)); wg.setIndex(wi); wg.computeVertexNormals();
  const tU = { value: 0 }; W.waterMat = new THREE.MeshStandardMaterial({ color: R.water, roughness: .12, metalness: .05, transparent: true, opacity: 1, envMapIntensity: .95 });
  W.waterMat.onBeforeCompile = s => {
    s.uniforms.N = { value: NOISE_TEX }; s.uniforms.uT = tU; s.vertexShader = 'attribute vec3 aW;varying vec3 vW;varying vec2 vU;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv;vW=aW;');
    /* vW：x 湖面平靜度、y 瀑布急流、z 水深 */
    s.fragmentShader = 'varying vec3 vW;varying vec2 vU;uniform sampler2D N;uniform float uT;float foam;\n' + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 q=vec2(vU.x,vU.y-uT*mix(3.2,1.,vW.x)),qf=vec2(vU.x,vU.y-uT*9.);float r=texture2D(N,q*vec2(.03,.006)).r,a=texture2D(N,q*vec2(.07,.026)).g*.55+texture2D(N,q*vec2(.21,.09)).b*.45;
      float stv=texture2D(N,qf*vec2(.16,.011)).b*.55+texture2D(N,qf*vec2(.42,.035)).g*.45,dp=vW.z+(a-.5)*.7;
      foam=smoothstep(.3,.78,stv+(vW.y-.55)*.5)*smoothstep(.04,.3,vW.y);foam=max(foam,smoothstep(.565,.68,a*.75+r*.42-.06)*.6*(1.-smoothstep(.05,.5,vW.x)));foam=max(foam,(1.-smoothstep(.0,.55,abs(dp-.12)))*smoothstep(.47,.6,a)*.55);
      vec3 sh=vec3(.2,.2,.11),tq=diffuseColor.rgb*(.75+.5*r),dk=diffuseColor.rgb*vec3(.2,.32,.4);vec3 wc=mix(sh,tq,smoothstep(.05,1.7,dp));wc=mix(wc,dk,smoothstep(1.9,4.6,dp)*.8);
      diffuseColor.rgb=mix(wc,mix(vec3(.42,.6,.62),vec3(.86,.91,.91),smoothstep(.36,.62,stv*.6+a*.4)),foam);diffuseColor.a=max(mix(.3,.93,smoothstep(.0,2.4,dp)),foam)*smoothstep(-.25,.08,vW.z);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.1,.05,vW.x),.75,foam);')
      .replace('#include <normal_fragment_maps>', 'vec2 qq=vec2(vU.x,vU.y-uT*mix(4.,1.2,vW.x))*.06;float n0=texture2D(N,qq).b;vec3 dn=vec3(n0-texture2D(N,qq+vec2(.01,0.)).b,0.,n0-texture2D(N,qq+vec2(0.,.01)).b)*mix(3.,.5,vW.x);normal=normalize(normal+(viewMatrix*vec4(dn,0.)).xyz);');
  }; W.houses = []; const wm = add(wg, W.waterMat, false); wm.renderOrder = 1; W.tick.push((dt, t) => tU.value = t);
  /* 瀑布 */
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { N: { value: NOISE_TEX }, t: tU, b: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D N;uniform float t;void main(){/* v.y 由上往下增加，減去時間水才會往下流 */float a=texture2D(N,vec2(v.x*.35,v.y*.012-t*.3)).r*.6+texture2D(N,vec2(v.x*1.1,v.y*.03-t*.62)).g*.4;float e=smoothstep(0.,.3,v.x)*smoothstep(1.,.7,v.x);gl_FragColor=vec4(vec3(.86,.92,.95)*(.8+.35*a),e*smoothstep(.3,.58,a)*.92);}' });
  const fall = (pts, w, dir) => { const p = [], uv = [], ix = []; let l = 0; pts.forEach((q, i) => { if (i) l += q.distanceTo(pts[i - 1]); const ww = w * (.7 + .5 * i / pts.length); p.push(q.x - dir.x * ww, q.y, q.z - dir.z * ww, q.x + dir.x * ww, q.y, q.z + dir.z * ww); uv.push(0, l, 1, l); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); const m = new THREE.Mesh(q, fm); m.renderOrder = 2; g.add(m); };
  W.puffs = []; const puffMat = new THREE.SpriteMaterial({ map: PUFF, transparent: true, depthWrite: false, opacity: .5 }); W.puffMat = puffMat; const tone = [[1.1, 1.05, .97, .8], [.97, .96, .97, .7], [.68, .72, .8, .62]].map(([a, b, c, o]) => { const m = new THREE.SpriteMaterial({ map: CUMULUS, transparent: true, depthWrite: false, opacity: o, toneMapped: false }); m.userData.k = [a, b, c]; return m; }); W.tones = tone;
  const mist = (x, y, z, s, mt = puffMat) => { const m = new THREE.Sprite(mt); m.position.set(x, y, z); m.scale.set(s, s * .62, 1); m.renderOrder = 3; g.add(m); W.puffs.push(m); return m; };
  { const p = []; for (let z = -24; z > -190; z -= 5) p.push(new V3(-62, f.h(-62, z) + 2.4, z)); fall(p, 9, new V3(1, 0, 0)); mist(-62, f.floor(-190) + 12, -192, 70); }
  if (R.prof < 2 && !R.fire) for (let k = 0; k < 9; k++) { const z = -(700 + k * (R.L - 2300) / 9 + rand() * 300), s = rand() < .5 ? -1 : 1, c = f.cx(z), p = [], o = f.fw(z); for (let u = o + R.ww * 1.1; u > o * .45; u -= 5) { const x = c + s * u, y = Math.max(f.h(x, z), f.h(x, z - 5), f.h(x, z + 5)); if (y < f.water(z) + 3) break; p.push(new V3(x, y + 2, z)); } if (p.length > 6) { fall(p, 5 + rand() * 4, new V3(0, 0, 1)); const e = p[p.length - 1]; mist(e.x, e.y + 8, z, 55); } }
  /* 樹與石頭：分段桶，方便遠近剔除 */
  const NB = 44, span = (R.L + 2600) / NB, M = new THREE.Matrix4, Q = new THREE.Quaternion, E = new THREE.Euler, S = new V3, T = new V3, bk = [...Array(NB)].map(() => [[], [], [], []]);
  const lush = R.prof < 2, want = (LITE ? 8000 : 25000) * (.35 + .65 * R.trees), tries = want * 3; let cnt = 0;
  for (let i = 0; i < tries && cnt < want; i++) {
    const z = 1150 - rand() * (R.L + 2350), w = rand(), sd = rand() < .5 ? -1 : 1, near = lush && rand() < .72, u = near ? sd * (f.fw(z) * .3 + rand() * (f.fw(z) * .7 + R.ww * 1.25)) : sd * (w * w * 900 + rand() * 60), x = f.cx(z) + u;
    if (z > -80 && z < 700 && Math.abs(x) < 62) continue; if (z < -R.L + 700 && z > -R.L - 1700 && Math.abs(x - f.endX) < 56) continue;
    const y = f.h(x, z), sl = Math.hypot(f.h(x + 4, z) - y, f.h(x, z + 4) - y) / 4, rd = Math.abs(x - f.rc(z)) - f.rw(z), patch = noise(x / 130, z / 130), b = bk[clamp((1300 - z) / span | 0, 0, NB - 1)];
    if (rd < 11 && z < -100 || Math.abs(u) - f.fw(z) - R.ww * .75 > R.alpAt + 130) continue;
    if (lush && sl > 1.05) { if (sl < 3.6 && noise(x / 26, y / 20 + z / 26) > -.08) { b[rand() < .3 && sl < 1.7 ? 1 : 2].push([x, y, z, sl < 1.7 ? .5 + rand() * .5 : 1 + rand() * 1.7]); cnt += .6; } continue; }
    if (sl > 1.05 || patch < (lush ? -.3 : -.12) && rand() < .8) continue; cnt++;
    if (!lush) { b[rand() < .12 ? 0 : 2].push([x, y, z, .7 + rand() * .9]); continue; }
    const high = R.fire ? .92 : smooth(150, 420, y - f.floor(z)); b[rand() < .06 + high * .75 ? 0 : rand() < .16 ? 2 : 1].push([x, y, z, .75 + rand() * 1.05]);
  }
  const tint = lush ? [[0x3b6038, 0x24482a], [0x86ab36, 0x3d6b22], [0x7da33a, 0x37601f]] : [[0x3b5a35, 0x24432c], [0x76853f, 0x43602c], [0x8b8a4a, 0x5f6b3a]], CC = new THREE.Color;
  const inst = (geo, mat, l, c1, c2, pose) => { const im = new THREE.InstancedMesh(geo.clone(), mat, l.length), mn = new V3(1e9, 1e9, 1e9), mx = new V3(-1e9, -1e9, -1e9); l.forEach((q, i) => { pose(q); mn.min(T); mx.max(T); im.setMatrixAt(i, M.compose(T, Q, S)); im.setColorAt(i, CC.copy(c1).lerp(c2, rand())); }); im.geometry.boundingSphere = new THREE.Box3(mn, mx).getBoundingSphere(new THREE.Sphere); im.geometry.boundingSphere.radius += 20; g.add(im); return im; };
  const LODN = LITE ? 260 : 430;
  { const gs = [GEO_PINE, GEO_LEAF, GEO_BUSH]; bk.forEach(b => b.slice(0, 3).forEach((l, k) => woodTake(W, gs[k], l))); (W.houses || []).forEach(h => h && h[0] !== undefined && woodTake(W, GEO_HOUSE[0], [[h[0], 0, h[2] ?? h[1], 1]]));
    if (lush) W.treeOK = (x, z, y, sl) => { const u = Math.abs(x - f.cx(z)); return !(z < -100 && Math.abs(x - f.rc(z)) - f.rw(z) < 13 || u - f.fw(z) - R.ww * .75 > R.alpAt + 130 || sl > 1.7 || sl > 1.05 && noise(x / 26, y / 20 + z / 26) < -.08); }; W.woodFar = (x, z, r) => z - r > 1300 || z + r < -R.L - 1900; }
  if (0) bk.forEach((b, bi) => b.slice(0, 3).forEach((l, k) => { if (!l.length) return; const z = 1300 - (bi + .5) * span, im = inst([GEO_PINE, GEO_LEAF, GEO_BUSH][k], MAT_TREE, l, col(tint[k][0]), col(tint[k][1]), ([x, y, zz, s]) => { E.set((rand() - .5) * .08, rand() * 6.28, (rand() - .5) * .08); Q.setFromEuler(E); S.set(s, s * (.85 + rand() * .4), s); T.set(x, y - .3, zz); }); im.castShadow = !LITE; W.buckets.push({ im, z, from: 0, far: LODN });
    const lo = new THREE.InstancedMesh(GEO_FAR[k].clone(), MAT_TREE, l.length); lo.instanceMatrix = im.instanceMatrix; lo.instanceColor = im.instanceColor; lo.geometry.boundingSphere = im.geometry.boundingSphere.clone(); g.add(lo); W.buckets.push({ im: lo, z, from: LODN, far: k === 2 ? (LITE ? 1300 : 2300) : LITE ? 2200 : 3600 }); }));
  /* 溪石：兩岸與溪中的大圓石、瀑布口的石群、灘上的小石 */
  const RB = Math.ceil((R.L + 700) / 260), big = [...Array(RB)].map(() => []), sml = [...Array(RB)].map(() => []), put = (a, x, z, s, sink) => { if (z < -R.L + 420 && Math.abs(x - f.endX) < 46) return; const h = f.h(x, z), y = Math.max(h, Math.min(f.water(z), h + s * 1.1)); a[clamp((-z - 170) / 260 | 0, 0, RB - 1)].push([x, y - s * sink, z, s]); };
  for (let z = -185; z > -R.L - 500; z -= LITE ? 11 : 6) { const c = f.rc(z), rw = f.rw(z), sd = rand() < .5 ? -1 : 1, q = rand(); put(big, c + sd * (rw * .8 + q * 13), z, 1.1 + Math.pow(rand(), 2.2) * 5.4, .25); if (rand() < .34 * (1 - f.lake(z))) put(big, c + (rand() - .5) * rw * 1.5, z + rand() * 5, .9 + rand() * 1.9, .3); for (let k = 0; k < (LITE ? 2 : 7); k++) put(sml, c + (rand() < .5 ? -1 : 1) * (rw * .75 + rand() * 15), z + rand() * 6, .28 + rand() * .75, .25); }
  for (let i = 3; i * 78 < R.L - 700; i++) { const z = -(i + .87) * 78; if (f.casc(z) < .5) continue; const c = f.rc(z), rw = f.rw(z), n = LITE ? 5 : 8; for (let k = 0; k < n; k++) { const q = (k + rand() * .7) / n * 2 - 1; if (Math.abs(q) < .55 && rand() < .45) continue; put(big, c + q * (rw + 5), z + (rand() - .5) * 9, 1.6 + rand() * 2.6 + Math.abs(q) * 1.5, .22); } if (i % 2) mist(c, f.water(z - 14) + 2.5, z - 12, 17 + rand() * 9); }
  const bc = col(R.boulder), bd = bc.clone().multiplyScalar(.68), turn = ([x, y, z, s]) => { E.set((rand() - .5) * .5, rand() * 6.28, (rand() - .5) * .5); Q.setFromEuler(E); S.set(s * (.85 + rand() * .4), s * (.8 + rand() * .35), s * (.85 + rand() * .4)); T.set(x, y, z); };
  [[big, GEO_BOULDER, LITE ? 900 : 1500], [sml, GEO_STONE, LITE ? 260 : 480]].forEach(([a, G, fr], t) => a.forEach((l, i) => { G.forEach((geo, k) => { const m = l.filter((_, n) => n % G.length === k); if (!m.length) return; const im = inst(geo, MAT_ROCK, m, bc, bd, turn); im.castShadow = !LITE && !t; im.receiveShadow = true; W.buckets.push({ im, z: -170 - (i + .5) * 260, from: 0, far: fr }); }); }));
  airfields(W, add);
  /* 投遞點：光環、村落、煙柱 */
 const hs = [[], []];
  f.stops.forEach((s, i) => {
    gate(W, i);
    let placed = 0, best = null; for (let k = 0; k < 260 && placed < 9; k++) { const z = s.z + (rand() - .5) * 150, x = f.cx(z) + s.side * (.25 + rand() * .75) * f.fw(z), y = f.h(x, z), sl = Math.hypot(f.h(x + 5, z) - y, f.h(x, z + 5) - y) / 5; if (sl > .42 || y < f.water(z) + 2.2 || Math.abs(x - f.rc(z)) < f.rw(z) + 14) continue; const all = hs[0].concat(hs[1]); if (all.some(o => Math.hypot(o[0] - x, o[2] - z) < 15)) continue; hs[rand() < .6 ? 0 : 1].push([x, y, z, rand() * 6.28]); placed++; best = best || new V3(x, y, z); }
    s.drop = best || new V3(s.x, f.h(s.x, s.z), s.z);
    const pad = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.6, 32).rotateX(-Math.PI / 2), s.mat); pad.position.copy(s.drop).add(new V3(9, 1.2, 0)); g.add(pad);
  });
  hs.forEach((l, k) => { if (!l.length) return; const im = new THREE.InstancedMesh(GEO_HOUSE[k], MAT_V, l.length); l.forEach(([x, y, z, r], i) => im.setMatrixAt(i, M.compose(T.set(x, y, z), Q.setFromEuler(E.set(0, r, 0)), S.set(1, 1, 1)))); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); W.houses.push(im); });
  /* 橋 */
  f.bridges.forEach((b, k) => {
    const z = b.z, c = f.cx(z), y = f.floor(z) + (R.prof === 0 ? 74 : 98) + k * 6; b.y = y; const edge = s => { let u = 20; while (u < 700 && f.h(c + s * u, z) < y + 1) u += 3; return c + s * u; }; const x1 = edge(-1) - 5, x2 = edge(1) + 5, w = x2 - x1, B2 = new Bag(), clr = R.bridge; b.x1 = x1; b.x2 = x2;
    B2.box(w, .7, 6, 0x8f8878, (x1 + x2) / 2, y, z); B2.box(w, .9, .35, clr, (x1 + x2) / 2, y + .9, z - 3); B2.box(w, .9, .35, clr, (x1 + x2) / 2, y + .9, z + 3);
    const H = w * .13 + 5, ta = x1 + 9, tb = x2 - 9, n = 22;[ta, tb].forEach(x => { [-3.4, 3.4].forEach(o => B2.box(1.5, H + 9, 1.5, clr, x, y + H / 2 - 3, z + o)); B2.box(1.5, 1.3, 7, clr, x, y + H - 1, z); B2.box(1.3, 1, 7, clr, x, y + H * .55, z); });
    [-3.3, 3.3].forEach(o => { let pr = null; for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(ta, tb, t), yy = y + 2 + (H - 1) * Math.pow(2 * t - 1, 2), p = new V3(x, yy, z + o); if (pr) B2.rod(pr, p, .22, clr); B2.rod(p, new V3(x, y, z + o), .07, 0xd8d2c2, 4); pr = p; } B2.rod(new V3(ta, y + H + 1, z + o), new V3(x1 - 10, y, z + o), .2, clr); B2.rod(new V3(tb, y + H + 1, z + o), new V3(x2 + 10, y, z + o), .2, clr); });
    add(B2.geo(), MAT_V);
  });
  /* 熱氣球 */
  if (!R.fire) [0xe0572f, 0x2f6f86, 0xe3a63a].forEach((c, k) => { const z = -(1900 + k * 2300), pts = [[.4, 0], [2.4, 2.6], [5.6, 7.4], [7, 11.4], [6.4, 15.2], [3.9, 18], [0, 19]].map(p => new THREE.Vector2(...p)), lg = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(20), 24), q = new Bag(); const lt = lg.toNonIndexed(); lt.computeVertexNormals(); const P = lt.attributes.position; q.add(lt, 0xffffff); const c1 = col(c), c2 = col(0xf5ecdc); for (let i = 0; i < P.count; i += 3) { const a = Math.atan2(P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2), P.getX(i) + P.getX(i + 1) + P.getX(i + 2)), cc = Math.floor((a + Math.PI) / Math.PI * 6) % 2 ? c1 : c2; for (let j = 0; j < 3; j++) { q.c[(i + j) * 3] = cc.r; q.c[(i + j) * 3 + 1] = cc.g; q.c[(i + j) * 3 + 2] = cc.b; } } q.box(1.9, 1.5, 1.9, 0x7a5532, 0, -4.4, 0);[[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => q.rod(new V3(a * .9, -3.7, b * .9), new V3(a * .6, .6, b * .6), .05, 0x55432e, 4)); const m = add(q.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: 2 })); const y = f.floor(z) + R.wh * .72; m.position.set(f.cx(z) + (k % 2 ? 1 : -1) * f.fw(z) * .75, y, z); m.scale.setScalar(1.3); W.tick.push((dt, t) => { m.position.y = y + Math.sin(t * .25 + k) * 7; m.rotation.y = t * .05; }); });
  /* 雲：山腰雲堤繞著針峰，亮面在上、灰影在下；少量薄霧留在谷緣 */
  for (let i = 0; i < (R.fire ? 0 : 16); i++) { const z = -400 - rand() * (R.L - 900), s = rand() < .5 ? -1 : 1, u = f.fw(z) + R.ww * (.6 + rand() * 1.3); mist(f.cx(z) + s * u, f.floor(z) + R.wh * (.85 + rand() * .6), z, 160 + rand() * 200); }
  const bank = (x, z, y, k) => { const n = LITE ? 7 : 12; y = Math.max(y, f.h(x, z) + k * .12, f.h(x - Math.sign(x - f.cx(z)) * k * .7, z) + k * .3); for (let i = 0; i < n; i++) { const a = rand() * 6.28, d = Math.sqrt(rand()) * k * .85, h = rand(); const m = mist(x + Math.cos(a) * d, y + (h - .4) * k * .42, z + Math.sin(a) * d * 1.3, k * (.6 + rand() * .7), tone[h > .55 ? 0 : h > .25 ? 1 : 2]); m.scale.y = m.scale.x * (.5 + rand() * .2); m.userData.x0 = m.position.x; m.userData.drift = 1; } };
  const at = R.alpAt + R.ww + 250; for (let i = 0; i < (LITE ? 18 : 34); i++) { const z = 900 - (i + rand() * .8) * (R.L + 1700) / (LITE ? 18 : 34), s = i % 2 ? 1 : -1, u = f.fw(z) + at + rand() * 700, l = i % 3; bank(f.cx(z) + s * u, z, f.floor(z) + R.wh + (l ? 110 : 330) + rand() * 170, l ? 230 + rand() * 190 : 380 + rand() * 260); }
  for (let i = 0; i < 6; i++) { bank((rand() - .5) * 3000, 2000 + rand() * 700, R.top + 260 + rand() * 260, 260 + rand() * 260); bank((rand() - .5) * 3400, -R.L - 2700 - rand() * 800, R.top + 60 + rand() * 330, 400 + rand() * 300); }
  W.tick.push((dt, t) => { for (const m of W.puffs) if (m.userData.drift) m.position.x = m.userData.x0 + Math.sin(t * .012 + m.userData.x0) * 60; });
  if (R.fire) buildFires(W, add);
  return W;
}
function disposeWorld(W) { W.g.traverse(o => { if (o.geometry && ![ringG, ringG2, GEO_PINE, GEO_LEAF, GEO_BUSH, GEO_ROCK, ...GEO_FAR, ...GEO_BOULDER, ...GEO_STONE, ...GEO_HOUSE, ...CITY_GEO, ...COAST_GEO, ...ISLE_GEO, ...BAY_GEO, ...NORTH_GEO, ...SF_GEO, ...IST_GEO, ...NEC_GEO, ...FU_GEO, ...HIM_GEO, ...GC_GEO, ...TN_GEO, MSL_GEO].includes(o.geometry)) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); W.g.removeFromParent(); }
