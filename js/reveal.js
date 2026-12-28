// Words that were inside the die. The page sets them as ordinary links; this reads where they landed,
// so that the light and the sparks can be made of exactly the same letters.

/** at: page elements to copy; returns the drawing, where it belongs, and a seat in it for every spark */
export function inscribe(links, vw, vh) {
  const m = Math.min(vw, vh), boxes = links.map((e) => e.getBoundingClientRect()), pad = m * .09;
  const x0 = Math.min(...boxes.map((b) => b.left)) - pad, x1 = Math.max(...boxes.map((b) => b.right)) + pad, y0 = Math.min(...boxes.map((b) => b.top)) - pad, y1 = Math.max(...boxes.map((b) => b.bottom)) + pad;
  if (!(x1 - x0 > pad * 2.5)) return null;
  const k = Math.min(2, 1600 / (x1 - x0)), W = Math.round((x1 - x0) * k), H = Math.round((y1 - y0) * k);
  const make = () => { const c = Object.assign(document.createElement('canvas'), { width: W, height: H }); return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const [a, g] = make(), [b, s] = make();
  links.forEach((e, i) => {
    const css = getComputedStyle(e), r = boxes[i];
    g.font = `${css.fontWeight} ${parseFloat(css.fontSize) * k}px ${css.fontFamily}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    const t = e.textContent.trim(), want = (r.width - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight)) * k, is = g.measureText(t).width;
    g.save(); g.translate((r.left + r.width / 2 - x0) * k, (r.top + r.height / 2 - y0) * k); g.scale(want / is, 1); g.fillText(t, 0, 0); g.restore();
  });
  // red: the letters. green: how near you are to one
  s.shadowColor = '#fff'; s.shadowBlur = m * .035 * k; s.shadowOffsetX = W * 2; s.drawImage(a, -W * 2, 0); s.drawImage(a, -W * 2, 0);
  const A = g.getImageData(0, 0, W, H), B = s.getImageData(0, 0, W, H), d = A.data, spots = [];
  for (let i = 0; i < d.length; i += 4) { const v = d[i + 3]; if (v > 130) spots.push(i / 4); d[i] = v; d[i + 1] = B.data[i + 3]; d[i + 2] = 0; d[i + 3] = 255; }
  if (!spots.length) return null;
  g.putImageData(A, 0, 0);
  return {
    pic: a, at: [(vh / 2 - (y0 + y1) / 2) / m, (x1 - x0) / 2 / m, (y1 - y0) / 2 / m],
    seats(n) {
      const out = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        const q = spots[Math.floor(Math.random() * spots.length)], x = (q % W + Math.random()) / k + x0, y = (Math.floor(q / W) + Math.random()) / k + y0;
        out.set([(x - vw / 2) / m, (vh / 2 - y) / m, (x - x0) / (x1 - x0), Math.random()], i * 4);
      }
      return out;
    },
  };
}
