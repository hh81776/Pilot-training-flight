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
