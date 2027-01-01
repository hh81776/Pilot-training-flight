/* F/A-18E 艦載戰機：翼前緣延伸板、外傾雙垂尾、黑底骷髏徽、攔截鉤與彈射桿；外翼可摺疊（甲板停放用） */
const CV = { on: 0 }; /* 航母流程，內容在 carrier.js */
PLANES.push({ id: 'f18', ...({ ja: { brand: '双発艦上ジェット', name: 'F/A-18 戦闘機', sub: 'カタパルト発艦・着艦ワイヤー', desc: '空母の主力戦闘機。低速でも安定し、脚が頑丈です。カタパルトで発艦し、着艦フックで甲板に戻れます。' }, en: { brand: 'Twin-engine carrier jet', name: 'F/A-18', sub: 'Catapult launch, arrested landing', desc: 'The carrier\'s front-line fighter. Steady at low speed with tough landing gear, it launches by catapult and comes home on a tailhook.' } }[document.documentElement.lang] || { brand: '雙發艦載噴射', name: 'F/A-18 戰機', sub: '航母彈射．攔阻著艦', desc: '航母上的主力戰機。低速操控穩、起落架粗壯，能彈射起飛，也能放下攔截鉤落在甲板上。' }), st: [5, 4, 4], scale: 1.74, view: 1.9, hw: 6.4, armed: 1, rg: 1, nav: 1, gun: [0, .1, -9.6], ammo: 1100, bombs: 10, bank: 1.25, vmax: 146, vs: 36, vr: 44, acc: 8, roll: 1.8 });
PLANES.forEach(p => { if (['a6', 'f4', 'f14'].includes(p.id)) p.nav = 1; });
/* 服役多年的艦載機蒙皮：金屬底、褪色低視度灰、補漆塊、面板油漬、液壓油流痕、前緣掉漆露鋁、機砲與尾段燻黑、尾噴口鈦合金燒色 */
function hornetSkin(K, o) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, envMapIntensity: o.env || 1.15 }), C = c => ({ value: new THREE.Color(c) }); m.userData.skin = 1; K.root.userData.mats.push(m); m.customProgramCacheKey = () => 'hs' + (o.cg || '') + (o.black || '') + (o.ag ? 'a' : '') + (o.ao ? 'o' : '');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { N: { value: NOISE_TEX }, c1: C(o.c1), c2: C(o.c2), cb: C(o.belly), bl: { value: o.black ? 1 : 0 } });
    s.vertexShader = 'attribute vec3 aP,aN;varying vec3 vP,vA;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=aP;vA=aN;');
    s.fragmentShader = `varying vec3 vP,vA;uniform sampler2D N;uniform vec3 c1,c2,cb;uniform float bl;float hR,hM,hL;vec2 hB;
    float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    float ed(float q,float w,float f){return (1.-smoothstep(w,w+f*1.3,q));}\n` + s.fragmentShader.replace('#include <color_fragment>', `
    {vec3 a=normalize(vA);float up=abs(a.y),top=step(.5,a.y),bot=smoothstep(-.35,-.6,a.y),S=vP.z+${(o.cg || 10.6).toFixed(1)},X=abs(vP.x);vec2 q=up>.5?vec2(vP.x,S):vec2(vP.y*1.15+7.,S);vec2 fw=fwidth(q);float fa=1.-smoothstep(.06,.3,max(fw.x,fw.y));
    /* 錯開排列的面板 */
    float rw=(up>.5?.94:.7)*${(o.pk || 1).toFixed(2)},r=floor(q.x/rw),L=(1.5+.9*h1(vec2(r,3.)))*${(o.pk || 1).toFixed(2)},z=q.y+floor(h1(vec2(r,9.))*3.)*.5,cz=floor(z/L),fx=fract(q.x/rw),fz=fract(z/L);float h=h1(vec2(r,cz)),h2=h1(vec2(cz+4.,r));
    float dx=min(fx,1.-fx)*rw,dz=min(fz,1.-fz)*L,d=min(dx,dz);
    float n1=texture2D(N,q*vec2(.55,.1)).r,n2=texture2D(N,q*.055+.3).g,n3=texture2D(N,q*.42+.1).b,n4=texture2D(N,q*1.7).r,n5=texture2D(N,q*vec2(2.3,.16)+.5).g,n6=texture2D(N,vec2(q.x*1.9+h*3.,cz*.37+.21)).r;
    vec3 c=mix(c1,c2,smoothstep(.38,.62,n2));c=mix(c,cb,bot*.85);
    c*=.93+.13*h;c=mix(c,c*1.15,step(.86,h2)*(1.-.7*bl));c=mix(c,c*.82,step(h2,.1)); /* 換過、補漆過的面板 */
    /* 防鏽補漆：沿接縫的不規則色塊 */
    float tu=smoothstep(.6,.66,n3*.45+n4*.55+.1*exp(-d*12.))*(1.-.75*bl);c=mix(c,mix(c*1.2,c*.76,step(.5,h)),tu*.6);
    float ch=(1.-.6*bl)*smoothstep(.3,.7,n2);c=mix(c,vec3(dot(c,vec3(.33)))*1.16+.01,ch*.4); /* 日曬鹽霧褪色 */
    float gr=.34+.36*(1.-n3)+.1*n5,ro=.22+.25*n3+.1*ch+.12*tu,me=.7-.26*tu-.1*ch-.1*bl;
    /* 接縫、縫邊積垢、鉚釘 */
    float ln=max(ed(dx,.0035,fw.x),ed(dz,.0035,fw.y))*fa,hal=exp(-d*11.)*smoothstep(.3,.6,n1*.5+n3*.5);c*=1.-.5*ln;c*=1.-.3*hal;ro+=.14*hal;
    float rv=0.;if(max(fw.x,fw.y)<.035){vec2 g=dx<dz?vec2(dx-.045,fract(q.y/.1)*.1-.05):vec2(fract(q.x/.1)*.1-.05,dz-.045);rv=1.-smoothstep(.009,.009+max(fw.x,fw.y),length(g));c*=1.-.34*rv;}
    /* 由接縫往後拖的油痕 */
    float st=smoothstep(.44,.66,n6)*exp(-fz*L*1.15)*(.5+.9*n1);st=max(st,smoothstep(.47,.68,n5*.6+n1*.4)*.75);st*=.55+.75*bot+.3*smoothstep(7.,13.,S);st=clamp(st,0.,1.);c=mix(c,c*vec3(.44,.4,.35),st*.72);ro=mix(ro,.27,st*.55*step(.5,h)); /* 新漏的油較亮 */
    /* 機砲燻黑、翼根腳印、尾段煙塵 */
    float gun=${o.gunS || 'top*exp(-pow(vP.x/.17,2.))*smoothstep(1.2,1.7,S)*(1.-smoothstep(2.,4.1,S))'};c*=1.-.72*gun*(.6+.6*n1);
    float wk=top*smoothstep(.45,.6,X)*(1.-smoothstep(1.7,2.5,X))*smoothstep(5.,6.5,S)*(1.-smoothstep(10.5,13.,S))*smoothstep(.36,.6,n3*.5+n4*.5);c*=1.-.44*wk;ro+=.22*wk;me-=.2*wk;
    float so=smoothstep(12.8,17.2,S)*(1.-smoothstep(${o.sx || '1.5,2.9'},X))*(.45+.9*n1);c*=1.-clamp(.34*so,0.,.45);ro+=.1*so;
    /* 前緣與接縫掉漆，露出鋁 */
    float le=smoothstep(.55,.92,-a.z),sp=n4*.55+n3*.45,cp=smoothstep(.585,.63,n4*.7+n3*.3+le*.16+exp(-d*60.)*.07-.05*bl-.5*step(S,1.6)*le);cp*=max(le,.7*exp(-d*55.)*smoothstep(.5,.62,n3)*(1.-.7*bl));c=mix(c,vec3(.5,.51,.52),cp);ro=mix(ro,.24+.2*n4,cp);me=mix(me,1.,cp);
    /* 尾段鈦合金隔熱板 */
    float ti=${o.ti || 'smoothstep(15.35,15.5,S)*(1.-smoothstep(1.2,1.3,X))*step(-.95,vP.y)*(1.-step(.5,vP.y))'}*(1.-bl);vec3 tc=mix(vec3(.3,.24,.19),vec3(.2,.22,.3),smoothstep(.35,.65,n1+.25*sin(S*5.)));c=mix(c,tc*(.7+.6*n3)*(1.-.5*ln),ti);ro=mix(ro,.3+.25*n3,ti);me=mix(me,1.,ti);
    /* 雷達罩是複合材料，不反光 */
    float rd=(1.-step(1.55,S))*(1.-bl);c=mix(c,c1*(.86+.2*n3)*(1.-.5*smoothstep(.55,.7,n5)),rd);me=mix(me,.05,rd);ro=mix(ro,.55,rd);
    ${o.ao ? `c*=1.-clamp(${o.ao},0.,.7);` : ''}${o.ag ? `float ag=${o.ag};c=mix(c,vec3(.016,.018,.02)*(.8+.5*n3),ag);me=mix(me,0.,ag);ro=mix(ro,.72,ag);` : ''}
    hR=clamp(ro*mix(1.,.95,bl),.2,.95);hM=clamp(me,0.,1.);hL=ln;hB=(vec2(texture2D(N,q*.23+.02).r-texture2D(N,q*.23-.02).r,texture2D(N,q*vec2(.5,.33)+.02).g-texture2D(N,q*vec2(.5,.33)-.02).g)*.22+(vec2(h,h2)-.5)*.03)*(1.-rd);diffuseColor.rgb=c*mix(1.,1.14,hM);}`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=hR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=hM;')
    /* 反射方向朝下時映出較暗的海面或地面，天際線附近最亮，金屬感靠這道明暗交界 */
    .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#ifdef USE_ENVMAP\n{float y=inverseTransformDirection(reflect(-geometry.viewDir,normal),viewMatrix).y,k=hR*.45;radiance*=mix(vec3(1.),vec3(.33,.35,.39),smoothstep(.06+k,-.1-k,y))*(1.+.45*exp(-pow((y-.16)/(.12+k*.6),2.)));}\n#endif')
    /* 薄鋁皮的微微起伏，讓反光斷開 */
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 t=normalize(cross(normal,vec3(.31,.87,.37)));normal=normalize(normal+t*hB.x+cross(normal,t)*hB.y);}');
  }; return m;
}
function hornetTrim(K) {
  /* 尾尖色塊與起落架也帶點油垢 */
  K.pm.roughness = .38; K.pm.metalness = .35; K.pm.envMapIntensity = .9; K.white.color.set(0xb9bdbb); K.white.roughness = .42;
  [K.pm, K.white].forEach(m => { m.onBeforeCompile = s => { s.uniforms.N = { value: NOISE_TEX }; s.vertexShader = 'varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;'); s.fragmentShader = 'varying vec3 vQ;uniform sampler2D N;\n' + s.fragmentShader.replace('#include <color_fragment>', '{vec2 q=vec2(vQ.y+vQ.x,vQ.z);float a=texture2D(N,q*vec2(1.9,.22)).r,b=texture2D(N,q*1.3+.4).g;diffuseColor.rgb*=1.-.5*smoothstep(.42,.68,a*.6+b*.4);}'); }; });
}
/* 標誌也跟著磨損 */
function wornTex(t, k = 1) { const c = t.image, g = c.getContext('2d'), r = rng(c.width + k * 77), n = c.width * c.height / 420 * k; g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.globalAlpha = .25 + r() * .6; const x = r() * c.width, y = r() * c.height; if (r() < .3) g.fillRect(x, y, 6 + r() * 34, .8 + r() * 1.6); else { g.beginPath(); g.ellipse(x, y, .8 + r() * 3.4, .8 + r() * 2.4, r() * 3, 0, 7); g.fill(); } } g.globalAlpha = .12; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; t.needsUpdate = true; return t; }
function buildF18(D, paint, fold) {
  const K = jetKit(D, paint, 10.6), { M, Z, mat, mk, rod, ball, body, flat, fin, wing, surf, lathe, dec, burnt, dark, white } = K;
  const sk = hornetSkin(K, { c1: 0x828c94, c2: 0x99a3aa, belly: 0xb0b8bb }), bk = hornetSkin(K, { c1: 0x23272b, c2: 0x33383d, belly: 0x30353a, black: 1, env: .9 });
  hornetTrim(K);
  const us = canvasTex(384, 200, g => { g.fillStyle = g.strokeStyle = '#2a3237'; g.lineWidth = 8; g.strokeRect(26, 72, 332, 56); g.fillRect(26, 92, 332, 16); g.beginPath(); g.arc(192, 100, 70, 0, 7); g.fill(); g.fillStyle = '#a7aeb2'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 25 : 64; g.lineTo(192 + Math.cos(a) * q, 100 + Math.sin(a) * q); } g.fill(); });
  /* 機身：細長鼻錐、背脊、扁寬後段 */
  body([[0, 0, .015, -.2, -.17, 2], [.5, 0, .17, -.37, -.01, 2], [1.5, 0, .37, -.55, .2, 2], [2.8, 0, .51, -.67, .4, 2.1], [4.4, 0, .6, -.74, .54, 2.3], [6.2, 0, .67, -.79, .64, 2.5], [8, 0, .8, -.82, .76, 2.5], [10, 0, .9, -.84, .76, 2.7], [12, 0, .95, -.84, .68, 3], [14, 0, .9, -.78, .58, 3.2], [16, 0, .66, -.6, .44, 3], [17.5, 0, .3, -.34, .2, 2.6]], sk);
  ball(0, .6, Z(7.9), .5, .42, 2.7, sk); rod(new V3(0, -.18, Z(-.55)), new V3(0, -.18, Z(.08)), .014, K.metal); { const g = mk(new THREE.BoxGeometry(.13, .035, .5), dark); g.position.set(0, .145, Z(1.5)); g.rotation.x = -.16; } /* 機首機砲口 */
  K.canopy(.42, 4.75, .5, .74, 2.05, [[3.5, .045], [5.35, .04]], sk, [[0, 4.3]]);
  /* 翼前緣延伸板 */
  [1, -1].forEach(s => { const g = flat([[s * .45, 4.35], [s * .66, 5.2], [s * .9, 6.2], [s * 1.28, 7.2], [s * 1.66, 8.1], [s * 1.8, 8.9], [s * 1.8, 10.7], [s * .45, 10.7]], .07, sk); g.geometry.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)); g.position.set(0, .3, -10.6);
    /* 斜切進氣道 */
    const o = body([[8.05, s * 1.13, .4, -1.04, .14, 7], [9, s * 1.12, .46, -1.1, .22, 6], [10.6, s * 1.06, .54, -1.1, .32, 4], [12.6, s * .9, .6, -1.02, .44, 2.9], [14.8, s * .72, .59, -.86, .46, 2.3], [16.4, s * .58, .53, -.7, .4, 2.05]], sk, false, true), A = o.geometry.attributes.position; for (let i = 0; i < 37; i++) A.setZ(i, A.getZ(i) + (A.getY(i) - .14) * -.42 - (A.getX(i) * s - 1.13) * -.35); const f = mk(new THREE.PlaneGeometry(.74, 1.1), dark); f.rotation.y = Math.PI; f.position.set(s * 1.13, -.45, Z(8.85));
    lathe([[.53, -.2], [.55, .25], [.49, .8], [.4, 1.35], [.36, 1.35], [.42, .5]], burnt, s * .58, -.15, Z(16.55)); for (let i = 0; i < 4; i++) { const b = mk(new THREE.BoxGeometry(.5, .02, .1), dark); b.position.set(s * .62, .62 - i * .01, Z(14.3 + i * .22)); } });
  const fl2 = [-1, 1].map(s => K.flame(s * .58, -.15, 17.7, .35));
  /* 主翼：內段、摺疊外段、翼尖飛彈滑軌 */
  const W = [[.85, 9.2, 5.25, .27, .05], [1.8, 9.65, 4.7, .26, .05], [4.25, 11.05, 3.2, .19, .046]], O = [[4.27, 10.72, 3.53, .19, .043], [6.18, 11.95, 2.2, .13, .036]], al = [], fp = [], og = [];
  [1, -1].forEach(s => { wing(W, sk, s); fp.push(surf(W, 1.5, 4.15, s, sk, .76)); const G = new THREE.Group(); G.position.set(s * 4.26, .19, Z(12.5)); M.add(G); og.push(G); const w = wing(O, sk, s, G, s * 4.26, Z(12.5)); w.position.y = -.19; const a = surf(O, 4.4, 6, s, sk, .76, G, s * 4.26, Z(12.5)); a.position.y -= .19; al.push(a);
    const rl = mk(new THREE.BoxGeometry(.11, .13, 2.9), sk, G); rl.position.set(s * (6.25 - 4.26), -.06, Z(12.7) - Z(12.5)); const m = missileMesh(); m.scale.set(.8, .8, 1.15); m.position.set(s * (6.42 - 4.26), -.06, Z(12.3) - Z(12.5)); G.add(m); const l = ball(s * (6.25 - 4.26), .03, Z(11.45) - Z(12.5), .05, .05, .12, mat(s < 0 ? 0xff3322 : 0x22dd66, .4, 0, { emissive: s < 0 ? 0xff2211 : 0x11cc55, emissiveIntensity: 1.6 }), G); l.castShadow = false;
    const d = dec(wornTex(us, .12), 1.35, .7, G); d.rotation.x = -Math.PI / 2; d.position.set(s * .75, .1, .25); if (fold) G.rotation.z = s * 1.85; });
  /* 外傾雙垂尾：黑底骷髏徽、彩色尾尖 */
  const skull = canvasTex(256, 256, g => { g.strokeStyle = g.fillStyle = '#ece9df'; g.lineCap = 'round'; g.lineWidth = 17; [[60, 150, 196, 226], [196, 150, 60, 226]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); [[a, b], [c, d]].forEach(([x, y]) => { g.beginPath(); g.arc(x - 6, y - 9, 12, 0, 7); g.arc(x + 6, y + 9, 12, 0, 7); g.fill(); }); }); g.beginPath(); g.ellipse(128, 82, 54, 58, 0, 0, 7); g.fill(); g.beginPath(); g.roundRect(98, 116, 60, 40, 12); g.fill(); g.fillStyle = '#1b1e21'; [106, 150].forEach(x => { g.beginPath(); g.ellipse(x, 88, 15, 18, 0, 0, 7); g.fill(); }); g.beginPath(); g.moveTo(128, 106); g.lineTo(120, 122); g.lineTo(136, 122); g.fill(); for (let i = 0; i < 4; i++) g.fillRect(105 + i * 13, 134, 3.5, 20); });
  const rud = [], CT = .34; [-1, 1].forEach(s => { const x = s * .98; fin([[12, .42], [12.7, .7], [14.5, 2.95], [15.75, 3.02], [15.95, .4]], .09, bk, x, s * CT); fin([[14.3, 2.72], [14.5, 2.99], [15.78, 3.06], [15.8, 2.76]], .115, K.pm, x, s * CT); const R = new THREE.Group(); R.position.set(x, 0, Z(15.9)); R.rotation.z = -s * CT; M.add(R); const r = flat([[0, .55], [.42, .6], [.3, 2.35], [-.1, 2.4]], .06, bk, R); r.geometry.applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.PI / 2)); rud.push(R);
    [-1, 1].forEach(q => { const d = dec(wornTex(skull, .1), 1.1, 1.1), T = new THREE.Group(); T.position.set(x, 0, Z(14.75)); T.rotation.z = -s * CT; M.add(T); T.add(d); d.position.set(q * .075, 1.5, 0); d.rotation.y = q * Math.PI / 2; const n = dec(wornTex(K.text('海鷹', 256, '#cfd3d3'), .5), .8, .4, T); n.position.set(q * .075, .72, .1); n.rotation.y = q * Math.PI / 2; }); });
  const stab = [-1, 1].map(s => { const G = new THREE.Group(); G.position.set(s * .95, -.08, Z(16.4)); M.add(G); const m = flat([[0, -1.75], [s * 2.55, .55], [s * 2.7, 1.45], [s * .35, 1.55], [0, 1]], .07, sk, G); m.geometry.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)); return G; });
  [-1, 1].forEach(s => { const d = dec(us, 1, .52); d.rotation.y = s * Math.PI / 2; d.position.set(s * .635, -.12, Z(5.5)); const n = dec(wornTex(K.text('301', 256, '#2b3237'), .7), .85, .42); n.rotation.y = s * Math.PI / 2; n.position.set(s * .5, -.06, Z(2.75)); const v = dec(wornTex(K.text('NAVY', 384, '#3a4247'), .8), 1.5, .5); v.rotation.y = s * Math.PI / 2; v.position.set(s * 1.33, -.3, Z(13)); });
  /* 掛載 */
  K.tank(0, -1.36, 9.9, .36, 4.9, sk); const py = (x, y, s, l = 1.9, h = .42) => { const p = mk(new THREE.BoxGeometry(.1, h, l), sk); p.position.set(x, y + h / 2, Z(s)); };
  const bg = K.bomb(.2, 2.3), bombs = []; [2.45, -2.45, 3.55, -3.55].forEach((x, k) => { const s0 = k < 2 ? 11.8 : 12.3; py(x, -.3, s0); [[-.24, -.05], [.24, -.05], [0, -.32]].slice(0, k < 2 ? 3 : 2).forEach(([a, b]) => { const m = mk(bg, MAT_V); m.position.set(x + a, -.45 + b, Z(s0)); bombs.push(m); }); });
  const racks = [[1.24, -1.13, 11.6], [-1.24, -1.13, 11.6], [1.24, -1.13, 14.2], [-1.24, -1.13, 14.2], [4.05, -.3, 12.3], [-4.05, -.3, 12.3]].map(([x, y, s], i) => { if (i > 3) py(x, y + .08, s, 1.2, .34); const m = missileMesh(); m.scale.set(1, 1, 1.25); m.position.set(x, y, Z(s)); M.add(m); return m; });
  /* 攔截鉤、機首彈射桿 */
  const hk = new THREE.Group(); hk.position.set(0, -.58, Z(15.1)); M.add(hk); for (let i = 0; i < 6; i++) rod(new V3(0, 0, i * .52), new V3(0, 0, i * .52 + .52), .055, i % 2 ? dark : white, hk); ball(0, -.03, 3.2, .12, .09, .16, K.metal, hk);
  const lb = new THREE.Group(); lb.position.set(0, -1.75, Z(3.95)); M.add(lb); rod(new V3(0, 0, 0), new V3(0, -.42, -.85), .05, white, lb); rod(new V3(-.14, -.42, -.85), new V3(.14, -.42, -.85), .05, K.metal, lb);
  const lg = K.gearSet(-2.35, [-.7, 4.1], [1.58, -.9, 12.05], .4), ck = K.cockpit(1.02, 4.15); let hd = 0;
  return K.done({ GY: -2.35, ck, racks, bombs, lg, fl: fl2, ab: 1, bea: [0, .98, Z(9)] }, (dt, rpm, ix, iy, flap, t, br) => { const low = mode === 'fly' ? 1 - smooth(50, 85, S.V) : 0; al.forEach((q, i) => q.rotation.x = (i ? -ix : ix) * .35 + flap * .08); fp.forEach(q => q.rotation.x = lerp(q.rotation.x, Math.max(flap * .32, low * S.gpos * .3), Math.min(1, dt * 2))); stab.forEach((q, i) => q.rotation.x = -iy * .28 + (i ? 1 : -1) * ix * .1); rud.forEach((r, i) => r.rotation.y = ix * .16 + (S.rd || 0) * .3 + (i ? -1 : 1) * br * .45); hd = lerp(hd, CV.hook(), Math.min(1, dt * 2.5)); hk.rotation.x = hd * .5; lb.visible = S.gpos > .5; lb.rotation.x = CV.bar() ? 0 : -1.25; });
}
