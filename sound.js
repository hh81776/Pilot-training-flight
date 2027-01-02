/* 聲音解鎖與檢查：手機會把音訊暫停、中斷或隨靜音鍵關掉，這裡在每次觸碰時把它接回來 */
const SND = { zh: { b: '試聽聲音', ok: '遊戲正在出聲。沒聽到的話：', pc: '在這個瀏覽器分頁上按右鍵，看是不是出現「取消將網站設為靜音」，再檢查電腦音量和喇叭或耳機的選擇', ph: '請關掉手機靜音模式、把音量調大，並確認沒有連著藍牙耳機', no: '瀏覽器還沒放行聲音，請再點一次' }, ja: { b: '音のテスト', ok: '音を出しています。聞こえないときは、', pc: 'このタブを右クリックしてミュート解除の項目が出ていないか確かめ、パソコンの音量と出力先も見てください', ph: '本体の消音モードを切り、音量を上げ、Bluetooth イヤホンにつながっていないか確かめてください', no: 'ブラウザーが音を止めています。もう一度押してください' }, en: { b: 'Test sound', ok: 'The game is playing sound. If you hear nothing, ', pc: 'right-click this browser tab and look for an unmute option, then check the computer volume and the selected speaker or headset', ph: 'turn off silent mode, raise the volume, and check that no Bluetooth headset is connected', no: 'The browser is still blocking sound. Tap once more' } }[{ ja: 'ja', en: 'en' }[document.documentElement.lang] || 'zh'];
Object.assign(SND, { el: null, ct: -1, at: 0,
  /* 蘋果裝置預設把網頁音效當成提示音，靜音鍵一開就全沒了；改成「播放媒體」類別 */
  media() {
    try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch (e) { }
    if (!/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) || !navigator.maxTouchPoints) return;
    try { if (!SND.el) { const n = 8000, b = new DataView(new ArrayBuffer(44 + n)), w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128); const a = SND.el = document.createElement('audio'); a.src = URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' })); a.loop = true; a.setAttribute('playsinline', ''); a.setAttribute('x-webkit-airplay', 'deny'); } if (SND.el.paused) { const p = SND.el.play(); if (p) p.catch(() => { }); } } catch (e) { }
  },
  drop() { try { AC.close(); } catch (e) { } AC = null; snd = {}; RD.B = {}; RD.bg = RD.ch = null; if (typeof tyAudio === 'function') tyAudio.g = null; },
  /* 每次觸碰：沒建立就建立、被暫停就恢復、時鐘卡住就重建 */
  wake() {
    if (!save.sound) return; SND.media(); if (AC && AC.state === 'closed') SND.drop();
    if (AC && AC.state === 'running') { const n = performance.now(); if (n - SND.at > 1500) { if (SND.ct >= 0 && AC.currentTime === SND.ct && !document.hidden) SND.drop(); else SND.ct = AC.currentTime; SND.at = n; } } else SND.ct = -1;
    audio(); if (AC && AC.state !== 'running') { const p = AC.resume(); if (p) p.catch(() => { }); }
  },
  test() {
    save.sound = true; store(); SND.wake(); tone([523, 659, 784], .3, .5); RD.load(1); const o = $('sndMsg'); o.hidden = false; o.textContent = ''; let n = 0; SND.lv = 0; clearInterval(SND.iv);
    SND.iv = setInterval(() => { n++; if (AC && snd.an) { const x = new Uint8Array(snd.an.fftSize); snd.an.getByteTimeDomainData(x); if (x.some(v => Math.abs(v - 128) > 5)) SND.lv = 1; } if (n === 5) o.textContent = AC && AC.state === 'running' ? SND.ok + (matchMedia('(pointer:coarse)').matches ? SND.ph : SND.pc) : SND.no; if (mode !== 'menu' || n > 60) { clearInterval(SND.iv); return; } const id = 'cv_boss1.5.0'; if (window.VOX2 && AC && AC.state === 'running' && n > 4) { RD.buf(id); if (typeof RD.B[id] === 'object') { clearInterval(SND.iv); try { const d = atob(VOX[id]), u = Uint8Array.from(d, c => c.charCodeAt(0)), e = SND.vo || (SND.vo = new Audio()); e.src = URL.createObjectURL(new Blob([u], { type: 'audio/mpeg' })); const q = e.play(); if (q) q.catch(() => RD.play({ id })); } catch (e) { RD.play({ id }); } /* 語音改用一般播放器，和遊戲音效走不同路徑，方便判斷問題在哪 */ } } }, 150); clearTimeout(SND.tm); SND.tm = setTimeout(() => o.hidden = true, 16000);
  } });
['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(e => addEventListener(e, () => SND.wake(), { capture: true, passive: true }));
addEventListener('visibilitychange', () => { if (document.hidden) { if (SND.el) SND.el.pause(); } else if (AC && save.sound && AC.state !== 'running') AC.resume().catch(() => { }); });
$('bSnd').textContent = SND.b; $('bSnd').onclick = SND.test;

/* ───── 襟翼與尾艙門的作動聲 ───── */
const DOR = { zh: { op: '尾艙門開啟', cl: '尾艙門關閉', low: '高度太低，先爬升再開艙門', man: '<h3>HC-130 尾艙門</h3><p>起飛和降落時尾艙門都關著。爬升到安全高度、接近待救目標時會自動打開，投完離開後自動關上。離目標還遠時按 B，會先開艙門，全開後再投出物資。</p>' }, ja: { op: '後部ドアを開きます', cl: '後部ドアを閉じます', low: '高度が低すぎます。上昇してから開きます', man: '<h3>HC-130 の後部ドア</h3><p>離着陸のあいだは閉じています。安全な高度まで上がり、救助する相手に近づくと自動で開き、投下して離れると閉じます。遠くで B を押すと、ドアが全開になってから物資を投下します。</p>' }, en: { op: 'Ramp opening', cl: 'Ramp closing', low: 'Too low. Climb before opening the ramp', man: '<h3>HC-130 cargo ramp</h3><p>The ramp stays shut for takeoff and landing. It opens by itself once you are at a safe height and close to someone who needs help, then shuts after the drop. Press B farther out and the ramp opens first, then the supplies go when it is fully open.</p>' } }[{ ja: 'ja', en: 'en' }[document.documentElement.lang] || 'zh'];
const FLT = 1.5; /* 襟翼每段作動秒數 */
/* k：f 襟翼（電動馬達＋螺桿）、d 艙門（液壓泵＋門外風聲）。up＝打開或放下 */
function actSound(ctx, out, k, up, dur) {
  const t = ctx.currentTime + .02, e = t + dur, bus = ctx.createGain(), d = k === 'd'; bus.gain.value = d ? 1.1 : 1.2; bus.connect(out);
  const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  const hit = (at, f, q, v, len) => { const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0008, at + len); n.connect(b); b.connect(g); g.connect(bus); n.start(at, Math.random() * .5); n.stop(at + len); };
  const thud = (at, f, v, len) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * .5, at + len); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0008, at + len); o.connect(g); g.connect(bus); o.start(at); o.stop(at + len); };
  const env = (g, v, a, r) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, Math.max(t + a, e - r)); g.gain.linearRampToValueAtTime(0, e); };
  hit(t, d ? 1400 : 2600, 2.5, .6, .05); if (d) thud(t, 120, .7, .2); /* 手柄入段／解鎖 */
  const m = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = d ? 1000 : 2600; env(m, d ? .3 : .2, .12, .1); lp.connect(m); m.connect(bus);
  const f0 = d ? 118 : 430, f1 = f0 * (up ? .9 : 1.12); (d ? [[1, 'sawtooth', .6], [2.01, 'square', .2], [3.98, 'triangle', .25]] : [[1, 'sawtooth', .34], [1.5, 'triangle', .5], [3.02, 'sine', .3]]).forEach(([r, ty, v]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = ty; o.frequency.setValueAtTime(f0 * r * .5, t); o.frequency.exponentialRampToValueAtTime(f0 * r, t + .16); o.frequency.linearRampToValueAtTime(f1 * r, e - .08); o.frequency.exponentialRampToValueAtTime(f1 * r * .6, e); g.gain.value = v; o.connect(g); g.connect(lp); o.start(t); o.stop(e + .03); });
  const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = nb; n.loop = true; b.type = 'bandpass'; b.Q.value = .7; b.frequency.setValueAtTime(d ? 420 : 700, t); b.frequency.linearRampToValueAtTime(up ? (d ? 900 : 1100) : (d ? 260 : 500), e); const a0 = up ? .04 : d ? .55 : .28, a1 = up ? (d ? .6 : .32) : .03; g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(a0, t + .1); g.gain.linearRampToValueAtTime(a1, e); g.gain.linearRampToValueAtTime(0, e + .35); n.connect(b); b.connect(g); g.connect(bus); n.start(t); n.stop(e + .4); /* 氣流：放下時變大，收起時變小 */
  if (!d) for (let a = t + .14; a < e - .08; a += .062) hit(a, 1700, 6, .12, .025); /* 螺桿 */
  thud(e, d ? 82 : 150, d ? .95 : .6, d ? .34 : .14); hit(e, d ? 480 : 950, 1.6, d ? .7 : .45, .09); return bus;
}
function actSnd(k, up, dur) { if (!AC || !save.sound || !snd.m || mode !== 'fly') return; const s = k === 'd' ? 'dr' : 'fl', old = snd[s]; if (old) { old.gain.setTargetAtTime(0, AC.currentTime, .02); setTimeout(() => old.disconnect(), 200); } snd[s] = actSound(AC, snd.m, k, up, Math.max(.3, dur)); }
function flapSnd(up) { actSnd('f', up, Math.abs(S.flap - (S.fpos || 0)) * FLT); }
function doorSnd(up) { actSnd('d', up, (up ? 1 - S.door : S.door) * DOOR.T); }
