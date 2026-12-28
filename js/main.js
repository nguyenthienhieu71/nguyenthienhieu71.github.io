import { createSpace } from './space.js';
import { multiverse } from './multiverse.js';
import { esi, web, atlas, techs } from './demos.js';
import { life, axis } from './life.js';
import EN from './en.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const mix = (a, b, k) => a + (b - a) * k;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window */ } },
};
const still = () => root.classList.contains('still');

/* ---------- words: Vietnamese lives in the page, English in en.js ---------- */
const VI = {
  'time.h': '{h} giờ', 'time.hm': '{h} giờ {m} phút', 'time.dh': '{d} ngày {h} giờ',
  'esi.x': '{x} lần Trái Đất',
  'atlas.say': '{n}: một năm dài {d} ngày Trái Đất, cách Mặt Trời {a} AU.', 'atlas.sayY': '{n}: một năm dài {y} năm Trái Đất, cách Mặt Trời {a} AU.',
  'planet.0': 'Sao Thủy', 'planet.1': 'Sao Kim', 'planet.2': 'Trái Đất', 'planet.3': 'Sao Hỏa', 'planet.4': 'Sao Mộc', 'planet.5': 'Sao Thổ', 'planet.6': 'Sao Thiên Vương', 'planet.7': 'Sao Hải Vương',
  'tech.used': '{t} có mặt trong {list}.', 'tech.exo': 'Khám phá ngoại hành tinh',
  'hey.0': 'Alo, Trái Đất nghe rõ không?', 'hey.1': 'Ai cắt dây của mình thế?', 'hey.2': 'Chỗ này hút thật sự.', 'hey.3': 'Đừng chạm vào mình nhé.', 'hey.4': 'Mình ổn. Chắc vậy.', 'hey.5': 'Tối nay chắc về muộn.',
  'mv.fall': 'Hiếu, vũ trụ này', 'mv.fallText': 'Ơ, về nhà rồi. Mà vẫn đang rơi.',
  'mv.cat': 'Hiếu, vũ trụ loài mèo', 'mv.catText': 'Hộp nào cũng chui vào. Hố đen cũng là một cái hộp.',
  'mv.bones': 'Hiếu, vũ trụ cũ kỹ', 'mv.bonesText': 'Chờ build xong từ thời Big Bang trước.',
  'mv.diver': 'Hiếu, vũ trụ dưới biển', 'mv.diverText': 'Hai vạn dặm dưới chân trời sự kiện.',
  'mv.robot': 'Hiếu, vũ trụ máy móc', 'mv.robotText': 'Lỗi 0x71: không tìm thấy mặt đất.',
  'mv.all': 'Hội đồng Hiếu đã đủ người', 'mv.allText': 'Năm vũ trụ, một hố đen, không ai mang theo dây dù.',
};
$$('[data-t]').forEach((e) => { VI[e.dataset.t] = e.textContent; });
$$('[data-ta]').forEach((e) => { VI[e.dataset.ta] = e.getAttribute('aria-label'); });
let words = VI;
const t = (k, v = {}) => (words[k] ?? VI[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n]);
const num = (v, d = 0) => v.toLocaleString(root.lang === 'en' ? 'en-US' : 'vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });

/* ---------- measures ---------- */
const hero = $('.hero'), fall = $('#fall'), work = $('#work'), stack = $('#stack'), bang = $('#bang');
let vw = 1, vh = 1, at = {};
function measure() {
  vw = root.clientWidth; vh = innerHeight;
  const top = (e) => Math.round(e.getBoundingClientRect().top + scrollY);
  at = { fall: top(fall), work: top(work), stack: top(stack), bang: top(bang), end: Math.max(1, root.scrollHeight - vh) };
  space?.resize(vw, vh, devicePixelRatio || 1);
  if (vw !== living.w || vh !== living.h) { living.w = vw; living.h = vh; living.resize(vw, vh, devicePixelRatio || 1); }
  dirty = true;
}

/* ---------- space ---------- */
let dirty = true, clock = 8, gulpAt = -9;
const space = createSpace($('#space'));
if (!space) root.classList.add('flat');
const ptr = { x: 0, y: 0, tx: 0, ty: 0, mass: 0, want: 0 };
const wave = { x: 0, y: 0, at: -99 };
const units = (x, y) => { const m = Math.min(vw, vh); return [(x - vw / 2) / m, (vh / 2 - y) / m]; };
const ripple = (x, y) => { [wave.x, wave.y] = units(x, y); wave.at = clock; };
const small = () => vw < 900;
// each thing swallowed makes the disk flare a little
const living = life($('#life'), { swallowed: () => { if (clock - gulpAt > 2.4) { gulpAt = clock; gulpSize = .38; } } });
let gulpSize = 1, nextWave = 6;

// the hole's place on screen, which the astronaut needs as much as the shader does
function holeAt(p) {
  const k = smooth((p - .25) * 1.5);
  return small() ? { c: [mix(.12, 0, k), mix(.52, .1, k)], zoom: .82 } : { c: [mix(Math.min(.56, vw / vh * .27), .3, k), mix(.04, 0, k)], zoom: 1 };
}
const holeP = () => clamp(scrollY / Math.max(1, at.work - vh));
function holePx() {
  const { c } = holeAt(holeP()), m = Math.min(vw, vh);
  return { x: vw / 2 + c[0] * m, y: vh / 2 - c[1] * m };
}

const starC = () => (small() ? { c: [.1, .5], zoom: .8 } : { c: [Math.min(.5, vw / vh * .24), .02], zoom: 1 });
const bangC = () => (small() ? { c: [0, .24], zoom: .8 } : { c: [-Math.min(.5, vw / vh * .24), .04], zoom: 1 });
const px = ({ c, zoom }) => { const m = Math.min(vw, vh); return { x: vw / 2 + c[0] * m, y: vh / 2 - c[1] * m, zoom }; };
function layers(y) {
  const out = [], w0 = at.work - vh, s0 = at.stack - vh * .75, b0 = at.bang - vh * .25;
  const toWorm = smooth((y - w0 - vh * .05) / (vh * .55)), toStar = smooth((y - s0) / (vh * .6)), toBang = smooth((y - b0) / (vh * .3));
  if (toWorm < 1) out.push({ i: 0, p: holeP(), a: 1, ...holeAt(holeP()) });
  if (toWorm > 0 && toStar < 1) out.push({ i: 1, p: clamp((y - w0) / (s0 + vh * .3 - w0)), a: toWorm, c: [0, 0], zoom: small() ? .8 : 1 });
  if (toStar > 0 && toBang < 1) {
    out.push({ i: 2, p: clamp((y - s0) / (b0 - s0)), a: toStar, ...starC() });
  }
  if (toBang > 0) out.push({ i: 3, p: bangP(y), a: toBang, ...bangC() });
  return out;
}
const bangP = (y) => clamp((y - at.bang + vh * .05) / Math.max(1, at.end - at.bang - vh * .1));

/* ---------- the page's own response to where you are ---------- */
const spans = $$('h1 span'), astro = $('#astro'), me = $('.route .me'), marks = $$('.route span');
const floats = $$('[data-depth]');
const mine = $('#mine'), yours = $('#yours'), dil = $('#dil'), rs = $('#rs');
let dilText = '', hand = 0, pose = { x: 0, y: 0, size: 1, turn: 0 };

function dilate(p) {
  const r = 1 + 16 * Math.pow(1 - clamp(p), 3.2) + .00018;
  return { r, k: 1 / Math.sqrt(1 - 1 / r) };                    // a clock held still at r, seen from far away
}
function showClock(y, dt) {
  const p = clamp((y - at.fall) / Math.max(1, at.work - vh - at.fall)), { r, k } = dilate(p * .985);
  const mins = Math.round(k * 60), h = Math.floor(mins / 60);
  const text = h >= 24 ? t('time.dh', { d: Math.floor(h / 24), h: h % 24 }) : mins % 60 ? t('time.hm', { h, m: String(mins % 60).padStart(2, '0') }) : t('time.h', { h });
  if (text !== dilText) { dilText = text; dil.textContent = text; rs.textContent = num(r, r < 1.1 ? 4 : 1); }
  if (!still()) {
    hand += dt * 22;
    mine.setAttribute('transform', `rotate(${(hand % 360).toFixed(1)} 50 50)`);
    // past a few turns a second a hand is only a blur, so stop where the eye does
    yoursAt += dt * 22 * Math.min(k, 26);
    yours.setAttribute('transform', `rotate(${(yoursAt % 360).toFixed(1)} 50 50)`);
  }
}
let yoursAt = 0;

function placeAstro(y) {
  const box = astro.offsetWidth, k = clamp(y / (vh * 1.25)), go = k * k, h = holePx();
  const m = Math.min(vw, vh), bob = still() ? 0 : Math.sin(clock * .8) * 14 + Math.sin(clock * 1.9) * 4, sway = still() ? 0 : Math.sin(clock * .53) * .13 + Math.sin(clock * 1.27) * .04;
  // now and then the tide gives him a tug
  const beat = still() ? 0 : Math.pow(Math.max(0, Math.sin(clock * .72)), 24);
  const sx = small() ? vw * .74 : h.x - m * .36, sy = small() ? vh * .40 : vh * .69;
  const swirl = go * 2.4, dx = sx - h.x, dy = sy - h.y;
  const x = h.x + (dx * Math.cos(swirl) - dy * Math.sin(swirl)) * (1 - go) + (ptr.x * 14 + beat * 26) * (1 - go);
  const yy = h.y + (dx * Math.sin(swirl) + dy * Math.cos(swirl)) * (1 - go) + (bob - beat * 14) * (1 - go) - ptr.y * 10 * (1 - go);
  const s = Math.max(0, 1 - go * 1.02), turn = swirl * 1.5 + sway;
  pose = { x, y: yy, size: box * s, turn };
  astro.style.transform = `translate3d(${(x - box / 2).toFixed(1)}px,${(yy - box / 2).toFixed(1)}px,0) rotate(${turn.toFixed(3)}rad) scale(${(s * (1 + beat * .13)).toFixed(3)},${(s * (1 - beat * .07)).toFixed(3)})`;
  mutterAt(x, yy, box, s);
  astro.style.visibility = s < .03 ? 'hidden' : '';
}

// he keeps trying the radio
const mutter = $('#mutter');
let line = -1, nextLine = 4;
function mutterAt(x, y, box, s) {
  if (still() || s < .8 || astro.style.opacity === '0' || root.classList.contains('loading') || $('#radio').classList.contains('on')) { mutter.classList.remove('on'); return; }
  if (clock - 8 > nextLine) {
    if (mutter.classList.toggle('on')) { line = (line + 1) % 6; mutter.textContent = t(`hey.${line}`); nextLine = clock - 8 + 4.2; } else nextLine = clock - 8 + 3.4;
  }
  mutter.style.transform = `translate3d(${(x + box * (small() ? -.55 : .1)).toFixed(0)}px,${(y - box * .62).toFixed(0)}px,0)`;
}

let widths = '';
function stretchName(y) {
  if (y > vh * 1.1) return;
  // the letters feel the tide too: wider as the fall begins, and toward the pointer
  const pull = clamp(y / vh);
  const w = spans.map((_, i) => Math.round(clamp(96 + pull * 54 + (still() ? 0 : Math.sin(clock * .9 - i * 1.1) * 9) + (still() ? 0 : Math.max(0, ptr.x) * 16 * (1 - Math.abs(ptr.y * 1.4 + (i - 1) * .7))), 60, 150)));
  if (String(w) === widths) return;
  widths = String(w);
  spans.forEach((s, i) => s.style.setProperty('--w', `${w[i]}%`));
}

function page(y, dt) {
  placeAstro(y);
  stretchName(y);
  if (y > at.fall - vh && y < at.work) showClock(y, dt);
  // a veil while there is a lot to read, lifted where there is a lot to see
  const reading = smooth((y - at.work + vh * .1) / (vh * .7)) * (1 - smooth((y - at.stack + vh * 1.1) / (vh * .5)));
  root.style.setProperty('--dim', (reading * .34).toFixed(3));
  if (y > at.bang - vh) {
    const b = bangP(y), d = smooth((b - .50) / .22);
    bang.style.setProperty('--hush', (smooth((b - .01) / .05) * (1 - smooth((b - .13) / .05))).toFixed(3));
    bang.style.setProperty('--dawn', d.toFixed(3));
    bang.style.setProperty('--dawnv', d > .02 ? 'visible' : 'hidden');
    if (!still()) { bang.style.setProperty('--wy', `${(Math.sin(clock * .7) * 16).toFixed(1)}px`); bang.style.setProperty('--wr', `${(Math.sin(clock * .41) * 5).toFixed(2)}deg`); }
    bang.style.setProperty('--ws', (1.5 - .5 * d - clamp((b - .72) / .28) * .06).toFixed(3));
  }
  for (const f of floats) {
    if (!f.near) continue;
    const mid = f.home - y - vh / 2;
    let sway = still() ? 0 : Math.sin(clock * .6 + f.seed) * 20, side = still() ? 0 : Math.cos(clock * .43 + f.seed) * 16, roll = still() ? 0 : f.junk ? clock * (f.seed % 2 > 1 ? 9 : -7) : Math.sin(clock * .5 + f.seed) * 6;
    if (f.brace && !still()) {
      // the beam goes by, and he feels it
      const a = axis(clock), hit = Math.pow(Math.abs(a.x) / Math.hypot(a.x, a.y), 5);
      side -= hit * 34 + Math.sin(clock * 47) * hit * 4; roll -= hit * 9;
    }
    f.el.style.transform = `translate3d(${side.toFixed(1)}px,${(still() ? 0 : mid * f.depth + sway).toFixed(1)}px,0) rotate(${(still() ? f.lean : f.lean + mid * f.spin + roll).toFixed(2)}deg)`;
  }
  // which leg of the journey, and how far along it
  const legs = [0, at.work - vh * .5, at.stack - vh * .5, at.bang, at.end];
  let leg = 0;
  while (leg < 3 && y >= legs[leg + 1]) leg++;
  const along = leg === 3 ? 3 : leg + clamp((y - legs[leg]) / (legs[leg + 1] - legs[leg]));
  me.style.transform = `translate3d(0,${(along / 3 * me.parentElement.clientHeight).toFixed(1)}px,0)`;
  if (marks.leg !== leg) { marks.leg = leg; marks.forEach((m, i) => m.classList.toggle('on', i === leg)); document.body.dataset.c = ['hole', 'worm', 'star', 'bang'][leg]; }
}
floats.forEach((el, i) => { floats[i] = { el, depth: +el.dataset.depth, spin: +(el.dataset.spin || .012), lean: +(el.dataset.lean || 0), seed: i * 1.9, junk: el.classList.contains('junk'), brace: el.classList.contains('brace'), home: 0, near: false }; });
const nearby = new IntersectionObserver((es) => es.forEach((e) => { const f = floats.find((v) => v.el === e.target); f.near = e.isIntersecting; }), { rootMargin: '60% 0px' });
floats.forEach((f) => nearby.observe(f.el));
function homes() { floats.forEach((f) => { f.el.style.transform = 'none'; const b = f.el.getBoundingClientRect(); f.home = b.top + scrollY + b.height / 2; }); }

/* ---------- one clock for everything ---------- */
let rush = 0, last = 0, lastY = -1, slow = 0, frames = 0, asleep = false;
function tick(now) {
  if (document.hidden) { asleep = true; return; }
  requestAnimationFrame(tick);
  const gap = now - last, dt = clamp(gap / 1000, 0, .05), y = clamp(glideStep(now), 0, at.end + 200);
  last = now;
  const quiet = still() && !dirty && y === lastY;
  if (quiet) return;
  if (!still()) clock += dt;
  const k = 1 - Math.exp(-dt * 5);
  ptr.x += (ptr.tx - ptr.x) * k; ptr.y += (ptr.ty - ptr.y) * k; ptr.mass += (ptr.want - ptr.mass) * k;
  page(y, dt);
  if (!still()) {
    // space rings by itself every so often
    if (clock > nextWave) { nextWave = clock + 7 + Math.random() * 5; const c = document.body.dataset.c; const s = c === 'hole' ? holePx() : c === 'star' ? px(starC()) : c === 'bang' ? px(bangC()) : { x: vw * Math.random(), y: vh * Math.random() }; ripple(s.x, s.y); }
    const L = layers(y), a = (i) => { const l = L.find((q) => q.i === i), over = L.find((q) => q.i === i + 1); return l ? l.a * (1 - (over ? over.a : 0)) : 0; }, hp = holeP();
    rush += (Math.min(1.2, Math.abs(y - lastY) / Math.max(dt, .008) / 2600) - rush) * k;
    living.draw(dt, clock, {
      hole: a(0) * (1 - smooth((hp - .35) / .3)), worm: a(1), star: a(2), bang: a(3) * smooth((bangP(y) - .5) / .2), rush,
      holeAt: holePx(), reach: 17 / mix(17, 1.7, Math.pow(hp, .88)) * holeAt(hp).zoom, starAt: px(starC()), bangAt: px(bangC()),
    });
  } else living.clear();
  if (space) {
    const m = Math.min(vw, vh), age = clock - gulpAt;
    space.draw(layers(y), {
      t: clock, m: [ptr.x * vw / 2 / m, ptr.y * vh / 2 / m], mass: still() ? 0 : ptr.mass,
      wave: [wave.x, wave.y, still() ? 99 : clock - wave.at], gulp: age < 3 ? gulpSize * Math.min(1, age * 8) * Math.exp(-age * 2.2) : 0,
    });
    // learn whether this machine keeps up; the first second is only loading
    if (++frames > 60 && gap < 200) { slow = slow * .96 + (gap > 24 ? .04 : 0); if (slow > .5) { slow = 0; frames = 0; space.ease(); } }
    dirty = !space.ready() && !space.failed();
  } else dirty = false;
  lastY = y;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && asleep) { asleep = false; last = performance.now(); requestAnimationFrame(tick); } });

/* ---------- a mouse wheel moves in notches; falling does not ----------
   The page chases where the wheel has asked it to be, closing a fixed share of the gap each moment. */
let goal = null, mineY = 0;
function glideStep(now) {
  if (goal === null) return scrollY;
  if (Math.abs(scrollY - Math.round(mineY)) > 3) { goal = null; return scrollY; }     // a key, a link or the scrollbar took over
  const dt = Math.min(.05, (now - last) / 1000);
  mineY += (goal - mineY) * (1 - Math.exp(-dt * 8.5));
  if (Math.abs(goal - mineY) < .5) { mineY = goal; goal = null; }
  scrollTo({ top: mineY, behavior: 'instant' });
  return mineY;
}
addEventListener('wheel', (e) => {
  const notch = Math.abs(e.wheelDeltaY || 0);
  if (still() || e.ctrlKey || e.shiftKey || e.deltaX || notch < 120 || notch % 120) { goal = null; return; }
  e.preventDefault();
  if (goal === null) { mineY = scrollY; goal = scrollY; }
  goal = clamp(goal + (e.deltaMode === 1 ? e.deltaY * 34 : e.deltaY), 0, root.scrollHeight - innerHeight);
}, { passive: false });
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const to = $(a.getAttribute('href'));
  if (!to) return;
  e.preventDefault();
  goal = null;
  // the big bang is a place in time: land where there is something to read
  const top = to === bang ? root.scrollHeight : to === work ? $('.lead h2').getBoundingClientRect().top + scrollY - vh * .28 : to === stack ? $('.stack-copy').getBoundingClientRect().top + scrollY - vh * .22 : to.id === 'top' ? 0 : to.getBoundingClientRect().top + scrollY;
  const far = Math.abs(top - scrollY) > vh * 5;
  scrollTo({ top, behavior: still() || far ? 'instant' : 'smooth' });
  history.replaceState(null, '', to.id === 'top' ? location.pathname : `#${to.id}`);
  const h = to.id === 'top' ? $('.mark') : $('h2', to) || to;
  if (h !== $('.mark')) h.tabIndex = -1;
  h.focus({ preventScroll: true });
}));

/* ---------- pointer: a small mass of your own ---------- */
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  ptr.tx = e.clientX / vw * 2 - 1; ptr.ty = 1 - e.clientY / vh * 2; ptr.want = 1;
}, { passive: true });
root.addEventListener('pointerleave', () => { ptr.want = 0; });
addEventListener('pointerdown', (e) => { if (!e.target.closest('a,button,input,.stage')) ripple(e.clientX, e.clientY); }, { passive: true });

/* ---------- header ---------- */
const bar = $('.bar');
let mark = 0;
addEventListener('scroll', () => {
  const y = scrollY;
  bar.style.setProperty('--dark', clamp(y / 200).toFixed(2));
  if (Math.abs(y - mark) > 14) { bar.classList.toggle('away', y > mark && y > vh * .6); mark = y; }
}, { passive: true });

const motion = $('#motion');
function setStill(on, save) {
  root.classList.toggle('still', on);
  motion.setAttribute('aria-pressed', String(on));
  if (save) store.set('still', on ? '1' : '0');
  goal = null; dirty = true;
  Object.values(demos).forEach((d) => d.wake?.());
}
motion.onclick = () => setStill(!still(), true);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => setStill(e.matches));

/* ---------- demos ---------- */
const kit = { t, num, still };
const demos = { esi: esi($('#esi'), kit), web: web($('#web'), kit), atlas: atlas($('#atlas'), kit), techs: techs($('#techs'), $('#used'), kit) };
const live = new IntersectionObserver((es) => es.forEach((e) => demos[e.target.id].live(e.isIntersecting)), { threshold: .05 });
['esi', 'web', 'atlas'].forEach((id) => live.observe($(`#${id}`)));

const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
$$('.lead h2,.lead p,.feat,.mid,.trio,.stack-copy').forEach((e) => { e.classList.add('in-wait'); seen.observe(e); });

multiverse({
  button: astro, canvas: $('#tide'), radio: $('#radio'), t, store, still,
  hole: holePx, place: () => pose, wave: ripple, gulp: () => { gulpAt = clock; gulpSize = 1; },
});

/* ---------- language ---------- */
function setLang(lang) {
  words = lang === 'en' ? EN : VI;
  root.lang = lang;
  $$('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
  $$('[data-ta]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.ta)));
  $('#lang').setAttribute('aria-label', lang === 'en' ? 'Chuyển sang tiếng Việt' : 'Switch to English');
  dilText = '';
  showClock(scrollY, 0);
  Object.values(demos).forEach((d) => d.words());
  measure(); homes();
}
$('#lang').onclick = () => { const l = root.lang === 'en' ? 'vi' : 'en'; store.set('lang', l); setLang(l); };

/* ---------- nothing is shown before it is really here ---------- */
$$('.ph').forEach((box) => {
  const img = $('img', box);
  const show = () => img.decode().catch(() => {}).then(() => { if (img.naturalWidth) box.classList.add('here'); });
  if (img.complete && img.naturalWidth) show(); else img.addEventListener('load', show, { once: true });
});
async function arrive() {
  const load = $('.load'), began = performance.now();
  const shaders = new Promise((done) => { const look = () => (!space || space.ready() || space.failed() ? done() : setTimeout(look, 40)); look(); });
  const jobs = [document.fonts?.ready, document.fonts?.load('900 80px Anybody', 'Nguyễn'), $('#astro img').decode().catch(() => {}), shaders];
  let got = 0;
  const step = () => { const n = Math.round(++got / jobs.length * 100); load.style.setProperty('--n', n); load.setAttribute('aria-valuenow', n); };
  // a slow line may keep a picture waiting, but never the reader
  await Promise.race([Promise.all(jobs.map((j) => Promise.resolve(j).then(step, step))), new Promise((r) => setTimeout(r, 7000))]);
  await new Promise((r) => setTimeout(r, Math.max(0, 500 - (performance.now() - began))));
  const h = holePx();
  load.style.setProperty('--hx', `${h.x}px`); load.style.setProperty('--hy', `${h.y}px`);
  root.classList.replace('loading', 'opening');
  setTimeout(() => root.classList.remove('opening'), 1150);
}

/* ---------- start ---------- */
motion.setAttribute('aria-pressed', String(still()));
measure();
setLang(store.get('lang') === 'en' ? 'en' : 'vi');
new ResizeObserver(() => { measure(); }).observe(document.body);
addEventListener('resize', () => { measure(); homes(); });
document.fonts?.ready.then(() => { measure(); homes(); });
requestAnimationFrame((n) => { last = n; tick(n); });
window.__up = true;
arrive();
