// Everything out here that goes on whether or not anyone is watching. One 2D canvas between space and the words.
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const R = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const FLOTSAM = ['junk-mug', 'junk-laptop', 'junk-disc', 'junk-keys', 'junk-clock', 'junk-sat', 'astro-cat', 'astro-robot', 'astro-diver', 'astro-bones', 'astro-dragon', 'astro-octo', 'astro-paper', 'astro-pixel', 'astro-maple', 'astro-stars'];

export function life(canvas, { swallowed }) {
  const g = canvas.getContext('2d');
  let w = 1, h = 1, m = 1, few = false;
  const pics = {};
  const pic = (n) => {
    if (!pics[n]) { const p = pics[n] = new Image(); p.src = `img/${n}.webp`; p.decode().then(() => { p.ok = true; }, () => {}); }
    return pics[n].ok ? pics[n] : null;
  };

  /* ---------- rocks that lost their orbit ---------- */
  const rock = (r = R(.75, 1.25)) => {
    const n = 7 + Math.floor(R(4));
    return { r, a: R(TAU), s: R(.006, .019), spin: R(TAU), w: R(-1.5, 1.5), tilt: R(.3, .5), pts: Array.from({ length: n }, (_, i) => [i / n * TAU + R(-.2, .2), R(.72, 1.1)]), trail: [] };
  };
  let rocks = [];
  function drawRocks(dt, k, c, reach) {
    const cr = Math.cos(.32), sr = Math.sin(-.32);
    for (let i = 0; i < rocks.length; i++) {
      const o = rocks[i];
      o.a += dt * .34 / Math.pow(Math.max(o.r, .1), 1.5);
      o.r -= dt * (.012 + .012 / Math.max(o.r, .12));
      o.spin += o.w * dt;
      const x0 = Math.cos(o.a) * o.r, y0 = Math.sin(o.a) * o.r * o.tilt, x = c.x + (x0 * cr - y0 * sr) * m * reach, y = c.y + (x0 * sr + y0 * cr) * m * reach;
      const near = clamp((.46 - o.r) / .3), behind = Math.sin(o.a) < 0 && Math.hypot(x - c.x, y - c.y) < .2 * m * reach;
      o.trail.push(x, y); if (o.trail.length > 28) o.trail.splice(0, 2);
      if (o.r < .15) { rocks[i] = rock(1.25); swallowed(); continue; }
      if (behind) continue;
      // hot dust peels off as it falls
      if (near > .02) {
        g.lineCap = 'round';
        for (let j = 2; j < o.trail.length; j += 2) {
          g.strokeStyle = `rgba(255,${120 + j * 4},70,${near * j / o.trail.length * .7 * k})`; g.lineWidth = o.s * m * reach * j / o.trail.length * 1.2;
          g.beginPath(); g.moveTo(o.trail[j - 2], o.trail[j - 1]); g.lineTo(o.trail[j], o.trail[j + 1]); g.stroke();
        }
      }
      const n = o.trail.length, dir = n > 3 ? Math.atan2(y - o.trail[n - 4], x - o.trail[n - 3]) : 0, size = o.s * m * reach * (1 - near * .35);
      g.save();
      g.globalAlpha = k * clamp((1.25 - o.r) * 8);
      g.translate(x, y); g.rotate(dir); g.scale(1 + near * 2.4, 1 - near * .5); g.rotate(o.spin);
      const shape = (q, dx = 0, dy = 0) => { g.beginPath(); o.pts.forEach(([a, r], j) => g[j ? 'lineTo' : 'moveTo'](Math.cos(a) * r * size * q + dx, Math.sin(a) * r * size * q + dy)); g.closePath(); };
      shape(1); g.fillStyle = '#2c2430'; g.fill(); g.lineWidth = 2; g.strokeStyle = near > .3 ? '#ff9a4a' : '#08060c'; g.stroke();
      shape(.62, size * .16, -size * .16); g.fillStyle = near > .3 ? '#ffb066' : '#7a5a55'; g.fill();
      g.restore();
    }
  }

  /* ---------- comets ---------- */
  const comets = [];
  let nextComet = 2.5;
  function drawComets(dt, k) {
    nextComet -= dt;
    if (nextComet < 0 && k > .3) {
      nextComet = R(2.2, 5.5);
      const right = Math.random() < .5, a = R(.25, .6);
      comets.push({ x: right ? w * R(.5, 1.1) : w * R(-.1, .5), y: -30, vx: (right ? -1 : 1) * Math.cos(a) * m * R(.8, 1.3), vy: Math.sin(a) * m * R(.8, 1.3), t: 0, l: R(.12, .3), s: R(1.4, 3.2) });
    }
    for (let i = comets.length - 1; i >= 0; i--) {
      const c = comets[i];
      c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt;
      if (c.y > h + 200 || c.x < -400 || c.x > w + 400) { comets.splice(i, 1); continue; }
      const tx = c.x - c.vx * c.l, ty = c.y - c.vy * c.l, f = g.createLinearGradient(c.x, c.y, tx, ty);
      f.addColorStop(0, `rgba(255,246,228,${k})`); f.addColorStop(.25, `rgba(255,200,150,${k * .5})`); f.addColorStop(1, 'rgba(160,140,255,0)');
      g.strokeStyle = f; g.lineWidth = c.s; g.lineCap = 'round';
      g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(tx, ty); g.stroke();
    }
  }

  /* ---------- out of the wormhole, straight at you ---------- */
  let sparks = [];
  const things = [];
  let nextThing = 1, lastThing = -1;
  function drawTunnel(dt, k, rush) {
    const cx = w / 2, cy = h / 2;
    g.lineCap = 'round';
    for (const s of sparks) {
      const z0 = s.z;
      s.z -= dt * (.28 + rush) * s.v;
      if (s.z < .05) { s.z = 1; s.a = R(TAU); continue; }
      s.a += dt * .12;
      const p = (z) => [cx + Math.cos(s.a) * s.o * m / z, cy + Math.sin(s.a) * s.o * m / z], [x, y] = p(s.z), [x2, y2] = p(Math.min(1, z0 + .035 + rush * .05));
      g.strokeStyle = `hsla(${s.h},100%,82%,${k * clamp((1 - s.z) * 1.4) * .8})`; g.lineWidth = clamp(.9 / s.z, .6, 4);
      g.beginPath(); g.moveTo(x2, y2); g.lineTo(x, y); g.stroke();
    }
    nextThing -= dt;
    if (nextThing < 0 && k > .5) {
      nextThing = R(1.6, 3.2);
      let n; do n = Math.floor(R(FLOTSAM.length)); while (n === lastThing);
      lastThing = n;
      // to the sides, where there are no words
      things.push({ n: FLOTSAM[n], a: (Math.random() < .5 ? 0 : Math.PI) + R(-.5, .5), z: 1, o: R(.13, .19), turn: R(TAU), w: R(-1.2, 1.2) });
    }
    for (let i = things.length - 1; i >= 0; i--) {
      const t = things[i], p = pic(t.n);
      t.z -= dt * (.17 + rush * .5) * (.35 + t.z); t.turn += t.w * dt;
      if (t.z < .09) { things.splice(i, 1); continue; }
      if (!p) continue;
      const size = m * (t.n[0] === 'a' ? .058 : .042) / t.z, x = cx + Math.cos(t.a) * t.o * m / t.z * Math.max(1, w / h * .62), y = cy + Math.sin(t.a) * t.o * m / t.z;
      g.save(); g.globalAlpha = k * clamp((1 - t.z) * 3) * clamp((t.z - .09) * 14); g.translate(x, y); g.rotate(t.turn);
      g.drawImage(p, -size / 2, -size / 2 * p.height / p.width, size, size * p.height / p.width); g.restore();
    }
  }

  /* ---------- charge running along the pulsar's field ---------- */
  let charges = [];
  function drawField(dt, k, c, clock) {
    const ax = axis(clock), len = Math.hypot(ax.x, ax.y), ux = ax.x / len, uy = ax.y / len;
    for (const q of charges) {
      q.t += dt * q.v;
      if (q.t > 1) { q.t = 0; q.L = R(.24, 1.05); q.side = Math.random() < .5 ? 1 : -1; }
      const th = .35 + q.t * (Math.PI - .7), at = (t) => { const r = q.L * Math.sin(t) ** 2, a = Math.cos(t) * r, b = Math.sin(t) * r * q.side; return [c.x + (ux * a - uy * b) * m * c.zoom, c.y - (uy * a + ux * b) * m * c.zoom, r]; };
      const [x, y, r] = at(th), [x2, y2] = at(th - .09);
      if (r < .13) continue;
      g.strokeStyle = `rgba(190,225,255,${k * .9 * Math.sin(q.t * Math.PI)})`; g.lineWidth = q.s; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x2, y2); g.lineTo(x, y); g.stroke();
    }
    // each time a beam comes round, a ring goes out
    const turn = Math.floor(clock * 1.7 / TAU + .25);
    if (turn !== rings.turn) { rings.turn = turn; rings.push(0); }
    for (let i = rings.length - 1; i >= 0; i--) {
      rings[i] += dt * .42;
      if (rings[i] > 1.3) { rings.splice(i, 1); continue; }
      g.strokeStyle = `rgba(140,180,255,${k * .34 * (1 - rings[i] / 1.3)})`; g.lineWidth = 2;
      g.beginPath(); g.arc(c.x, c.y, (.12 + rings[i]) * m * c.zoom, 0, TAU); g.stroke();
    }
  }
  const rings = [];

  /* ---------- embers of the first morning ---------- */
  let embers = [];
  function drawEmbers(dt, k, c) {
    for (const e of embers) {
      e.t += dt / e.life;
      if (e.t > 1) { e.t = 0; e.a = R(TAU); e.r = R(.04, .5); }
      e.r += dt * .055 * (1 - e.t * .6); e.a += dt * e.w;
      const x = c.x + Math.cos(e.a) * e.r * m * 1.3, y = c.y + Math.sin(e.a) * e.r * m, f = Math.sin(e.t * Math.PI) * k * (.6 + .4 * Math.sin(e.t * 40 + e.a * 9));
      g.fillStyle = `hsla(${e.h},100%,74%,${f * .22})`; g.beginPath(); g.arc(x, y, e.s * 3.4, 0, TAU); g.fill();
      g.fillStyle = `hsla(${e.h},100%,86%,${f})`; g.beginPath(); g.arc(x, y, e.s, 0, TAU); g.fill();
    }
  }

  return {
    resize(vw, vh, dpr) {
      w = vw; h = vh; m = Math.min(w, h); few = vw < 900;
      const d = Math.min(dpr, few ? 1.25 : 1.5);
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
      g.setTransform(d, 0, 0, d, 0, 0);
      const n = few ? .45 : 1;
      rocks = Array.from({ length: Math.round(15 * n) }, () => rock(R(.25, 1.25)));
      sparks = Array.from({ length: Math.round(70 * n) }, () => ({ a: R(TAU), z: R(.06, 1), o: R(.05, .16), v: R(.6, 1.5), h: R(190, 275) }));
      charges = Array.from({ length: Math.round(80 * n) }, () => ({ t: R(), L: R(.24, 1.05), side: Math.random() < .5 ? 1 : -1, v: R(.14, .34), s: R(1.2, 2.8) }));
      embers = Array.from({ length: Math.round(75 * n) }, () => ({ t: R(), a: R(TAU), r: R(.04, .8), life: R(5, 11), s: R(1, 2.8), h: R(12, 46), w: R(-.05, .05) }));
    },
    clear() { g.clearRect(0, 0, w, h); },
    /** k: how present each place is; at: where its subject sits on screen */
    draw(dt, clock, { hole, worm, star, bang, holeAt, reach, starAt, bangAt, rush }) {
      g.clearRect(0, 0, w, h);
      if (hole > .01) drawRocks(dt, hole, holeAt, reach);
      const open = Math.max(hole, star * .9, bang);
      if (open > .01) drawComets(dt, open);
      if (worm > .01) drawTunnel(dt, worm, rush);
      if (star > .01) drawField(dt, star, starAt, clock);
      if (bang > .01) drawEmbers(dt, bang, bangAt);
      g.globalAlpha = 1;
    },
  };
}

// The pulsar's magnetic axis on screen, y up. The shader turns by the same clock.
export function axis(clock) {
  const ph = clock * 1.7, x = Math.sin(.62) * Math.cos(ph), y = Math.cos(.62), c = Math.cos(.38), s = Math.sin(.38);
  return { x: c * x - s * y, y: s * x + c * y };
}
