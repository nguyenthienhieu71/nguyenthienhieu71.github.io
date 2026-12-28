// What happens if nobody touches anything for a long time. Stars run out, then the last black hole
// evaporates the way Hawking said: slowly, then all at once, hotter the smaller it gets.
const WAIT = 150, TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const GONE = 46, SAID = 49;

export function createLast({ box, still, allowed }) {
  const canvas = box.querySelector('canvas'), g = canvas.getContext('2d');
  let idle = 0, T = -1, back = -1, w = 1, h = 1, stars = [], bits = [], from = [0, 0], px = null;
  function begin() {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight; canvas.width = w * d; canvas.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
    stars = Array.from({ length: Math.round(w * h / 5200) }, () => ({ x: R(0, w), y: R(0, h), s: R(.6, 1.9), end: 6 + 22 * Math.random() ** .7, c: Math.random() }));
    bits = []; T = 0; back = -1; box.hidden = false; box.classList.remove('said');
  }
  function stop() { T = -1; back = -1; idle = 0; box.hidden = true; box.classList.remove('said'); }
  function wake(x = innerWidth / 2, y = innerHeight / 2) {
    idle = 0;
    if (T < 0 || back >= 0) return;
    from = [x, y]; back = 0; box.classList.remove('said');
  }
  // a hand resting on a mouse is not a decision
  addEventListener('pointermove', (e) => { if (px && Math.hypot(e.clientX - px[0], e.clientY - px[1]) < 5) return; px = [e.clientX, e.clientY]; wake(...px); }, { passive: true });
  addEventListener('pointerdown', (e) => wake(e.clientX, e.clientY), { passive: true });
  ['wheel', 'touchstart', 'scroll'].forEach((n) => addEventListener(n, () => wake(), { passive: true }));
  addEventListener('resize', () => { if (T >= 0) stop(); });
  addEventListener('keydown', (e) => { if (T > 4 && back < 0) { e.preventDefault(); e.stopImmediatePropagation(); } wake(); }, true);
  addEventListener('heatdeath', () => { if (T < 0 && !still()) begin(); });

  function draw(dt) {
    const veil = smooth(T / 14), cx = w / 2, cy = h / 2, m = Math.min(w, h);
    g.clearRect(0, 0, w, h);
    g.fillStyle = `rgba(2,1,5,${veil})`; g.fillRect(0, 0, w, h);
    for (const s of stars) {
      const left = s.end - T;
      if (left < 0) continue;
      // each reddens, swells a little, and is out
      const old = clamp(1 - left / 5), a = veil * (left < .5 ? left * 2 : 1) * (.55 + .3 * Math.sin(T * 2 + s.x));
      g.fillStyle = `rgba(255,${Math.round((225 + s.c * 20) - 150 * old)},${Math.round(190 + s.c * 60 - 165 * old)},${a})`;
      g.beginPath(); g.arc(s.x, s.y, s.s * (1 + old * 1.1), 0, TAU); g.fill();
    }
    const life = clamp((T - 18) / (GONE - 18)), r = m * .11 * Math.cbrt(1 - life), here = smooth((T - 8) / 6);
    if (here > 0 && T < GONE) {
      const hot = clamp(life ** 3), heat = hot < .5 ? [255, 90 + hot * 300, 40 + hot * 380] : [255 - (hot - .5) * 190, 240 - (hot - .5) * 50, 230 + (hot - .5) * 50], hue = (a) => `rgba(${heat.map(Math.round)},${a})`;
      const f = g.createRadialGradient(cx, cy, r * .9, cx, cy, r * 1.6 + m * .05 * (1 + hot * 2));
      f.addColorStop(0, hue(here * (.35 + hot * .6))); f.addColorStop(1, hue(0));
      g.fillStyle = f; g.fillRect(0, 0, w, h);
      g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
      g.strokeStyle = hue(here); g.lineWidth = 1.4 + hot * 1.6; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
      // pairs at the edge: one gets away, one does not
      if (T > 15) for (let n = dt * (10 + 260 * hot) + Math.random(); n > 1; n--) { const a = R(0, TAU), v = R(.05, .14) * m * (1 + hot * 2.4); bits.push({ a, r, v, t: 0, hue }, { a: a + R(-.05, .05), r, v: -v * .4, t: .55, hue }); }
    }
    if (T >= GONE && !bits.burst) { bits.burst = true; for (let i = 0; i < 260; i++) bits.push({ a: R(0, TAU), r: 0, v: R(.05, .9) * m, t: -R(0, .5), hue: (a) => `rgba(175,205,255,${a})` }); }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]; b.t += dt / 2.2; b.r = Math.max(0, b.r + b.v * dt);
      if (b.t > 1) { bits[i] = bits[bits.length - 1]; bits.pop(); continue; }
      const a = (1 - Math.max(0, b.t)) * (b.t < .55 || b.v > 0 ? .9 : .5), x = Math.cos(b.a), y = Math.sin(b.a);
      g.strokeStyle = b.hue(a); g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(cx + x * b.r, cy + y * b.r); g.lineTo(cx + x * (b.r + b.v * .035), cy + y * (b.r + b.v * .035)); g.stroke();
    }
    if (T > SAID) box.classList.add('said');
  }
  function dawn(dt) {
    back += dt / (T < 5 ? .5 : 1.7);
    if (back >= 1) return stop();
    const k = smooth(back), far = Math.hypot(w, h), r = k * far, veil = smooth(T / 14);
    g.clearRect(0, 0, w, h);
    g.fillStyle = `rgba(2,1,5,${veil})`; g.fillRect(0, 0, w, h);
    // a second beginning, from wherever you touched
    g.globalCompositeOperation = 'destination-out';
    const f = g.createRadialGradient(from[0], from[1], 0, from[0], from[1], r + 1);
    f.addColorStop(0, '#000'); f.addColorStop(.72, '#000'); f.addColorStop(1, 'transparent');
    g.fillStyle = f; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    const e = g.createRadialGradient(from[0], from[1], r * .55, from[0], from[1], r + 1), a = veil * (1 - k) * .8;
    e.addColorStop(0, 'rgba(255,190,120,0)'); e.addColorStop(.75, `rgba(255,225,185,${a})`); e.addColorStop(1, 'rgba(255,150,90,0)');
    g.fillStyle = e; g.fillRect(0, 0, w, h);
  }
  return {
    /** returns how much of the page is already gone, 0..1 */
    tick(dt) {
      if (T < 0) { idle = still() || !allowed() ? 0 : idle + dt; if (idle > WAIT) begin(); return 0; }
      if (still()) { stop(); return 0; }
      if (back >= 0) { dawn(dt); return 0; }
      T += dt;
      if (T < SAID + 4) draw(dt);
      return smooth(T / 14);
    },
  };
}
