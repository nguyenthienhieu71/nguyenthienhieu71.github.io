// Words have mass here. Each letter falls toward a point on its own: the near ones first,
// drawn out along the way and turning redder, until the hole has them. Run backwards, it is an arrival.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function split(el, letters) {
  const text = el.textContent.normalize('NFC');
  el.replaceChildren();
  let host = el;
  if (letters) {
    // the sentence stays whole for anyone listening to it
    const whole = Object.assign(document.createElement('span'), { className: 'sr', textContent: text });
    host = Object.assign(document.createElement('span'), { ariaHidden: 'true' });
    host.setAttribute('aria-hidden', 'true');
    el.append(whole, host);
  }
  const bits = [];
  text.split(/(\s+)/).forEach((word) => {
    if (!word.trim()) { if (word) host.append(' '); return; }
    const w = Object.assign(document.createElement('span'), { className: 'w' });
    if (letters) for (const ch of word) { const l = Object.assign(document.createElement('span'), { className: 'l', textContent: ch }); w.append(l); bits.push(l); }
    else { w.textContent = word; bits.push(w); }
    host.append(w);
  });
  return bits;
}

const HEAT = ['', '#ffe3c4', '#ffc58d', '#ff9f57', '#ff7a35', '#f0562a', '#c93624', '#8f1f22'];

/** Moves a set of elements between where they belong (0) and a point (1). */
export function flock(find, { root, spread = .9, swirl = 1.5, red = true, idle = 0 }) {
  let bits = [], was = -1, wasX = 0, wasY = 0;
  return {
    find() { bits.forEach((b) => { b.el.style.cssText = ''; }); bits = find().map((el) => ({ el, x: 0, y: 0, far: 0, heat: 0 })); was = -1; },
    measure() {
      const stop = root();
      bits.forEach((b) => {
        let x = b.el.offsetWidth / 2, y = b.el.offsetHeight / 2, e = b.el;
        while (e && e !== stop) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
        b.x = x; b.y = y;
      });
      was = -1;
    },
    /** k: 0 at rest .. 1 swallowed; px, py: the point; ox, oy: where the root is on screen */
    set(k, px, py, ox, oy, clock, calm) {
      const live = idle && !calm && k < 1;
      if (k === was && !live && (k === 0 || k === 1 || (px - ox === wasX && py - oy === wasY))) return;
      was = k; wasX = px - ox; wasY = py - oy;
      let max = 1;
      bits.forEach((b) => { b.dx = b.x - wasX; b.dy = b.y - wasY; b.far = Math.hypot(b.dx, b.dy); max = Math.max(max, b.far); });
      for (const b of bits) {
        const g = clamp(k * (1 + spread) - spread * b.far / max), s = b.el.style;
        if (g <= 0 && !live) { if (b.on) { s.transform = ''; s.opacity = ''; s.visibility = ''; s.color = ''; b.on = false; b.heat = 0; } continue; }
        b.on = true;
        if (g >= .985) { s.visibility = 'hidden'; continue; }
        const go = g * g * (1.6 - .6 * g), a = swirl * go, c = Math.cos(a), n = Math.sin(a), left = 1 - go;
        // a slow breath of the tide, travelling outward
        const tug = live ? Math.pow(Math.max(0, Math.sin(clock * 1.15 - b.far / 210)), 6) * idle * clamp(1.25 - b.far / 900, .15, 1) : 0;
        const x = (b.dx * c - b.dy * n) * left - b.dx / (b.far || 1) * tug, y = (b.dx * n + b.dy * c) * left - b.dy / (b.far || 1) * tug;
        const th = Math.atan2(y, x), long = 1 + Math.sin(Math.min(1, g * 1.15) * Math.PI) * 1.9 + tug * .006, thin = Math.max(.02, Math.pow(left, .75)) * (1 - .25 * Math.sin(g * Math.PI));
        const size = 1 - go * .55;
        s.visibility = '';
        s.transform = `translate(${(x - b.dx).toFixed(1)}px,${(y - b.dy).toFixed(1)}px) rotate(${th.toFixed(3)}rad) scale(${(long * size).toFixed(3)},${thin.toFixed(3)}) rotate(${(a * .7 - th).toFixed(3)}rad)`;
        s.opacity = g > .8 ? ((1 - g) / .185).toFixed(2) : '';
        const heat = red ? Math.min(7, Math.round(g * 9)) : 0;
        if (heat !== b.heat) { b.heat = heat; s.color = HEAT[heat]; }
      }
    },
  };
}
