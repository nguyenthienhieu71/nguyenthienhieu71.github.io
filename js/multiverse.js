// Touch the astronaut and the tide takes him: he is pulled into a noodle, swallowed,
// and what the hole gives back is the Hiếu of some other universe. Find them all.
const FACES = [
  { id: 'fall', src: 'img/astro-fall.webp' },
  ...['cat', 'dragon', 'pixel', 'octo', 'bones', 'paper', 'anti', 'diver', 'maple', 'robot', 'stars', 'hyper', 'free'].map((id) => ({ id, src: `img/astro-${id}.webp` })),
];
const SLICES = 150, SIDE = 640;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function multiverse({ button, canvas, radio, t, store, still, hole, place, gulp, wave }) {
  const ctx = canvas.getContext('2d'), img = button.querySelector('img');
  const pics = new Map();
  let now = 0, busy = false, hush = 0;
  const met = new Set(['fall', ...(store.get('met') || '').split(',').filter((id) => FACES.some((f) => f.id === id))]);

  const load = (i) => {
    if (!pics.has(i)) {
      const p = new Image();
      p.src = FACES[i].src;
      pics.set(i, p.decode().then(() => p));
      pics.get(i).catch(() => pics.delete(i));
    }
    return pics.get(i);
  };
  // shuffled like a deck of cards: no telling who is next, and nobody twice until everyone has been
  let deck = [];
  const next = () => {
    if (!deck.length) {
      deck = FACES.map((_, i) => i).filter((i) => i !== now);
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    }
    return deck[0];
  };

  function say(title, text, ms = 4200) {
    clearTimeout(hush);
    const b = document.createElement('b');
    b.textContent = title;
    radio.replaceChildren(b, text);
    radio.classList.add('on');
    hush = setTimeout(() => radio.classList.remove('on'), ms);
  }

  // The picture turned so that the hole lies along +x, plus a copy with its light shifted to red.
  function turned(pic, angle, color) {
    const c = document.createElement('canvas');
    c.width = c.height = SIDE;
    const g = c.getContext('2d'), k = SIDE / Math.SQRT2;
    g.translate(SIDE / 2, SIDE / 2);
    g.rotate(angle);
    g.drawImage(pic, -k / 2, -k / 2, k, k);
    if (color) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = color; g.fillRect(0, 0, SIDE, SIDE); }
    return c;
  }
  function fit() {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = innerWidth * d; canvas.height = innerHeight * d;
    canvas.style.display = 'block';
    return d;
  }

  // One slice at a time: those nearer the hole leave first and fall faster, which is all a tide is.
  function noodle(plain, tinted, d, from, spin, size, k) {
    const h = hole(), dx = h.x - from.x, dy = h.y - from.y, far = Math.hypot(dx, dy) || 1, base = Math.atan2(dy, dx);
    const full = size * Math.SQRT2;
    const at = (u) => {
      const lead = (u - .5) * full;                                   // where this slice starts along the line
      const go = clamp(k * 2.5 - (1 - u) * 1.5);
      const fall = go * go * go;
      const left = (far - lead) * (1 - fall);                         // distance still to fall
      const swirl = base + Math.PI + spin * fall * 1.15;
      return { x: h.x + Math.cos(swirl) * left, y: h.y + Math.sin(swirl) * left, thin: Math.pow(1 - fall, .8) * (1 - .35 * smooth(go * 1.6)), fall };
    };
    const sw = SIDE / SLICES;
    let a = at(0);
    for (let i = 0; i < SLICES; i++) {
      const b = at((i + 1) / SLICES);
      const ex = b.x - a.x, ey = b.y - a.y, len = Math.hypot(ex, ey);
      if (a.thin > .012) {
        ctx.setTransform(d * Math.cos(Math.atan2(ey, ex)), d * Math.sin(Math.atan2(ey, ex)), -d * Math.sin(Math.atan2(ey, ex)), d * Math.cos(Math.atan2(ey, ex)), a.x * d, a.y * d);
        const w = full * a.thin;
        ctx.globalAlpha = 1;
        ctx.drawImage(plain, i * sw, 0, sw, SIDE, -.4, -w / 2, len + .9, w);
        if (a.fall > .01) { ctx.globalAlpha = Math.min(.6, a.fall * 1.1); ctx.drawImage(tinted, i * sw, 0, sw, SIDE, -.4, -w / 2, len + .9, w); }
      }
      a = b;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  }

  function play(pic, color, ms, back) {
    return new Promise((done) => {
      const p0 = place(), h0 = hole();
      const base = Math.atan2(h0.y - p0.y, h0.x - p0.x);
      const plain = turned(pic, p0.turn - base), tinted = turned(pic, p0.turn - base, color);
      let d = fit(), start = 0;
      const step = (time) => {
        start ||= time;
        const k = clamp((time - start) / ms);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        noodle(plain, tinted, d, p0, back ? -1 : 1, p0.size, back ? 1 - smooth(k) : k);
        // the first frame of canvas and the last frame of picture trade places without a gap
        button.style.opacity = '0';
        if (k < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    });
  }

  async function council() {
    // everyone met: the whole council circles the hole once
    const all = await Promise.all(FACES.map((_, i) => load(i)));
    say(t('mv.all'), t('mv.allText'), 7000);
    if (still()) return;
    const d = fit(), start = performance.now(), ms = 6800;
    await new Promise((done) => {
      const step = (time) => {
        const k = clamp((time - start) / ms), h = hole(), s = Math.min(innerWidth, innerHeight);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        all.map((pic, i) => ({ pic, a: i / all.length * Math.PI * 2 + k * 9 + k * k * 5 })).sort((p, q) => Math.sin(p.a) - Math.sin(q.a)).forEach(({ pic, a }) => {
          const open = smooth(k * 6) * (1 - smooth((k - .82) / .18)), z = .8 + .3 * Math.sin(a), r = Math.min(s * .52, (innerWidth - h.x) * .84) * open, w = s * .19 * z * open;
          ctx.setTransform(d, 0, 0, d, (h.x + Math.cos(a) * r) * d, (h.y + Math.sin(a) * r * .42) * d);
          ctx.rotate(a * .5);
          ctx.drawImage(pic, -w / 2, -w / 2, w, w);
        });
        if (k < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    });
    canvas.style.display = 'none';
    const h = hole();
    gulp(); wave(h.x, h.y);
  }

  async function go() {
    if (busy) return;
    busy = true;
    try {
      const to = next(), [old, pic] = await Promise.all([load(now), load(to)]);
      const first = !met.has(FACES[to].id);
      if (!still()) {
        await play(old, '#ff4a1c', 1500, false);
        canvas.style.display = 'none';
        const h = hole();
        gulp(); wave(h.x, h.y);
        await wait(620);
      }
      now = to; deck.shift();
      met.add(FACES[to].id);
      store.set('met', [...met].join(','));
      img.src = FACES[to].src;
      if (!still()) { await img.decode().catch(() => {}); await play(pic, '#8fdcff', 1100, true); }
      button.style.opacity = '';
      canvas.style.display = 'none';
      say(`${t(`mv.${FACES[to].id}`)} (${to + 1}/${FACES.length})`, t(`mv.${FACES[to].id}Text`));
      if (first && met.size === FACES.length) { await wait(3000); await council(); }
    } catch (e) {
      console.warn('multiverse', e);
    } finally {
      button.style.opacity = '';
      canvas.style.display = 'none';
      busy = false;
    }
  }
  button.addEventListener('click', go);
  ['pointerenter', 'focus', 'touchstart'].forEach((n) => button.addEventListener(n, () => { load(now); load(next()); }, { passive: true }));
  return { busy: () => busy };
}
