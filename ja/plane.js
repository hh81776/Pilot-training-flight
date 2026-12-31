/* 飛機：高翼單引擎，四種機型共用一套可調尺寸的模型 */
const PLANES = [
  { id: '152', brand: '単葉・渓谷の名手', name: '軽燕', sub: '複座練習機', desc: '軽くて素直、小回りが利く。初めての渓谷ならこの機体が安心。', st: [2, 5, 3], scale: .9, ext: 0, tail: 0, blades: 2, fair: 1, reg: 'B-1101', vmax: 56, vs: 21, vr: 25, acc: 3, roll: 1.25 },
  { id: '172', brand: '単葉・渓谷の名手', name: '山鷹', sub: '引込脚', rg: 1, desc: '定番の高翼小型機の引込脚仕様。視界が広く、どんな谷もゆったり飛べる。', st: [3, 4, 4], scale: 1, ext: 0, tail: 0, blades: 2, fair: 0, reg: 'B-8821', vmax: 66, vs: 24, vr: 28, acc: 3.3, roll: 1.1 },
  { id: 't34', brand: '低翼プロペラ機', name: '米軍 T-34', sub: 'タンデム複座練習機', desc: '低翼で反応が速く、ロールも軽快な練習機。脚をしまうと特に機敏。', st: [4, 5, 2], scale: 1, hw: 5.2, rg: 1, vmax: 78, vs: 26, vr: 30, acc: 4.3, roll: 1.5 }
];
const PAINTS = [['朝空ブルー', '#1f5f9c'], ['郵便グリーン', '#2f6b4a'], ['夕焼けオレンジ', '#e2702a'], ['炎の赤', '#b8271f'], ['砂金', '#c2913f'], ['黒曜石', '#23272a'], ['桜ピンク', '#d97f92'], ['銀河グレー', '#8a949b']];

/* 機輪收放：把每支腳架掛到鉸鏈點上旋轉，收妥後隱藏 */
function gearPivots(par, parts, hinges) {
  const gs = hinges.map(([x, y, z, a]) => { const g = new THREE.Group(); g.position.set(x, y, z); g.userData.a = a; par.add(g); return g; });
  parts.forEach(p => { let b = gs[0], d = 1e9; gs.forEach(g => { const q = Math.hypot((p.position.x - g.position.x) * 1.2, p.position.z - g.position.z); if (q < d) { d = q; b = g; } }); b.add(p); p.position.sub(b.position); });
  return k => gs.forEach(g => { g.rotation.x = g.userData.a * (1 - k); g.visible = k > .03; });
}
function loftGeo(rings, uvf, capA, capB) {
  const n = rings[0].length, p = [], uv = [], ix = []; rings.forEach((r, i) => { for (let j = 0; j <= n; j++) { const q = r[j % n]; p.push(q.x, q.y, q.z); const t = uvf ? uvf(i, j / n) : [i, j / n]; uv.push(t[0], t[1]); } });
  for (let i = 0; i < rings.length - 1; i++)for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + 1, c = a + n + 1, d = c + 1; ix.push(a, b, c, b, d, c); }
  const cap = (i, fl) => { const m = new V3(); rings[i].forEach(q => m.add(q)); m.multiplyScalar(1 / n); const k = p.length / 3; p.push(m.x, m.y, m.z); uv.push(uvf ? uvf(i, 0)[0] : 0, .75); const o = i * (n + 1); for (let j = 0; j < n; j++)fl ? ix.push(k, o + j + 1, o + j) : ix.push(k, o + j, o + j + 1); }; if (capA) cap(0, true); if (capB) cap(rings.length - 1, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < rings.length; i++) { const a = i * (n + 1), b = a + n, v = new V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } return g;
}

function buildPlane(D, paint) {
  const root = new THREE.Group(), M = new THREE.Group(); root.add(M); const X = D.ext, turbo = D.id === '208';
  /* 機身站位：s(離機鼻), 半寬, 底, 頂, 方圓度 */
  const st = [[.2, .24, -.3, .2, 2], [.27, .44, -.46, .31, 2.4], [.55, .52, -.57, .38, 2.7], [1.1, .555, -.64, .45, 3], [1.62, .57, -.67, .5, 3], [1.72, .57, -.67, .56, 3], [2.1, .575, -.68, .84, 3.1], [2.4, .58, -.68, 1.01, 3.3], [2.75, .58, -.68, 1.05, 3.5], [3.6 + X, .57, -.66, 1.05, 3.4], [4.15 + X, .53, -.58, .98, 3], [4.7 + X, .45, -.46, .76, 2.6], [5.2 + X, .37, -.35, .58, 2.3], [6.2 + X, .25, -.17, .44, 2.1], [7.3 + X, .13, .02, .36, 2], [8.05 + X, .05, .14, .31, 2]];
  const LEN = 8.05 + X, at = s => { let i = 0; while (i < st.length - 2 && st[i + 1][0] < s) i++; const a = st[i], b = st[i + 1], t = clamp((s - a[0]) / (b[0] - a[0]), 0, 1); return a.map((v, k) => lerp(v, b[k], t)); };
  const NR = 44, ss = []; for (let i = 0; i < st.length - 1; i++) { const k = i > 8 ? 3 : 2; for (let q = 0; q < k; q++)ss.push(lerp(st[i][0], st[i + 1][0], q / k)); } ss.push(LEN);
  const CG = 3.05 + X * .4, Z = s => s - CG, rings = ss.map(s => { const [, w, b, t, n] = at(s), cy = (b + t) / 2, h = (t - b) / 2, r = []; for (let j = 0; j < NR; j++) { const a = j / NR * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); r.push(new V3(w * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), cy + h * Math.sign(q) * Math.pow(Math.abs(q), 2 / n), Z(s))); } return r; });
  /* 塗裝貼圖：窗、線條、機號 */
  const CW = 2048, CH = 1024, sx = s => s / LEN * CW, th = (s, y) => { const [, , b, t, n] = at(s), v = clamp((y - (b + t) / 2) / ((t - b) / 2), -1, 1); return Math.sign(v) * Math.asin(Math.pow(Math.abs(v), n / 2)); };
  const cy = (s, y, L) => { let a = th(s, y); if (L) a = Math.PI - a; if (a < 0) a += Math.PI * 2; return a / (Math.PI * 2) * CH; };
  const paintTex = rough => canvasTex(CW, CH, (g) => {
    const poly = (pts, fill, L) => { g.beginPath(); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; for (let k = 0; k < 12; k++) { const s = lerp(p[0], q[0], k / 12), y = lerp(p[1], q[1], k / 12); let Y = cy(s, y, L); if (!L && Y > CH * .6) Y -= CH; i + k ? g.lineTo(sx(s), Y) : g.moveTo(sx(s), Y); } }); g.closePath(); g.fillStyle = fill; g.fill(); };
    const both = (pts, c) => { poly(pts, c, 0); poly(pts, c, 1); if (pts.some(p => p[1] < -.05)) { g.save(); g.translate(0, CH); poly(pts, c, 0); g.restore(); } };
    const c = rough ? '#4a4a4a' : paint; g.fillStyle = rough ? '#4a4a4a' : '#f4f0e6'; g.fillRect(0, 0, CW, CH);
    if (!rough) {
      both([[.15, .12], [1.6, .2], [4.6 + X, .2], [LEN, .42], [LEN, .25], [4.9 + X, -.02], [1.4, -.12], [.15, -.2]], c); both([[.15, -.24], [1.4, -.17], [4.9 + X, -.07], [LEN, .2], [LEN, .17], [4.9 + X, -.12], [1.4, -.23], [.15, -.3]], '#d9a24a');
      g.strokeStyle = 'rgba(40,40,40,.35)'; g.lineWidth = 2; const ln = (pts, L) => { g.beginPath(); pts.forEach(([s, y], i) => { let Y = cy(s, y, L); if (!L && Y > CH * .6) Y -= CH; i ? g.lineTo(sx(s), Y) : g.moveTo(sx(s), Y); }); g.stroke(); };[0, 1].forEach(L => { ln([[2.42, .95], [2.42, .4], [2.42, 0]], L); ln([[3.32, .95], [3.32, .4], [3.32, 0]], L); ln([[1.6, .45], [1.6, .2], [1.6, 0]], L); });[2.42, 3.32].forEach(s => { g.strokeRect(sx(2.42), CH * .955, sx(3.32) - sx(2.42), 0); });
      g.fillStyle = '#30363a'; const ty = cy(5.65 + X, .165, 1); g.font = '700 42px "Noto Sans JP",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.save(); g.translate(sx(5.65 + X), ty); g.scale(.9, 1.5); g.fillText(D.reg, 0, 0); g.restore(); let y0 = cy(5.65 + X, .165, 0); g.save(); g.translate(sx(5.65 + X), y0 > CH * .6 ? y0 - CH : y0); g.rotate(Math.PI); g.scale(.9, 1.5); g.fillText(D.reg, 0, 0); g.restore();
    }
    const gl = rough ? '#0b0b0b' : '#16262e', fr = rough ? '#555' : '#e9e4d8';
    const wins = turbo ? [[2.0, 2.72], [2.86, 3.42], [3.56, 4.06], [4.2, 4.7], [4.84, 5.3]] : [[2.02, 2.36], [2.48, 3.26], [3.4 + X, 4.0 + X]]; wins.forEach(([a, b], i) => { const o = .43, t = .9; both(i === 0 ? [[a - .13, o], [b, o], [b, t], [a + .22, t - .16]] : i === wins.length - 1 && !turbo ? [[a, o], [b + .16, o + .06], [b - .02, t - .06], [a, t]] : [[a, o], [b, o], [b, t], [a, t]], gl); });
    const deg = a => a / 360 * CH; const wind = (s1, s2, a1, a2, b1, b2) => { g.beginPath(); g.moveTo(sx(s1), deg(a1)); g.lineTo(sx(s2), deg(b1)); g.lineTo(sx(s2), deg(b2)); g.lineTo(sx(s1), deg(a2)); g.fillStyle = gl; g.fill(); };
    wind(1.7, 2.38, 22, 88.4, 47, 88.4); wind(1.7, 2.38, 91.6, 158, 91.6, 133); wind(4.16 + X, 4.82 + X, 42, 138, 30, 150);
    if (!rough) { g.fillStyle = 'rgba(190,215,225,.16)'; g.fillRect(sx(1.8), deg(60), sx(.5), 14); g.fillStyle = '#1b1d1f'; g.fillRect(sx(.2), deg(0), sx(.1), CH); }
  });
  const bodyM = new THREE.MeshStandardMaterial({ map: paintTex(0), roughnessMap: paintTex(1), roughness: 1, metalness: .06, envMapIntensity: 1 }); bodyM.map.flipY = bodyM.roughnessMap.flipY = false; bodyM.roughnessMap.encoding = THREE.LinearEncoding;
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: .32, metalness: .05 }), pm = new THREE.MeshStandardMaterial({ color: paint, roughness: .32, metalness: .08 }), dark = new THREE.MeshStandardMaterial({ color: 0x1d2022, roughness: .75 }), metal = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: .28, metalness: .85 });
  root.userData.mats = [bodyM, white, pm, dark, metal];
  const mk = (geo, mat, p = M) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
  const rod = (a, b, r, mat, sq = 1) => { const m = mk(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 10), mat); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), b.clone().sub(a).normalize()); m.scale.z = sq; return m; };
  mk(loftGeo(rings, (i, v) => [ss[i] / LEN, v], true, true), bodyM);
  /* 進氣口、排氣管、整流罩 */
  [-1, 1].forEach(s => { const m = mk(new THREE.SphereGeometry(.13, 14, 10), dark); m.scale.set(1.15, .72, .3); m.position.set(s * .27, .06, Z(.225)); }); rod(new V3(.24, -.6, Z(1.15)), new V3(.27, -.86, Z(1.5)), .045, metal); if (turbo)[-1, 1].forEach(s => rod(new V3(s * .5, -.1, Z(.7)), new V3(s * .72, -.22, Z(1.15)), .1, metal));
  /* 機翼 */
  const SP = turbo ? 6.1 : 5.5, prof = [[0, 0], [.012, .026], [.05, .058], [.14, .092], [.3, .11], [.5, .097], [.74, .055], [.74, -.012], [.5, -.026], [.3, -.034], [.12, -.032], [.03, -.02]], wingRing = (x, c, le, y, cut = 1) => prof.map(([a, b]) => new V3(x, y + b * c * 1.15, le + a * c));
  const LE = Z(2.32), dih = x => 1.04 + Math.abs(x) * .03, chord = x => { const a = Math.abs(x); return a < 2.6 ? 1.64 : lerp(1.64, 1.14, (a - 2.6) / (SP - 2.6)); }, le = x => { const a = Math.abs(x); return a < 2.6 ? LE : LE + (a - 2.6) / (SP - 2.6) * .2; };
  const xs = [-SP - .1, -SP, -4, -2.6, -1, 0, 1, 2.6, 4, SP, SP + .1].map(x => Math.sign(x) * Math.min(Math.abs(x), SP + .1)); mk(loftGeo(xs.map(x => { const e = Math.abs(x) > SP, r = wingRing(x, chord(x) * (e ? .86 : 1), le(x) + (e ? .1 : 0), dih(x)); if (e) r.forEach(p => p.y = lerp(p.y, dih(x) + .035, .75)); return r; }), null, true, true), white);
  [-1, 1].forEach(s => { const a = 4.6, b = SP + .03, r = [a, b].map(x => wingRing(s * x, chord(x) * 1.012, le(s * x) - .008, dih(x) - .003)); if (s < 0) r.reverse(); mk(loftGeo(r, null, false, false), pm); });
  const surf = (x1, x2, s, mat) => { const G = new THREE.Group(), c1 = chord(x1), c2 = chord(x2), h = new V3(0, dih(x1), le(x1) + c1 * .745); G.position.set(s * x1, h.y, h.z); const w = (x, c) => { const dx = (x - x1) * s, dy = dih(x) - dih(x1), dzz = le(x) + c * .745 - h.z; return [new V3(dx, dy + .06 * c, dzz), new V3(dx, dy + .008 * c, dzz + c * .255), new V3(dx, dy, dzz + c * .255), new V3(dx, dy - .012 * c, dzz)]; }; const r = [w(x1 + .02, c1), w(x2 - .02, c2)]; if (s < 0) r.reverse(); mk(loftGeo(r, null, true, true).toNonIndexed(), mat, G).geometry.computeVertexNormals(); M.add(G); return G; };
  const fl = [surf(.62, 2.6, 1, white), surf(.62, 2.6, -1, white)], ail = [surf(2.65, SP - .25, 1, pm), surf(2.65, SP - .25, -1, pm)];
  [-1, 1].forEach(s => { rod(new V3(s * .56, -.42, Z(2.85)), new V3(s * 2.65, dih(2.65) - .02, Z(2.85)), .042, white, 2.4); const l = mk(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshStandardMaterial({ color: s < 0 ? 0xff3322 : 0x22dd66, emissive: s < 0 ? 0xff2211 : 0x11cc55, emissiveIntensity: 1.6 })); l.position.set(s * (SP + .1), dih(SP) + .03, le(SP) + .35); });
  /* 尾翼 */
  const flat = (pts, d, mat, p = M) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), { depth: d, bevelEnabled: true, bevelThickness: d * .45, bevelSize: d * .6, bevelSegments: 3 }); g.translate(0, 0, -d / 2); return mk(g, mat, p); };
  const T0 = LEN; const fin = flat(D.ces ? [[T0 - 2.95, .52], [T0 - 1.6, .7], [T0 - .66, 1.88], [T0 - .04, 1.92], [T0 - .3, .3]] : [[T0 - 2.3, .4], [T0 - 1.35, .55], [T0 - .5, 1.72], [T0 - .06, 1.75], [T0 - .28, .3]], .055, white); fin.rotation.y = -Math.PI / 2; fin.position.z = -CG;
  const rud = new THREE.Group(); rud.position.set(0, .3, Z(T0 - .24)); M.add(rud); const rr = flat(D.ces ? [[-.06, -.02], [.22, 1.61], [.6, 1.61], [.38, .08], [.24, -.14]] : [[0, -.02], [.24, 1.46], [.62, 1.46], [.44, .1], [.3, -.1]], .045, pm, rud); rr.rotation.y = -Math.PI / 2;
  const TS = turbo ? 2.1 : 1.72;[-1, 1].forEach(s => { const m = flat([[0, T0 - 1.1], [s * TS, T0 - .82], [s * TS, T0 - .38], [0, T0 - .38]], .05, white); m.rotation.x = Math.PI / 2; m.position.set(0, .33, -CG); });
  const ele = new THREE.Group(); ele.position.set(0, .33, Z(T0 - .36)); M.add(ele);[-1, 1].forEach(s => { const m = flat([[s * .09, 0], [s * TS, 0], [s * (TS - .05), .32], [s * .25, .42]], .04, pm, ele); m.rotation.x = Math.PI / 2; });
  if (D.ces) { /* 天線、皮托管、落地燈、登機踏板、排氣尾流條紋 */
    [[2.7, .16], [3.5, .24], [4.1, .3]].forEach(([s, h], i) => rod(new V3(i ? .14 : -.14, dih(0) + .1, Z(s)), new V3(i ? .14 : -.14, dih(0) + .1 + h, Z(s + h * .6)), .014, metal)); rod(new V3(-3.1, dih(3.1) - .16, Z(2.9)), new V3(-3.1, dih(3.1) - .16, Z(2.45)), .018, metal); rod(new V3(-3.1, dih(3.1), Z(2.85)), new V3(-3.1, dih(3.1) - .16, Z(2.85)), .02, metal);
    const ll = mk(new THREE.SphereGeometry(.1, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2cc, emissiveIntensity: .9, roughness: .1 })); ll.position.set(0, -.3, Z(.24)); ll.scale.z = .5; [-1, 1].forEach(s => { rod(new V3(s * .5, -.66, Z(3.05)), new V3(s * .74, -.78, Z(3.05)), .02, metal); const st = mk(new THREE.BoxGeometry(.16, .02, .12), dark); st.position.set(s * .8, -.79, Z(3.05)); }); }
  /* 起落架 */
  const wheel = (x, y, z, r, w) => { const t = mk(new THREE.TorusGeometry(r * .68, r * .34, 10, 22), dark); t.rotation.y = Math.PI / 2; t.scale.z = w; t.position.set(x, y, z); const h = mk(new THREE.CylinderGeometry(r * .42, r * .42, w * r * .56, 14), metal); h.rotation.z = Math.PI / 2; h.position.set(x, y, z); };
  const pant = (x, y, z, k) => { const g = new THREE.SphereGeometry(1, 18, 12); const m = mk(g, pm); m.scale.set(.13 * k, .2 * k, .5 * k); m.position.set(x, y + .1 * k, z + .1 * k); };
  const g0 = M.children.length, GY = -1.32, wr = D.tail ? .33 : .22, mz = Z(D.tail ? 2.15 : 3.62 + X * .7);[-1, 1].forEach(s => { rod(new V3(s * .4, -.6, mz), new V3(s * 1.2, GY + wr + .02, mz), .05, D.fair ? white : metal, 1.9); wheel(s * 1.28, GY + wr, mz, wr, D.tail ? 1.25 : .95); if (D.fair) pant(s * 1.28, GY + wr, mz, 1); });
  if (D.tail) { rod(new V3(0, .02, Z(T0 - .7)), new V3(0, -.22, Z(T0 - .28)), .03, metal); wheel(0, -.3, Z(T0 - .25), .12, .9); } else { rod(new V3(0, -.55, Z(.85)), new V3(0, GY + wr, Z(.72)), .055, metal); wheel(0, GY + wr - .02, Z(.72), wr * .92, .95); if (D.fair) pant(0, GY + wr - .02, Z(.72), .92); }
  const lg = D.rg ? gearPivots(M, M.children.slice(g0), [[-.4, -.6, mz, -1.45], [.4, -.6, mz, -1.45], [0, -.55, Z(.85), -1.45]]) : null;
  /* 螺旋槳 */
  const prop = new THREE.Group(); prop.position.set(0, -.04, Z(.12)); M.add(prop); const cone = mk(new THREE.SphereGeometry(.25, 24, 14, 0, 6.29, 0, Math.PI / 2), pm, prop); cone.rotation.x = -Math.PI / 2; cone.scale.y = 1.5; cone.position.z = .1; const bl = new THREE.Group(); prop.add(bl);
  for (let i = 0; i < D.blades; i++) { const a = new THREE.Group(); a.rotation.z = i / D.blades * Math.PI * 2; const rg = [.12, .3, .6, .85, .95].map((r, k) => { const c = [.06, .085, .1, .075, .03][k], tw = .95 - k * .17, o = []; for (let j = 0; j < 8; j++) { const q = j / 8 * Math.PI * 2, x = Math.cos(q) * c, z = Math.sin(q) * .015; o.push(new V3(x * Math.cos(tw) - z * Math.sin(tw), r, x * Math.sin(tw) + z * Math.cos(tw))); } return o; }); const m = mk(loftGeo(rg, null, false, true), dark, a); m.material = dark.clone(); m.material.side = 2; bl.add(a); }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(.97, 48), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 20, 128, 128, 126); r.addColorStop(0, 'rgba(40,42,44,.5)'); r.addColorStop(.7, 'rgba(60,62,64,.2)'); r.addColorStop(.9, 'rgba(230,200,120,.3)'); r.addColorStop(1, 'rgba(230,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); }), transparent: true, depthWrite: false, side: 2 })); prop.add(disc);
  rod(new V3(0, 1.1, Z(3.1)), new V3(0, 1.42, Z(3.3)), .012, metal); const bea = mk(new THREE.SphereGeometry(.05, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3020 })); bea.position.set(0, T0 && 2.08 - .3, Z(T0 - .25));
  /* 駕駛艙儀表板（只在艙內視角顯示） */
  const cock = new THREE.Group(); M.add(cock); cock.visible = false; const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 320; const ct = new THREE.CanvasTexture(cv); ct.encoding = THREE.sRGBEncoding; const pn = new THREE.Mesh(new THREE.PlaneGeometry(1.12, .35), new THREE.MeshBasicMaterial({ map: ct, toneMapped: false })); pn.position.set(0, .33, Z(1.98)); cock.add(pn); const sh = new THREE.Mesh(new THREE.BoxGeometry(1.14, .035, .32), new THREE.MeshStandardMaterial({ color: 0x17191a, roughness: 1 })); sh.position.set(0, .515, Z(1.9)); cock.add(sh);
  [-1, 1].forEach(s => { const m = rod(new V3(s * .56, .5, Z(1.72)), new V3(s * .52, 1.02, Z(2.42)), .024, dark); cock.add(m); }); cock.add(rod(new V3(-.55, 1.03, Z(2.42)), new V3(.55, 1.03, Z(2.42)), .03, dark));
  const yoke = new THREE.Mesh(new THREE.TorusGeometry(.13, .016, 8, 24, Math.PI * 1.3), dark); yoke.position.set(-.27, .3, Z(2.2)); cock.add(yoke);
  M.scale.setScalar(D.scale); const gear = -GY * D.scale; if (D.tail) root.userData.groundPitch = .17;
  Object.assign(root.userData, { D, gear, CG, eye: new V3(-.24, .8, Z(2.75)).multiplyScalar(D.scale), cock, ct, cv, yoke, bodyM, pm, repaint(c) { paint = c; pm.color.set(c); bodyM.map.dispose(); bodyM.map = paintTex(0); bodyM.map.flipY = false; bodyM.needsUpdate = true; }, anim(dt, rpm, ix, iy, flap, t) { if (lg) lg(S.gpos); bl.rotation.z -= dt * (rpm > .05 ? 14 + rpm * 60 : 0); bl.visible = rpm < .35; disc.visible = rpm > .12; disc.material.opacity = clamp(rpm * 1.4, 0, 1); ail[0].rotation.x = ix * .32; ail[1].rotation.x = -ix * .32; ele.rotation.x = -iy * .4; rud.rotation.y = ix * .16; fl.forEach(q => q.rotation.x = lerp(q.rotation.x, flap * .32, dt * 2)); bea.visible = (t % 1.1) < .14; yoke.rotation.z = Math.PI * 1.35 - .5 * Math.PI - ix * .8 + .0; } });
  return root;
}
