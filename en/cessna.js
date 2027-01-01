/* 西斯納：高翼單引擎觀光機。機身工具沿用 plane.js，外加後掠垂尾、背鰭、天線與落地燈 */
PLANES.push({ id: 'cessna', ces: 1, brand: 'High wing, single engine', name: 'Cessna', sub: 'Made for sightseeing', desc: 'The high wing leaves a clear view from both sides. Slow and stable, with fixed gear you never need to touch.', st: [2, 4, 3], scale: 1.12, view: 1.12, ext: 0, tail: 0, blades: 2, fair: 1, reg: 'N172SF', vmax: 68, vs: 23, vr: 28, acc: 3.7, roll: 1.2 });
/* 反射：天空以下換成較暗的地面，天際線帶一點遠山起伏；烤漆與金屬的真實感主要靠這道明暗交界 */
const CES_REF = (v, r) => `{vec3 q=inverseTransformDirection(reflect(-geometry.viewDir,${v}),viewMatrix);float az=atan(q.x,q.z),e=.045+.03*sin(az*5.)+.018*sin(az*13.+1.)+.01*sin(az*31.),k=${r}*.5;${v === 'normal' ? 'radiance' : 'clearcoatRadiance'}*=mix(vec3(1.),vec3(.2,.225,.19)*(1.+.9*smoothstep(-.9,0.,q.y)),smoothstep(e+.012+k,e-.012-k,q.y));}`;
function cesSkin(o) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .5, metalness: 0, clearcoat: 1, clearcoatRoughness: .07, envMapIntensity: 1 }), u = { N: { value: NOISE_TEX }, mk: { value: o.mask || null }, pc: { value: o.paint }, CG: { value: o.CG }, LN: { value: o.LEN } };
  m.customProgramCacheKey = () => 'ces'; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec3 aP,aN;attribute float aF;attribute vec2 aU;varying vec3 vP,vA,vV;varying float vF;varying vec2 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vP=aP;vA=aN;vF=aF;vM=aU;{vec3 d=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;vV=vec3(dot(modelMatrix[0].xyz,d),dot(modelMatrix[1].xyz,d),dot(modelMatrix[2].xyz,d));}`);
    s.fragmentShader = `varying vec3 vP,vA,vV;varying float vF;varying vec2 vM;uniform sampler2D N,mk;uniform vec3 pc;uniform float CG,LN;float cR,cC,cH,cG;
    float ln(float d,float w,float f){return (1.-smoothstep(w,w+f*1.4,abs(d)))*min(1.,(w*2.+.0015)/max(f,.0001));}
    float bd(float d,float w,float f){return 1.-smoothstep(w-f,w+f,abs(d));}
    /* 鉚釘：沿接縫一顆一顆 */
    float rv(float d,float t,float f){vec2 g=vec2(d,(fract(t/.062)-.5)*.062);return (1.-smoothstep(.0065,.0065+f*1.2,length(g)))*(1.-smoothstep(.008,.022,f));}
    /* 透過窗戶看進去：座椅、儀表板、對面的窗 */
    vec3 cab(vec3 p,vec3 d,float S){float t=(sign(d.x)*.56-p.x)/(abs(d.x)<.001?.001:d.x);vec3 h=p+d*t;float H=h.z+CG;if(h.y>1.02||h.y<-.2||H<1.75||H>4.7){float b=d.y<0.?(-.05-p.y)/d.y:(1.-p.y)/max(d.y,.001);h=p+d*max(b,0.);H=h.z+CG;return d.y<0.?vec3(.022,.021,.02):vec3(.12,.118,.11);}
      float w=step(.45,h.y)*step(h.y,.89)*(step(1.95,H)*step(H,2.36)+step(2.48,H)*step(H,3.26)+step(3.4,H)*step(H,4.02));vec3 c=mix(vec3(.075,.072,.066),mix(vec3(.2,.25,.19),vec3(.62,.72,.8),smoothstep(-.06,.05,d.y)),w);
      for(int i=0;i<3;i++){float x=i==0?-.26:i==1?.26:0.;float ts=(x-p.x)/(abs(d.x)<.001?.001:d.x);if(ts>0.&&ts<t){vec3 q=p+d*ts;float Q=q.z+CG;float a=i<2?Q-3.02-(q.y-.3)*.22:Q-4.02-(q.y-.3)*.2;float st=step(abs(a),.075)*step(q.y,.66)+step(abs(a-.01),.05)*step(abs(q.y-.77),.085);c=mix(c,vec3(.1,.085,.07)*(.6+.5*q.y),clamp(st,0.,1.)*(1.-.35*w));}}
      return c;}\n` + s.fragmentShader.replace('#include <color_fragment>', `
    {vec3 a=normalize(vA);float S=vP.z+CG,y=vP.y,X=abs(vP.x),bot=smoothstep(-.3,-.75,a.y),top=smoothstep(.3,.75,a.y),side=1.-max(bot,top);
    float fS=fwidth(S),fx=fwidth(vP.x),fy=fwidth(y),n1=texture2D(N,vec2(vP.x+y*.9,S)*vec2(1.6,.22)).r,n2=texture2D(N,vec2(vP.x+y,S)*.31+.3).g,n3=texture2D(N,vec2(vP.x-y*1.3,S)*1.7).b;
    vec3 W=vec3(.715,.715,.69),B=pc,c=W;float se=0.,ri=0.,h=0.,gl=0.,ro=.05+.05*n2,ao=1.,dt=0.;cC=1.;
    /* 薄鋁皮微微起伏，反光才不會像塑膠 */
    h+=.00075*sin(S*9.+1.7*sin(y*6.+vP.x*3.))*sin((X+y)*10.+S*2.);
    if(vF<.5){ /* 機身 */
      float cS=mix(-.13,.275,smoothstep(3.3,8.,S)),hw=mix(.1,.026,smoothstep(2.6,8.,S))*smoothstep(-.3,1.3,S),d=y-cS-.05*exp(-S*1.1);
      c=mix(c,B,bd(d,hw,fy));c=mix(c,B*.28+.012,bd(d+hw+.032,.011,fy));c=mix(c,vec3(.36,.37,.38),bd(d+hw+.062,.007,fy));
      vec4 M=texture2D(mk,vM);c=mix(c,vec3(.03,.045,.08),smoothstep(.35,.65,M.g));
      float f=fS;float q[8];q[0]=.56;q[1]=1.6;q[2]=4.72;q[3]=5.3;q[4]=5.9;q[5]=6.5;q[6]=7.1;q[7]=7.6;for(int i=0;i<8;i++){float e=S-q[i];se=max(se,ln(e,.0022,f));if(i!=0)ri=max(ri,max(rv(e-.022,y+vP.x*bot+vP.x*top,f),i>1?rv(e+.022,y+vP.x*bot+vP.x*top,f):0.));}
      float af=step(4.72,S);se=max(se,af*ln(y-(.33-.0*S),.002,fy));ri=max(ri,af*side*rv(y-.305,S,max(fy,fS)));
      /* 引擎罩分合線、快拆扣、艙門 */
      float cw=step(.3,S)*step(S,1.6);se=max(se,cw*side*ln(y-.06,.003,fy));{vec2 k=vec2((fract((S-.1)/.32)-.5)*.32,y-.03);ri=max(ri,1.5*cw*side*(1.-smoothstep(.011,.011+f,length(k))));}
      float dr=step(-.42,y)*side;se=max(se,dr*max(ln(S-2.41-.0*y,.003,f),ln(S-3.33,.003,f)));se=max(se,side*step(2.41,S)*step(S,3.33)*ln(y+.42,.003,fy));{vec2 k=vec2(S-3.2,y-.3);float H=(1.-smoothstep(0.,f,max(abs(k.x)-.06,abs(k.y)-.014)))*side;c=mix(c,vec3(.42),H);h+=.004*H;}
      /* 引擎排煙與油污拖在機腹 */
      float so=bot*smoothstep(1.35,1.9,S)*(1.-smoothstep(3.,7.,S))*exp(-pow((vP.x-.2)/.17,2.))*(.35+.9*n1);dt+=.75*so;dt+=.28*bot*smoothstep(1.5,2.2,S)*smoothstep(.38,.65,n1);dt+=.16*smoothstep(-.15,-.55,y)*n2;
      ao*=1.-.42*smoothstep(.62,1.02,y)*smoothstep(2.1,2.5,S)*(1.-smoothstep(4.,4.3,S))*side;
      float fr=smoothstep(.3,.6,M.b)*(1.-smoothstep(.4,.6,M.r));c=mix(c,vec3(.02),fr);cC=mix(cC,.15,fr);gl=smoothstep(.4,.6,M.r);
      if(gl>.01){vec3 g=cab(vP,normalize(vV),S);float tp=step(1.55,S)*smoothstep(.02,.25,a.y)*.0;c=mix(c,g*(.82+tp),gl);ro=mix(ro,.02+.03*n3*n2,gl);se*=1.-gl;ri*=1.-gl;dt*=1.-.8*gl;}
      /* 機鼻前緣內凹陰影 */
      float ns=1.-smoothstep(.2,.225,S);c=mix(c,vec3(.02),ns*step(length(vec2(vP.x,y+.04)),.195));
    }else if(vF<1.5||(vF>2.5&&vF<3.5)){ /* 機翼與舵面 */
      float vt=step(.6,abs(a.x)),sp=vt>.5?y:vP.x,fs=vt>.5?fy:fx;float tail=step(6.,S);
      if(vF>2.5){c=mix(c,B,smoothstep(4.96-fx,4.96+fx,X));c=mix(c,B*.28+.012,bd(X-4.9,.018,fx));
        float gx=abs(fract((X-.1)/.82)-.5)*.82;gx=.41-gx;se=max(se,ln(gx,.0018,fx));ri=max(ri,rv(gx-.02,S,fx));
        float lx=S-2.32-max(0.,(X-2.6)*.069);se=max(se,ln(lx-.34,.0018,fS));ri=max(ri,max(rv(lx-.36,vP.x,fS),max(rv(lx-.62,vP.x,fS),rv(lx-.98,vP.x,fS))));
        {float r=length(vec2(X-1.75,lx-.3));float k=top*(1.-smoothstep(.05,.05+fx,r));c=mix(c,vec3(.33,.34,.35),k);se=max(se,top*ln(r-.052,.003,fx));c*=1.-.35*top*(1.-smoothstep(0.,.35,lx-.3))*step(.3,lx)*exp(-pow((X-1.75)/.03,2.))*n1;}
        /* 前緣蟲漬與露鋁、翼下油痕 */
        float le=1.-smoothstep(.0,.06,lx);dt+=.12*le*smoothstep(.5,.7,n3);dt+=.2*bot*smoothstep(.42,.66,n1)*smoothstep(.3,1.2,lx);ao*=1.-.34*bot*(1.-smoothstep(.5,1.5,X));
        /* 止滑黑條（翼根上緣登機加油用） */
      }else{ float pb=vt>.5?0.:0.;
        if(vt>.5&&tail>.5){}else if(tail>.5)c=mix(c,B,smoothstep(1.42-fx,1.42+fx,X));else c=mix(c,B,smoothstep(4.96-fx,4.96+fx,X)),c=mix(c,B*.28+.012,bd(X-4.9,.018,fx));
        /* 舵面壓紋：塞斯納最明顯的特徵 */
        float w=(fract(sp/.135)-.5)*.135,v=exp(-pow(w/.014,2.))*(1.-smoothstep(.02,.07,fs));h+=.0062*v;c*=1.-.1*v;dt+=.12*bot*n1;}
      if(vt>.5){float q=y-.52-(S-6.45)*1.25;c=mix(c,B,bd(q+.58,.17,fy));c=mix(c,B*.28+.012,bd(q+.81,.02,fy));}
    }else if(vF>4.5){ /* 垂直尾翼與水平尾翼 */
      if(abs(a.x)>.5){float q=y-.52-(S-6.45)*1.25;c=mix(c,B,bd(q+.58,.17,fy));c=mix(c,B*.28+.012,bd(q+.81,.02,fy));float g=abs(fract((y-.1)/.42)-.5)*.42;g=.21-g;se=max(se,ln(g,.0018,fy));ri=max(ri,rv(g-.02,S,fy));}
      else{c=mix(c,B,smoothstep(1.42-fx,1.42+fx,X));float g=.22-abs(fract((X-.05)/.44)-.5)*.44;se=max(se,ln(g,.0018,fx));ri=max(ri,rv(g-.02,S,fx));dt+=.12*bot*n1;}
    }else if(vF<2.5){ /* 輪罩：下半積塵 */
      float q=vM.y;c=mix(c,B,bd(q-.34-.18*vM.x,.13,fwidth(q)));c=mix(c,B*.28+.012,bd(q-.15-.18*vM.x,.025,fwidth(q)));se=max(se,ln(vM.x-.56,.004,fwidth(vM.x)));dt+=.5*smoothstep(.1,-.8,q)*(.4+n3);
    }else dt+=.15*n2;
    c*=1.-.42*clamp(se,0.,1.);c*=1.-.2*clamp(ri,0.,1.);h-=.0016*clamp(se,0.,1.);h+=.0011*clamp(ri,0.,1.);
    c*=.965+.06*n2;dt=clamp(dt,0.,.85);c=mix(c,vec3(.07,.06,.048)+c*.18,dt);ro+=.35*dt;cC*=1.-.75*dt;
    cR=clamp(ro,.02,.6);cH=h;cG=gl;diffuseColor.rgb=c*ao;cC*=mix(.55,1.,ao);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.48+cR,.3,cG);')
      .replace('#include <clearcoat_normal_fragment_maps>', `
      {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dd=dot(sx,r1)*faceDirection;vec3 g=sign(dd)*(dFdx(cH)*r1+dFdy(cH)*r2);normal=normalize(abs(dd)*normal-g);clearcoatNormal=normal;}`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat=cC;material.clearcoatRoughness=max(cR,.045);')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)\n' + CES_REF('normal', '.5') + '\n#ifdef USE_CLEARCOAT\n' + CES_REF('clearcoatNormal', 'cR') + '\n#endif\n#endif');
  }; return m;
}
/* 金屬件：同一套地面反射 */
function cesMetal(c, r, k = 1) { const m = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: k, envMapIntensity: 1.1 }); m.customProgramCacheKey = () => 'cesm'; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)\n' + CES_REF('normal', 'roughnessFactor') + '\n#endif'); }; return m; }
function buildCessna(D, paint) {
  const root = buildPlane(D, paint), U = root.userData, M = root.children[0], [body, white, pm, dark, metal] = U.mats, CG = U.CG, LEN = 8.05 + D.ext, Z = s => s - CG, col = new THREE.Color(), setC = c => { col.set(c); col.multiplyScalar(.82); }; setC(paint);
  const mask = body.map; mask.encoding = THREE.LinearEncoding; mask.anisotropy = 8; mask.needsUpdate = true; body.roughnessMap.dispose();
  const skin = cesSkin({ mask, paint: col, CG, LEN }), alu = cesMetal(0xd4d6d8, .13), steel = cesMetal(0x8d9094, .34), burnt = cesMetal(0x6a5a4c, .5), rubber = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: .88 }), hole = new THREE.MeshStandardMaterial({ color: 0x060707, roughness: .95, envMapIntensity: .15 });
  const mk = (g, mat, p = M) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; p.add(m); return m; }, kill = [], flag = new Map(); let prop = null, bl = null, legs = [];
  M.traverse(m => {
    if (!m.isMesh) return; const t = m.geometry.type, a = m.material;
    if (t === 'SphereGeometry' && a === pm) { if (m.parent === M) legs.push(m.position.clone()); else prop = m.parent; kill.push(m); return; }
    if (t === 'SphereGeometry' && a === dark) { kill.push(m); return; }
    if (a !== dark && a.isMeshStandardMaterial && a.side === 2 && !a.map && m.parent !== M && !a.emissiveIntensity !== 0 && a.color.getHex() === dark.color.getHex()) { kill.push(m); bl = m.parent.parent; return; }
    if (a === body) { m.material = skin; flag.set(m, 0); } else if (a === white || a === pm) { m.material = skin; flag.set(m, t === 'CylinderGeometry' ? 4 : t === 'ExtrudeGeometry' ? m.parent === M ? 5 : 1 : m.parent === M ? 3 : 1); } else if (a === metal) m.material = steel; else if (a === dark) m.material = rubber;
    if (a.emissiveIntensity > 1.5 && a.emissive && a.emissive.getHex() && t === 'SphereGeometry') { m.scale.set(.55, .5, .95); a.roughness = .12; }
  }); kill.forEach(m => { m.parent.remove(m); m.geometry.dispose(); });
  /* 輪罩：水滴形，前圓後尖，輪胎由下方露出 */
  const shell = (L, w, hT, hB) => { const R = [], N = 20, n = 28, us = []; for (let i = 0; i <= N; i++) { const t = i / N, f = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(t, .56)), 0), .62) * (1 - .12 * t) + .012, r = []; us.push(t); for (let j = 0; j < n; j++) { const a = j / n * 6.28319, c = Math.cos(a), s = Math.sin(a); r.push(new V3(w * f * Math.sign(c) * Math.pow(Math.abs(c), .85), (s > 0 ? hT * f : hB * Math.min(1, f * 1.05)) * Math.sign(s) * Math.pow(Math.abs(s), s > 0 ? 1 : .72) + .07 * t * t * L, (t - .4) * L)); } R.push(r); } const g = loftGeo(R, (i, v) => [us[i], Math.sin(v * 6.28319)], true, true); return g; };
  legs.forEach(p => { const k = Math.abs(p.x) > .1 ? 1 : .86, m = mk(shell(1.06 * k, .12 * k, .19 * k, .165 * k), skin); m.position.set(p.x, p.y - .02, p.z + .03); flag.set(m, 2); if (Math.abs(p.x) > .1) { const c = mk(new THREE.SphereGeometry(1, 16, 12), skin); c.scale.set(.075, .03, .15); c.position.set(p.x * .955, p.y + .125, p.z - .08); flag.set(c, 4); } });
  /* 鼻輪避震柱與扭力臂 */
  { const c = mk(new THREE.CylinderGeometry(.03, .03, .2, 16), alu); c.position.set(0, -.83, Z(.765)); c.rotation.x = .19; const q = mk(new THREE.BoxGeometry(.03, .2, .018), steel); q.position.set(0, -.83, Z(.86)); q.rotation.x = -.25; }
  /* 螺旋槳帽：拋光鋁；槳葉：深灰、露鋁前緣、白色警示端 */
  const sp = [[0, -.37], [.022, -.362], [.06, -.325], [.105, -.25], [.142, -.15], [.163, -.05], [.17, .03], [.17, .065], [.158, .07]].map(([r, z]) => new THREE.Vector2(r, -z)); const cone = mk(new THREE.LatheGeometry(sp, 40), alu, prop); cone.material.side = 2; cone.rotation.x = -Math.PI / 2; cone.position.z = .05; const bp = mk(new THREE.CylinderGeometry(.172, .172, .014, 36), steel, prop); bp.rotation.x = Math.PI / 2; bp.position.z = .1;
  const R0 = [[.14, .045, .034, 1.05], [.22, .062, .024, .92], [.36, .078, .016, .72], [.55, .08, .012, .54], [.74, .074, .009, .43], [.86, .066, .007, .38], [.93, .056, .006, .36], [.965, .03, .004, .35]], sec = (k0, k1, off = 0) => loftGeo(R0.slice(k0, k1).map(([r, c, h, tw]) => { const o = []; for (let j = 0; j < 16; j++) { const q = j / 16 * 6.28319, x = Math.cos(q) * c, z = Math.sin(q) * (h + off) * (1 + .35 * Math.cos(q)); o.push(new V3(x * Math.cos(tw) - z * Math.sin(tw), r, x * Math.sin(tw) + z * Math.cos(tw))); } return o; }), null, true, true), pb = new THREE.MeshStandardMaterial({ color: 0x2b2d2f, roughness: .42, metalness: .35, side: 2 }), pt = new THREE.MeshStandardMaterial({ color: 0xd9d6cc, roughness: .45, side: 2 });
  if (bl) for (let i = 0; i < D.blades; i++) { const a = bl.children[i]; mk(sec(0, 6), pb, a); mk(sec(5, 8, .0006), pt, a); }
  /* 進氣口：凹入的橢圓開口加圓唇，裡面看得到汽缸散熱片 */
  [-1, 1].forEach(s => { const i = mk(new THREE.CircleGeometry(1, 32), hole); i.scale.set(.115, .078, 1); i.rotation.y = Math.PI; i.position.set(s * .272, .01, Z(.196)); const l = mk(new THREE.TorusGeometry(1, .11, 10, 36), skin); l.scale.set(.119, .082, .12); l.position.set(s * .272, .01, Z(.2)); flag.set(l, 4); for (let k = -2; k < 3; k++) { const f = mk(new THREE.BoxGeometry(.15, .004, .004), steel); f.position.set(s * .272, .01 + k * .022, Z(.194)); } });
  { const i = mk(new THREE.PlaneGeometry(.2, .09), hole); i.rotation.y = Math.PI; i.position.set(0, -.31, Z(.196)); }
  M.children.filter(m => m.isMesh && m.material.emissive && m.material.emissive.getHex() === 0xfff2cc).forEach(m => { m.scale.set(.62, .62, .3); m.position.set(-.27, -.235, Z(.2)); m.material.emissiveIntensity = .35; m.material.color.set(0xdfe6ea); const r = mk(new THREE.TorusGeometry(.07, .01, 8, 28), alu); r.position.set(-.27, -.235, Z(.197)); });
  /* 翼撐接頭整流片、排氣管燒色、翼上油箱蓋由著色器畫 */
  [-1, 1].forEach(s => { [[s * .57, -.4, .05, .09, .17], [s * 2.63, 1.07, .12, .05, .2]].forEach(([x, y, a, b, c]) => { const m = mk(new THREE.SphereGeometry(1, 16, 12), skin); m.scale.set(a, b, c); m.position.set(x, y, Z(2.87)); flag.set(m, 4); }); });
  M.children.forEach(m => { if (m.isMesh && m.geometry.type === 'CylinderGeometry' && m.geometry.parameters.radiusTop === .045) m.material = burnt; });
  /* 每個頂點記下整機座標，轉動舵面時圖案也不會跑 */
  root.updateMatrixWorld(true); const inv = M.matrixWorld.clone().invert(), Q = new THREE.Matrix4(), NM = new THREE.Matrix3();
  flag.forEach((f, m) => { Q.multiplyMatrices(inv, m.matrixWorld); NM.getNormalMatrix(Q); const g = m.geometry, n = g.attributes.position.count, a = g.attributes.position.clone().applyMatrix4(Q), b = g.attributes.normal.clone().applyNormalMatrix(NM); g.setAttribute('aP', a); g.setAttribute('aN', b); g.setAttribute('aF', new THREE.BufferAttribute(new Float32Array(n).fill(f), 1)); g.setAttribute('aU', g.attributes.uv ? g.attributes.uv.clone() : new THREE.BufferAttribute(new Float32Array(n * 2), 2)); });
  U.mats = [skin, alu, steel, burnt, rubber, pb]; U.bodyM = U.pm = skin; U.repaint = setC; return root;
}
