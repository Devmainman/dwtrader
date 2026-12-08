// Home page hero: a vertical, bullish candlestick path filmed by a moving camera.
// One 2D canvas inside the hero's sticky stage (the hero only; the rest of the page is untouched).
// Candles are decorative (a seeded pattern, identical on every visit): each opens where the last one
// closed, the path zigzags side to side while trending up, with occasional red pullbacks.
// Scroll progress through the hero decides how many candles have formed. A camera follows the newest
// candle with a little lag, rolls gently and pushes in, then dives into the glow at the end of the hero.
// The camera's state is reported each frame (onCamera) so the page copy can move with the shot.
// Performance: nothing runs while the page is still; a frame is drawn only while easing toward the
// scroll position. No blur filters or shadows, one cached glow sprite.

const UP = [56, 236, 156];
const DOWN = [255, 84, 108];
const ACCENT = [255, 107, 44];
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Small deterministic RNG so the path is the same for everyone.
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Infinite bullish series in abstract units: price grows upward; x is a column that zigzags. */
function series(seed) {
  const r = rng(seed);
  const list = [];
  let price = 0, col = 0, dir = 1, run = 0, runLen = 6, pull = 0;
  const next = () => {
    if (pull <= 0 && r() < 0.2) pull = 1 + Math.floor(r() * 2.6);        // start a 1–3 candle pullback
    const bear = pull > 0;
    const body = bear ? 0.35 + r() * 0.75 : 0.55 + r() * 1.45 + (list.length && list[list.length - 1].bear ? 0.6 : 0); // rebound after a dip
    const o = price, c = bear ? o - body : o + body;
    const h = Math.max(o, c) + r() * 0.55, l = Math.min(o, c) - r() * 0.5;
    if (bear) pull--;
    list.push({ o, c, h, l, col, bear });
    price = c;
    col += dir; run++;                                                    // zigzag: walk sideways, then turn
    if (run >= runLen) { dir = -dir; run = 0; runLen = 4 + Math.floor(r() * 6); }
  };
  return { at(i) { while (list.length <= i) next(); return list[i]; } };
}

const START = 36;   // candles already formed when the page opens
const SPAN = 64;    // candles that form across the whole hero

export function createTrendPath(canvas, { mobile = false, reduced = false, onCamera } = {}) {
  const ctx = canvas.getContext('2d', { alpha: true });
  const near = series(20251208);
  const far = series(7331);
  let W = 0, H = 0, dpr = 1, L = null;
  let target = 0, prog = 0, raf = 0;   // hero progress 0..1 (target from scroll, prog eased)
  let camX = null;                      // camera x, lags behind the newest candle
  let glow = null;

  function layout() {
    const narrow = W < 768;
    return {
      narrow,
      unit: narrow ? Math.max(24, H * 0.038) : Math.max(28, H * 0.046),   // px per price unit
      sp: narrow ? Math.max(15, W * 0.042) : Math.min(26, Math.max(17, W * 0.0145)), // px between columns
      cx: narrow ? W * 0.5 : W * 0.72,                                     // centre of the zigzag
      span: narrow ? W * 0.34 : W * 0.19,                                  // swing either side
      ax: narrow ? W * 0.5 : W * 0.7,                                      // where the camera keeps the head
      ay: H * (narrow ? 0.38 : 0.44)
    };
  }

  function makeGlow() {
    const s = 220; const c = document.createElement('canvas'); c.width = c.height = s;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, rgba(ACCENT, 0.75)); gr.addColorStop(0.3, rgba(ACCENT, 0.24)); gr.addColorStop(1, rgba(ACCENT, 0));
    g.fillStyle = gr; g.fillRect(0, 0, s, s); return c;
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    L = layout(); camX = null;
    kick();
  }

  // Fold the wandering column into a band around the centre (soft triangle wave).
  const colX = (col, span, sp) => {
    const period = Math.max(4, Math.round((span * 2) / sp));
    const m = ((col % (2 * period)) + 2 * period) % (2 * period);
    const tri = m < period ? m : 2 * period - m;
    return (tri - period / 2) * sp;
  };

  /** Draws a series with its newest candle at (xOf(head), o.ay). Returns the head's x. */
  function drawSeries(s, h, o) {
    const iHead = Math.floor(h), f = h - iHead;
    const cur = s.at(iHead + 1);
    const live = f > 0 ? { o: cur.o, c: cur.o + (cur.c - cur.o) * f, h: cur.o + (cur.h - cur.o) * f, l: cur.o - (cur.o - cur.l) * f, col: cur.col } : null;
    const top = live || s.at(iHead);
    const base = top.c;
    const yOf = (p) => o.ay - (p - base) * o.unit;
    const xOf = (c) => o.cx + colX(c.col, o.span, o.sp);
    const bw = Math.max(4, o.sp * 0.6);
    const reach = o.reach;                                   // world px visible below the head
    const count = Math.ceil(reach / (o.unit * 0.5)) + 10;
    let from = Math.max(0, iHead - count);
    if (o.floor === 0) { // fade-out layout (phones): stop the path where the candles have fully faded
      let first = iHead;
      while (first > from && yOf(s.at(first - 1).c) - o.ay <= reach + 40) first--;
      from = first;
    }

    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const pathTo = () => {
      ctx.beginPath();
      for (let i = from; i <= iHead; i++) { const c = s.at(i); const x = xOf(c), y = yOf(c.c); if (i === from) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      if (live) ctx.lineTo(xOf(live), yOf(live.c));
    };
    pathTo(); ctx.strokeStyle = rgba(ACCENT, 0.1 * o.alpha); ctx.lineWidth = 10 * o.scale; ctx.stroke();
    pathTo(); ctx.strokeStyle = rgba(ACCENT, 0.75 * o.alpha); ctx.lineWidth = 1.8 * o.scale; ctx.stroke();

    const candle = (c, a) => {
      const col = c.c >= c.o ? UP : DOWN;
      const x = xOf(c), yo = yOf(c.o), yc = yOf(c.c);
      const by = Math.min(yo, yc), bh = Math.max(2, Math.abs(yc - yo));
      // soft glow: widening halos behind the body (cheap rectangles, no blur filters)
      ctx.fillStyle = rgba(col, 0.035 * a); ctx.fillRect(x - bw / 2 - 13, by - 13, bw + 26, bh + 26);
      ctx.fillStyle = rgba(col, 0.06 * a); ctx.fillRect(x - bw / 2 - 7, by - 7, bw + 14, bh + 14);
      ctx.fillStyle = rgba(col, 0.12 * a); ctx.fillRect(x - bw / 2 - 3, by - 3, bw + 6, bh + 6);
      ctx.fillStyle = rgba(col, 0.85 * a);
      ctx.fillRect(Math.round(x) - 0.75 * o.scale, yOf(c.h), 1.5 * o.scale, yOf(c.l) - yOf(c.h));
      ctx.fillStyle = rgba(col, a);
      ctx.fillRect(x - bw / 2, by, bw, bh);
    };
    for (let i = from; i <= iHead; i++) {
      const c = s.at(i);
      const dy = yOf(c.c) - o.ay;                           // 0 at the head, grows downward
      const fall = Math.max(0, 1 - dy / (reach + 40)) ** 0.9;
      const a = o.alpha * (o.floor + (1 - o.floor) * fall) * (fall > 0 ? 1 : 0);
      if (a > 0.01) candle(c, a);
    }
    if (live) candle(live, o.alpha);

    const hx = xOf(top);
    if (o.glow && glow) {
      const r = 120 * o.scale;
      ctx.globalAlpha *= o.alpha; ctx.drawImage(glow, hx - r, o.ay - r, r * 2, r * 2); ctx.globalAlpha /= o.alpha;
      ctx.fillStyle = rgba(ACCENT, 1);
      ctx.beginPath(); ctx.arc(hx, o.ay, 3.2 * o.scale, 0, Math.PI * 2); ctx.fill();
    }
    return hx;
  }

  // Camera over the hero: wide establishing shot → slow push-in with a gentle roll → dive at the end.
  const camera = (p) => ({
    zoom: 0.84 + 0.3 * smooth(0, 0.82, p) + 1.7 * smooth(0.82, 1, p) ** 2,
    roll: 0.032 * Math.sin(p * Math.PI * 1.5),
    fade: 1 - smooth(0.88, 1, p)
  });

  function draw() {
    const l = L;
    const cam = camera(prog);
    const h = START + prog * SPAN;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = cam.fade;
    if (cam.fade <= 0.001) { ctx.globalAlpha = 1; onCamera?.({ ...cam, dx: 0, p: prog }); return; }

    // far layer (desktop): softer camera = parallax depth
    if (!l.narrow) {
      const z = 1 + (cam.zoom - 1) * 0.35;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(W / 2, H / 2); ctx.rotate(cam.roll * 0.5); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
      drawSeries(far, 30 + prog * SPAN * 0.55, { scale: 0.6, alpha: 0.3, glow: false, cx: W * 0.9, span: W * 0.04, sp: l.sp * 0.6, unit: l.unit * 0.55, ay: H * 0.3, floor: 0.3, reach: H / z });
    }

    // near layer: the camera follows the head (with lag), rolls and pushes in around its anchor
    const z = cam.zoom;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.translate(l.ax, l.ay); ctx.rotate(cam.roll); ctx.scale(z, z);
    ctx.translate(-(camX ?? l.ax), -l.ay);
    // on phones the copy sits in the lower part, so the path fades out completely above it
    const hx = drawSeries(near, h, { scale: 1, alpha: 1, glow: true, cx: l.cx, span: l.span, sp: l.sp, unit: l.unit, ay: l.ay, floor: l.narrow ? 0 : 0.3, reach: l.narrow ? (H * 0.24) / z : (H - l.ay) / z + 60 });
    ctx.globalAlpha = 1;
    lastHx = hx;
    onCamera?.({ ...cam, dx: ((hx - (camX ?? hx)) * z), p: prog });
  }
  let lastHx = null;

  function frame() {
    raf = 0;
    prog += (target - prog) * (reduced ? 1 : 0.12);
    if (Math.abs(target - prog) < 0.0004) prog = target;
    draw();
    // camera x eases after the head; reduced motion locks it on
    if (lastHx != null) {
      if (camX == null || reduced) camX = lastHx;
      else { camX += (lastHx - camX) * 0.08; if (Math.abs(lastHx - camX) < 0.3) camX = lastHx; }
    }
    if (prog !== target || (lastHx != null && camX !== lastHx)) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  glow = makeGlow();
  resize();
  return {
    /** p: 0..1 progress through the hero. */
    setProgress(p) { const t = clamp(p, 0, 1); if (t !== target) { target = t; kick(); } },
    resize,
    dispose() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  };
}
