// Doors to the finished projects. Each is the mouth of a small wormhole with a real picture of the place
// on the other side: calm in the middle, wound up toward the rim, unwinding as you come near.
import { surface } from './demos.js';
const TAU = Math.PI * 2, RINGS = 26;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function gate(box, { still }) {
  const img = new Image(), card = box.closest('article'), seed = box.id.length * 1.7 + box.id.charCodeAt(3);
  // what is caught going round outside the mouth
  const dust = Array.from({ length: 34 }, (_, i) => { const u = (Math.sin(i * 91.7 + seed) * 43758.5) % 1, q = Math.abs(u); return { r: 1.05 + q * q * .34, a: i * 2.4, len: .05 + .16 * Math.abs(Math.sin(i * 5.1)), hot: i % 4 === 0 }; });
  let ready = false, near = false, open = 0, pull = 0, spin = 0;
  const v = surface(box, still, (g, w, h, t, dt) => {
    if (!ready) return false;
    open = still() ? 1 : open + (1 - open) * (1 - Math.exp(-dt * 1.7));
    pull = still() ? +near : pull + (near - pull) * (1 - Math.exp(-dt * 5));
    if (!still()) spin += dt * (.32 + pull * 1.5);
    const shut = 1 - open, x = w / 2, y = h / 2, R = Math.min(w, h) * .385 * (.25 + .75 * open) * (1 + pull * .07 + (still() ? 0 : Math.sin(t * .9 + seed) * .008));
    const calm = (.70 - pull * .10) * open;                        // inside this nothing is bent
    const wind = .55 + pull * .75 + shut * 7;
    // light spilling out of the other side
    const halo = g.createRadialGradient(x, y, R * .9, x, y, R * 1.32);
    halo.addColorStop(0, `rgba(143,220,255,${(.20 + pull * .22) * open})`); halo.addColorStop(1, 'rgba(143,220,255,0)');
    g.fillStyle = halo; g.fillRect(0, 0, w, h);
    // from the rim inward, each ring a little less turned than the one around it
    const side = R * 2 * (1.04 + pull * .12);
    for (let i = 0; i < RINGS; i++) {
      const q = 1 - (1 - calm) * i / (RINGS - 1), k = clamp((q - calm) / (1 - calm)), turn = k * k * wind * (1 + .12 * Math.sin(t * .7 + k * 3)), big = side * (1 + k * k * (.5 + shut));
      g.save(); g.beginPath(); g.arc(x, y, R * q, 0, TAU); g.clip();
      g.translate(x, y); g.rotate(-turn); g.drawImage(img, -big / 2, -big / 2, big, big); g.restore();
    }
    const edge = g.createRadialGradient(x, y, R * .72, x, y, R);
    edge.addColorStop(0, 'rgba(6,5,11,0)'); edge.addColorStop(1, 'rgba(6,5,11,.62)');
    g.fillStyle = edge; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    // the ring of light, brighter on the side that turns toward you
    const ring = g.createConicGradient(spin, x, y);
    ring.addColorStop(0, '#fff'); ring.addColorStop(.16, '#8fdcff'); ring.addColorStop(.5, 'rgba(143,220,255,.22)'); ring.addColorStop(.8, '#ffb27a'); ring.addColorStop(1, '#fff');
    g.strokeStyle = ring; g.lineCap = 'round';
    g.globalAlpha = .28; g.lineWidth = 9 + pull * 5; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke();
    g.globalAlpha = 1; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke();
    for (const d of dust) {
      const a = d.a + spin * 1.5 / d.r ** 3, r = R * (d.r + shut * .6 - pull * .03);
      g.globalAlpha = open * clamp((1.42 - d.r) * 2.4, .15, .8); g.lineWidth = d.hot ? 2 : 1.2; g.strokeStyle = d.hot ? '#ffd2a6' : '#bfe8ff';
      g.beginPath(); g.arc(x, y, r, a, a + d.len * (1 + pull * 2.2)); g.stroke();
    }
    g.globalAlpha = 1;
  });
  const lean = (on) => () => { near = on; v.wake(); };
  card.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') lean(true)(); }); card.addEventListener('pointerleave', lean(false));
  card.addEventListener('focusin', lean(true)); card.addEventListener('focusout', lean(false));
  // fetched a little before it is needed, never at the start of the page
  const soon = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    soon.disconnect(); img.src = box.dataset.pic;
    img.decode().then(() => { ready = true; v.wake(); }, () => {});
  }, { rootMargin: '150% 0px' });
  soon.observe(box);
  return { live: v.live, wake: v.wake, words() {} };
}
