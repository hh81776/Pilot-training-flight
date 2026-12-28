/* 目的地風向：每趟隨機。風標旗指出風往哪裡吹，逆風降落最安全；跑道兩頭都能降落 */
const LD = { wx: 0, wz: 0, spd: 0, rev: false, pts: null, i: 0, told: false, meshes: [],
  /* 抽風向：一半機率迎面、一半機率從背後，再帶一點側風 */
  roll() { const s = [.4, 4.2, 6.6, 8.8][save.wind] * (save.wind ? .88 + Math.random() * .24 : 1), a = (Math.random() - .5) * .66; LD.rev = !W.R.tour && save.wind > 0 && Math.random() < .5; const d = LD.rev ? -1 : 1; LD.spd = s; LD.wx = Math.sin(a) * s; LD.wz = Math.cos(a) * s * d; LD.pts = null; LD.told = false; },
  last() { if (W.R.tour) return run && TR.landing() ? 1e9 : -1e9; return W.f.stops[W.f.stops.length - 1].z; },
  k(z) { return smooth(LD.last() - 600, LD.last() - 1100, z); },
  /* 順風為正、逆風為負（公尺／秒） */
  along(y = S.yaw) { return -(Math.sin(y) * LD.wx + Math.cos(y) * LD.wz); },
  /* 由另一頭降落：把跑道座標鏡射，沿用同一套下滑道 */
  mz(z) { return -2 * W.f.L - 930 - z; },
  facing() { return !W.R.tour && Math.cos(S.yaw) < -.2 && S.z < W.f.endZ + 600; },
  yaw(end) { return (end ? Math.atan2(-LD.wz, LD.wx) : -1.4) + Math.sin(time * .7) * .07; },
  droop(end) { const s = end ? LD.spd : 5; return -(1 - smooth(0, 7.5, s)) * 1.25 - .06 + Math.sin(time * 3.1) * .05 * Math.min(1, s / 4); },
  touch() { const a = LD.along(), t = LD.wz && Math.abs(LD.spd) > 1; S.V = Math.max(4, S.V + a); /* 觸地後改看地速 */ const vx = -Math.sin(S.yaw) * S.V + 0, vz = -Math.cos(S.yaw) * S.V; S.yaw = Math.round(S.yaw / Math.PI) * Math.PI + (S.yaw - Math.round(S.yaw / Math.PI) * Math.PI) * .25; if (!t || W.f.onRunway(S.x, S.z) !== 2) { run.wb = 0; return ''; } run.wb = a < 0 ? 150 : -100; run.score += run.wb; return a < 0 ? '逆風降落 +150' : `順風降落 -100，多滑行 ${Math.round(a * 1.944)} 節`; },
  /* 代飛的反向進場航線：從旁邊飛過跑道，迴轉後逆風降落 */
  plan() {
    const f = W.f, D = P.userData.D, L = f.L, sd = 1, zt = -L - 1230, FD = W.R.city ? 1400 : 900, Rr = Math.max(150, Math.pow(D.vs * 1.55, 2) / 12.6), xo = f.endX + sd * Rr * 2, z0 = S.z, zf = zt - FD, p = []; const x0 = S.x, y0 = S.y, val = !(W.R.coast || W.R.isle || W.R.north || W.R.hyd || W.R.city), zs = val ? Math.min(z0, -L + 330) : z0, z1 = val ? Math.min(zs - 700, -L - 420) : Math.min(z0 - 500, -L + 150);
    for (let z = z0; z > zf; z -= 15) p.push([lerp(lerp(x0, f.endX, val ? smooth(z0, zs, z) : 0), xo, smooth(zs, z1, z)), z]); for (let a = 0; a <= Math.PI; a += 15 / Rr) p.push([xo - sd * Rr * (1 - Math.cos(a)), zf - Math.sin(a) * Rr]); for (let z = zf; z < zt + 900; z += 15) p.push([f.endX, z]);
    let s = 0, g = false; const eY = f.E + P.userData.gear; for (let i = p.length - 1; i >= 0; i--) { const q = p[i], n = p[i + 1]; if (n) s += Math.hypot(n[0] - q[0], n[1] - q[1]); q.s = s - 900; q.y = q.s < 0 ? eY : eY + q.s * (W.R.city ? .112 : .075); }
    let H = 115; p.forEach(q => { if (q.s > FD * .8) H = Math.max(H, f.ground(q[0], q[1]) - f.E + 45); }); if (W.R.city) H = 225; H = Math.min(H, 240); p.forEach((q, i) => q.y = Math.min(q.y, lerp(y0, f.E + H, smooth(0, 60, i)))); LD.pts = p; LD.i = 0;
  },
  aim(dist) { const p = LD.pts; let b = LD.i, d = 1e9; for (let i = LD.i; i < Math.min(p.length, LD.i + 40); i++) { const q = Math.hypot(p[i][0] - S.x, p[i][1] - S.z); if (q < d) { d = q; b = i; } } LD.i = b; return p[Math.min(p.length - 1, b + Math.round(dist / 15))]; },
  /* 接近機場時提醒 */
  step() { if (LD.told || run.dead || !run.air || S.z > LD.last() - 620) return; LD.told = true; say('前方機場　看風標旗', W.R.tour ? '由南往北進場，旗尾朝向你就是逆風，對準綠色光框下降' : LD.spd < 1 ? '幾乎無風，旗子下垂，兩頭都能降落' : '旗尾朝向你＝逆風，直接降落；旗尾背向你＝順風，繞到另一頭', 6.5); },
  /* 螢幕上的風標旗：機頭朝上，灰條是跑道 */
  hud() {
    const c = LD.cv ||= $('wsk'), on = mode === 'fly' && !run.dead && run.air && !(S.ground && S.V < 2) && S.z < LD.last() - 350; c.style.display = on ? 'block' : 'none'; c.style.marginLeft = W.R.tour && innerWidth > 820 && innerHeight > 560 ? $('tmap').offsetWidth + 10 + 'px' : ''; if (!on) return; const g = c.getContext('2d'), X = 92, Y = 86, y = S.yaw; g.clearRect(0, 0, 184, 214); g.fillStyle = 'rgba(13,20,21,.74)'; g.beginPath(); g.arc(X, Y, 80, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(247,239,223,.5)'; g.stroke();
    g.save(); g.translate(X, Y); g.save(); g.rotate(y); g.fillStyle = '#7d8486'; g.fillRect(-13, -66, 26, 132); g.fillStyle = '#f7efdf'; for (let k = -54; k < 54; k += 22) g.fillRect(-1.5, k, 3, 12); g.restore();
    const vx = LD.wx * Math.cos(y) - LD.wz * Math.sin(y), vy = LD.wx * Math.sin(y) + LD.wz * Math.cos(y); g.rotate(Math.atan2(vy, vx) + Math.sin(time * 3) * .04); const l = LD.spd < 1 ? 26 : 62; for (let i = 0; i < 5; i++) { const a = i / 5, b = (i + 1) / 5, w = q => 15 - q * 8; g.fillStyle = i % 2 ? '#fff' : '#ff5a2a'; g.beginPath(); g.moveTo(a * l, -w(a)); g.lineTo(b * l, -w(b)); g.lineTo(b * l, w(b)); g.lineTo(a * l, w(a)); g.fill(); } g.fillStyle = '#20282a'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#f7efdf'; g.beginPath(); g.moveTo(X, 2); g.lineTo(X - 9, 18); g.lineTo(X + 9, 18); g.fill(); g.textAlign = 'center'; g.font = '700 27px "Noto Sans TC",sans-serif'; const a = LD.along(), t = LD.spd < 1 ? '無風' : `${a < 0 ? '逆風' : '順風'} ${Math.round(LD.spd * 1.944)} 節`; g.fillStyle = LD.spd < 1 ? '#f7efdf' : a < 0 ? '#9be38a' : '#ff8a70'; g.shadowColor = '#000'; g.shadowBlur = 5; g.fillText(t, X, 201); g.shadowBlur = 0;
  } };
/* 大型風標旗：紅白條紋、白色地面圓環；水上機場裝在浮臺上 */
function windsocks(W) {
  const { f, g } = W, hyd = W.R.hyd, dx = hyd ? 80 : 44; const sock = (x, z, end) => {
    const y = hyd ? IS.SEA : f.h(x, z), b = new Bag(); if (hyd) { b.box(12, 1.6, 12, 0xe8702a, x, y + .3, z); b.box(12.2, .4, 12.2, 0xf4eee0, x, y + 1.2, z); } else { const r = new THREE.RingGeometry(8, 9.6, 40); r.rotateX(-Math.PI / 2); b.add(r.toNonIndexed(), 0xf4f0e6, new THREE.Matrix4().setPosition(x, y + .3, z)); } for (let i = 0; i < 5; i++) b.cyl(.2 - i * .015, .22 - i * .015, 3, i % 2 ? 0xf4f0e6 : 0xd8402c, x, y + 1.5 + i * 3, z, 0, 0, 10); b.cyl(.3, .3, .5, 0xffe39a, x, y + 15.4, z, 0, 0, 10); const gm = b.geo(), Z3 = 1.7; gm.translate(-x, -y, -z); const m = new THREE.Mesh(gm, MAT_V); m.position.set(x, y, z); m.scale.setScalar(Z3); m.castShadow = true; g.add(m);
    const s = new THREE.CylinderGeometry(1.75, .8, 13, 16, 15, true); s.rotateZ(Math.PI / 2); s.translate(6.9, 0, 0); const P2 = s.attributes.position, c = new Float32Array(P2.count * 3); const q = s.toNonIndexed(), Q = q.attributes.position, C = new Float32Array(Q.count * 3); for (let i = 0; i < Q.count; i += 3) { const u = (Q.getX(i) + Q.getX(i + 1) + Q.getX(i + 2)) / 3, r = Math.floor((u - .4) / 2.6) % 2 === 0; for (let j = 0; j < 3; j++) C.set(r ? [.82, .1, .035] : [.9, .88, .82], (i + j) * 3); } q.setAttribute('color', new THREE.BufferAttribute(C, 3)); const k = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ vertexColors: true, side: 2, roughness: .75, emissive: 0x331008 })); k.position.set(x, y + 14.6 * Z3, z); k.scale.setScalar(Z3); k.rotation.order = 'YZX'; k.castShadow = true; g.add(k); (W.socks = W.socks || []).push(k.material); W.tick.push(() => { k.rotation.y = LD.yaw(end); k.rotation.z = LD.droop(end); });
  }; const L = f.L, ex = f.endX; [[-dx, 285], [dx, 285], [-dx, -1290], [dx, -1290]].forEach(([o, z]) => sock(ex + o, -L + z, 1)); if (hyd) sock(-66, 250, 0); else if (!W.R.tour) sock(38, 120, 0);
}
