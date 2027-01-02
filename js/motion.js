/* Motion (motion.dev, MIT) drives the movement that follows the scroll or a change in value. */
(() => {
  if (!window.Motion || calm.matches) return;
  const { animate, scroll, inView } = Motion;
  const link = (el, frames, target, offset) => el && scroll(animate(el, frames, { ease: 'linear' }), { target, offset });

  // Cards: each phone rises into place and comes into focus as its card enters
  $$('.card').forEach(c => link($('.phone', c), { y: [110, 0], filter: ['blur(12px)', 'blur(0px)'] }, c, ['start end', 'center center']));

  // Try TuJu: the phone and the car screen rise at their own pace (no blur here, so it stays light beside the live app)
  link($('.duo-phone'), { y: [120, 0] }, $('.duo-in'), ['start end', 'start 35%']);
  link($('.duo-car .car-screen'), { y: [70, 0], scale: [.94, 1] }, $('.duo-car'), ['start end', 'start 45%']);

  // Coming soon: three phones start as a stack and fan out
  const fan = $$('.fan .phone'), soon = $('.soon-in');
  [['-112%', 70, -9, 2.2], ['-50%', 0, 0, 0], ['3%', 70, 9, 2.2]].forEach(([x, y, r, b], i) => link(fan[i], { x: ['-50%', x], y: [140, y], rotate: [0, r], filter: ['blur(14px)', `blur(${b}px)`], opacity: [0, 1] }, soon, ['start end', 'center center']));

  // A new feature racks into focus on the phone
  const shot = $('#fImg');
  shot.addEventListener('load', () => animate(shot, { filter: ['blur(16px)', 'blur(0px)'] }, { duration: 1, ease: [.4, .05, .12, 1] }));

  // Numbers roll to their new value
  window.rollNumber = (el, text) => {
    const to = parseFloat(text.replace(/,/g, '')), from = parseFloat(el.dataset.n || '0');
    el.dataset.n = to;
    if (el.roll) el.roll.stop();
    el.dataset.to = text;
    if (from === to || !isFinite(to)) { el.textContent = text; return; }
    el.roll = animate(from, to, {
      duration: 1.1, ease: [.4, .05, .12, 1],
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
    animate('#planOut .pick', { opacity: [0, 1], y: [10, 0] }, { duration: 1, ease: [.4, .05, .12, 1] });
    if (line) animate(line, { pathLength: [0, 1] }, { duration: 1.6, ease: [.45, .05, .1, 1] });
  };
  inView('#planOut', () => { road = ''; drawRoute($('#planOut').dataset.road); });
})();
