/* Motion (motion.dev, MIT) drives the movement that follows the scroll or a change in value. */
(() => {
  if (!window.Motion || calm.matches) return;
  const { animate, scroll, inView } = Motion;
  const link = (el, frames, target, offset) => el && scroll(animate(el, frames, { ease: 'linear' }), { target, offset });

  // Cards: each phone rises into place and comes into focus as its card enters
  $$('.card').forEach(c => link($('.phone', c), { y: [110, 0], filter: ['blur(12px)', 'blur(0px)'] }, c, ['start end', 'center center']));

  // Coming soon: three phones start as a stack and fan out
  const fan = $$('.fan .phone'), soon = $('.soon-in');
  [['-112%', 70, -9], ['-50%', 0, 0], ['3%', 70, 9]].forEach(([x, y, r], i) => link(fan[i], { x: ['-50%', x], y: [140, y], rotate: [0, r] }, soon, ['start end', 'center center']));

  // Reward tiers: the road draws itself from Explorer to Trailblazer
  const tiers = $('.tiers');
  if (tiers) {
    tiers.classList.add('live');
    scroll(p => tiers.style.setProperty('--t', p.toFixed(3)), { target: tiers, offset: ['start 92%', 'start 52%'] });
  }

  // A new feature racks into focus on the phone
  const shot = $('#fImg');
  shot.addEventListener('load', () => animate(shot, { filter: ['blur(16px)', 'blur(0px)'], scale: [1.06, 1] }, { duration: .5, ease: [.2, .8, .2, 1] }));

  // Numbers roll to their new value
  window.rollNumber = (el, text) => {
    const to = parseFloat(text.replace(/,/g, '')), from = parseFloat(el.dataset.n || '0');
    el.dataset.n = to;
    if (el.roll) el.roll.stop();
    if (from === to || !isFinite(to)) { el.textContent = text; return; }
    el.roll = animate(from, to, {
      duration: .6, ease: [.2, .8, .2, 1],
      onUpdate: v => { el.textContent = text.replace(/[\d,]+/, nf(Math.round(v))); },
      onComplete: () => { el.textContent = text; }
    });
  };

  // The suggested route draws itself when the suggestion changes
  let road = '';
  window.drawRoute = name => {
    if (name === road) return;
    road = name;
    const line = $('#planOut .rt.on');
    if (line) animate(line, { pathLength: [0, 1] }, { duration: .9, ease: [.4, 0, .2, 1] });
  };
  inView('#planOut', () => { road = ''; drawRoute($('#planOut').dataset.road); });
})();
