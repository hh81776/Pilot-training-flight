/* 防止誤觸放大：雙指縮放、連點兩下、Ctrl＋滾輪、飛行中的 Ctrl＋加減號 */
{ const vv = window.visualViewport, zm = () => !!vv && vv.scale > 1.02, o = { passive: false, capture: true }, no = e => { if (!zm() && e.cancelable) e.preventDefault(); }; const mark = () => document.documentElement.classList.toggle('zm', zm()); if (vv) { vv.addEventListener('resize', mark); mark(); }
  ['gesturestart', 'gesturechange'].forEach(t => document.addEventListener(t, no, o)); document.addEventListener('touchmove', e => { if (e.touches.length > 1) no(e); }, o); document.addEventListener('dblclick', no, o);
  let lt = 0, lx = 0, ly = 0; document.addEventListener('touchend', e => { const p = e.changedTouches[0], n = Date.now(); if (!e.target.closest('button,a') && n - lt < 400 && Math.hypot(p.clientX - lx, p.clientY - ly) < 60) no(e); lt = n; lx = p.clientX; ly = p.clientY; }, o);
  addEventListener('wheel', e => { if (e.ctrlKey) no(e); }, o); addEventListener('keydown', e => { if (e.ctrlKey && mode === 'fly' && /^(Equal|Minus|NumpadAdd|NumpadSubtract)$/.test(e.code)) e.preventDefault(); }, true); }
/* 啟動 */
ui(); $('load').style.setProperty('--p', '35%');
setTimeout(() => { setPlane0(); }, 60);
function setPlane0() { W = buildWorld(ROUTES[save.route] || ROUTES[0]); scene.add(W.g); P = makePlane(); navLights(P); scene.add(P); setSky(save.sky); park(); WG.menu(); resize(); setFlap(0, 1); $('load').style.setProperty('--p', '100%'); const go = () => { if (!window.__stop) warm(); window.__ready = 1; if (!window.__stop) { requestAnimationFrame(t => { last = t; loop(t); }); } $('load').classList.add('off'); }; Promise.race([document.fonts ? document.fonts.load('700 20px "Noto Sans TC"', 'B西') : 0, new Promise(r => setTimeout(r, 1500))]).then(go, go); }
