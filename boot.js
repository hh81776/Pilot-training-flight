/* 啟動 */
ui(); $('load').style.setProperty('--p', '35%');
setTimeout(() => { setPlane0(); }, 60);
function setPlane0() { W = buildWorld(ROUTES[save.route] || ROUTES[0]); scene.add(W.g); P = makePlane(); scene.add(P); setSky(save.sky); park(); resize(); setFlap(0); $('load').style.setProperty('--p', '100%'); const go = () => { window.__ready = 1; if (!window.__stop) { requestAnimationFrame(t => { last = t; loop(t); }); } $('load').classList.add('off'); }; Promise.race([document.fonts ? document.fonts.load('700 20px "Noto Sans TC"', 'B西') : 0, new Promise(r => setTimeout(r, 1500))]).then(go, go); }
