/* Cuba TuJu: the app runs in a frame shaped like a phone. On a real phone it opens on its own instead. */
(() => {
  const tel = $('#tel'), small = matchMedia('(max-width:900px),(max-height:560px)'), APP = 'cuba/?bingkai';
  let frame = null;
  const tell = m => frame?.contentWindow?.postMessage(m, location.origin);
  const mark = zh => $$('[data-app]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.app === 'zh') === zh));
  const name = () => { if (frame) frame.title = L(['Aplikasi TuJu', 'The TuJu app']); };
  const place = () => {
    if (small.matches) { frame = null; const a = document.createElement('a'); a.href = 'cuba/'; a.className = 'cuba-shot'; a.innerHTML = '<img src="img/cuba.webp" alt="" width="603" height="1311">'; a.setAttribute('aria-label', L(['Buka TuJu', 'Open TuJu'])); tel.replaceChildren(a); return; }
    if (frame) return; frame = document.createElement('iframe'); frame.src = APP; frame.allow = 'web-share; clipboard-write'; name();
    const wait = document.createElement('div'); wait.className = 'cuba-shot'; wait.innerHTML = '<img src="img/cuba.webp" alt="" width="603" height="1311">';
    frame.onload = e => { if (calm.matches) { wait.remove(); return; } e.target.animate({ opacity: [0, 1] }, { duration: 700, easing: 'cubic-bezier(.4,.05,.12,1)' }).onfinish = () => wait.remove(); frame.onload = null; };
    frame.style.zIndex = 2; tel.replaceChildren(wait, frame);
  };
  small.addEventListener('change', place); place(); redraw.push(name);
  let zh = lang === 'zh'; try { const v = localStorage.getItem('tuju-app-lang'); if (v) zh = v === 'zh'; } catch {} mark(zh);
  $$('[data-app]').forEach(b => b.onclick = () => { const z = b.dataset.app === 'zh'; mark(z); try { localStorage.setItem('tuju-app-lang', z ? 'zh' : 'en'); } catch {} tell({ tuju: 'lang', zh: z }); });
  addEventListener('message', e => { if (e.origin === location.origin && e.data?.tuju === 'lang') mark(!!e.data.zh); });
  $('#again').onclick = () => tell({ tuju: 'restart' });
  $$('[data-go]').forEach(a => a.onclick = e => { if (!frame || e.metaKey || e.ctrlKey) return; e.preventDefault(); tell({ tuju: 'go', at: a.dataset.go }); });
  setLang(lang);
})();
