'use strict';
/* Shared by every page: language, menu, copying, sharing and the sliding highlight. */
/* ---------- language ---------- */
/* Version 0.5 opens at midnight on 28 December 2026, Malaysian time. Until then the pages show what carries data-before;
   from that moment on they show what carries data-after. */
const RELEASE = Date.parse('2026-12-28T00:00:00+08:00'), OUT = Date.now() >= RELEASE;
document.querySelectorAll(OUT ? '[data-before]' : '[data-after]').forEach(e => e.remove());
document.querySelectorAll('[data-after]').forEach(e => { e.hidden = false; });
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
/* Malay and English sit side by side in the page. Every other language is one file, js/lang/xx.js, that maps
   the English text to its own. To add a language: add that file, a line here, and its script tag in every page. */
const LANGS = {
  ms: { tag: 'ms', name: 'Bahasa Melayu', short: 'BM' },
  en: { tag: 'en', name: 'English', short: 'EN' },
  zh: { tag: 'zh-Hans', name: '简体中文', short: '中文' },
  ta: { tag: 'ta', name: 'தமிழ்', short: 'தமிழ்' }
};
const WORDS = window.WORDS || {};
let lang = 'ms';
try { lang = localStorage.getItem('tuju-lang') || 'ms'; } catch {}
if (!LANGS[lang]) lang = 'ms';
// p = [Malay, English]; {0}, {1} are filled from the rest. 'PM|night' tells translators which PM is meant; readers see 'PM'.
const L = (p, ...a) => {
  const t = lang === 'ms' ? p[0] : (lang !== 'en' && WORDS[lang]?.[p[1]]) || p[1].split('|')[0];
  return a.length ? t.replace(/\{(\d)\}/g, (_, i) => a[i]) : t;
};
$$('[data-en]').forEach(e => e._ms = e.innerHTML); $$('[data-aria]').forEach(e => e._ms_ = e.getAttribute('aria-label'));
const redraw = [];
function setLang(l) {
  const seen = document.elementsFromPoint(innerWidth / 2, innerHeight / 2).map(e => e.closest('.film-box,section,footer')).find(Boolean), was = seen && seen.getBoundingClientRect().top;
  lang = l; document.documentElement.lang = LANGS[l].tag;
  try { localStorage.setItem('tuju-lang', l); } catch {}
  $$('[data-en]').forEach(e => e.innerHTML = L([e._ms, e.dataset.en]));
  $$('[data-aria]').forEach(e => e.setAttribute('aria-label', L([e._ms_, e.dataset.aria])));
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
  $('.lang-now').textContent = LANGS[l].short;
  redraw.forEach(f => f());
  if (seen && scrollY > 0) scrollBy({ top: seen.getBoundingClientRect().top - was, behavior: 'instant' });   // texts differ in length: keep what is being looked at in place
}
/* the language menu */
const langBox = $('.lang'), langBtn = $('.lang-btn'), langList = $('.lang-list');
langList.innerHTML = Object.entries(LANGS).map(([k, x]) => `<button type="button" data-lang="${k}" lang="${x.tag}">${x.name}</button>`).join('');
const openLang = on => { langBox.classList.toggle('open', on); langBtn.setAttribute('aria-expanded', on); };
langBtn.onclick = () => { openMenu(false); openLang(!langBox.classList.contains('open')); };
$$('[data-lang]').forEach(b => b.onclick = () => {
  setTimeout(() => { openLang(false); if (langList.contains(document.activeElement)) langBtn.focus({ preventScroll: true }); }, calm.matches ? 0 : 420);   // long enough to see the choice land
  if (b.dataset.lang === lang) return;
  setLang(b.dataset.lang);
  if (!calm.matches) $$('main [data-en], .foot [data-en]').forEach(e => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, easing: 'ease-out' }));
});

// Runs f once, when el is within reach of the screen: pictures and films further down wait until then
const near = (el, f, reach = 1400) => new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); f(); } }, { rootMargin: reach + 'px 0px' }).observe(el);
const nf = n => n.toLocaleString('en-MY');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let toastT;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
async function copy(t, done) {
  try { await navigator.clipboard.writeText(t); }
  catch {
    const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = 0; document.body.append(a); a.select();
    const ok = document.execCommand('copy'); a.remove();
    if (!ok) return toast(L(['Tidak dapat disalin. Cuba lagi.', 'Couldn’t copy. Try again.']));
  }
  toast(done); sfx('done');
}

/* ---------- nav ---------- */
const menu = $('#menu'), menuBtn = $('.menu-btn');
// Three groups. On a wide screen each opens a list under its name; in the phone menu they fold open in place, one at a time.
const groups = $$('.mg', menu), wide = matchMedia('(min-width:1081px)');
const openGroup = g => groups.forEach(x => { x.classList.toggle('open', x === g); $('.mg-btn', x).setAttribute('aria-expanded', x === g); });
const openMenu = on => { menu.classList.toggle('open', on); menuBtn.setAttribute('aria-expanded', on); openGroup(on && !wide.matches ? $('.mg.now', menu) || groups[0] : null); };
menuBtn.onclick = () => { openLang(false); openMenu(!menu.classList.contains('open')); };
menu.addEventListener('click', e => {
  if (e.target.closest('a')) return openMenu(false);
  const b = e.target.closest('.mg-btn'); if (!b) return; const g = b.parentElement;
  openLang(false); openGroup(g.classList.contains('open') && !g.hover ? null : g);      // a mouse has already opened it: the press keeps it
});
groups.forEach(g => {
  let t;
  g.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse' || !wide.matches) return; clearTimeout(t); g.hover = true; openLang(false); openGroup(g); });
  g.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse' || !wide.matches) return; g.hover = false; t = setTimeout(() => { if (!g.hover && g.classList.contains('open')) openGroup(null); }, 220); });
  g.addEventListener('focusout', e => { if (wide.matches && e.relatedTarget && !g.contains(e.relatedTarget)) openGroup(null); });
});
wide.addEventListener('change', () => openMenu(false));
// Mark the group that holds the current place
const markMenu = a => {
  $$('a', menu).forEach(x => x === a ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'));
  const g = a && a.closest('.mg'); groups.forEach(x => x.classList.toggle('now', x === g)); menu.classList.toggle('has', !!g);
  if (g) { menu.style.setProperty('--gx', g.offsetLeft + 'px'); menu.style.setProperty('--gw', g.offsetWidth + 'px'); }
};
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const g = $('.mg.open', menu);
  if (menu.classList.contains('open')) { openMenu(false); menuBtn.focus(); } else if (g) { openGroup(null); $('.mg-btn', g).focus(); }
  if (langBox.classList.contains('open')) { openLang(false); langBtn.focus(); }
});
document.addEventListener('click', e => { if (!e.target.closest('.nav')) openMenu(false); if (!e.target.closest('.lang')) openLang(false); });

/* ---------- share ---------- */
$$('[data-share]').forEach(b => b.onclick = async () => {
  const d = { title: document.title, text: L(['Kiri ke kanan eh? Uji diri anda dengan TuJu.', 'Left or right? Test yourself with TuJu.']), url: location.href.split('#')[0] };
  if (navigator.share && d.url.startsWith('http')) { try { await navigator.share(d); return; } catch (e) { if (e.name === 'AbortError') return; } }
  copy(`${d.text} ${d.url}`, L(['Pautan disalin', 'Link copied']));
});

/* ---------- the highlight slides to the choice you make ---------- */
function slidePill(box) {
  const on = $('[aria-pressed="true"]', box) || ($('input:checked', box) || {}).parentElement; if (!on) return;
  const p = box.pill || (box.pill = Object.assign(document.createElement('i'), { className: 'pill' }));
  if (p.parentNode !== box) { p.setAttribute('aria-hidden', 'true'); box.classList.remove('ready'); box.classList.add('pilled'); box.append(p); requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('ready'))); }
  const s = { '--px': on.offsetLeft, '--py': on.offsetTop, '--pw': on.offsetWidth, '--ph': on.offsetHeight };
  for (const k in s) p.style.setProperty(k, s[k] + 'px');
  p.style.borderRadius = getComputedStyle(on.matches('label') ? on.lastElementChild : on).borderRadius;
}

/* ---------- newsletter: checks the address only; nothing is sent or stored ---------- */
if ($('#newsF')) {
$('#newsF').onsubmit = e => {
  e.preventDefault();
  const f = e.target, box = $('#newsE'), m = $('#newsM'), v = box.value.trim(), bad = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  box.setAttribute('aria-invalid', bad);
  m.innerHTML = bad ? `<span>${L(v ? ['Semak semula e-mel anda, contohnya nama@contoh.com.', 'Check your email, for example name@example.com.'] : ['Masukkan e-mel anda dahulu.', 'Enter your email first.'])}</span>` : '';
  sfx(bad ? 'error' : 'post');
  if (bad) { box.focus(); if (!calm.matches) f.animate({ translate: ['0', '-9px', '7px', '-4px', '0'] }, { duration: 420 }); return; }
  f.reset(); f.hidden = true; $('#berita').classList.add('sent'); const ok = $('#newsOk'); ok.hidden = false; ok.focus({ preventScroll: true });
  if (!calm.matches) setTimeout(() => { const r = $('.m-seal').getBoundingClientRect(); if (r.top > 0 && r.top < innerHeight) window.sparks?.(r.left + r.width / 2, r.top + r.height / 2); }, 1650);
  if (!calm.matches) ok.animate({ scale: [.8, 1], opacity: [0, 1] }, { duration: 1000, easing: window.SPRING || 'ease-out' });
};
$('#newsE').oninput = e => { if (e.target.getAttribute('aria-invalid') === 'true') { e.target.removeAttribute('aria-invalid'); $('#newsM').textContent = ''; } };
redraw.push(() => { $('#newsE').placeholder = L(['E-mel anda', 'Your email']); $('#newsM').textContent = ''; $('#newsE').removeAttribute('aria-invalid'); });
}
