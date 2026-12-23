'use strict';
/* Shared by every page: language, menu, copying, sharing and the sliding highlight. */
/* ---------- language ---------- */
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
let lang = 'ms';
try { lang = localStorage.getItem('tuju-lang') || 'ms'; } catch {}
const L = p => p[lang === 'en' ? 1 : 0];                       // p = [Malay, English]
$$('[data-en]').forEach(e => e._ms = e.innerHTML);
const redraw = [];
function setLang(l) {
  lang = l; document.documentElement.lang = l;
  try { localStorage.setItem('tuju-lang', l); } catch {}
  $$('[data-en]').forEach(e => e.innerHTML = l === 'en' ? e.dataset.en : e._ms);
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
  redraw.forEach(f => f());
}
$$('[data-lang]').forEach(b => b.onclick = () => {
  if (b.dataset.lang === lang) return;
  setLang(b.dataset.lang);
  if (!calm.matches) $$('main [data-en], .foot [data-en]').forEach(e => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, easing: 'ease-out' }));
});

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
  toast(done);
}

/* ---------- nav ---------- */
const menu = $('#menu'), menuBtn = $('.menu-btn');
const openMenu = on => { menu.classList.toggle('open', on); menuBtn.setAttribute('aria-expanded', on); };
menuBtn.onclick = () => openMenu(!menu.classList.contains('open'));
menu.onclick = e => { if (e.target.closest('a')) openMenu(false); };
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { openMenu(false); menuBtn.focus(); } });
document.addEventListener('click', e => { if (!e.target.closest('.nav')) openMenu(false); });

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
$('#newsF').onsubmit = e => {
  e.preventDefault();
  const f = e.target, box = $('#newsE'), m = $('#newsM'), v = box.value.trim(), bad = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  box.setAttribute('aria-invalid', bad);
  m.innerHTML = bad ? `<span>${L(v ? ['Semak semula e-mel anda, contohnya nama@contoh.com.', 'Check your email, for example name@example.com.'] : ['Masukkan e-mel anda dahulu.', 'Enter your email first.'])}</span>` : '';
  if (bad) { box.focus(); if (!calm.matches) f.animate({ translate: ['0', '-9px', '7px', '-4px', '0'] }, { duration: 420 }); return; }
  f.reset(); f.hidden = true; $('#berita').classList.add('sent'); const ok = $('#newsOk'); ok.hidden = false; ok.focus({ preventScroll: true });
  if (!calm.matches) setTimeout(() => { const r = $('.m-seal').getBoundingClientRect(); if (r.top > 0 && r.top < innerHeight) window.sparks?.(r.left + r.width / 2, r.top + r.height / 2); }, 1650);
  if (!calm.matches) ok.animate({ scale: [.8, 1], opacity: [0, 1] }, { duration: 1000, easing: window.SPRING || 'ease-out' });
};
$('#newsE').oninput = e => { if (e.target.getAttribute('aria-invalid') === 'true') { e.target.removeAttribute('aria-invalid'); $('#newsM').textContent = ''; } };
redraw.push(() => { $('#newsE').placeholder = L(['E-mel anda', 'Your email']); $('#newsM').textContent = ''; $('#newsE').removeAttribute('aria-invalid'); });
