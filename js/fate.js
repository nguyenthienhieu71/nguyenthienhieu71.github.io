// What each world needs besides its picture: where the bubbles are, who is in them, where your hand will be next.
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
export const FACES = [1, 2, 3, 4, 5, 6];
const PEOPLE = ['astro-fall', 'astro-cat', 'astro-robot', 'astro-diver', 'astro-bones'];
// x, y, z, radius, who lives there
const HOMES = [[0, 0, 5.2, 1.15, 0], [-2.7, 1.0, 6.6, 1.25, 1], [2.6, .95, 6.0, 1.0, 2], [1.75, -1.35, 5.0, .72, 3], [-1.55, -1.25, 5.6, .8, 4], [-4.4, -.7, 8.5, 1.5, -1], [4.5, -.6, 8.2, 1.35, -1], [.5, 2.35, 7.6, 1.05, -1], [-.9, .95, 9.5, .9, -1]];

export function createFate(canvas) {
  const g = canvas.getContext('2d'), pics = {}, bub = new Float32Array(36), trail = [];
  let sent = -99, from = 0, autoAt = 0;
  const pic = (n) => { if (!pics[n]) { const p = pics[n] = new Image(); p.src = `img/${n}.webp`; p.decode().then(() => { p.ok = true; }, () => {}); } return pics[n].ok ? pics[n] : null; };
  let shade = null;
  const signal = (clock) => { sent = clock; from = Math.random() * TAU; autoAt = clock + 9.5; };
  return {
    signal(clock) { if (clock - sent > 5.2) signal(clock); },
    ready(n) { if (n === 3) PEOPLE.forEach(pic); },
    /** numbers for the shaders */
    state(n, f, clock) {
      if (n === 4 && f > .36 && f < .66 && clock > autoAt) signal(clock);
      if (n === 3) {
        // away from them all, and then back into one
        const out = smooth((f - .58) / .16) * 5.5, back = smooth((f - .78) / .14);
        HOMES.forEach(([x, y, z, r], i) => {
          const a = clock * .21 + i * 2.1, zz = z + out * (i ? 1 : 1 - back) - (i ? 0 : back * 4.4);
          bub.set([x * mix(1, i ? 1.25 : 0, back) + Math.sin(a) * .10, y + Math.cos(a * .8) * .10, zz, r * smooth((f - .34 - i * .012) / .07) * (1 + .015 * Math.sin(clock * 1.7 + i))], i * 4);
        });
      }
      return { fx: [Math.min(99, clock - sent), from, 0, 0], bub };
    },
    /** the only thing here with a known size: someone, seen from behind, with the light in front of them */
    pilgrim(x, y, s, a, clock) {
      const p = pic('astro-wonder'); if (!p || a <= .01) return;
      if (!shade) {
        shade = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }); const c = shade.getContext('2d');
        c.drawImage(p, 0, 0, 256, 256); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(14,8,18,.80)'; c.fillRect(0, 0, 256, 256);
      }
      g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(Math.sin(clock * .5) * .06); g.drawImage(shade, -s / 2, -s / 2, s, s); g.restore();
    },
    /** drawn on the flat canvas over space; at: centre and scale on screen */
    draw(n, f, clock, { x: cx, y: cy, m, ptr, calm }) {
      if (n === 3 && f > .36 && f < .9) {
        HOMES.forEach(([, , , , who], i) => {
          const z = bub[i * 4 + 2], r = bub[i * 4 + 3], p = who >= 0 && pic(PEOPLE[who]); if (!p || z < 1.2 || r < .05) return;
          const k = 1.5 / z * m, s = r * k * 1.12, x = cx + bub[i * 4] * k, y = cy - bub[i * 4 + 1] * k, a = smooth((f - .39 - i * .012) / .05) * smooth((z - 1.4) / 1.2);
          g.save(); g.globalAlpha = a; g.translate(x + Math.sin(clock * .9 + i) * s * .05, y + Math.cos(clock * .7 + i * 2) * s * .05); g.rotate(Math.sin(clock * .4 + i * 1.7) * .3);
          g.drawImage(p, -s / 2, -s / 2 * p.height / p.width, s, s * p.height / p.width); g.restore();
        });
      }
      if (n === 1 && f > .05 && f < .9 && !calm && ptr) {
        // straight-line and curve fitting is all it takes to look like a prophet
        const last = trail[trail.length - 1];
        if (!last || clock - last[2] > .012) trail.push([ptr[0], ptr[1], clock]);
        while (trail.length > 14) trail.shift();
        if (trail.length < 8) return;
        const A = trail[0], M = trail[trail.length >> 1], B = trail[trail.length - 1], h = Math.max(.02, (B[2] - A[2]) / 2);
        const vx = (B[0] - M[0]) / h, vy = (B[1] - M[1]) / h, ax = clamp((B[0] - 2 * M[0] + A[0]) / h / h, -2600, 2600), ay = clamp((B[1] - 2 * M[1] + A[1]) / h / h, -2600, 2600);
        const lost = smooth((f - .66) / .16), T = .55, at = (t, e = 0, q = 0) => [B[0] + vx * t + ax * t * t * .32 + e * t, B[1] + vy * t + ay * t * t * .32 + q * t], show = smooth((f - .05) / .05) * (1 - smooth((f - .84) / .06));
        g.lineCap = 'round';
        const ways = lost > .02 ? 14 : 1;
        for (let w = 0; w < ways; w++) {
          const e = w ? Math.sin(w * 7.3 + clock * 5) * 900 * lost : 0, q = w ? Math.cos(w * 4.1 + clock * 6) * 900 * lost : 0, c = lost > .4 ? '190,150,255' : '255,196,110', [x, y] = at(T, e, q);
          for (let i = 1; i <= 14; i++) { const [a, b] = at(T * i / 14, e, q); g.fillStyle = `rgba(${c},${show * (w ? .5 : .95) * (.3 + .7 * i / 14)})`; g.beginPath(); g.arc(a, b, 1.3 + i * .09, 0, TAU); g.fill(); }
          g.strokeStyle = `rgba(${c},${show * (w ? .5 : 1)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 13, 0, TAU);
          for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + clock * .8; g.moveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.lineTo(x + Math.cos(a) * 19, y + Math.sin(a) * 19); }
          g.stroke();
        }
      }
    },
  };
}
