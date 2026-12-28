// The words the two hands hold. Each address is set in three rows inside an oval the shape of a palm;
// the scene lays that drawing on the skin of the hand, so it bends, tilts and closes with it.

// the oval, in the hand's own measure: half its width, half its height, where its middle is, how much it narrows
export const OVAL = { a: .345, b: .232, x: .035, k: .50 };
export const cut = (el) => { const t = el.textContent.trim(), at = [0, ...el.dataset.cut.split(',').map(Number), t.length]; return at.slice(1).map((z, i) => t.slice(at[i], z)); };

/** rows: the lines for each hand; returns the drawing and a seat in it for every spark */
export function inscribe(rows, family) {
  const W = 1024, H = Math.round(W * OVAL.b / OVAL.a), full = () => { const c = Object.assign(document.createElement('canvas'), { width: W * 2, height: H }); return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const [a, g] = full(), [, s] = full(), [, h] = full(), wide = [.90, .95, .90], tall = H / 3.25;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.font = `800 ${Math.round(tall)}px ${family}`;
  rows.forEach((lines, side) => lines.forEach((t, i) => {
    g.save(); g.translate(W * (side + .5), H * .5 + (i - 1) * tall * 1.03 + tall * .30);
    g.scale(Math.min(1.5, W * wide[i] / g.measureText(t).width), 1.12); g.fillText(t, 0, 0); g.restore();
  }));
  // red: the letters. green: how near you are to one. blue: how deep inside a stroke, which is what makes them round
  h.filter = 'blur(8px)'; h.drawImage(a, 0, 0);
  s.shadowColor = '#fff'; s.shadowBlur = 60; s.shadowOffsetX = W * 4; s.drawImage(a, -W * 4, 0); s.drawImage(a, -W * 4, 0);
  const A = g.getImageData(0, 0, W * 2, H), B = s.getImageData(0, 0, W * 2, H).data, D = h.getImageData(0, 0, W * 2, H).data, d = A.data, spots = [];
  for (let i = 0; i < d.length; i += 4) { const v = d[i + 3]; if (v > 130) spots.push(i / 4); d[i] = v; d[i + 1] = B[i + 3]; d[i + 2] = D[i + 3]; d[i + 3] = 255; }
  if (!spots.length) return null;
  g.putImageData(A, 0, 0);
  return {
    pic: a,
    // where each letter lies once the hands are held out as `o` says
    seats(n, o) {
      const out = new Float32Array(n * 4), C = Math.cos(o.a), Z = Math.sin(o.a);
      for (let i = 0; i < n; i++) {
        const q = spots[Math.floor(Math.random() * spots.length)], px = q % (W * 2) + Math.random(), side = px >= W ? 1 : 0, sg = side ? -1 : 1, X = (px - W * side) / W * 2 - 1, Y = 1 - (Math.floor(q / (W * 2)) + Math.random()) / H * 2;
        const x = sg * X * OVAL.a + OVAL.x, y = Y * OVAL.b * Math.sqrt(1 - OVAL.k * X * X), P = side ? o.r : o.l;
        out.set([P[0] + o.s * sg * (x * C - y * Z), P[1] + o.s * (x * Z + y * C), (X + 1) / 2, side + Math.random() * .99], i * 4);
      }
      return out;
    },
  };
}

/** Whether each link is being pointed at, eased. The words themselves are drawn in the scene; the links are there to be pressed. */
export function charm(links, { still, wake }) {
  const all = links.map((el) => {
    const o = { on: false, hov: 0 }, set = (on) => () => { o.on = on; wake(); };
    el.addEventListener('pointerenter', set(true)); el.addEventListener('pointerleave', set(false));
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) set(true)(); }); el.addEventListener('blur', set(false));
    return o;
  });
  return {
    level: () => all.map((o) => o.hov),
    step(dt) { all.forEach((o) => { o.hov = still() ? +o.on : Math.abs(o.on - o.hov) < .002 ? +o.on : o.hov + (o.on - o.hov) * (1 - Math.exp(-dt * 6)); }); },
  };
}
