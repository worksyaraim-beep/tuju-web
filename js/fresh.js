/* Coming back to an old tab: ask the server for the current version number and reload if it is newer.
   Scroll position and language survive a reload. The number is the ?v= on this very script. */
(() => {
  const mine = +new URL(document.currentScript.src).searchParams.get('v');
  if (!mine || !location.protocol.startsWith('http')) return;
  let asking = false, last = 0;

  // Never pull the page away from someone in the middle of something; the next return tries again
  const seen = e => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  const busy = () => $('#simpang')?.dataset.state === 'play' || !!$('dialog[open]') || !!document.fullscreenElement
    || $$('video').some(v => !v.muted && v.currentTime > 0 && seen(v));

  async function check() {
    if (asking || document.visibilityState !== 'visible' || Date.now() - last < 15000) return;
    asking = true; last = Date.now();
    try {
      // 'reload' also replaces the copy the browser had saved
      const r = await fetch(location.pathname, { cache: 'reload' }), found = r.ok && /js\/fresh\.js\?v=(\d+)/.exec(await r.text());
      if (found && +found[1] > mine && !busy()) {
        // Once per version, so a half-updated server can never cause a loop
        if (sessionStorage.getItem('tuju-v') === found[1]) return;
        sessionStorage.setItem('tuju-v', found[1]); location.reload();
      }
    } catch { /* offline: keep the page as it is */ } finally { asking = false; }
  }
  // A page left open while a version is released turns to the new one by itself
  const arrive = () => {
    if (OUT || Date.now() < RELEASE || !$('[data-before]')) return;
    if (busy() || document.activeElement?.matches('input,textarea')) setTimeout(arrive, 10000); else location.reload();
  };
  if (!OUT) { setTimeout(arrive, Math.min(2 ** 31 - 1, RELEASE - Date.now() + 800)); document.addEventListener('visibilitychange', arrive); }
  document.addEventListener('visibilitychange', check);
  addEventListener('pageshow', check);
  addEventListener('focus', check);
})();
