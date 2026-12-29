// Two clocks that started together. His own always runs true; what differs is everybody else's.
// Whatever Earth has lived through stays lived through: climb back out of the hole, and they are still older.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, part = (v, a, b) => clamp((v - a) / (b - a));
const DAY = 86400, YEAR = 365.25 * DAY, two = (n) => String(n).padStart(2, '0');

export function createDrift(el, { t, num }) {
  const [mine, theirs] = el.querySelectorAll('b'), who = el.querySelectorAll('span')[1];
  let his = 0, gap = 0, most = 0, young = 0, reborn = false, noise = 0, beat = 0, kick = 0, seed = 0, label = '';
  const say = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  function span(s) {
    const minus = s < 0 ? '−' : ''; s = Math.abs(s);
    if (s >= YEAR) return minus + t('drift.y', { y: num(Math.floor(s / YEAR)), d: Math.floor(s % YEAR / DAY) });
    if (s >= DAY) return minus + t('drift.d', { d: Math.floor(s / DAY), h: Math.floor(s % DAY / 3600) });
    return `${minus}${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(Math.floor(s) % 60)}`;
  }
  // the age of everything, from its power of ten in seconds
  function age(p) {
    if (p < -1.5) return t('drift.p', { n: String(Math.floor(p)).replace('-', '⁻').replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]) });
    const s = 10 ** p, y = s / YEAR, round = (v) => { const k = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return num(Math.round(v / k) * k); };
    if (s < 100) return t('drift.s', { n: num(s, s < 10 ? 1 : 0) });
    if (y < 1) return t('drift.days', { n: num(s / DAY, s < 10 * DAY ? 1 : 0) });
    return y < 1e6 ? t('drift.years', { n: round(y) }) : y < 1e9 ? t('drift.my', { n: round(y / 1e6) }) : t('drift.gy', { n: num(y / 1e9, 1) });
  }
  // while a die is in the air no digit is settled
  const roll = (s) => s.replace(/\d/g, (c, i) => { const r = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453, f = r - Math.floor(r); return f < .55 ? Math.floor(f * 18.18) : c; });
  return {
    /** now: where in the story we are; dt: seconds of his own time */
    draw(dt, clock, { hole, worm, star, dice, inside, god, tell, meet, era, bang, strain, calm }) {
      his += dt;
      if (tell > .8) { reborn = true; young += dt; } else { young = 0; if (reborn && god < .05) { reborn = false; his = gap = most = 0; } }
      most = Math.max(most, 10 ** (8.36 * clamp(hole) ** .8) - 1);                       // an hour here, seven years there
      if (star > .5 && !calm) { beat += dt; if (beat > .62) { beat = 0; most += (5 + Math.random() * 9) * DAY; gap = most; kick = 1; } }
      gap = calm ? most : gap + (most - gap) * (1 - Math.exp(-dt * 4)); kick *= Math.exp(-dt * 9);
      let a, b, next = 'drift.earth';
      if (tell > .8) {                                                                   // there is no Earth yet, and will not be for nine billion years
        next = 'drift.all'; a = span(young);
        const p = era > .42 ? mix(13.079, 16.8, part(era, .42, .8)) + .84 * part(bang, .25, .96) : era > 0 ? mix(9, 13.079, part(era, 0, .14)) : tell < 1 ? mix(-35, 1.5, part(tell, .8, 1)) : mix(1.5, 9, part(meet, .87, 1));
        b = age(p);
      } else {
        const back = (1 - clamp(god)) ** 6;                                              // time itself runs out
        const wild = calm ? 0 : worm * (Math.sin(clock * 1.1) + .6 * Math.sin(clock * 2.7)) * 46 * YEAR;
        a = span(his * back); b = span((his + gap + wild) * back);
        if ((dice || inside > .3) && !calm) {
          noise += dt; if (noise > .09) { noise = 0; seed = Math.random() * 99; }
          b = roll(b); if (inside > .3) a = roll(a);
        }
      }
      if (label !== t(next)) who.textContent = label = t(next);
      say(mine, a); say(theirs, b);
      const h = calm ? 0 : strain * 4 + kick * .05, s = h ? `scale(${(1 + h).toFixed(3)},${(1 - h * .6).toFixed(3)})` : ''; if (theirs.style.transform !== s) theirs.style.transform = s;
    },
  };
}
