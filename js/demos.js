// Small working models of the projects. Each returns { live(on), words(), wake() }.
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// a canvas that only draws while someone can see it
export function surface(box, still, paint) {
  const c = box.querySelector('canvas'), g = c.getContext('2d');
  let w = 0, h = 0, on = false, id = 0, last = 0, t = 0;
  const frame = (now) => {
    id = 0;
    const dt = clamp((now - last) / 1000, 0, .05);
    last = now;
    if (!still()) t += dt;
    if (w) { g.setTransform(c.width / w, 0, 0, c.width / w, 0, 0); g.clearRect(0, 0, w, h); const drawn = paint(g, w, h, t, dt) !== false; if (on && drawn) box.classList.add('here'); }
    if (on && !still()) id = requestAnimationFrame(frame);
  };
  const wake = () => { if (!id) id = requestAnimationFrame(frame); };
  new ResizeObserver(() => {
    w = c.clientWidth; h = c.clientHeight;
    const d = Math.min(devicePixelRatio || 1, 2);
    c.width = w * d; c.height = h * d;
    wake();
  }).observe(c);
  return { canvas: c, wake, live(v) { on = v; if (v) wake(); } };
}
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

/* ---------- Earth Similarity Index, the same formula the project uses ---------- */
export function esi(box, { t, num, still }) {
  const r = box.querySelector('#esi-r'), s = box.querySelector('#esi-s'), out = box.querySelector('output'), tags = box.querySelectorAll('label b');
  const val = (i) => 10 ** (i.value / 100);                         // a tenth of Earth to ten times Earth
  const rnd = rng(71), land = Array.from({ length: 16 }, () => ({ lat: (rnd() - .5) * 2.2, lon: rnd() * TAU, s: .16 + rnd() * .3 }));
  let R = 1, S = 1, shown = 1, heat = 0, auto = true, told = 0;
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const rgb = (a) => `rgb(${a})`;
  const pal = (k) => {
    // frozen, temperate, scorched
    const cold = [[188, 222, 240], [120, 160, 200]], mild = [[38, 104, 190], [92, 158, 96]], hot = [[150, 44, 26], [255, 150, 60]];
    return k < 0 ? [mix(mild[0], cold[0], -k), mix(mild[1], cold[1], -k)] : [mix(mild[0], hot[0], k), mix(mild[1], hot[1], k)];
  };
  const v = surface(box, still, (g, w, h, time, dt) => {
    // drifts from world to world until someone takes the controls
    if (auto && !still() && time - told > .05) { told = time; r.value = Math.sin(time * .55 + .5) * 62; s.value = Math.sin(time * .83 + 2) * 70; update(); }
    const e = still() ? 1 : 1 - Math.exp(-dt * 7);
    shown += (R - shown) * e;
    heat += (clamp(Math.log10(S) * 1.5, -1, 1) - heat) * e;
    const H = h - box.querySelector('.ctl').offsetHeight, cy = H * .56, base = Math.min(w * .1, H * .15), rad = base * Math.pow(shown, .5), x = w * .6, ex = w * .17, ey = H * .74;
    const [sea, earth] = pal(heat);
    // its star, closer when there is more light
    const glow = g.createRadialGradient(w, 0, 0, w, 0, w * (.35 + .25 * (heat + 1)));
    glow.addColorStop(0, `rgba(255,150,80,${.25 + .3 * (heat + 1)})`); glow.addColorStop(1, 'rgba(255,120,60,0)');
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    const ball = (cx, cy2, q, a, b, spin) => {
      g.save();
      g.beginPath(); g.arc(cx, cy2, q, 0, TAU); g.fillStyle = rgb(a); g.fill(); g.clip();
      g.fillStyle = rgb(b);
      for (const l of land) {
        const lon = l.lon + spin, z = Math.cos(lon) * Math.cos(l.lat);
        if (z < -.1) continue;
        g.beginPath();
        g.ellipse(cx + Math.sin(lon) * Math.cos(l.lat) * q, cy2 + Math.sin(l.lat) * q, Math.max(.1, l.s * q * Math.max(.1, Math.abs(Math.cos(lon)))), l.s * q * .7, .3, 0, TAU);
        g.fill();
      }
      g.fillStyle = 'rgba(3,4,18,.62)';
      g.beginPath(); g.arc(cx, cy2, q * 1.02, 0, TAU); g.arc(cx + q * .42, cy2 - q * .36, q * 1.06, 0, TAU, true); g.fill('evenodd');
      g.restore();
      g.lineWidth = 2.5; g.strokeStyle = '#04040d'; g.beginPath(); g.arc(cx, cy2, q, 0, TAU); g.stroke();
      g.lineWidth = 2; g.strokeStyle = 'rgba(255,225,195,.8)'; g.beginPath(); g.arc(cx, cy2, q - 1.5, -1.5, .1); g.stroke();
    };
    ball(x, cy, rad, sea, earth, time * .25);
    ball(ex, ey, base, [38, 104, 190], [92, 158, 96], time * .25);
    g.fillStyle = '#f6efe6'; g.font = '14px "Be Vietnam Pro",sans-serif'; g.textAlign = 'center';
    g.fillText(t('planet.2'), ex, ey + base + 22);
  });
  function update() {
    R = val(r); S = val(s);
    const e = 1 - Math.sqrt(.5 * (((R - 1) / (R + 1)) ** 2 + ((S - 1) / (S + 1)) ** 2));
    out.textContent = num(e, 2);
    [R, S].forEach((x, i) => { const text = t('esi.x', { x: num(x, 2) }); tags[i].textContent = text; [r, s][i].setAttribute('aria-valuetext', text); });
    v.wake();
  }
  [r, s].forEach((i) => { i.oninput = update; ['pointerdown', 'focus', 'keydown'].forEach((n) => i.addEventListener(n, () => { auto = false; })); });
  return { live: v.live, wake: v.wake, words: update };
}

/* ---------- eighteen nodes, thirty-three edges ---------- */
export function web(box, { still }) {
  const rnd = rng(4242), N = 18, E = 33;
  const nodes = Array.from({ length: N }, (_, i) => {
    const y = 1 - (i + .5) / N * 2, a = i * 2.39996, k = Math.sqrt(1 - y * y), r = .72 + rnd() * .5;
    return { x: Math.cos(a) * k * r, y: y * r * .85, z: Math.sin(a) * k * r, s: .7 + rnd() * .8, lit: 0, sx: 0, sy: 0, p: 1 };
  });
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  // a tree first, so that nothing is cut off, then the shortest links that are left
  const edges = [], linked = new Set([0]), has = new Set();
  const add = (i, j) => { edges.push({ i, j }); has.add(i < j ? i * 99 + j : j * 99 + i); };
  while (linked.size < N) {
    let best = [9, 0, 0];
    for (const i of linked) for (let j = 0; j < N; j++) if (!linked.has(j)) { const d = far(nodes[i], nodes[j]); if (d < best[0]) best = [d, i, j]; }
    add(best[1], best[2]); linked.add(best[2]);
  }
  const rest = [];
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (!has.has(i * 99 + j)) rest.push([far(nodes[i], nodes[j]), i, j]);
  rest.sort((a, b) => a[0] - b[0]).slice(0, E - edges.length).forEach(([, i, j]) => add(i, j));
  // galaxies gather along the threads
  const dust = edges.flatMap((e) => Array.from({ length: 16 }, () => ({ e, k: rnd(), o: [rnd() - .5, rnd() - .5, rnd() - .5].map((q) => q * .13), s: .5 + rnd() * 1.1 })));
  let steps = null, began = -99, time = 0, hot = -1, drag = 0;
  function pulse(from) {
    steps = Array(N).fill(Infinity); steps[from] = 0;
    const queue = [from];
    while (queue.length) { const a = queue.shift(); edges.forEach(({ i, j }) => { const b = i === a ? j : j === a ? i : -1; if (b >= 0 && steps[b] === Infinity) { steps[b] = steps[a] + 1; queue.push(b); } }); }
    began = time;
    v.wake();
  }
  const v = surface(box, still, (g, w, h, tt) => {
    time = tt;
    if (!still() && tt - began > 6) pulse(Math.floor(Math.random() * N));
    const a = tt * .13 + drag, c = Math.cos(a), s = Math.sin(a), k = Math.min(w, h) * .33;
    const put = (x, y, z) => { const X = x * c - z * s, Z = x * s + z * c, p = 2.6 / (2.6 + Z); return [w / 2 + X * k * p, h / 2 + y * k * p, p]; };
    nodes.forEach((n) => { [n.sx, n.sy, n.p] = put(n.x, n.y, n.z); });
    const front = steps ? still() ? 99 : (tt - began) * 2.4 : -1;
    g.lineCap = 'round';
    for (const { i, j } of edges) {
      const A = nodes[i], B = nodes[j], near = (A.p + B.p) / 2;
      g.strokeStyle = `rgba(126,150,255,${clamp((near - .55) * .6, .1, .6)})`; g.lineWidth = 1.4 * near;
      g.beginPath(); g.moveTo(A.sx, A.sy); g.lineTo(B.sx, B.sy); g.stroke();
      if (front < 0) continue;
      const [P, Q, q] = steps[i] <= steps[j] ? [A, B, steps[i]] : [B, A, steps[j]], f = clamp(front - q);
      if (f <= 0) continue;
      g.strokeStyle = `rgba(143,220,255,${still() ? .8 : clamp(1.6 - (front - q) * .22)})`; g.lineWidth = 3 * near;
      g.beginPath(); g.moveTo(P.sx, P.sy); g.lineTo(P.sx + (Q.sx - P.sx) * f, P.sy + (Q.sy - P.sy) * f); g.stroke();
    }
    g.fillStyle = '#c9d4ff';
    for (const d of dust) {
      const A = nodes[d.e.i], B = nodes[d.e.j], [x, y, p] = put(A.x + (B.x - A.x) * d.k + d.o[0], A.y + (B.y - A.y) * d.k + d.o[1], A.z + (B.z - A.z) * d.k + d.o[2]);
      g.globalAlpha = clamp(p - .45, .1, .8); g.fillRect(x, y, d.s * p * 1.5, d.s * p * 1.5);
    }
    g.globalAlpha = 1;
    [...nodes.keys()].sort((x, y) => nodes[x].p - nodes[y].p).forEach((i) => {
      const n = nodes[i], since = front - (steps ? steps[i] : 0), on = steps && since >= 0 ? (still() ? 1 : clamp(1.6 - since * .2)) : 0;
      const r = (5 + n.s * 4) * n.p * (1 + on * .35) + (i === hot ? 3 : 0);
      g.beginPath(); g.arc(n.sx, n.sy, r + 2.5, 0, TAU); g.fillStyle = '#04040d'; g.fill();
      g.beginPath(); g.arc(n.sx, n.sy, r, 0, TAU); g.fillStyle = on > .15 || i === hot ? '#8fdcff' : '#7a6fe0'; g.fill();
      g.beginPath(); g.arc(n.sx - r * .25, n.sy - r * .28, r * .42, 0, TAU); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill();
    });
  });
  const find = (e) => {
    const b = v.canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let best = 34, id = -1;
    nodes.forEach((n, i) => { const d = Math.hypot(n.sx - x, n.sy - y); if (d < best) { best = d; id = i; } });
    return id;
  };
  v.canvas.onpointermove = (e) => { if (e.pointerType !== 'touch') { const n = find(e); if (n !== hot) { hot = n; v.wake(); } } };
  v.canvas.onpointerleave = () => { hot = -1; v.wake(); };
  v.canvas.onclick = (e) => { const n = find(e); if (n >= 0) pulse(n); };
  let greeted = false;
  return { wake: v.wake, words() {}, live(on) { v.live(on); if (on && !greeted) { greeted = true; pulse(0); } } };
}

/* ---------- eight planets, true periods, orbits not to scale ---------- */
const PLANETS = [
  // days, AU, radius drawn, colour, shade
  [88, .39, 4, '#b9a894', '#6d5f55'], [224.7, .72, 7, '#efc27c', '#a5673a'], [365.25, 1, 7.5, '#4f9be8', '#1f4a94'], [687, 1.52, 5.5, '#e0683f', '#8a3020'],
  [4331, 5.2, 15, '#e3b48a', '#96603f'], [10747, 9.57, 12.5, '#ecd59a', '#9c7c48'], [30589, 19.17, 10, '#9fe3e6', '#4c93a4'], [59800, 30.18, 9.5, '#5b7df0', '#2a3a99'],
];
export function atlas(box, { t, num, still }) {
  const picks = box.querySelector('.picks'), say = box.querySelector('.say');
  let chosen = 2, auto = true, since = 0;
  const buttons = PLANETS.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.onclick = () => { auto = false; say.setAttribute('aria-live', 'polite'); chosen = i; words(); };
    picks.append(b);
    return b;
  });
  const v = surface(box, still, (g, w, h, time) => {
    if (auto && !still() && time - since > 3.2) { since = time; chosen = (chosen + 1) % 8; words(); }
    const top = h - picks.offsetHeight - say.offsetHeight, cx = w / 2, cy = top / 2 + 12, R = Math.min(w * .46, 330), flat = Math.min(.5, (top / 2 - 14) / R);
    const spots = PLANETS.map(([days, , r, a, b], i) => {
      const o = R * (.17 + .83 * (i + .35) / 7.35), ang = i * 2.1 + time * TAU / days * 26;        // 26 days a second
      return { i, o, r: r * clamp(w / 560, .72, 1), a, b, x: cx + Math.cos(ang) * o, y: cy + Math.sin(ang) * o * flat, ang };
    });
    spots.forEach((p) => { g.beginPath(); g.ellipse(cx, cy, p.o, p.o * flat, 0, 0, TAU); g.strokeStyle = p.i === chosen ? '#8fdcff' : 'rgba(200,205,255,.22)'; g.lineWidth = p.i === chosen ? 2.5 : 1.2; g.stroke(); });
    const glow = g.createRadialGradient(cx, cy, 2, cx, cy, R * .2);
    glow.addColorStop(0, 'rgba(255,190,110,.75)'); glow.addColorStop(1, 'rgba(255,140,60,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, R * .2, 0, TAU); g.fill();
    g.fillStyle = '#ffd9a0'; g.beginPath(); g.arc(cx, cy, R * .055, 0, TAU); g.fill();
    spots.sort((p, q) => p.y - q.y).forEach((p) => {
      if (p.i === 5) { g.strokeStyle = '#d8bd84'; g.lineWidth = 3; g.beginPath(); g.ellipse(p.x, p.y, p.r * 1.9, p.r * .6, -.3, 0, TAU); g.stroke(); }
      g.beginPath(); g.arc(p.x, p.y, p.r + 1.8, 0, TAU); g.fillStyle = '#04040d'; g.fill();
      g.save(); g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fillStyle = p.b; g.fill(); g.clip();
      const d = Math.hypot(cx - p.x, cy - p.y) || 1;
      g.beginPath(); g.arc(p.x + (cx - p.x) / d * p.r * .45, p.y + (cy - p.y) / d * p.r * .45, p.r, 0, TAU); g.fillStyle = p.a; g.fill(); g.restore();
      if (p.i === 5) { g.strokeStyle = '#f3dfae'; g.lineWidth = 3; g.beginPath(); g.ellipse(p.x, p.y, p.r * 1.9, p.r * .6, -.3, .1, Math.PI - .1); g.stroke(); }
      if (p.i === chosen) { g.strokeStyle = '#f6efe6'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, p.r + 8, 0, TAU); g.stroke(); }
    });
  });
  function words() {
    const [days, au] = PLANETS[chosen], n = t(`planet.${chosen}`);
    buttons.forEach((b, i) => { b.textContent = t(`planet.${i}`); b.setAttribute('aria-pressed', String(i === chosen)); });
    say.textContent = days < 1000 ? t('atlas.say', { n, d: num(Math.round(days)), a: num(au, 2) }) : t('atlas.sayY', { n, y: num(days / 365.25, 1), a: num(au, 2) });
    v.wake();
  }
  return { live: v.live, wake: v.wake, words };
}

/* ---------- tools, and where each has been used ---------- */
const GATES = ['@sw.h', '@horizon.h', '@pull.h', '@light.h', '@galaxies.h', '@tonight.h', '@music.h'];   // titles that change with the language
const USED = {
  TypeScript: [...GATES, 'Cosmic Web Explorer', 'Cosmos Atlas', 'RepoGuide', 'GameForge', 'DevDesk'],
  WebGL2: ['@horizon.h', '@light.h', '@galaxies.h'],
  'Three.js': ['@sw.h', 'Cosmic Web Explorer'],
  'Web Audio': ['@sw.h', '@horizon.h', '@pull.h', '@music.h'],
  React: ['Cosmic Web Explorer', 'Cosmos Atlas', 'RepoGuide', 'GameForge', 'DevDesk'],
  Vite: [...GATES, 'Cosmic Web Explorer', 'Cosmos Atlas', 'RepoGuide', 'GameForge', 'DevDesk'],
  Vitest: [...GATES, 'Cosmic Web Explorer', 'Cosmos Atlas', 'RepoGuide', 'GameForge'],
  'Node.js': ['RepoGuide', 'DevDesk'],
  Express: ['RepoGuide', 'DevDesk'],
  SQLite: ['DevDesk'],
  Zod: ['DevDesk'],
  Python: ['@tech.exo'],
  pandas: ['@tech.exo'],
  matplotlib: ['@tech.exo'],
  Playwright: ['GameForge', 'DevDesk'],
  'GitHub Actions': [...GATES, 'Cosmic Web Explorer', 'Cosmos Atlas'],
};
export function techs(box, said, { t, still }) {
  let chosen = 'TypeScript', auto = true, on = false;
  const buttons = Object.keys(USED).map((name) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = name;
    b.onclick = () => { auto = false; said.setAttribute('aria-live', 'polite'); chosen = name; words(); };
    box.append(b);
    return b;
  });
  function words() {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === chosen)));
    const list = USED[chosen].map((p) => (p[0] === '@' ? t(p.slice(1)) : p));
    said.textContent = t('tech.used', { t: chosen, list: new Intl.ListFormat(document.documentElement.lang, { type: 'conjunction' }).format(list) });
  }
  // shows itself round until someone chooses; never while the keyboard is in it
  new IntersectionObserver(([e]) => { on = e.isIntersecting; }).observe(box);
  const names = Object.keys(USED);
  setInterval(() => { if (auto && on && !still() && !document.hidden && !box.contains(document.activeElement)) { chosen = names[(names.indexOf(chosen) + 1) % names.length]; words(); } }, 2200);
  return { words };
}
