// The faint unevenness of the young universe, as a sum of plane waves. One list serves twice: it colours
// the oldest light, and it tells matter where to fall afterwards, so the specks you see really do grow into the web.
const N = 30, S = 1.12;
let seed = 71;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const waves = Array.from({ length: N }, (_, i) => {
  const k = Math.PI * 2 / (.15 + .50 * ((i + rnd()) / N) ** 1.3), a = i * 2.39996 + rnd() * .5;
  return { x: Math.cos(a) * k, y: Math.sin(a) * k, k, p: rnd() * 6.2832, a: .6 + rnd() * .8 };
});
const size = Math.sqrt(waves.reduce((s, w) => s + w.a * w.a / 2, 0));
waves.forEach((w) => { w.a *= S / size; });
const f = (v) => v.toFixed(4);
const arg = (w) => `dot(q,vec2(${f(w.x)},${f(w.y)}))+${f(w.p)}`;
export const FIELD = `
float lumps(vec2 q){return ${waves.map((w) => `${f(w.a)}*cos(${arg(w)})`).join('+')};}
vec2 fallTo(vec2 q){return ${waves.map((w) => `vec2(${f(-w.a * w.x / w.k / w.k)},${f(-w.a * w.y / w.k / w.k)})*sin(${arg(w)})`).join('+')};}
`;
