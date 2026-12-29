import { hyper } from './hyper.js';
// What each world needs besides its picture: where the bubbles are, who is in them, where your hand will be next.
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
export const FACES = [1, 2, 3, 4, 5, 6];
const PEOPLE = ['fall', 'cat', 'robot', 'diver', 'bones', 'dragon', 'octo', 'paper', 'pixel', 'anti', 'maple', 'stars', 'hyper', 'free'];
// x, y, z, radius: one home each, in the same order. The last of them needs no home: no suit, no air, no bubble
const HOMES = [[0, 0, 5.2, 1.1], [-2.5, .75, 6.6, 1.15], [2.45, .75, 6.0, .95], [1.7, -1.3, 5.0, .72], [-1.45, -1.25, 5.6, .8], [-4.7, -.55, 8.5, 1.5], [4.5, -.75, 8.2, 1.35], [.45, 2.05, 7.6, 1.0], [-1.75, 2.4, 9, .95], [2.85, 2.4, 8.8, 1.0], [-.75, -2.05, 7, .62], [-5.1, 2.2, 8.8, 1.05], [.30, -1.20, 4.4, .60]];

const late = (i) => (i === 12 ? 2 : i);                                  // who comes in when
export function createFate(canvas) {
  const g = canvas.getContext('2d'), pics = {}, bub = new Float32Array(52), trail = [];
  let sent = -99, from = 0, autoAt = 0, who = -1, since = 0, turn = 2, was = 0;
  const near = new Float32Array(14), wake = [];                                       // how much each of them has your attention
  const pic = (n) => { if (!pics[n]) { const p = pics[n] = new Image(); p.src = `img/${n}.webp`; p.decode().then(() => { p.ok = true; }, () => {}); } return pics[n].ok ? pics[n] : null; };
  let shade = null;
  const signal = (clock) => { sent = clock; from = Math.random() * TAU; autoAt = clock + 9.5; };
  /** The one who can breathe out there is not falling. Round all the other universes, and in and out between them. */
  function flight(clock, W, cx, cy, m, f) {
    const at = (t) => { const d = Math.sin(t * .37); return [cx + Math.min(m * .80, W * .40) * Math.sin(t * .46 + .4), cy - m * .02 + m * (W < innerHeight * .83 ? .55 : .24) * Math.sin(t * .71), d]; };
    const [x, y, d] = at(clock), [x2, y2] = at(clock + .05);
    return { x, y, vx: (x2 - x) * 20 / m, vy: (y2 - y) * 20 / m, z: 6.1 - d * 1.6, r: Math.min(m * .15, W * .2) * (1 + .28 * d), on: true };
  }
  function fly(p, { x, y, vx, vy, r }, clock, a, near, calm) {
    if (a < .01) { wake.length = 0; return; }
    const s = r * (2.1 + .3 * near), way = clamp(vx / .035, -1, 1), last = wake[wake.length - 1];
    if (!calm && (!last || clock - last[2] > .016 || clock < last[2])) {
      if (last && Math.abs(clock - last[2]) > .5) wake.length = 0;
      wake.push([x - way * s * .22, y + s * .30, clock, Math.random() - .5, Math.random() - .5, s]); if (wake.length > 130) wake.shift();
    }
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'butt';
    wake.forEach(([wx, wy, t, e, q, w], i) => {                        // three strands, wound round each other
      const age = (clock - t) / 2.1, k = a * Math.max(0, 1 - age) ** 1.6; if (k < .01) return;
      const nx = wake[i + 1]; 
      if (nx) {
        const L = Math.hypot(nx[0] - wx, nx[1] - wy) || 1, ox = -(nx[1] - wy) / L, oy = (nx[0] - wx) / L;
        for (let j = 0; j < 3; j++) {
          const b1 = w * (.02 + .07 * age) * Math.sin(t * 7 + j * TAU / 3), b2 = w * (.02 + .07 * (clock - nx[2]) / 2.1) * Math.sin(nx[2] * 7 + j * TAU / 3);
          g.strokeStyle = j ? `rgba(255,${190 - 70 * age},${120 - 80 * age},${k * .95})` : `rgba(150,220,255,${k * .8})`; g.lineWidth = .6 + w * .012 * (1 - age);
          g.beginPath(); g.moveTo(wx + ox * b1, wy + oy * b1); g.lineTo(nx[0] + ox * b2, nx[1] + oy * b2); g.stroke();
        }
      }
      const b = (.6 + .4 * Math.sin(clock * 9 + i * 2.4)) * k, h = (.9 + 1.8 * Math.abs(e)) * (1 + w / 160), px = wx + e * w * (.22 + age * .8), py = wy + q * w * (.22 + age * .8);
      g.fillStyle = i % 4 ? `rgba(255,205,120,${b})` : `rgba(170,230,255,${b})`; g.beginPath(); g.moveTo(px, py - h * 2.4); g.lineTo(px + h * .6, py); g.lineTo(px, py + h * 2.4); g.lineTo(px - h * .6, py); g.fill();
    });
    g.restore();
    // turning round is a real turn: the picture narrows, and comes back facing the other way
    g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(clamp(vy / .4, -.4, .4) * -way + Math.sin(clock * 1.3) * .04);
    g.scale(-(Math.abs(way) < .3 ? (way < 0 ? -.3 : .3) : way), 1); g.drawImage(p, -s / 2, -s / 2, s, s); g.restore();
  }
  /** everyone at home. Point at one and they say who they are; point at nobody and they take turns. */
  function crowd(f, clock, cx, cy, m, ptr, calm, name, shy) {
    const W = canvas.clientWidth, dt = Math.min(.05, Math.max(0, clock - was)), open = smooth((f - .44) / .03) * (1 - smooth((f - .74) / .03)); was = clock;
    const free = flight(clock, W, cx, cy, m, f);
    const at = PEOPLE.map((id, i) => { if (id === 'free') return { id, i, ...free }; const z = bub[i * 4 + 2], r = bub[i * 4 + 3], k = 1.5 / z * m; return { id, i, z, r: r * k, x: cx + bub[i * 4] * k, y: cy - bub[i * 4 + 1] * k, on: z > 1.2 && r > .05 }; });
    const seen = (p) => p.on && p.x > p.r * .3 && p.x < W - p.r * .3 && p.y > 70 && !shy(p.x, p.y + p.r * .5);
    if (open > .5) {
      let hit = -1;
      if (ptr) at.forEach((p) => { if (p.on && Math.hypot(ptr[0] - p.x, ptr[1] - p.y) < p.r && (hit < 0 || p.z < at[hit].z)) hit = p.i; });
      if (hit >= 0) { if (hit !== who) { who = hit; since = clock; } }
      else if (who < 0 || clock - since > 3.2) { for (let j = 0; j < 14; j++) { turn = (turn + 5) % 14; if (seen(at[turn])) break; } who = turn; since = clock; }
    } else who = -1;
    near.forEach((v, i) => { near[i] = calm ? +(i === who) : v + ((i === who) - v) * (1 - Math.exp(-dt * 7)); });
    at.sort((p, q) => q.z - p.z).forEach(({ id, i, z, r, x, y, on }) => {
      const p = on && pic(`astro-${id}`); if (!p) return;
      if (id === 'free') { fly(p, free, clock, smooth((f - .42) / .05) * (1 - smooth((f - .84) / .05)), near[i], calm); return; }
      const a = smooth((f - .39 - late(i) * .006) / .05) * smooth((z - 1.4) / 1.2), s = r * (1.22 + .28 * near[i]);
      if (id === 'hyper') { hyper(g, x, y, r * (2.35 + .4 * near[i]), calm ? 2 : clock, a, near[i]); return; }              // no bubble is big enough for that house
      g.save(); g.globalAlpha = a; g.translate(x + Math.sin(clock * .9 + i) * s * .05, y + Math.cos(clock * .7 + i * 2) * s * .05);
      if (id === 'pixel') { g.imageSmoothingEnabled = false; g.rotate(Math.round(Math.sin(clock * .4 + i) * 2) * .12); }   // no such thing as a small angle in there
      else g.rotate((id === 'anti' ? -1 : 1) * Math.sin(clock * .4 + i * 1.7) * .3);
      g.drawImage(p, -s / 2, -s / 2, s, s); g.restore();
    });
    if (who < 0) return;
    const p = at.find((q) => q.i === who), [title, line] = name(p.id), k = near[who] * open, big = W < 700 ? 16 : 20, small = W < 700 ? 13 : 15;
    if (k < .03) return;
    g.save(); g.textAlign = 'center'; g.globalAlpha = k;
    // a line of theirs may be longer than the phone is wide
    g.font = `400 ${small}px "Be Vietnam Pro",sans-serif`;
    const rows = [''], room = Math.min(W - 40, 340); line.split(' ').forEach((w) => { const t = `${rows[rows.length - 1]} ${w}`.trim(); if (g.measureText(t).width > room && rows[rows.length - 1]) rows.push(w); else rows[rows.length - 1] = t; });
    let wide = Math.max(...rows.map((t) => g.measureText(t).width)); g.font = `800 ${big}px Anybody,sans-serif`; wide = Math.max(wide, g.measureText(title).width) + 28;
    const tall = big * 1.5 + rows.length * small * 1.45 + 14, x = clamp(p.x, wide / 2 + 8, W - wide / 2 - 8), H = canvas.clientHeight;
    let y = p.y + p.r * .62; if (y + tall > H - 12 || shy(x, y + tall)) y = p.y - p.r * .62 - tall; y = Math.max(74, y);
    g.fillStyle = 'rgba(6,5,11,.80)'; g.beginPath(); g.roundRect(x - wide / 2, y, wide, tall, 9); g.fill();
    g.fillStyle = '#c9b0ff'; g.fillText(title, x, y + big * 1.3); g.fillStyle = '#f6efe6'; g.font = `400 ${small}px "Be Vietnam Pro",sans-serif`;
    rows.forEach((t, i) => g.fillText(t, x, y + big * 1.5 + small * (1.1 + i * 1.45))); g.restore();
  }
  return {
    signal(clock) { if (clock - sent > 5.2) signal(clock); },
    ready(n) { if (n === 3) PEOPLE.forEach((p) => pic(`astro-${p}`)); },
    /** numbers for the shaders */
    state(n, f, clock) {
      if (n === 4 && f > .36 && f < .66 && clock > autoAt) signal(clock);
      if (n === 3) {
        // away from them all, and then back into one
        const out = smooth((f - .36) / .1) * 1.5 + smooth((f - .58) / .16) * 4.2, back = smooth((f - .78) / .14);
        const tall = innerHeight > innerWidth * 1.2 ? 1 : 0;                 // on a phone they stand above one another, not side by side
        HOMES.forEach(([hx, hy, z, hr], i) => {
          const x = hx * (1 - .30 * tall), y = hy * (1 + 1.05 * tall) + (i === 5 || i === 6 ? -.5 * tall : 0), r = hr * (1 + (i ? .28 : .08) * tall);
          const a = clock * .21 + i * 2.1, zz = z + out * (i ? 1 : 1 - back) - (i ? 0 : back * 4.4);
          bub.set([x * mix(1, i ? 1.25 : 0, back) + Math.sin(a) * .10, y + Math.cos(a * .8) * .10, zz, r * smooth((f - .34 - late(i) * .006) / .07) * (1 + .16 * near[i]) * (1 + .015 * Math.sin(clock * 1.7 + i))], i * 4);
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
    draw(n, f, clock, { x: cx, y: cy, m, ptr, calm, name, shy }) {
      if (n === 3 && f > .36 && f < .9) crowd(f, clock, cx, cy, m, ptr, calm, name, shy);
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
