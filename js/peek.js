/* Hover (or tap) an iPhone in the features section: it leaves its card, shows the whole screen,
   and points at the parts worth knowing. */
(() => {
  // y = how far down the screen the note points, 0 to 1
  const NOTES = {
    routes: [
      [.45, 'route', ['Tiga pilihan laluan', 'Three ways to go'], ['Cepat, kurang tol atau tanpa tol.', 'Fastest, less toll or no toll.']],
      [.555, 'clock', ['Kelewatan 8 minit', 'An 8-minute delay'], ['Merah menandakan trafik perlahan.', 'Red marks slow traffic.']],
      [.665, 'cctv', ['Di sepanjang laluan', 'Along the way'], ['Lampu isyarat, kamera, hujan.', 'Traffic lights, cameras and rain.']]],
    toll: [
      [.13, 'milestone', ['Plaza tol 500 m lagi', 'Toll plaza in 500 m'], ['Masih sempat menukar lorong.', 'Time to change lanes.']],
      [.24, 'credit-card', ['Lorong mengikut bayaran', 'Lanes by payment'], ['Touch ’n Go, RFID atau kad.', 'Touch ’n Go, RFID or card.']],
      [.4, 'navigation', ['Ikut laluan biru', 'Follow the blue lane'], ['Lorong tengah untuk RFID.', 'The centre lane is for RFID.']]],
    stops: [
      [.4, 'utensils', ['Tapis mengikut keperluan', 'Filter by need'], ['Mengikut kesesakan atau kemudahan.', 'By crowd or by facilities.']],
      [.5, 'square-parking', ['59 petak kosong', '59 free spaces'], ['Di R&R USJ, 7 minit lagi.', 'At R&R USJ, 7 minutes away.']],
      [.65, 'triangle-alert', ['Semakin penuh', 'Filling up'], ['R&R Seremban tinggal 37 petak.', 'R&R Seremban has 37 left.']]],
    rides: [
      [.49, 'repeat', ['Memandu atau e-hailing', 'Drive or ride'], ['Tukar pada skrin yang sama.', 'Switch on the same screen.']],
      [.58, 'car-taxi-front', ['Tempah terus', 'Book directly'], ['Tanpa keluar dari TuJu.', 'Without leaving TuJu.']],
      [.69, 'tag', ['Bermula RM15', 'From RM15'], ['Tiga anggaran untuk dibandingkan.', 'Three estimates to compare.']]],
    rewards: [
      [.21, 'coins', ['Baki 24,500 mata', '24,500 points'], ['Sentiasa di bahagian atas.', 'Always at the top.']],
      [.36, 'coffee', ['Kopi, 200 mata', 'Coffee, 200 points'], ['ZUS Latte, panas atau sejuk.', 'ZUS Latte, hot or iced.']],
      [.58, 'utensils', ['Makan di R&R, 500 mata', 'R&R meal, 500 points'], ['Baucar RM5 untuk hidangan.', 'RM5 off any meal.']]]
  };
  const box = document.createElement('dialog'); box.className = 'peek';
  box.innerHTML = '<div class="peek-veil"></div><div class="peek-stage"></div>';
  document.body.append(box);
  const veil = box.firstChild, stage = box.lastChild, EASE = 'cubic-bezier(.45,.05,.1,1)';
  let src = null, pop = null, fly = null, closing = false, blocked = null, timer = 0, scrolled = 0, startY = 0, zone = null, wasHover = false;

  const inside = (r, x, y, p = 0) => x > r.left - p && x < r.right + p && y > r.top - p && y < r.bottom + p;
  // From its place in the card (cut off by the card's edge) to its full size
  function frames(H, left, top) {
    const r = src.getBoundingClientRect(), card = src.closest('.card'), k = r.height / H;
    const cut = card ? Math.max(0, r.bottom - card.getBoundingClientRect().bottom) / k : 0;
    return [
      { transform: `translate(${r.left - left}px,${r.top - top}px) scale(${k})`, clipPath: `inset(-60px -60px ${cut || -90}px -60px)` },
      { transform: 'none', clipPath: 'inset(-60px -60px -90px -60px)' }];
  }

  function open(el, hover) {
    if (src) return;
    src = el; wasHover = hover; closing = false; startY = scrollY;
    const vw = innerWidth, vh = innerHeight, wide = vw > 860, NOTE = 290, GAP = 64, M = wide ? 40 : 22;
    const H = wide ? Math.min(vh * .86, 780) : Math.min(vh * .56, 540), W = H * .46, r = el.getBoundingClientRect();
    let left = Math.min(Math.max(r.left + r.width / 2 - W / 2, M), vw - M - W), side = 'r';
    if (!wide) left = (vw - W) / 2;
    else if (left + W + GAP + NOTE + M > vw) { if (left - GAP - NOTE >= M) side = 'l'; else left = (vw - W - GAP - NOTE) / 2; }
    const f = FEATS[fSel], notes = NOTES[el.dataset.peek] || [[.5, f[5], f[2], f[3]]];
    const more = el.closest('.card')?.querySelector('.more');
    const top = wide ? (vh - H) / 2 : Math.max(24, (vh - H - (more ? 236 : 150)) / 2);

    pop = document.createElement('div'); pop.className = 'phone'; pop.innerHTML = el.innerHTML;
    const im = pop.querySelector('img'); im.removeAttribute('id'); im.removeAttribute('style'); im.loading = 'eager';
    pop.style.cssText = `width:${W}px;height:${H}px;left:${left}px;top:${top}px`;
    const list = document.createElement('div'); list.className = `peek-notes ${side}`;
    list.style.cssText = wide ? `width:${NOTE}px;height:${H}px;top:${top}px;left:${side === 'r' ? left + W + GAP : left - GAP - NOTE}px` : `top:${top + H + 26}px`;
    list.innerHTML = `<ul>${notes.map((n, i) => `<li style="--y:${n[0]};--i:${i}">${ico(n[1])}<b>${L(n[2])}</b><span>${L(n[3])}</span></li>`).join('')}</ul>`
      + (more ? `<button type="button" class="btn sun peek-go">${more.textContent}</button>` : '')
      + `<button type="button" class="peek-x">${L(['Tutup', 'Close'])}</button>`;
    stage.replaceChildren(pop, list); stage.style.translate = '';
    box.setAttribute('aria-label', el.querySelector('img').alt || L(notes[0][2]));
    zone = { left: Math.min(left, wide ? list.offsetLeft : left), top, right: left + W, bottom: top + H };
    if (wide) { zone.left = side === 'l' ? left - GAP - NOTE : left; zone.right = side === 'r' ? left + W + GAP + NOTE : left + W; }

    const path = frames(H, left, top); pop.dataset.box = [H, left, top];
    box.classList.toggle('by-hover', hover); box.showModal();
    if (hover) document.activeElement.blur();
    src.style.visibility = 'hidden';
    void box.offsetWidth; box.classList.add('on');   // start the fades from the hidden state
    fly = calm.matches ? null : pop.animate(path, { duration: 1250, easing: window.SPRING || EASE, fill: 'both' });
  }

  function close(then) {
    if (!src || closing) return;
    closing = true; startY = scrollY; box.classList.remove('on');
    const end = () => {
      src.style.visibility = ''; box.close(); stage.replaceChildren(); stage.style.translate = '';
      src = pop = fly = null; closing = false; if (typeof then === 'function') then();
    };
    if (calm.matches) return end();
    const now = getComputedStyle(pop), from = { transform: now.transform, clipPath: now.clipPath };
    const back = frames(...pop.dataset.box.split(',').map(Number))[0];
    fly.cancel(); fly = pop.animate([from, back], { duration: 700, easing: EASE, fill: 'both' }); fly.onfinish = end;
  }

  $$('[data-peek]').forEach(el => {
    el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || src || blocked === el || timer || performance.now() - scrolled < 250) return;
      timer = setTimeout(() => { timer = 0; open(el, true); }, 180);
    });
    el.addEventListener('pointerleave', () => { clearTimeout(timer); timer = 0; if (!src) blocked = null; });
    el.addEventListener('click', () => { clearTimeout(timer); timer = 0; open(el, false); });
    if (el.tagName !== 'BUTTON') el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(el, false); } });
  });
  // The pointer may wander over the phone, its notes, or the spot it came from
  box.addEventListener('pointermove', e => {
    if (!src || closing || !wasHover || e.pointerType !== 'mouse') return;
    if (!inside(zone, e.clientX, e.clientY, 28) && !inside(src.getBoundingClientRect(), e.clientX, e.clientY)) close();
  });
  document.documentElement.addEventListener('pointerleave', () => { if (wasHover) close(); });
  box.addEventListener('click', e => {
    if (e.target.closest('.peek-go')) { const a = src.closest('.card').querySelector('.more'); return close(() => a.click()); }
    if (src && inside(src.getBoundingClientRect(), e.clientX, e.clientY)) blocked = src;
    close();
  });
  box.addEventListener('cancel', e => { e.preventDefault(); blocked = src; close(); });
  addEventListener('scroll', () => {
    scrolled = performance.now(); clearTimeout(timer); timer = 0;
    if (closing) stage.style.translate = `0 ${startY - scrollY}px`;
    else if (src && Math.abs(scrollY - startY) > 30) close();
  }, { passive: true });
  addEventListener('resize', () => close());

  const names = () => $$('[data-peek]').forEach(el => el.setAttribute('aria-label', L([`Lihat skrin penuh: ${(el.closest('.card')?.querySelector('h3') || { textContent: FEATS[fSel][2][0] }).textContent}`, `See the full screen: ${(el.closest('.card')?.querySelector('h3') || { textContent: FEATS[fSel][2][1] }).textContent}`])));
  names(); redraw.push(names); $('#semua').addEventListener('click', () => setTimeout(names));
})();
