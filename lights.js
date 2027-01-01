/* ───── 夜間助航燈光（夕陽、傍晚、入夜自動點亮） ─────
   跑道邊燈、中線燈、著陸區燈、綠色跑道頭燈、紅色跑道末端燈、PAPI、進場燈與連續閃光燈；水上水道改用浮標燈。
   進場燈只亮逆風那一頭，無風時兩頭都亮。 */
const NL = { on: () => ({ dusk: .8, eve: 1, night: 1 })[SKIES[save.sky].id] || 0, u: { uN: { value: 0 }, uT: { value: 0 }, uH: { value: 800 }, uA: { value: new THREE.Vector2(1, 1) }, uP: { value: new THREE.Vector3() } } };
/* 飛機落地燈：只照地面附近，數量固定避免重新編譯 */
const planeLamp = new THREE.SpotLight(0xfff0d2, 0, 480, .34, .7, 1); scene.add(planeLamp, planeLamp.target);
const MAT_LT = new THREE.ShaderMaterial({ uniforms: NL.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  /* aK：x 尺寸、y 方向（1 南側可見、-1 北側可見、0 全向）、z 種類（0 恆亮 1 進場燈 2 連續閃光 3 PAPI 4 旋轉燈）、w 參數 */
  vertexShader: `attribute vec4 aK;attribute vec3 color;uniform float uN,uT,uH;uniform vec2 uA;uniform vec3 uP;varying vec4 vC;
  void main(){vec4 m=modelViewMatrix*vec4(position,1.);float d=length(m.xyz),dz=cameraPosition.z-position.z,i=1.;vec3 c=color;
   if(aK.y!=0.)i*=smoothstep(-2.,14.,dz*aK.y);float act=aK.y>0.?uA.x:uA.y;
   if(aK.z>.5&&aK.z<2.5)i*=act;
   if(aK.z>1.5&&aK.z<2.5){float p=1.15-fract(uT*1.1)*1.4;i*=1.-smoothstep(.03,.085,abs(aK.w-p));}
   if(aK.z>2.5&&aK.z<3.5){vec3 q=uP-position;float a=atan(q.y+1.3,max(20.,length(q.xz)));c=a>aK.w?vec3(1.,.97,.9):vec3(1.,.08,.04);}
   if(aK.z>3.5){float r=cos(uT*2.2+aK.w);i*=pow(max(r,0.),10.);}
   m.xyz*=1.-min(.02,3./d);gl_Position=projectionMatrix*m;float px=aK.x*1.55*projectionMatrix[1][1]*uH*.5/d,mn=uH*(.0075+.0009*min(aK.x,8.));
   gl_PointSize=clamp(px,mn,uH*.06);vC=vec4(c,uN*i*exp(-d*.00009)*clamp(px/mn,.62,1.));if(vC.a<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader: 'varying vec4 vC;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float g=pow(1.-r,2.6),k=smoothstep(.3,.1,r);gl_FragColor=vec4((vC.rgb*(g*.95+k)+vec3(k*.4))*vC.a,1.);}' });
/* 路面光暈：燈下的一圈圈光 */
const poolMat = (wd, len, w, step, col, wet) => new THREE.ShaderMaterial({ uniforms: Object.assign({ uC: { value: new THREE.Color(col) }, uS: { value: new THREE.Vector4(wd, len, w, step) } }, NL.u), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12,
  vertexShader: 'varying vec2 vQ;varying float vD;uniform vec4 uS;void main(){vQ=(uv-.5)*uS.xy;vec4 m=modelViewMatrix*vec4(position,1.);vD=length(m.xyz);gl_Position=projectionMatrix*m;}',
  fragmentShader: `uniform float uN,uT;uniform vec3 uC;uniform vec4 uS;varying vec2 vQ;varying float vD;void main(){float e=abs(vQ.x)-uS.z,z=(fract((vQ.y+uS.y*.5)/uS.w+.5)-.5)*uS.w;${wet ? 'e+=sin(vQ.y*1.7+uT*1.6)*.8;z+=sin(vQ.x*1.3-uT*1.3)*.9;' : ''}float a=exp(-(e*e+z*z)*${wet ? '.05' : '.028'})*.5+exp(-e*e*.012)*.13+${wet ? '0.' : '.055*step(abs(vQ.x),uS.z)'};a*=smoothstep(uS.x*.5,uS.x*.36,abs(vQ.x))*smoothstep(uS.y*.5,uS.y*.5-22.,abs(vQ.y));gl_FragColor=vec4(uC*a*uN*1.5*exp(-vD*.0002),1.);}` });

function nightLights(W) {
  const { f, g, R } = W, hyd = R.hyd, p = [], c = [], k = [], C = new THREE.Color, G = new THREE.Group(), pole = new Bag(); let np = 0;
  const WH = 0xfff0cc, AM = 0xffa030, GR = 0x28ff70, RD = 0xff2a1c, lt = (x, y, z, col, s = 1.6, dir = 0, kind = 0, w = 0) => { C.set(col); p.push(x, y, z); c.push(C.r, C.g, C.b); k.push(s, dir, kind, w); };
  const lane = (cx, y, zs, ze, hw, main) => {
    const len = zs - ze, st = hyd ? 28 : 30, h = y + (hyd ? 1.5 : .75);
    for (let z = zs; z >= ze - .1; z -= st) [-1, 1].forEach(o => { const x = cx + o * hw, a = z - ze, b = zs - z; if (hyd && f.base(x, z) > IS.SEA - 2) return; if (!main || hyd) { lt(x, h, z, WH, 2.2); return; } lt(x, h, z, a < 420 ? AM : WH, 2, 1); lt(x, h, z, b < 420 ? AM : WH, 2, -1); });
    /* 兩端：從外面看是綠色跑道頭，從裡面看是紅色末端 */
    [[zs, 1], [ze, -1]].forEach(([z, d]) => { for (let x = -hw; x <= hw + .01; x += hw / (hyd ? 7 : 6)) { if (hyd && Math.abs(x) < 10) continue; lt(cx + x, h, z + d * 1.5, GR, 3, d); lt(cx + x, h, z + d * 1.5, RD, 2.6, -d); } });
    if (!hyd) for (let z = zs - 30; z > ze + 30; z -= main ? 15 : 24) lt(cx, y + .3, z, WH, .95);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2 + 34, len + 40).rotateX(-Math.PI / 2), poolMat(hw * 2 + 34, len + 40, hw, st, hyd ? 0xffd9a0 : 0xffc987, hyd)); m.position.set(cx, y + (hyd ? .5 : .2), (zs + ze) / 2); m.renderOrder = 2; G.add(m);
    if (!main) return;
    [[zs, 1], [ze, -1]].forEach(([z0, d]) => {
      if (!hyd) for (let q = 60; q <= 540; q += 60) [-1, 1].forEach(o => [0, 1.5, 3].forEach(e => lt(cx + o * (5 + e), y + .3, z0 - d * q, WH, 1.05, d)));
      /* 進場燈：每 30 公尺一排，300 公尺處橫排，中間一道光往跑道頭跑 */
      for (let q = 30; q <= 420; q += 30) { const z = z0 + d * q, gy = f.ground(cx, z), yy = Math.max(gy + 1.6, y + .8), wd = q === 300 ? 5 : 2; if (yy > y + 30 || (R.mtn || R.dry) && yy - gy > 26) break; for (let i = -wd; i <= wd; i++) lt(cx + i * 2.6, yy, z, WH, 1.9, d, 1); lt(cx, yy + .5, z, 0xdcecff, 13, d, 2, q / 420); if (yy - gy > 1) { pole.box(wd * 5.2 + 1, .16, .3, 0xb8b4a8, cx, yy - .3, z); [-1, 1].forEach(o => pole.cyl(.12, .16, yy - gy + 2, 0xb8b4a8, cx + o * wd * 1.8, (yy + gy) / 2 - 1.2, z, 0, 0, 6)); np++; } }
      /* PAPI：兩白兩紅＝高度剛好 */
      const pz = d > 0 ? -R.L + 245 : -2 * f.L - 930 - (-R.L + 245); for (let i = 0; i < 4; i++) { const x = cx - d * (25 + i * 3.4) * (hyd ? 2.6 : 1); lt(x, y + 1.3, pz, WH, 5, d, 3, .052 + i * .013); }
    });
  };
  if (hyd) { lane(0, IS.SEA, 600, -290, 46, 0); lane(f.endX, IS.SEA, -R.L + 470, -R.L - 700, 56, 1); } else { if (!R.tour) lane(0, f.P, 575, -32, 13.4, 0); lane(f.endX, f.E, -R.L + 345, -R.L - (R.re || 1420), 18.4, 1); }
  /* 風標旗照明與機場旋轉燈塔 */
  const dx = hyd ? 80 : 44; W.socks = W.socks || []; [[-dx, 285], [dx, 285], [-dx, 130 - (R.re || 1420)], [dx, 130 - (R.re || 1420)]].forEach(([o, z]) => { const x = f.endX + o, y = hyd ? IS.SEA : f.h(x, -R.L + z); lt(x, y + 27.5, -R.L + z, RD, 2.6); [-5, 5].forEach(e => lt(x + e, y + 1.6, -R.L + z + 5, WH, 2.4)); });
  { const x = f.endX + (hyd ? R.north ? -150 : 150 : R.mtn ? 64 : 52), z = -R.L + (hyd ? 60 : R.mtn ? 150 : -56), y = (hyd ? IS.SEA : f.E) + (hyd ? 24 : 14); lt(x, y, z, 0xffffff, 15, 0, 4, 0); lt(x, y, z, GR, 15, 0, 4, Math.PI); }
  if (np) { const m = new THREE.Mesh(pole.geo(), MAT_V); m.castShadow = false; g.add(m); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); q.setAttribute('aK', new THREE.Float32BufferAttribute(k, 4)); const pt = new THREE.Points(q, MAT_LT); pt.frustumCulled = false; pt.renderOrder = 6; G.add(pt); g.add(G); W.lights = G; W.lightN = p.length / 3;
  const sz = new THREE.Vector2; W.tick.push((dt, t) => {
    const u = NL.u, n = NL.on(); u.uN.value += (n - u.uN.value) * Math.min(1, dt * 3 + .02); if (!n && u.uN.value < .02) u.uN.value = 0; G.visible = u.uN.value > 0; u.uT.value = t; u.uH.value = renderer.getDrawingBufferSize(sz).y;
    const both = mode !== 'fly' || LD.spd < 1; u.uA.value.set(both || !LD.rev ? 1 : 0, both || LD.rev ? 1 : 0); u.uP.value.set(S.x || 0, (S.y || 0) - (P ? P.userData.gear || 0 : 0), S.z || 0); W.socks.forEach(m => m.emissive.setRGB(.2 + u.uN.value * .42, .063 + u.uN.value * .3, .03 + u.uN.value * .2));
  });
}
/* 落地燈跟著機頭走 */
/* ───── 航行燈：所有飛機左翼紅、右翼綠、機尾白；每秒閃一次，跟著翼尖移動（可變後掠翼也適用） ───── */
const GLOW_T = canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.22, 'rgba(255,255,255,.96)'); r.addColorStop(.42, 'rgba(255,255,255,.42)'); r.addColorStop(.68, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const NAVC = [[0xff0a04, 0xff0600], [0x00f030, 0x00ff22], [0xffffff, 0xfff4dc]], NAVG = new THREE.SphereGeometry(1, 14, 10);
function navLamp(k, r) { const G = new THREE.Group(), b = new THREE.Mesh(NAVG, new THREE.MeshBasicMaterial({ color: NAVC[k][0], toneMapped: false })), c = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_T, color: NAVC[k][1], transparent: true, depthWrite: false, toneMapped: false, fog: false })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_T, color: NAVC[k][1], transparent: true, depthWrite: false, toneMapped: false, fog: false })); b.scale.set(r * .42, r * .36, r * .95); h.renderOrder = c.renderOrder = 5; const w = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_T, color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false, fog: false })); w.renderOrder = 6; G.add(b, c, h, w); G.userData = { c, h, r, w }; return G; }
/* 高亮度：白熱燈芯＋飽和色光暈＋大範圍柔光；近看貼合燈具，遠看保持醒目 */
/* 閃光：每秒一次，紅綠同閃、白燈錯開；熄滅時留一點餘光。系統設定減少動態時改為恆亮 */
const navBlink = k => { if (CALM) return 1; const u = (time + (k === 2 ? .5 : 0)) % 1; return .1 + .9 * smooth(0, .04, u) * (1 - smooth(.3, .46, u)); };
function navGlow(G, d, n, k = 0) { const f = navBlink(k), sz = .45 + .55 * f; const { c, h, r, w } = G.userData, tl = r < .09 ? .55 : 1, z = Math.max(r * 6.5, d * .025) * tl; w.scale.setScalar(z * .34 * sz); w.material.opacity = f; c.material.opacity = f; c.scale.setScalar(z * sz); h.scale.setScalar(z * (2.1 + n * .7) * sz); h.material.opacity = (.72 + .28 * n) * tl * f; }
function navLights(P) {
  P.updateMatrixWorld(true); const inv = P.matrixWorld.clone().invert(), v = new V3(), best = [[1e9], [1e9], [1e9]]; P.traverse(o => { if (!o.isMesh || o.material.transparent) return; for (let q = o; q; q = q.parent) if (q === P.userData.cock) return; const a = o.geometry.attributes.position; if (!a) return; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); [v.x, -v.x, -v.z].forEach((s, k) => { if (k === 2 && Math.abs(v.x) > .7) return; if (s < best[k][0] - 1e-4) best[k] = [s, o, i]; }); } });
  P.userData.nav = best.map(([, o, i], k) => { const G = navLamp(k, k === 2 ? .075 : .12); P.add(G); return { G, o, p: new V3().fromBufferAttribute(o.geometry.attributes.position, i), k }; });
}
function navStep() { navOf(P); WG.w.forEach(w => { if (w.m.visible) navOf(w.m); }); }
function navOf(P) {
  const L = P && P.userData.nav; if (!L) return; const v = navStep.v ||= new V3(), n = SKIES[save.sky].ni || 0, q = navStep.m ||= new THREE.Matrix4(); q.copy(P.matrixWorld).invert(); L.forEach(l => { v.copy(l.p).applyMatrix4(l.o.matrixWorld); const d = v.distanceTo(cam.position); v.applyMatrix4(q); v.x += [-.06, .06, 0][l.k]; v.z += l.k === 2 ? .05 : 0; l.G.position.copy(v); navGlow(l.G, d, Math.max(n, W.R.storm ? .5 : 0), l.k); });
}
function lampStep() {
  navStep();
  const on = NL.on(), fly = mode === 'fly' && P && !run.dead, h = fly ? S.y - Math.max(W.f.ground(S.x, S.z), -1e3) : 999; planeLamp.intensity = on && h < 190 ? 2.4 * on * (1 - smooth(120, 190, h)) : 0; if (!planeLamp.intensity) return;
  const v = lampStep.v || (lampStep.v = new V3); planeLamp.position.copy(P.position).add(v.set(0, .6, -5).applyQuaternion(P.quaternion)); planeLamp.target.position.copy(P.position).add(v.set(0, -17, -120).applyQuaternion(P.quaternion)); planeLamp.target.updateMatrixWorld();
}
