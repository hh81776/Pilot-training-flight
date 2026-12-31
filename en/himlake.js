/* 喜馬拉雅冰磧湖：湖盆、礫石岸、冰磧壟、入湖冰川、浮冰與山景倒影 */
const HLK = { Y: 850, A: 340, B: 172, X: 600, Z: 480 };
/* 湖的地形函式：回傳 [高度, 權重, 離岸距離（負值在湖內）, 冰, 冰磧] */
function himLake(f) {
  const a = TR.dir[6], [sx, sz] = HM.ST[6], S0 = HM.SEA, ex = Math.sin(a), ez = Math.cos(a), ux = -ez, uz = ex, cx = sx + ux * 232, cz = sz + uz * 232, L = f.lk = { ex, ez, ux, uz, cx, cz, y: S0 + HLK.Y }; f.LK = [cx, cz];
  L.uv = (x, z) => [(x - cx) * ex + (z - cz) * ez, (x - cx) * ux + (z - cz) * uz]; L.xz = (u, v) => [cx + ex * u + ux * v, cz + ez * u + uz * v];
  L.fr = v => -214 + 24 * noise(v / 62 + 3, 1.7) + 9 * noise(v / 19, 5.3) - 34 * Math.pow(v / 150, 2);
  L.top = (u, v) => 25 + 5 * noise(v / 48 + 9, u / 70) + Math.min(46, Math.max(0, L.fr(v) - u) * .13) - 7 * smooth(.72, 1, Math.abs(Math.sin((u + 26 * noise(v / 70, u / 90)) / 9.5)) * (.7 + .5 * noise(u / 40 + 3, v / 40)));
  return L.at = (x, z) => {
    const [u, v] = L.uv(x, z), r = Math.hypot(u, v); if (r > 640) return [0, 0, 999, 0, 0];
    const q = Math.max(.05, Math.hypot(u / HLK.A, v / HLK.B)), cu = u / HLK.A / q, cv = v / HLK.B / q, wob = 1 + .15 * noise(cu * 1.7 + 3, cv * 1.7 + 8) + .07 * noise(cu * 4.3 + 11, cv * 4.3) + .028 * noise(cu * 13, cv * 13 + 5), s = Math.max(-150, r * (1 - wob / q));
    const near = smooth(-.35, -.8, v / Math.max(r, 1)), am = lerp(19, 1.2, near) * (1 + .5 * noise(x / 75, z / 75 + 3)); let h, w = 1 - smooth(120, 205, s), ice = 0, m;
    if (s < 0) h = HLK.Y + Math.max(-26, s * .3); else h = HLK.Y + 2.4 * (1 - Math.exp(-s / 13)) + am * Math.exp(-Math.pow((s - 84) / 34, 2)) + (noise(x / 21, z / 21) * 1.1 + noise(x / 8, z / 8 + 7) * .5) * smooth(3, 22, s);
    m = smooth(-3, 1, s) * (1 - smooth(60 + 45 * noise(x / 46, z / 46), 125 + 45 * noise(x / 46, z / 46), s)) + (s < -3 ? 1 : 0);
    const F = L.fr(v), side = 1 - smooth(118, 168 + Math.max(0, F - u) * .7, Math.abs(v) + 14 * noise(u / 45, 2)), g = side * smooth(0, 7, F - u) * smooth(-560, -470, u); if (g > 0) { const H = HLK.Y + L.top(u, v); h = lerp(h, H, g); w = Math.max(w, g); ice = g; m *= 1 - g; }
    return [S0 + h, w, s, ice, clamp(m, 0, 1)];
  };
}
const himLakeGround = (() => { const m = himMat(0), q = m.onBeforeCompile; m.onBeforeCompile = s => { q(s); s.vertexShader = 'attribute vec2 aM;varying vec2 vM;\n' + s.vertexShader.replace('vP=position;', 'vP=position;vM=aM;'); s.fragmentShader = 'varying vec2 vM;\n' + s.fragmentShader.replace('diffuseColor.rgb=himC(vP,normalize(vNw),vG,vH);', `diffuseColor.rgb=himC(vP,normalize(vNw),vG,vH);
  {float n1=texture2D(N,mat2(.8,.6,-.6,.8)*vP.xz*.0073).g*.55+texture2D(N,vP.xz*.019).g*.45,n2=texture2D(N,mat2(.36,.93,-.93,.36)*vP.xz*.071).r*.6+texture2D(N,vP.zx*.023).b*.4,n3=mix(texture2D(N,mat2(.8,-.6,.6,.8)*vP.xz*.37).b,.5,smoothstep(0.,.5,hF)),st=vM.y;float m=smoothstep(.34,.62,vM.x+(n1-.5)*.9+(n2-.5)*.45-(1.-vM.x)*.3);
  vec3 gr=mix(vec3(.062,.058,.054),vec3(.215,.198,.176),smoothstep(.3,.7,n2*.45+n3*.55));gr=mix(gr,vec3(.17,.135,.10),smoothstep(.52,.68,n1)*.5);
  float dust=smoothstep(.50,.62,n1*.5+n2*.35+n3*.15)*smoothstep(9.,30.,st);gr=mix(gr,vec3(.55,.59,.65),dust*.85);
  gr*=mix(.42,1.,smoothstep(.3,4.2,st+(n2-.5)*4.));
  {float ig=smoothstep(.3,.8,vH.x);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.17,.33,.42),vec3(.42,.50,.57),n2),ig*(1.-smoothstep(.72,.9,vNw.y)));}diffuseColor.rgb=mix(diffuseColor.rgb,gr,m);hSn*=1.-m*(1.-dust);}`); }; m.customProgramCacheKey = () => 'himlake'; return m; })();
/* 水面：冰川粉的乳藍、岸邊透出礫石、薄冰、漣漪與山景倒影 */
function himWater(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .16, metalness: 0, transparent: true, envMapIntensity: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec3 aD;varying vec3 vD;varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=aD;vQ=position;');
    s.fragmentShader = 'varying vec3 vD;varying vec3 vQ;uniform sampler2D N;uniform samplerCube uC;uniform vec3 uO;uniform float uT,uOn;float wI;vec3 wN;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      {vec2 p=vQ.xz;float d=vD.x,a=texture2D(N,p*.0061).r,b=texture2D(N,p*.027+.3).g,c=texture2D(N,p*.13).b;
      vec3 w=mix(vec3(.052,.128,.128),vec3(.0065,.044,.058),smoothstep(1.,13.,d+(a-.5)*7.));w=mix(w,vec3(.078,.148,.150),smoothstep(150.,0.,vD.y+(a-.5)*150.)*.62);
      w*=.86+.3*texture2D(N,p*vec2(.0035,.011)+vec2(uT*.0006,0.)).g;
      w=mix(vec3(.115,.112,.092)*(.6+.8*c),w,smoothstep(-.1,2.6,d));
      /* 薄冰：沿岸與冰川前緣，帶裂紋 */
      float edge=d+(a-.5)*4.6+(b-.5)*2.6;wI=smoothstep(1.7,.9,edge)*smoothstep(.05,.35,d);float fl=smoothstep(.545,.60,b*.6+a*.4)*smoothstep(170.,40.,vD.y);wI=max(wI,fl);
      float cr=smoothstep(.012,.0,abs(texture2D(N,p*.021+7.).r-.5))+smoothstep(.010,.0,abs(texture2D(N,p*.047+3.).g-.5))*.7;vec3 ic=mix(vec3(.17,.25,.29),vec3(.38,.44,.49),smoothstep(.35,.65,c*.5+b*.5));ic=mix(ic,vec3(.04,.11,.14),clamp(cr,0.,1.)*.75);
      diffuseColor.rgb=mix(w,ic,wI*.88);diffuseColor.a=max(smoothstep(-.05,.55,d),wI);if(d<-.4)discard;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.17,.75,wI);')
      .replace('#include <normal_fragment_maps>', `{float ds=length(vViewPosition),k=(1.-smoothstep(60.,900.,ds)*.8)*(1.-wI*.75);vec2 p=vQ.xz;vec2 g=(texture2D(N,p*.045+vec2(uT*.011,uT*.006)).rg-.5)*.9+(texture2D(N,p*.17-vec2(uT*.021,-uT*.013)).gb-.5)*.75*(1.-smoothstep(30.,260.,ds));
      float gust=smoothstep(.40,.62,texture2D(N,p*.0043+vec2(uT*.0011,0.)).r);g*=.05+.13*gust;wN=normalize(vec3(g.x*k,1.,g.y*k));normal=normalize((viewMatrix*vec4(wN,0.)).xyz);}`)
      .replace('#include <output_fragment>', `{vec3 V=normalize(vQ-cameraPosition),R=reflect(V,wN);R.y=abs(R.y)+.004;vec3 o=vQ-uO;float bq=dot(o,R),t=-bq+sqrt(max(0.,bq*bq-dot(o,o)+1.96e6));vec3 Q=o+R*t;float F=.02+.98*pow(1.-clamp(dot(-V,wN),0.,1.),5.);F*=1.-wI*.8;vec3 rf=textureLod(uC,Q,.6).rgb;outgoingLight=mix(outgoingLight,rf,F*uOn);diffuseColor.a=max(diffuseColor.a,F*uOn*smoothstep(-.1,.3,vD.x));}\n#include <output_fragment>`);
  }; m.customProgramCacheKey = () => 'himwater'; return m;
}
function himLakeBuild(W, add, inst) {
  const f = W.f, L = f.lk, { X0, Z0, C } = SF, y0 = f.base, rd = rng(606), wy = L.y, col = new THREE.Color;
  /* 粗網格沉下去，換上五公尺細網格 */
  const sn = (v, o) => o + Math.round((v - o) / 40) * 40, x0 = sn(L.cx - HLK.X, X0), x1 = sn(L.cx + HLK.X, X0), z0 = sn(L.cz - HLK.Z, Z0), z1 = sn(L.cz + HLK.Z, Z0), mg = 41;
  W.g.children.forEach(m => { if (m.material !== himGround) return; const P = m.geometry.attributes.position; let t = 0; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); if (x > x0 + mg && x < x1 - mg && z > z0 + mg && z < z1 - mg) { P.setY(i, P.getY(i) - 60); t = 1; } } if (t) P.needsUpdate = true; });
  const st = LITE ? 10 : 5, nx = (x1 - x0) / st + 1, nz = (z1 - z0) / st + 1, p = new Float32Array(nx * nz * 3), G = new Float32Array(nx * nz * 4), Hh = new Float32Array(nx * nz * 2), M = new Float32Array(nx * nz * 2), ix = [], D = new Float32Array(nx * nz);
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const x = x0 + i * st, z = z0 + j * st, [h, w, s, ice, m] = L.at(x, z), e = Math.min(i, j, nx - 1 - i, nz - 1 - j) * st, y = w > 0 ? lerp(y0(x, z), h, w) : y0(x, z); p.set([x, y + .25 * smooth(0, 30, e), z], k * 3); Hh[k * 2] = Math.max(ice, f.use(x, z) === 5 ? 1 : 0); M[k * 2] = m * (w > .02 ? 1 : 0); M[k * 2 + 1] = s; D[k] = wy - y; if (i && j) { const q = k - nx - 1; ix.push(q, k - 1, q + 1, q + 1, k - 1, k); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(p, 3)); q.setAttribute('aG', new THREE.BufferAttribute(G, 4)); q.setAttribute('aH', new THREE.BufferAttribute(Hh, 2)); q.setAttribute('aM', new THREE.BufferAttribute(M, 2)); q.setIndex(ix); q.computeVertexNormals(); add(q, himLakeGround, false);
  /* 水面 */
  const wp = [], wd = [], wi = [], id = new Map(), vt = (i, j) => { const k = j * nx + i; if (!id.has(k)) { const x = x0 + i * st, z = z0 + j * st, [u, v] = L.uv(x, z); id.set(k, wp.length / 3); wp.push(x, wy, z); wd.push(D[k], Math.abs(v) < 190 ? Math.max(0, u - L.fr(v)) : 400, 0); } return id.get(k); };
  for (let j = 1; j < nz; j++) for (let i = 1; i < nx; i++) { const k = j * nx + i, c = x0 + i * st, e = z0 + j * st; if (Math.max(D[k], D[k - 1], D[k - nx], D[k - nx - 1]) < -.5 || L.at(c, e)[2] > 30) continue; const a = vt(i - 1, j - 1), b = vt(i, j - 1), d = vt(i - 1, j), o = vt(i, j); wi.push(a, d, b, b, d, o); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('aD', new THREE.Float32BufferAttribute(wd, 3)); wg.setAttribute('normal', new THREE.Float32BufferAttribute(wp.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); wg.setIndex(wi);
  const U = { N: { value: NOISE_TEX }, uC: { value: null }, uO: { value: new V3(L.cx, wy, L.cz) }, uT: { value: 0 }, uOn: { value: 0 } }, wm = W.pond = himWater(U), wat = add(wg, wm, false); wat.renderOrder = 1; W.tick.push((dt, t) => U.uT.value = t);
  /* 冰川末端：直落湖面的藍色冰崖 */
  { const n = LITE ? 90 : 210, m = LITE ? 8 : 15, P = [], K = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const v = lerp(-172, 172, i / n), t = j / m, F = L.fr(v), H = Math.max(0, lerp(L.top(F - 9, v), 0, smooth(128, 172, Math.abs(v)))), cr = Math.abs(noise(v / 11 + 4, t * .7 + 2)), c2 = Math.abs(noise(v / 4.3, t * 2.1 + 9)), bk = Math.floor(v / 9 + noise(v / 30, 3) * 2), jg = (Math.sin(bk * 91.7) * .5 + .5) * 5, y = -1.5 + (H + 1.6 - jg * .5 * t) * Math.min(1, t * 1.07), u = F + 7 + jg * (.4 + .6 * t) - cr * 8 - c2 * 3 - Math.pow(t, 6) * 30 + 2.4 * noise(v / 7, t * 5), [x, z] = L.xz(u, v); P.push(x, wy + y, z);
      const crv = smooth(.12, .0, cr), dirt = smooth(.42, .5, Math.abs(Math.sin(t * 7 + noise(v / 40, 1) * 3)) * .5 + noise(v / 26, t * 3) * .2); col.setRGB(.27, .40, .48).lerp(new THREE.Color(.035, .17, .28), clamp(crv * .8 + (1 - t) * .28, 0, 1)).lerp(new THREE.Color(.47, .52, .58), smooth(.82, 1, t) * .9).lerp(new THREE.Color(.10, .10, .095), dirt * .45 * (1 - smooth(.8, .95, t))); if (y < 1.6) col.multiplyScalar(.62); K.push(col.r, col.g, col.b); if (i && j) { const k = j * (n + 1) + i; I.push(k - n - 2, k - n - 1, k - 1, k - 1, k - n - 1, k); } }
    let e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); e.setIndex(I); e = e.toNonIndexed(); e.computeVertexNormals(); W.lakeIce = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: 2, envMapIntensity: .5 }); add(e, W.lakeIce, !LITE); }
  /* 浮冰 */
  { const bg = [3, 7, 12, 18].map(sd => { let g = new THREE.IcosahedronGeometry(1, 2); if (g.index) g = g.toNonIndexed(); const P = g.attributes.position, K = [], r = rng(sd), v = new V3, cuts = [...Array(9)].map(() => [new V3(r() - .5, r() * .8 - .15, r() - .5).normalize(), .45 + r() * .35]); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); for (const [n, d] of cuts) { const e = v.dot(n) - d; if (e > 0) v.addScaledVector(n, -e); } v.y = v.y * .62 + .12 * noise(v.x * 2 + sd, v.z * 2); P.setXYZ(i, v.x * 1.2, v.y, v.z); const t = v.y; col.setRGB(.05, .22, .30).lerp(new THREE.Color(.25, .37, .44), smooth(-.02, .16, t)).lerp(new THREE.Color(.46, .51, .56), smooth(.16, .42, t)); K.push(col.r, col.g, col.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g; }), l = bg.map(() => []), used = [];
    for (let k = 0, n = 0; k < 6000 && n < (LITE ? 60 : 150); k++) { const v = (rd() - .5) * 320, u = L.fr(v) + 12 + Math.pow(rd(), 2.6) * 430, [x, z] = L.xz(u, v), a = L.at(x, z); if (a[2] > -9 || a[3] > 0) continue; const big = rd() < .12, s = big ? 7 + rd() * 8 : .8 + Math.pow(rd(), 2) * 4.4; if (used.some(o => Math.hypot(o[0] - x, o[1] - z) < (o[2] + s) * 1.15)) continue; used.push([x, z, s]); n++; l[rd() * 4 | 0].push([x, wy + s * .02, z, [s * (.8 + rd() * .6), s * (.7 + rd() * .7), s], rd() * 6.28]); }
    l.forEach((a, i) => a.length && inst(bg[i], W.lakeIce, a, null, 0, 3000, !LITE, 600)); }
  /* 岸邊與冰磧壟上的漂礫 */
  { const l = GEO_BOULDER.map(() => []), s2 = GEO_STONE.map(() => []); for (let k = 0, n = 0; k < 20000 && n < (LITE ? 260 : 900); k++) { const x = L.cx + (rd() - .5) * 1000, z = L.cz + (rd() - .5) * 760, a = L.at(x, z); if (a[2] < -5 || a[2] > 118 || a[3] > 0 || rd() > .25 + a[4]) continue; if (W.tgs.some(t => Math.hypot(t.q.x - x, t.q.z - z) < 16) || Math.hypot(HM.ST[6][0] - x, HM.ST[6][1] - z) < 32) continue; n++; const b = rd() < .16, s = b ? 1.6 + Math.pow(rd(), 3) * 5 : .35 + rd() * 1.1, q = [x, lerp(y0(x, z), a[0], a[1]) + s * .12, z, s, rd() * 6.28]; if (b) l[rd() * 3 | 0].push(q); else s2[rd() * 2 | 0].push(q); } l.forEach((a, i) => a.length && inst(GEO_BOULDER[i], himInst, a, null, 0, 2600, !LITE, 400)); s2.forEach((a, i) => a.length && inst(GEO_STONE[i], himInst, a, null, 0, 900, false, 300)); }
  /* 倒影：在湖心拍下四周群山 */
  let rt = null; W.lakeSky = env => { W.lakeIce.envMap = env; W.lakeIce.needsUpdate = true; const n = new THREE.WebGLCubeRenderTarget(LITE ? 256 : 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(1, 12000, n), hid = [...f.stops.map(s => s.ring), ...(f.gates || []).map(q => q.r), wat].filter(Boolean), ov = hid.map(o => o.visible), tm = renderer.toneMapping, pv = P && P.visible; hid.forEach(o => o.visible = false); if (P) P.visible = false; c.position.copy(U.uO.value).setY(wy + 5); sky.position.copy(c.position); renderer.toneMapping = THREE.NoToneMapping; c.update(renderer, scene); renderer.toneMapping = tm; hid.forEach((o, i) => o.visible = ov[i]); if (P) P.visible = pv; if (rt) rt.dispose(); rt = n; U.uC.value = n.texture; U.uOn.value = 1; };
}
