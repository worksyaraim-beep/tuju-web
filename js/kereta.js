/* TuJu in the car: choose a situation and the car screen changes with it. */
(() => {
  const SAY = {
    exit: ['Papan tanda, jarak dan lorong anda dalam satu paparan.', 'The sign, the distance and your lane in one view.'],
    risk: ['Laluan bertukar jingga supaya anda sempat beralih lorong.', 'The path turns orange so you have time to change lanes.'],
    fly: ['Ketahui sama ada anda perlu naik jejantas atau kekal di bawah.', 'Know whether to take the flyover or stay below.'],
    rr: ['Lihat hentian di hadapan dan tahap kesesakannya.', 'See the stops ahead and how busy they are.']
  };
  const tabs = $('#carTabs'), view = $('#carView'), shots = $$('[data-shot]', view), say = $('#carSay');
  let now = 'exit';
  const draw = () => {
    shots.forEach(p => { const on = p.dataset.shot === now; p.classList.toggle('on', on); p.setAttribute('aria-hidden', !on); });
    say.textContent = L(SAY[now]);
    shots.forEach(p => { $('img', p).alt = $(`[data-show="${p.dataset.shot}"]`, tabs).textContent; });
  };
  tabs.addEventListener('click', e => {
    const b = e.target.closest('[data-show]'); if (!b || b.dataset.show === now) return;
    now = b.dataset.show; $$('button', tabs).forEach(x => x.setAttribute('aria-pressed', x === b));
    const img = $(`[data-shot="${now}"] img`, view); img.loading = 'eager';
    draw(); view.scrollTo({ left: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  });
  redraw.push(draw);

  const langList = $('#langList'), place = () => [tabs, langList].forEach(slidePill);
  [tabs, langList].forEach(b => { b.addEventListener('click', () => requestAnimationFrame(place)); new ResizeObserver(() => slidePill(b)).observe(b); });
  document.fonts.ready.then(place);
  setLang(lang); place();
})();
