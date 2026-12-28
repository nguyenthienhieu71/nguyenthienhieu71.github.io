// Does God play dice? The die itself: how it hangs, how it is thrown, and where the camera is.
// Matrices are nine numbers, column by column, the way the graphics card wants them.
const mul = (a, b) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]); return o; };
const flip = (a) => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]];
const turn = ([x, y, z], t) => { const c = Math.cos(t), s = Math.sin(t), k = 1 - c; return [c + x * x * k, y * x * k + z * s, z * x * k - y * s, x * y * k - z * s, c + y * y * k, z * y * k + x * s, x * z * k + y * s, y * z * k - x * s, c + z * z * k]; };
const app = (m, v) => [0, 1, 2].map((r) => m[r] * v[0] + m[3 + r] * v[1] + m[6 + r] * v[2]);
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
// faces as printed on the die: opposite sides add up to seven
const UP = { 1: turn([1, 0, 0], 0), 6: turn([1, 0, 0], Math.PI), 2: turn([0, 0, 1], Math.PI / 2), 5: turn([0, 0, 1], -Math.PI / 2), 3: turn([1, 0, 0], -Math.PI / 2), 4: turn([1, 0, 0], Math.PI / 2) };
// one spot on each face, in the die's own space: the way out
const a = .24, SPOT = { 1: [0, .5, 0], 6: [a, -.5, a], 2: [.5, a, a], 5: [-.5, 0, 0], 3: [0, 0, .5], 4: [a, a, -.5] };
const LONG = 2.5, BOUNCES = [[0, .66, 1.5], [.66, 1.22, .46], [1.22, 1.6, .16], [1.6, 1.84, .045]];
export const FLOOR = -1.05;

export function createDie() {
  let R = UP[1], from = R, spinAxis = [1, 0, 0], angle = 0, target = R, t = -1, y0 = 0, hits = 0, rest = 0, pos = [0, 0, 0];
  let doom = false;
  const it = { n: 0, toll: 0, broken: false, age: -1, may: () => true, seed: [0, 0], hitAge: 99, hitPow: 0, done: false };
  const hang = (clock) => mul(turn([0, 1, 0], clock * .42), mul(turn([1, 0, 0], .62 + Math.sin(clock * .31) * .5), turn([0, 0, 1], clock * .27)));
  const support = (m) => .5 * (Math.abs(m[1]) + Math.abs(m[4]) + Math.abs(m[7])) - .05;
  it.throw = (calm, face) => {
    const r = crypto.getRandomValues(new Uint32Array(4));
    it.n = face || 1 + r[0] % 6; it.seed = [r[1] / 2 ** 32 * 40 - 20, r[2] / 2 ** 32 * 40 - 20];
    from = R; target = mul(turn([0, 1, 0], r[3] / 2 ** 32 * 6.2832), UP[it.n]);
    // the one turn that takes it from here to there, plus two more for luck
    const rel = mul(from, flip(target)), th = Math.acos(clamp((rel[0] + rel[4] + rel[8] - 1) / 2, -1, 1)), ax = [rel[5] - rel[7], rel[6] - rel[2], rel[1] - rel[3]];
    spinAxis = len(ax) > 1e-3 ? unit(ax) : [1, 0, 0]; if (len(ax) <= 1e-3 && th > 1) spinAxis = unit([rel[0] + 1, rel[1], rel[2]]);
    angle = th + Math.PI * 4; y0 = Math.max(0, pos[1] - support(from) - FLOOR); t = calm ? LONG : 0; hits = 0; it.done = false;
  };
  // thrown again and again by someone who never once looks inside
  const ENOUGH = 6;
  it.toss = (calm, face) => { if (it.broken || doom) return; it.throw(calm, face); if (++it.toll >= ENOUGH) doom = true; };
  it.peeked = () => { if (!it.broken && !doom) it.toll = 0; };
  it.mend = () => { it.broken = doom = false; it.toll = 0; it.age = -1; };
  it.crack = () => [it.broken ? 1 : [0, 0, .28, .48, .68, .86, 1][it.toll], it.broken ? it.age : -1];
  it.reset = () => { if (it.broken) return; doom = false; it.toll = 0; t = -1; it.done = false; it.hitAge = 99; };
  it.thrown = () => t >= 0;
  /** returns true at the moment it hits the floor */
  it.step = (dt, clock) => {
    it.hitAge += dt;
    if (it.broken) { it.age = Math.min(60, it.age + dt); const k = smooth(it.age / 2.6); R = mul(turn([.2, .96, .19], dt * .16), R); pos = [0, mix(rest, .05, k), 0]; return false; }
    if (t < 0) { R = hang(clock); pos = [0, Math.sin(clock * .7) * .05, 0]; return false; }
    t = Math.min(LONG, t + dt);
    R = mul(turn(spinAxis, angle * (1 - t / LONG) ** 2.6), target);
    let b = 0;
    BOUNCES.forEach(([s, e, h], i) => { if (t >= s && t < e) { const u = (t - s) / (e - s); b = 4 * h * u * (1 - u) + (i ? 0 : y0 * (1 - u)); } });
    pos = [0, FLOOR + support(R) + b, 0];
    it.done = t >= LONG - .35;
    const count = BOUNCES.filter((q) => t >= q[1]).length, hit = count > hits;
    if (hit) { it.hitAge = 0; it.hitPow = [1, .5, .22, .08][count - 1]; }
    hits = count;
    if (doom && hits > 0 && it.may()) { it.broken = true; it.n = 7; it.done = true; it.hitPow = 1; it.age = dt ? 0 : 60; rest = pos[1]; if (!dt) pos = [0, .05, 0]; }
    return hit || (it.broken && it.age === 0);
  };
  /** dive: 0 watching .. 1 inside one of the spots; high: how far above the table */
  it.view = (dive, high) => {
    const eye0 = [0, mix(.9, 2.3, high), mix(-4.4, -4.0, high)], look0 = [0, mix(0, -.45, high), 0], spot = it.broken ? pos : add(app(R, SPOT[it.n || 1]), pos);
    const k = smooth(dive), from = add(eye0, spot, -1), dir = unit(unit(from).map((v, i) => mix(v, [0, 1, -.16][i], smooth(dive * 1.7)))), far = len(from) * Math.pow(.010, k ** 1.25);
    const eye = dive > 0 ? add(spot, dir, far) : eye0, look = look0.map((v, i) => mix(v, spot[i], smooth(dive * 2.2)));
    const f = unit(add(look, eye, -1)), s = unit(cross([0, 1, 0], f)), u = cross(f, s);
    return { eye, V: [...s, ...u, ...f], R, pos };
  };
  return it;
}
