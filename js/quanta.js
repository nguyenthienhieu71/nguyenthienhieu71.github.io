// A hundred thousand chances. The same sparks are, in turn: the die, an electron that is nowhere in particular,
// and single particles landing behind two slits.
const TAU = Math.PI * 2;
// where the slits and the screen are, in units of the shorter side; the shader that draws the waves uses the same numbers
export const SLIT = { half: .085, top: .36, line: -.04, k: TAU / .043, wide: .27 };

function table(f, a, b, n = 3000) {
  const c = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) c[i + 1] = c[i] + f(a + (i + .5) / n * (b - a));
  return () => { const u = Math.random() * c[n]; let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= u) lo = m; else hi = m; } return a + (lo + (u - c[lo]) / (c[hi] - c[lo] || 1)) / n * (b - a); };
}
// real hydrogen orbitals: the radius from its own distribution, the direction by trial
const ORBITALS = [
  { R: (r) => r * r * Math.exp(-r / 3), far: 34, size: 15, Y: (c) => (3 * c * c - 1) / 2 },
  { R: (r) => r ** 3 * Math.exp(-r / 4), far: 52, size: 23, Y: (c, p) => c * (1 - c * c) * Math.cos(2 * p) / .3849 },
  { R: (r) => r * (1 - r / 4 + r * r / 80) * Math.exp(-r / 4), far: 48, size: 22, Y: (c) => c },
];
export function cloud(which, n) {
  const o = ORBITALS[which], radius = table((r) => (r * o.R(r)) ** 2, 0, o.far), out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    let c, p, y; do { c = Math.random() * 2 - 1; p = Math.random() * TAU; y = o.Y(c, p); } while (Math.random() > y * y);
    const r = radius(), s = Math.sqrt(1 - c * c) * r / o.size;
    out.set([s * Math.cos(p), c * r / o.size, s * Math.sin(p), Math.sign(y * o.R(r))], i * 4);
  }
  return out;
}
export function hits(n) {
  const h = SLIT.top - SLIT.line, x = table((v) => Math.cos(SLIT.k * (Math.hypot(v - SLIT.half, h) - Math.hypot(v + SLIT.half, h)) / 2) ** 2 * Math.exp(-((v / SLIT.wide) ** 2)), -.62, .62);
  const bell = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * .13, out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const side = Math.random() < .5 ? -1 : 1; out.set([x(), SLIT.line - .012 - Math.random() * .34, side * .14 + bell(), side], i * 4); }
  return out;
}

export const QUANTA_V = `precision highp float;
attribute vec4 aR;attribute vec4 aA;attribute vec4 aB;attribute vec4 aD;attribute vec4 aS;
uniform vec2 uRes,uC;uniform float uT,uZoom,uDot,uPeek;uniform mat3 uR,uV;uniform vec3 uPos,uEye;
uniform vec4 uQ;        // 1 = a die, which orbital 0..2, 1 = behind the slits, how many have landed
uniform float uShow;varying vec4 vC;
float ease(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
void main(){
  // on the die: faces, but mostly edges
  float f=floor(aR.x*5.999),ax=floor(f*.5),sg=mod(f,2.)*2.-1.;vec2 uv=(aR.yz-.5)*.96;
  float edge=step(.45,aR.w);uv.x=mix(uv.x,sign(uv.x)*.475,edge);
  vec3 q=vec3(uv.x,sg*.49,uv.y);if(ax>1.5)q=q.yzx;else if(ax>.5)q=q.zxy;
  vec3 D=uR*q+uPos;
  // nowhere in particular
  float late=(aR.w-.5)*.5,o=uQ.y;vec4 A=mix(aA,aB,ease((o-.35-late*.5)/.4)),O=mix(A,aD,ease((o-1.35-late*.5)/.4));
  float a=uT*.33,c=cos(a),s=sin(a);vec3 P=O.xyz;P.xz=mat2(c,s,-s,c)*P.xz;P.xy=mat2(.94,.34,-.34,.94)*P.xy;
  float seen=fract(uT*(.35+aR.y*.5)+aR.z*7.);         // found here, then not
  float go=ease(uQ.x*1.5-aR.z*.5);vec3 W=mix(P*1.15,D,go);
  float stir=sin(go*3.1416);W+=stir*.55*vec3(sin(aR.x*40.+uT+W.y*3.),cos(aR.y*40.-uT*.7),sin(aR.z*40.+W.x*3.));
  vec3 v=(W-uEye)*uV;float z=max(v.z,.05);vec2 pos=v.xy/z*1.5;
  // behind the slits: one at a time, wherever chance says
  float sl=ease(uQ.z*1.4-aR.y*.4),rain=step(.955,aR.w),turnv=fract(uT*(.35+aR.x*.3)+aR.z);
  float landed=mix(clamp((uQ.w-aR.w)*26.,0.,1.),clamp(turnv*1.7,0.,1.),rain);
  float x=mix(aS.x,aS.z,ease(uPeek*1.5-aR.x*.5));
  vec2 slit=vec2((fract(aR.w*37.)<.5?-1.:1.)*${SLIT.half.toFixed(4)},${SLIT.top.toFixed(4)}),line=vec2(x,${SLIT.line.toFixed(4)});
  vec2 S=landed<.8?mix(slit,line,landed/.8):vec2(x,mix(line.y,aS.y,1.-pow(1.-(landed-.8)/.2,2.)));
  pos=mix(pos,S,sl);
  pos=uC+pos*uZoom;gl_Position=vec4(pos*2.*min(uRes.x,uRes.y)/uRes,0.,1.);
  float big=pow(fract(aR.w*7.77),12.),fresh=smoothstep(.12,0.,uQ.w-aR.w)*step(0.,uQ.w-aR.w);
  gl_PointSize=clamp((1.1+big*2.6+sl*(fresh*2.+rain*1.6))*mix(4.2/z,1.05,sl)*uDot,1.,12.);
  vec3 orb=mix(vec3(.42,.34,1.),vec3(1.,.62,.26),step(0.,O.w))+.25*big;
  vec3 col=mix(orb*(.25+1.1*pow(sin(seen*3.1416),4.)),mix(vec3(.55,.42,1.),vec3(1.,.86,.62),edge),go);
  vec3 dot_=mix(vec3(.45,.82,1.),vec3(1.),fresh)*(1.+fresh*1.5+rain*.6);
  dot_=mix(dot_,aS.w<0.?vec3(1.,.62,.30):vec3(.62,.48,1.),uPeek*.8);
  col=mix(col,dot_*step(.001,landed)*(rain>.5?1.-smoothstep(.75,1.,turnv):1.),sl);
  vC=vec4(col*uShow*mix(.42,.62,sl)*(1.+big*2.),1.);
}`;
