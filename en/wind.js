/* 目的地風向：每趟隨機。風標旗指出風往哪裡吹，逆風降落最安全；跑道兩頭都能降落 */
/* 側風：強度可在「起降練習」與暫停畫面選擇；無風時沒有側風 */
const XWN = ['none', 'light', 'medium', 'strong'], XW = () => save.wind ? save.xw ?? 2 : 0;
/* 各級側風（公尺／秒）；颱風裡更強 */
const XWV = () => W && W.R.cv ? [0, .8, 1.6, 2.8] : W && W.R.storm ? [0, 5.2, 8.2, 11.3] : [0, 3, 5.2, 7.7];
const LD = { tx: 0, tz: 0, sg: [1, 1], wx: 0, wz: 0, spd: 0, rev: false, pts: null, i: 0, told: false, meshes: [],
  /* 抽風向：一半機率迎面、一半機率從背後，再帶一點側風 */
  roll() { const s = [.4, 4.2, 6.6, 8.8][save.wind] * (save.wind ? .88 + Math.random() * .24 : 1), a = (Math.random() - .5) * .66; LD.rev = !W.R.tour && save.wind > 0 && Math.random() < .5; const d = LD.rev ? -1 : 1; LD.sg = [Math.random() < .5 ? -1 : 1, Math.random() < .5 ? -1 : 1]; LD.a0 = [Math.sin(a) * s, Math.cos(a) * s * d]; LD.cross(); LD.pts = null; LD.told = false; },
  /* 依側風強度算出降落端 (wx,wz) 與起飛端 (tx,tz) 的風；東西向就是跑道的側風 */
  cross() { const c = XWV()[XW()], q = save.wind ? 1 : .1, [x, z] = LD.a0 || [0, 0]; LD.wx = c ? LD.sg[0] * c : x * .3 * q; LD.wz = z * (c ? .75 : 1) * q; LD.spd = Math.hypot(LD.wx, LD.wz); LD.tx = W.R.tour ? LD.wx : c ? LD.sg[1] * c : .4 * q; LD.tz = W.R.tour ? LD.wz : [.3, 2.5, 3.2, 3.8][save.wind]; },
  /* 起飛端風力：離地後隨高度與距離淡出，進峽谷前就平順 */
  dep() { if (mode !== 'fly' || !run || run.practice || W.R.tour && TR.landing()) return 0; return S.ground && !run.air ? 1 : smooth(-1000, -700, S.z) * (1 - smooth(25, 90, S.y - W.f.P)); },
  /* 飛機所在位置的風 [東西, 南北] */
  w() { const k = LD.k(S.z), d = k > .001 ? 0 : LD.dep(), n = 1 + .16 * noise(time * .35, 50); let sx = 0, sz = 0; if (W.R.storm && save.wind && mode === 'fly' && !S.ground) { /* 颱風：飛行途中也一直有陣風把飛機往西南推，颱風眼裡停 */ const q = (1 - Math.max(k, d)) * (1 - W.eye) * smooth(20, 60, S.y - W.f.P) * [0, 5, 6.2, 7.5][save.wind] * (1 + .45 * noise(time * .28, 71) + .25 * noise(time * .8, 77)); sx = -.78 * q; sz = .63 * q; } return [(LD.wx * k + LD.tx * d) * n + sx, LD.wz * k + sz]; },
  /* 靠近跑道的程度：方向舵在這裡用來「擺正機頭」，離開跑道後照常轉彎 */
  zone(agl) { return XW() ? Math.max(LD.k(S.z), LD.dep()) * (1 - smooth(50, 110, agl)) : 0; },
  rw() { return Math.round(S.yaw / Math.PI) * Math.PI; },
  side(dep) { const c = dep ? LD.tx : LD.wx * (LD.rev && Math.cos(S.yaw) < 0 ? -1 : 1); return [Math.abs(c), c > 0 ? 'left' : 'right', c > 0 ? 'right' : 'left']; },
  key(s) { return LITE || document.body.classList.contains('touch') ? `left stick ${s}` : `${s === 'left' ? 'Q' : 'E'} key`; },
  /* 踩舵提示 */
  tip(agl) {
    if (auto || !XW() || run.dead || CV.on && S.ground) return ''; const f = W.f, c = Math.cos(S.yaw) < 0 ? -1 : 1, d = S.ground && !run.air;
    if (S.ground) { if (S.V < 5) { if (!d) return ''; const [v, a, b] = LD.side(1); return `${a} crosswind ${Math.round(v * 1.944)} kt: use ${b} rudder (${LD.key(b)})`; } const px = (S.x - (run.air ? f.endX : 0) + (-Math.sin(S.yaw) * S.V) * 1.5) * c; if (Math.abs(px) < 5) return ''; const s = px > 0 ? 'left' : 'right'; return `Drifting ${px > 0 ? 'right' : 'left'}: ${s} rudder (${LD.key(s)})`; }
    if (run.air && agl < 9 && LD.k(S.z) > .5 && f.onRunway(S.x, S.z) === 2 && S.vy < .5) { const e = S.yaw + S.slip - LD.rw(); if (Math.abs(e) > .06) { const s = e > 0 ? 'right' : 'left'; return `Use ${s} rudder to straighten the nose (${LD.key(s)})`; } } return '';
  },
  last() { if (W.R.tour) return run && TR.landing() ? 1e9 : -1e9; return W.f.stops[W.f.stops.length - 1].z; },
  k(z) { return smooth(LD.last() - 600, LD.last() - 1100, z); },
  /* 順風為正、逆風為負（公尺／秒） */
  along(y = S.yaw) { return -(Math.sin(y) * LD.wx + Math.cos(y) * LD.wz); },
  /* 由另一頭降落：把跑道座標鏡射，沿用同一套下滑道 */
  mz(z) { return -2 * W.f.L - 930 - z; },
  facing() { return !W.R.tour && Math.cos(S.yaw) < -.2 && S.z < W.f.endZ + 600; },
  yaw(end, t) { return (end ? Math.atan2(-LD.wz, LD.wx) : Math.atan2(-LD.tz, LD.tx)) + Math.sin(t * .7) * .08 + noise(t * .55, 13) * .16; },
  /* 旗子受風程度 0–1：無風也留一點微風，陣風時忽強忽弱 */
  force(end, t) { const s = end ? LD.spd : Math.hypot(LD.tx, LD.tz); return clamp(.3 + .62 * smooth(0, 7, s) + noise(t * .45, 29) * .2, .12, 1); },
  droop(w) { return -(1 - w) * .62 - .03; },
  touch() { const a = LD.along(), t = LD.wz && Math.abs(LD.spd) > 1; S.V = Math.max(4, S.V + a); /* 觸地後改看地速；機頭沒擺正，輪胎會側滑一下 */ const rw = LD.rw(), e = S.yaw + S.slip - rw, xw = XW() && Math.abs(LD.wx) > 1.5; S.sk = xw ? clamp(-Math.sin(S.yaw) * S.V + LD.w()[0], -3.5, 3.5) : 0; S.yaw = rw + e * (xw ? .35 : .25); S.slip = e * (xw ? .65 : 0); run.xb = 0; if (W.f.onRunway(S.x, S.z) !== 2) { run.wb = 0; return ''; } let x = ''; if (xw) { const d = Math.abs(e) * 57.3; run.xb = d < 4 ? 150 : d < 7 ? 80 : 0; run.score += run.xb; if (d > 7) tone([1150, 980], .09, .16); x = d < 4 ? 'Nose straight down the runway +150' : d < 7 ? `Nose off by ${Math.round(d)}°, good +80` : `Nose off by ${Math.round(d)}°, straighten with rudder before touchdown`; } if (!t) { run.wb = 0; return x; } run.wb = a < 0 ? 150 : -100; run.score += run.wb; return (x ? x + "  " : '') + (a < 0 ? 'Upwind landing +150' : `Downwind landing -100, tailwind ${Math.round(a * 1.944)} kt`); },
  /* 代飛的反向進場航線：從旁邊飛過跑道，迴轉後逆風降落 */
  plan() {
    const f = W.f, D = P.userData.D, L = f.L, sd = 1, zt = -L - 1230, FD = W.R.city ? 1400 : 900, Rr = Math.max(150, Math.pow(D.vs * 1.55, 2) / 12.6), xo = f.endX + sd * Rr * 2, z0 = S.z, zf = zt - FD, p = []; const x0 = S.x, y0 = S.y, val = !(W.R.coast || W.R.isle || W.R.north || W.R.hyd || W.R.city), zs = val ? Math.min(z0, -L + 330) : z0, z1 = val ? Math.min(zs - 700, -L - 420) : Math.min(z0 - 500, -L + 150);
    for (let z = z0; z > zf; z -= 15) p.push([lerp(lerp(x0, f.endX, val ? smooth(z0, zs, z) : 0), xo, smooth(zs, z1, z)), z]); for (let a = 0; a <= Math.PI; a += 15 / Rr) p.push([xo - sd * Rr * (1 - Math.cos(a)), zf - Math.sin(a) * Rr]); for (let z = zf; z < zt + 900; z += 15) p.push([f.endX, z]);
    let s = 0, g = false; const eY = f.E + P.userData.gear; for (let i = p.length - 1; i >= 0; i--) { const q = p[i], n = p[i + 1]; if (n) s += Math.hypot(n[0] - q[0], n[1] - q[1]); q.s = s - 900; q.y = q.s < 0 ? eY : eY + q.s * (W.R.city ? .112 : .075); }
    let H = 115; p.forEach(q => { if (q.s > FD * .8) H = Math.max(H, f.ground(q[0], q[1]) - f.E + 45); }); if (W.R.city) H = 225; H = Math.min(H, 240); p.forEach((q, i) => q.y = Math.min(q.y, lerp(y0, f.E + H, smooth(0, 60, i)))); LD.pts = p; LD.i = 0;
  },
  aim(dist) { const p = LD.pts; let b = LD.i, d = 1e9; for (let i = LD.i; i < Math.min(p.length, LD.i + 40); i++) { const q = Math.hypot(p[i][0] - S.x, p[i][1] - S.z); if (q < d) { d = q; b = i; } } LD.i = b; return p[Math.min(p.length - 1, b + Math.round(dist / 15))]; },
  /* 接近機場時提醒 */
  step() { if (LD.told || run.dead || !run.air || S.z > LD.last() - 620) return; LD.told = true; if (XW()) { const [v, a, b] = LD.side(); return say(`Airport ahead, ${a} crosswind ${Math.round(v * 1.944)} kt`, `Point the nose slightly ${a} into the wind and fly straight. Just before touchdown use ${b} rudder to line up` + (LD.rev ? '. You have a tailwind, so the other side is easier' : ''), 7.5); } say('Airport ahead: check the windsock', W.R.tour ? 'Land from south to north. If the sock points at you, it is a headwind. Descend through the green frames' : LD.spd < 1 ? 'Almost no wind. Land from either side' : 'Sock pointing at you means headwind: land. Pointing away means tailwind: go around to the other side', 6.5); },
  /* 螢幕上的風標旗：機頭朝上，灰條是跑道 */
  hud() {
    const c = LD.cv ||= $('wsk'), dep = LD.dep() > .1 && XW() > 0, on = mode === 'fly' && !run.dead && (dep || run.air && !(S.ground && S.V < 2) && S.z < LD.last() - 350), WX = dep ? LD.tx : LD.wx, WZ = dep ? LD.tz : LD.wz, SP = Math.hypot(WX, WZ); c.style.display = on ? 'block' : 'none'; c.style.marginLeft = W.R.tour && innerWidth > 820 && innerHeight > 560 ? $('tmap').offsetWidth + 10 + 'px' : ''; if (!on) return; const g = c.getContext('2d'), X = 92, Y = 86, y = S.yaw; g.clearRect(0, 0, 184, 242); g.fillStyle = 'rgba(13,20,21,.74)'; g.beginPath(); g.arc(X, Y, 80, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(247,239,223,.5)'; g.stroke();
    g.save(); g.translate(X, Y); g.save(); g.rotate(y); g.fillStyle = '#7d8486'; g.fillRect(-13, -66, 26, 132); g.fillStyle = '#f7efdf'; for (let k = -54; k < 54; k += 22) g.fillRect(-1.5, k, 3, 12); g.restore();
    const vx = WX * Math.cos(y) - WZ * Math.sin(y), vy = WX * Math.sin(y) + WZ * Math.cos(y); g.rotate(Math.atan2(vy, vx) + Math.sin(time * 3) * .04); const l = SP < 1 ? 26 : 62; for (let i = 0; i < 5; i++) { const a = i / 5, b = (i + 1) / 5, w = q => 15 - q * 8; g.fillStyle = i % 2 ? '#fff' : '#ff5a2a'; g.beginPath(); g.moveTo(a * l, -w(a)); g.lineTo(b * l, -w(b)); g.lineTo(b * l, w(b)); g.lineTo(a * l, w(a)); g.fill(); } g.fillStyle = '#20282a'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#f7efdf'; g.beginPath(); g.moveTo(X, 2); g.lineTo(X - 9, 18); g.lineTo(X + 9, 18); g.fill(); g.textAlign = 'center'; g.font = '700 27px "Noto Sans",sans-serif'; const r = Math.cos(y) < 0 ? -1 : 1, a = -WZ * r, cx = WX * r, xw = Math.abs(cx) > 1.5; if (xw) { g.fillStyle = '#ffb35c'; g.shadowColor = '#000'; g.shadowBlur = 5; g.fillText(`${cx > 0 ? 'Left' : 'Right'} wind ${Math.round(Math.abs(cx) * 1.944)} kt`, X, 201); } const t = SP < 1 ? 'Calm' : `${a < 0 ? 'Headwind' : 'Tailwind'} ${Math.round((xw ? Math.abs(a) : SP) * 1.944)} kt`; g.fillStyle = SP < 1 ? '#f7efdf' : a < 0 ? '#9be38a' : '#ff8a70'; g.shadowColor = '#000'; g.shadowBlur = 5; g.fillText(t, X, xw ? 232 : 201); g.shadowBlur = 0;
  } };
/* 大型風標旗：紅白條紋、白色地面圓環；水上機場裝在浮臺上 */
/* 風標旗布料：波浪從旗口傳到旗尾，越往尾端擺幅越大；風小時旗身下彎、尾端扁下來 */
const sockCloth = (m, U, x0 = .4, L = 13) => { m.onBeforeCompile = s => { s.uniforms.uP = U.p; s.uniforms.uW = U.w; s.vertexShader = `uniform float uP,uW;\nconst float K=${(L / 13).toFixed(4)};\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { float u=clamp((position.x-${x0.toFixed(2)})/${L.toFixed(2)},0.,1.),h=u*7.2-uP,a=u*(.3+.7*u)*(.75+.75*uW); float pulse=1.+.13*u*sin(u*13.-uP*1.7); transformed.yz*=pulse; transformed.z*=1.-.5*u*(1.-uW); transformed.z+=K*a*(sin(h)*1.05+.3*sin(h*2.1+.8)); transformed.y+=K*(a*(sin(h*.83+1.4)*.62+.2*sin(h*2.3))-(1.-uW)*u*u*3.2); transformed.x-=K*((1.-uW)*u*u*.9+a*a*.12); }`).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
  { float u=clamp((position.x-${x0.toFixed(2)})/${L.toFixed(2)},0.,1.),h=u*7.2-uP,a=u*(.3+.7*u)*(.75+.75*uW)*.554; objectNormal=normalize(objectNormal-vec3(a*(cos(h)*1.05+.63*cos(h*2.1+.8))*objectNormal.z+(a*cos(h*.83+1.4)*.52-(1.-uW)*u*.49)*objectNormal.y,0.,0.)); }`); }; m.customProgramCacheKey = () => 'sock' + m.type + L; return m; };
/* 讓一支旗身活起來：換上布料材質，並依風力更新波浪、方向與下垂 */
function sockLive(W, k, end, x0, L) { const p = k.position, U = { p: { value: p.x + p.z }, w: { value: .5 } }; sockCloth(k.material, U, x0, L); k.customDepthMaterial = sockCloth(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: 2 }), U, x0, L); k.frustumCulled = false; k.rotation.order = 'YZX'; W.tick.push((dt, t) => { U.w.value += (LD.force(end, t + p.x * .01) - U.w.value) * Math.min(1, dt * 1.6); U.p.value += dt * (4.2 + 7.5 * U.w.value); k.rotation.y = LD.yaw(end, t + p.z * .003); k.rotation.z = LD.droop(U.w.value); }); }
function windsocks(W) {
  const { f, g } = W, hyd = W.R.hyd, dx = hyd ? 80 : 44; const sock = (x, z, end) => {
    const y = hyd ? IS.SEA : f.h(x, z), b = new Bag(); if (hyd) { b.box(12, 1.6, 12, 0xe8702a, x, y + .3, z); b.box(12.2, .4, 12.2, 0xf4eee0, x, y + 1.2, z); } else { const r = new THREE.RingGeometry(8, 9.6, 40); r.rotateX(-Math.PI / 2); b.add(r.toNonIndexed(), 0xf4f0e6, new THREE.Matrix4().setPosition(x, y + .3, z)); } for (let i = 0; i < 5; i++) b.cyl(.2 - i * .015, .22 - i * .015, 3, i % 2 ? 0xf4f0e6 : 0xd8402c, x, y + 1.5 + i * 3, z, 0, 0, 10); b.cyl(.3, .3, .5, 0xffe39a, x, y + 15.4, z, 0, 0, 10); const gm = b.geo(), Z3 = 1.7; gm.translate(-x, -y, -z); const m = new THREE.Mesh(gm, MAT_V); m.position.set(x, y, z); m.scale.setScalar(Z3); m.castShadow = true; g.add(m);
    const s = new THREE.CylinderGeometry(1.75, .8, 13, 18, 30, true); s.rotateZ(Math.PI / 2); s.translate(6.9, 0, 0); const P2 = s.attributes.position, c = new Float32Array(P2.count * 3); const q = s.toNonIndexed(), Q = q.attributes.position, C = new Float32Array(Q.count * 3); for (let i = 0; i < Q.count; i += 3) { const u = (Q.getX(i) + Q.getX(i + 1) + Q.getX(i + 2)) / 3, r = Math.floor((u - .4) / 2.6) % 2 === 0; for (let j = 0; j < 3; j++) C.set(r ? [.82, .1, .035] : [.9, .88, .82], (i + j) * 3); } q.setAttribute('color', new THREE.BufferAttribute(C, 3)); const k = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ vertexColors: true, side: 2, roughness: .75, emissive: 0x331008 })); k.position.set(x, y + 14.6 * Z3, z); k.scale.setScalar(Z3); k.rotation.order = 'YZX'; k.castShadow = true; g.add(k); (W.socks = W.socks || []).push(k.material); sockLive(W, k, end, .4, 13);
  }; const L = f.L, ex = f.endX; [[-dx, 285], [dx, 285], [-dx, 130 - (W.R.re || 1420)], [dx, 130 - (W.R.re || 1420)]].forEach(([o, z]) => sock(ex + o, -L + z, 1)); if (hyd) sock(-66, 250, 0); else if (!W.R.tour) sock(38, 120, 0);
}
