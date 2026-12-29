// The Hiếu with four directions to fall in. His home is a real tesseract: sixteen corners, turned in four
// dimensions and flattened twice, once out of w and once onto the screen. A tesseract has eight rooms, and he
// is in all of them. Every few seconds he turns half way round through w, which is how a left hand becomes a right one.
const smooth = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
const CORNERS = Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].map((b) => (i >> b & 1 ? 1 : -1)));
const EDGES = CORNERS.flatMap((_, i) => [1, 2, 4, 8].filter((b) => !(i & b)).map((b) => [i, i | b]));
const ROOMS = [0, 1, 2, 3].flatMap((b) => [1, -1].map((s) => [0, 1, 2, 3].map((j) => (j === b ? s : 0))));
const AX = [1, 0, 0, 0], AY = [0, 1, 0, 0], SIDE = 400;
let mine = null, ghost = null;

function dress() {                                             // the usual drawing, seen by light that also has w to go through
  if (mine) return ghost;
  mine = new Image(); mine.src = 'img/astro-fall.webp';
  mine.decode().then(() => {
    const coat = (stops, mode, a, dark) => {
      const c = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE }), g = c.getContext('2d');
      g.drawImage(mine, 0, 0, SIDE, SIDE);
      const l = g.createLinearGradient(0, 0, SIDE, SIDE); stops.forEach((s, i) => l.addColorStop(i / (stops.length - 1), s));
      g.globalCompositeOperation = mode; g.globalAlpha = a; g.fillStyle = l; g.fillRect(0, 0, SIDE, SIDE);
      if (dark) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1; g.fillStyle = dark; g.fillRect(0, 0, SIDE, SIDE); }
      g.globalCompositeOperation = 'destination-in'; g.globalAlpha = 1; g.drawImage(mine, 0, 0, SIDE, SIDE);
      return c;
    };
    ghost = [coat(['#7af0ff', '#b48bff', '#ff8ad8', '#ffd27a', '#7af0ff'], 'soft-light', .95), coat(['#3a5bff', '#9b4dff', '#ff4fc0'], 'color', .9, '#a99cff')];
  }, () => { mine = null; });
  return null;
}

/** s: how wide he and his house are. Returns false while the drawing is still on its way. */
export function hyper(g, x, y, s, clock, a = 1, near = 0) {
  const suit = dress(); if (!suit || a < .01) return !!suit;
  const c = clock / 5.2, zw = clock * .46, xw = Math.PI * (Math.floor(c) + smooth((c % 1 - .70) / .30));
  const [c1, s1, c2, s2] = [Math.cos(zw), Math.sin(zw), Math.cos(xw), Math.sin(xw)], ya = .30 + .14 * Math.sin(clock * .31), xa = -.34 + .10 * Math.cos(clock * .27);
  const [c3, s3, c4, s4] = [Math.cos(ya), Math.sin(ya), Math.cos(xa), Math.sin(xa)];
  const turn = ([X, Y, Z, W]) => {
    let t = Z * c1 - W * s1; W = Z * s1 + W * c1; Z = t;       // through z and w: the inner room comes out and swallows the outer one
    t = X * c2 - W * s2; W = X * s2 + W * c2; X = t;           // through x and w: the mirror
    t = X * c3 + Z * s3; Z = -X * s3 + Z * c3; X = t;
    t = Y * c4 - Z * s4; Z = Y * s4 + Z * c4; return [X, t, Z, W];
  };
  const flat = ([X, Y, Z, W]) => { const k = 1.75 / (2.75 - W), q = k * 5 / (5 - Z * k); return [X * q, Y * q, q, W, Z]; };
  const P = CORNERS.map((v) => flat(turn(v))), ex = turn(AX), ey = turn(AY), u = s * .30;
  g.save(); g.translate(x, y); g.rotate(Math.sin(clock * .4) * .12);
  const edge = (front) => EDGES.forEach(([i, j]) => {
    const p = P[i], q = P[j], w = (p[3] + q[3]) / 2, z = (p[4] + q[4]) / 2; if ((z + w * .6 > 0) !== front) return;
    const h = 262 - w * 78, l = a * (.42 + .30 * (w + 1.4) / 2.8) * (front ? 1 : .7) * (1 + .3 * near);
    g.beginPath(); g.moveTo(p[0] * u, p[1] * u); g.lineTo(q[0] * u, q[1] * u);
    g.lineWidth = s * .022 * p[2]; g.strokeStyle = `hsla(${h},100%,62%,${l * .22})`; g.stroke();
    g.lineWidth = Math.max(.8, s * .0055 * (p[2] + q[2])); g.strokeStyle = `hsla(${h},100%,80%,${l})`; g.stroke();
  });
  const add = (f) => { g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; f(); g.globalCompositeOperation = 'source-over'; };
  add(() => edge(false));
  const him = (r, half, k, far) => {
    if (k < .02) return;
    const o = flat(r), [p, q, d, e] = [[ex, half], [ex, -half], [ey, half], [ey, -half]].map(([v, h]) => flat(r.map((c, n) => c + v[n] * h)));
    g.save(); g.transform((p[0] - q[0]) * u / SIDE, (p[1] - q[1]) * u / SIDE, (d[0] - e[0]) * u / SIDE, (d[1] - e[1]) * u / SIDE, o[0] * u, o[1] * u);
    if (far < 1) { g.globalAlpha = k; g.drawImage(suit[0], -SIDE / 2, -SIDE / 2); }
    if (far > .02) { g.globalAlpha = k * far; g.drawImage(suit[1], -SIDE / 2, -SIDE / 2); }
    g.restore();
  };
  // eight echoes, one to a room, and where all the rooms meet, himself
  const rooms = ROOMS.map((r) => turn(r)), deep = (r) => r[2] + r[3] * .8;
  rooms.filter((r) => deep(r) <= 0).forEach((r) => him(r, .70, a * .72, 1));
  him([0, 0, 0, 0], 1.48, a, 0);
  rooms.filter((r) => deep(r) > 0).forEach((r) => him(r, .5, a * .34 * smooth(Math.hypot(r[0], r[1]) * 1.6), 1));
  add(() => { edge(true); P.forEach((p) => { const r = s * .013 * p[2]; g.fillStyle = `hsla(${262 - p[3] * 78},100%,86%,${a * .95})`; g.beginPath(); g.arc(p[0] * u, p[1] * u, r, 0, 7); g.fill(); g.fillStyle = `hsla(${262 - p[3] * 78},100%,66%,${a * .22})`; g.beginPath(); g.arc(p[0] * u, p[1] * u, r * 3, 0, 7); g.fill(); }); });
  g.restore(); return true;
}
