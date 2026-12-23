/* Liquid glass.
   1. The nav switches between light and dark glass depending on what is under it.
   2. In Chromium, each glass element gets a displacement map that bends the picture at its edges, like a real lens. */
(() => {
  const nav = document.querySelector('.nav');
  const dark = [...document.querySelectorAll('.hero,.board,.ganjaran,.kempen,.end')];
  let queued = false;
  const tone = () => {
    queued = false;
    const r = nav.getBoundingClientRect(), y = r.top + r.height / 2;
    const under = dark.find(e => { const b = e.getBoundingClientRect(); return b.top <= y && b.bottom >= y; });
    nav.dataset.tone = under ? 'dark' : 'light';
    // Plain blue behind the nav is dark enough already, so the glass can stay clear.
    const clear = under && (under.matches('.ganjaran') || (under.matches('.hero,.end') && under.getBoundingClientRect().top > -60));
    nav.toggleAttribute('data-clear', !!clear);
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(tone); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); tone();

  // Only Chromium can use an SVG filter as a backdrop.
  if (!window.chrome || !window.ResizeObserver || matchMedia('(prefers-reduced-transparency:reduce)').matches) return;
  const NS = 'http://www.w3.org/2000/svg', made = new Map();
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true'); svg.style.cssText = 'position:absolute;width:0;height:0';
  document.body.append(svg);

  function lens(w, h, r) {
    const key = [w, h, r].join('-');
    if (made.has(key)) return made.get(key);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    const band = Math.min(26, Math.min(w, h) * .42), push = Math.min(46, Math.min(w, h) * .6);
    const hx = w / 2 - r, hy = h / 2 - r;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const px = x + .5 - w / 2, py = y + .5 - h / 2, qx = Math.abs(px) - hx, qy = Math.abs(py) - hy;
      const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy);
      const depth = r - len - Math.min(Math.max(qx, qy), 0);          // distance in from the rounded edge
      let nx = 0, ny = 0;
      if (len > 0) { nx = ox / len; ny = oy / len; } else if (qx > qy) nx = 1; else ny = 1;
      const t = Math.min(1, Math.max(0, depth / band)), m = 1 - Math.sqrt(1 - (1 - t) ** 2);  // round bevel
      d[i] = 128 - 127 * nx * Math.sign(px) * m; d[i + 1] = 128 - 127 * ny * Math.sign(py) * m; d[i + 2] = 128; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const id = 'lens-' + key, f = document.createElementNS(NS, 'filter');
    f.id = id;
    for (const [k, v] of Object.entries({ x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(k, v);
    f.innerHTML = `<feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="${push * 2}" xChannelSelector="R" yChannelSelector="G"/>`;
    svg.append(f);
    made.set(key, `url(#${id})`);
    return made.get(key);
  }

  const sized = new ResizeObserver(list => list.forEach(({ target: e }) => {
    const w = e.offsetWidth, h = e.offsetHeight; if (!w || !h) return;
    const r = Math.round(Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, w / 2, h / 2));
    e.style.setProperty('--lens', lens(w, h, getComputedStyle(e).borderTopLeftRadius.includes('%') ? Math.floor(Math.min(w, h) / 2) : r));
    e.classList.add('lens');
  }));
  const PICK = '.nav,.dash,.merch span,.post i,.box-x,.end .btn.white', seen = new WeakSet();
  const scan = () => document.querySelectorAll(PICK).forEach(e => { if (!seen.has(e)) { seen.add(e); sized.observe(e); } });
  scan();
  // Merchandise and posters are redrawn when the language or gift changes.
  ['#merch', '#tri', '#strip'].forEach(s => new MutationObserver(scan).observe(document.querySelector(s), { childList: true, subtree: true }));
})();
