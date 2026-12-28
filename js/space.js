// Draws whichever place the page is passing through, and both of them while one gives way to the next.
import { VERT, BLACKHOLE, WORMHOLE, NEUTRON, BIGBANG } from './shaders.js';

const NAMES = ['uRes', 'uT', 'uP', 'uA', 'uC', 'uZoom', 'uM', 'uMass', 'uWave', 'uGulp'];

export function createSpace(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const src = [BLACKHOLE, WORMHOLE, NEUTRON, BIGBANG];
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  let progs = [];

  function shader(type, text) {
    const s = gl.createShader(type);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    return s;
  }
  function begin(i) {
    const p = gl.createProgram(), v = shader(gl.VERTEX_SHADER, VERT), f = shader(gl.FRAGMENT_SHADER, src[i]);
    gl.attachShader(p, v); gl.attachShader(p, f);
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    return { p, f, ready: false, at: {} };
  }
  // asking a program for its status waits for the compiler, so ask only when it says it is done
  function usable(g) {
    if (g.ready || g.bad) return g.ready;
    if (parallel && !gl.getProgramParameter(g.p, parallel.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(g.p, gl.LINK_STATUS)) {
      g.bad = true;
      if (!gl.isContextLost()) console.error('shader:', gl.getShaderInfoLog(g.f) || gl.getProgramInfoLog(g.p));
      return false;
    }
    NAMES.forEach((n) => { g.at[n] = gl.getUniformLocation(g.p, n); });
    return (g.ready = true);
  }
  function setup() {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    progs = src.map((_, i) => begin(i));
  }
  setup();
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', setup);

  let quality = 1, box = { w: 1, h: 1, dpr: 1 };
  function fit() {
    const cap = (box.w < 760 ? 420000 : 1150000) * quality;
    const k = Math.min(box.dpr, 1.25, Math.sqrt(cap / (box.w * box.h)));
    canvas.width = Math.max(2, Math.round(box.w * k));
    canvas.height = Math.max(2, Math.round(box.h * k));
  }

  return {
    resize(w, h, dpr) { box = { w, h, dpr }; fit(); },
    // give up sharpness before smoothness
    ease() { if (quality > .3) { quality *= .7; fit(); } },
    ready: () => usable(progs[0]),
    failed: () => progs.every((g) => g.bad),
    /** layers: [{ i, p, a, c:[x,y], zoom }], s: shared state */
    draw(layers, s) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const l of layers) {
        const g = progs[l.i];
        if (l.a <= .002 || !usable(g)) continue;
        gl.useProgram(g.p);
        gl.uniform2f(g.at.uRes, canvas.width, canvas.height);
        gl.uniform1f(g.at.uT, s.t);
        gl.uniform1f(g.at.uP, l.p);
        gl.uniform1f(g.at.uA, l.a);
        gl.uniform2f(g.at.uC, l.c[0], l.c[1]);
        gl.uniform1f(g.at.uZoom, l.zoom);
        gl.uniform2f(g.at.uM, s.m[0], s.m[1]);
        gl.uniform1f(g.at.uMass, s.mass);
        gl.uniform3f(g.at.uWave, s.wave[0], s.wave[1], s.wave[2]);
        gl.uniform1f(g.at.uGulp, s.gulp);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    },
  };
}
