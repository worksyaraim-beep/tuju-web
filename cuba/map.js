'use strict';
/* The live city map behind Home and Map: drag, flick, pinch, wheel and double-tap; tap to name a place. */
const City = (() => {
  const INK = { ground: '#ffffff', block: '#e6eef6', house: '#cddae8', tower: '#b6c8db', road: '#ffffff', park: '#b3e8ad', walk: '#def6da', water: '#8dd3fb', highway: '#ffefc2', kerb: '#d3c48c', text: '#34506e', halo: '#f7fbfe', shade: '#9fb2c6' };
  const SPOTS = [['KUALA LUMPUR', 177, 205, 14, 'a'], ['Bukit Bintang', 253, 326, 12], ['KLCC', 325, 228, 12], ['Jalan Sultan Ismail', 240, 274, 10, 'l'], ['Jalan Raja Chulan', 79, 372, 10, 'l'], ['KL Forest Eco Park', 147, 291, 9.5], ['Kampung Baru', 232, 14, 12], ['Chow Kit', 52, -92, 12], ['Titiwangsa', 288, -178, 12], ['Masjid Jamek', -62, 268, 12], ['Perdana Botanical Gardens', -227, 480, 11], ['Merdeka 118', 148, 540, 12], ['Pudu', 338, 640, 12], ['TRX', 462, 430, 12], ['Jalan Ampang', 520, 167, 10, 'l'], ['Ampang', 690, 60, 12], ['KL Sentral', -52, 700, 12], ['Brickfields', -20, 790, 12], ['Bangsar', -370, 800, 12], ['Cheras', 680, 780, 12], ['Sentul', -190, -260, 12], ['Setapak', 560, -300, 12]];
  const HOME = [201, 437], YOU = [201.5, 390], MIN = .75, MAX = 3.2;
  let d, tiles = [], P = {}, routes = [], bounds = [0, 0, 1, 1];
  const cam = { x: 201, y: 437, z: 1 }, still = matchMedia('(prefers-reduced-motion: reduce)');
  let target = null, pull = [0, 0, 0], vx = 0, vy = 0, last = 0, pin = null, on = true, cv, g, W = 402, H = 874, pale = 0, paleTo = 0, lang = s => s;
  const line = v => { const p = new Path2D(); for (let i = 0; i < v.length - 1; i += 2) p.lineTo(v[i], v[i + 1]); return p; };
  const shape = v => { const p = line(v); p.closePath(); return p; };
  const soft = (v, r) => { const p = new Path2D(), n = v.length / 2; p.moveTo((v[2 * n - 2] + v[0]) / 2, (v[2 * n - 1] + v[1]) / 2); for (let i = 0; i < n; i++) { const j = (i + 1) % n; p.arcTo(v[2 * i], v[2 * i + 1], v[2 * j], v[2 * j + 1], r); } p.closePath(); return p; };
  const box = v => { let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (let i = 0; i < v.length; i += 2) { a = Math.min(a, v[i]); c = Math.max(c, v[i]); b = Math.min(b, v[i + 1]); e = Math.max(e, v[i + 1]); } return [a, b, c, e]; };
  async function load(url) {
    d = await (await fetch(url)).json(); bounds = d.bounds; const grid = new Map();
    const put = (v, k, p) => { const b = box(v), key = Math.floor(((b[1] + b[3]) / 2 - bounds[1]) / 150) * 1000 + Math.floor(((b[0] + b[2]) / 2 - bounds[0]) / 150);
      let t = grid.get(key); if (!t) grid.set(key, t = { b: [...b], blocks: new Path2D(), houses: new Path2D(), towers: new Path2D(), shapes: [] });
      t.b = [Math.min(t.b[0], b[0]), Math.min(t.b[1], b[1]), Math.max(t.b[2], b[2]), Math.max(t.b[3], b[3])]; t[k].addPath(p); if (k !== 'blocks') t.shapes.push([b, p]); };
    d.blocks.forEach(v => put(v, 'blocks', soft(v, 4))); d.buildings.forEach(v => put(v, 'houses', shape(v))); d.towers.forEach(v => put(v, 'towers', shape(v)));
    tiles = [...grid.values()];
    P.green = new Path2D(); d.lawns.forEach(v => P.green.addPath(soft(v, 4))); d.parks.forEach(p => P.green.roundRect(...p, 18));
    P.walks = new Path2D(); d.paths.forEach(v => P.walks.addPath(line(v))); P.roads = new Path2D(); d.roads.forEach(v => P.roads.addPath(line(v)));
    P.river = line(d.river); P.brook = line(d.brook); P.highway = line(d.highway); P.lake = new Path2D(); const l = d.lake; P.lake.ellipse(l[0] + l[2] / 2, l[1] + l[3] / 2, l[2] / 2, l[3] / 2, 0, 0, 7);
    routes = [d.highway, ...d.roads].map(v => { const m = [0]; for (let i = 2; i < v.length; i += 2) m.push(m.at(-1) + Math.hypot(v[i] - v[i - 2], v[i + 1] - v[i - 1])); return { v, m, len: m.at(-1) }; });
    draw(Date.now() / 1000 % 1e6);
  }
  const at = (r, s) => { let i = 1; while (i < r.m.length - 1 && r.m[i] <= s) i++; const t = (s - r.m[i - 1]) / Math.max(.01, r.m[i] - r.m[i - 1]), a = 2 * i - 2, v = r.v; return [v[a] + (v[a + 2] - v[a]) * t, v[a + 1] + (v[a + 3] - v[a + 1]) * t, Math.atan2(v[a + 3] - v[a + 1], v[a + 2] - v[a])]; };
  // the still part is kept in a picture of its own and only drawn again when the camera moves
  const back = document.createElement('canvas'), bg = back.getContext('2d'); let key = '';
  function city(k, seen) {
    const c = bg, z = cam.z; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = INK.ground; c.fillRect(0, 0, back.width, back.height);
    c.setTransform(k * z, 0, 0, k * z, k * (201 - cam.x * z), k * (437 - cam.y * z)); c.lineCap = c.lineJoin = 'round';
    const T = tiles.filter(t => t.b[0] < seen[2] && t.b[2] > seen[0] && t.b[1] < seen[3] && t.b[3] > seen[1]);
    const S = (p, w, s) => { c.lineWidth = w; c.strokeStyle = s; c.stroke(p); }, F = (p, s) => { c.fillStyle = s; c.fill(p); };
    T.forEach(t => F(t.blocks, INK.block)); S(P.river, 36, INK.park); S(P.brook, 22, INK.park); S(P.river, 25, INK.water); S(P.brook, 13, INK.water); S(P.roads, 12, INK.road); S(P.highway, 22, INK.kerb); S(P.highway, 17, INK.highway);
    F(P.green, INK.park); F(P.lake, INK.water); S(P.walks, 1.6, INK.walk);
    const tall = Math.min(1, Math.max(0, (z - 1.1) / .7));
    if (tall > 0) { c.save(); c.translate(.7 * tall, 1.3 * tall); T.forEach(t => { c.globalAlpha = .6 * tall; F(t.houses, INK.shade); c.globalAlpha = .8 * tall; F(t.towers, INK.shade); }); c.restore(); }
    T.forEach(t => { F(t.houses, INK.house); F(t.towers, INK.tower); });
    if (pin && pin.shape) F(pin.shape, '#0a6fd6');
  }
  function draw(now) {
    if (!d) { g.fillStyle = INK.block; g.fillRect(0, 0, cv.width, cv.height); return; } const k = cv.width / W, z = cam.z, x0 = 201 - cam.x * z, y0 = 437 - cam.y * z;
    const seen = [-x0 / z, -y0 / z, (W - x0) / z, (H - y0) / z], id = [cam.x.toFixed(2), cam.y.toFixed(2), z.toFixed(4), cv.width, pin && pin.name].join();
    if (id !== key) { key = id; if (back.width !== cv.width || back.height !== cv.height) { back.width = cv.width; back.height = cv.height; } city(k, seen); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(k * z, 0, 0, k * z, k * x0, k * y0);
    if (!still.matches) routes.forEach((r, i) => { const fast = !i, gap = fast ? 120 : 210, pace = fast ? 26 : 11 + i * 7 % 6, n = Math.floor(r.len / gap);
      for (let q = 0; q < n; q++) for (const way of [1, -1]) { let s = (now * pace + q * gap + i * 53 + (way < 0 ? gap * .45 : 0)) % (n * gap); if (way < 0) s = n * gap - s; const [x, y, a] = at(r, s); if (x < seen[0] - 10 || x > seen[2] + 10 || y < seen[1] - 10 || y > seen[3] + 10) continue;
        g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = (i + q) % 6 === 0 ? '#0a6fd6' : '#9db0c4'; g.beginPath(); g.roundRect(-2.6, (fast ? 3.4 : 2.4) * way - 1.3, 5.2, 2.6, 1.2); g.fill(); g.restore(); } });
    g.setTransform(k, 0, 0, k, 0, 0); const yx = YOU[0] * z + x0, yy = YOU[1] * z + y0, beat = still.matches ? .45 : now / 2.4 % 1;
    const ring = (r, o, c = '15,116,209') => { g.fillStyle = `rgba(${c},${o})`; g.beginPath(); g.arc(yx, yy, r, 0, 7); g.fill(); };
    ring(23, .16); ring(14 + 25 * beat, .2 * (1 - beat)); ring(11, 1, '255,255,255'); ring(7.3, 1);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const put = (s, x, y, size, w) => { g.font = `${w} ${size}px ${FONT}`; g.lineWidth = 3; g.strokeStyle = INK.halo; g.strokeText(s, x, y); g.fillStyle = INK.text; g.fillText(s, x, y); };
    SPOTS.forEach(([n, x, y, s, t]) => { if (z < .9 && t === 'l') return; const X = x * z + x0, Y = y * z + y0; if (X > -90 && X < W + 90 && Y > -20 && Y < H + 20) put(lang(n), X, Y, s, t === 'l' ? 500 : 600); });
    put(lang('You are here'), yx, yy + 40, 11, 600);
    const f = g.createLinearGradient(0, 0, 0, 140); f.addColorStop(0, 'rgba(247,251,254,.92)'); f.addColorStop(.5, 'rgba(247,251,254,.7)'); f.addColorStop(1, 'rgba(247,251,254,0)'); g.fillStyle = f; g.fillRect(0, 0, W, 140);
    if (pale > .003) { g.fillStyle = `rgba(237,245,251,${.32 * pale})`; g.fillRect(0, 0, W, H); }
    if (api.onmove) api.onmove(pin && [pin.x * z + x0, pin.y * z + y0, pin]);
  }
  const clamp = (x, y, z) => [Math.min(bounds[2] - (W - 201) / z, Math.max(bounds[0] + 201 / z, x)), Math.min(bounds[3] - (H - 437) / z, Math.max(bounds[1] + 437 / z, y))];
  function step(dt) {
    pale += (paleTo - pale) * (1 - Math.exp(-10 * dt));
    if (target) { const w = 6.5, go = (x, to, i) => { const q = x - to, e = Math.exp(-w * dt), h = pull[i] + w * q; pull[i] = (pull[i] - w * h * dt) * e; return to + (q + h * dt) * e; };
      cam.x = go(cam.x, target[0], 0); cam.y = go(cam.y, target[1], 1); cam.z = Math.exp(go(Math.log(cam.z), Math.log(target[2]), 2));
      if (Math.hypot(cam.x - target[0], cam.y - target[1]) < .1 && Math.abs(cam.z - target[2]) < .0008) { [cam.x, cam.y, cam.z] = target; target = null; } return; }
    if (held) return; const z = Math.min(MAX, Math.max(MIN, cam.z)), b = 1 - Math.exp(-11 * dt); cam.z += (z - cam.z) * b;
    cam.x -= vx * dt / cam.z; cam.y -= vy * dt / cam.z; const c = clamp(cam.x, cam.y, cam.z), off = Math.hypot(c[0] - cam.x, c[1] - cam.y), s = Math.exp(-(off > .5 ? 14 : 3.4) * dt); vx *= s; vy *= s; cam.x += (c[0] - cam.x) * b; cam.y += (c[1] - cam.y) * b;
  }
  let held = false, raf = 0;
  function tick(t) { raf = requestAnimationFrame(tick); if (!on || document.hidden) { last = t; return; } const dt = Math.min(1 / 30, (t - last) / 1000 || 1 / 60); last = t; step(dt); draw(Date.now() / 1000 % 1e6); }
  const api = {
    HOME, cam, load, SPOTS,
    mount(c) { cv = c; g = cv.getContext('2d', { alpha: false }); if (!raf) raf = requestAnimationFrame(tick); },
    size(px) { cv.width = Math.round(W * px); cv.height = Math.round(H * px); key = ''; g.setTransform(1, 0, 0, 1, 0, 0); draw(Date.now() / 1000 % 1e6); },
    words(f) { lang = f; }, show(v, p) { on = v; paleTo = p ? 1 : 0; },
    grab() { target = null; vx = vy = 0; held = true; }, drop(x = 0, y = 0) { held = false; if (!still.matches) { vx = x; vy = y; } },
    pan(dx, dy) { const c = clamp(cam.x, cam.y, cam.z); cam.x -= dx / cam.z / (1 + Math.abs(cam.x - c[0]) / 18); cam.y -= dy / cam.z / (1 + Math.abs(cam.y - c[1]) / 18); },
    pinch(k, x, y) { target = null; const fx = (x - 201) / cam.z + cam.x, fy = (y - 437) / cam.z + cam.y; cam.z = Math.min(MAX * 1.15, Math.max(MIN * .9, cam.z * k)); cam.x = fx - (x - 201) / cam.z; cam.y = fy - (y - 437) / cam.z; },
    fly(x, y, z) { [x, y] = clamp(x, y, z); if (still.matches) { cam.x = x; cam.y = y; cam.z = z; return; } vx = vy = 0; pull = [0, 0, 0]; target = [x, y, z]; },
    zoomAt(x, y) { const z = cam.z > 2.6 ? 1 : Math.min(MAX, cam.z * 1.8), fx = (x - 201) / cam.z + cam.x, fy = (y - 437) / cam.z + cam.y; api.fly(fx - (x - 201) / z, fy - (y - 437) / z, z); },
    home() { pin = null; api.fly(...HOME, 1); }, unpin() { pin = null; },
    mark(x, y) { const X = (x - 201) / cam.z + cam.x, Y = (y - 437) / cam.z + cam.y; let s = null, m = 1e9; SPOTS.forEach(q => { if (q[4]) return; const r = Math.hypot(q[1] - X, q[2] - Y); if (r < m) { m = r; s = q; } });
      let sh = null, b = null; for (const t of tiles) if (X > t.b[0] && X < t.b[2] && Y > t.b[1] && Y < t.b[3]) for (const [q, p] of t.shapes) if (X > q[0] && X < q[2] && Y > q[1] && Y < q[3]) { sh = p; b = q; }
      pin = m < 34 ? { x: s[1], y: s[2] - 7, name: s[0], near: false, shape: null } : { x: b ? (b[0] + b[2]) / 2 : X, y: b ? b[1] : Y, name: s[0], near: true, shape: sh }; }
  };
  return api;
})();
