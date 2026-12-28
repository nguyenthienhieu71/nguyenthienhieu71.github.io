// Draws whichever place the page is passing through, both of them while one opens into the next, then the lens.
import { VERT, BLACKHOLE, WORMHOLE, NEUTRON, BIGBANG, FIRSTLIGHT, DICE } from './shaders.js';
import { COPY, BRIGHT, BLUR, STREAK, LENS, SPARK_V, SPARK_F } from './post.js';
import { QUANTA_V, cloud, hits } from './quanta.js';
import { WORLDS, WORLD_V, lorenz } from './worlds.js';
import { PRESENCE } from './presence.js';
import { HANDS } from './hands.js';
import { SINGULAR } from './singular.js';
import { OUTWARD, THROWER, portrait } from './thrower.js';

const NAMES = ['uRes', 'uT', 'uP', 'uA', 'uC', 'uZoom', 'uM', 'uMass', 'uWave', 'uGulp', 'uIris', 'uMouth', 'uCut', 'uPair', 'uAge', 'uE', 'uTorch', 'uGw', 'uSeed', 'uR', 'uV', 'uPos', 'uEye', 'uAct', 'uHit', 'uPeek', 'uQ', 'uShow', 'uFx', 'uBub', 'uN', 'uCrack', 'uFig', 'uInk', 'uHands', 'uHov', 'uPose', 'uTex', 'uPx', 'uB1', 'uB2', 'uB3', 'uF', 'uVel', 'uWarp', 'uTint', 'uB', 'uDot'];

export function createSpace(canvas) {
  const opt = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
  const two = canvas.getContext('webgl2', opt), gl = two || canvas.getContext('webgl', opt);
  if (!gl) return null;
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const deep = two && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  let scenes = [], bright, blur, streak, lens, sparks, quanta, cast, folk, sitter, seal, word, wordT, chances = [], tri, seeds, seats, count = 0, named = false;

  function shader(type, text) {
    const s = gl.createShader(type);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    return s;
  }
  function begin(v, f) {
    const p = gl.createProgram(), fs = shader(gl.FRAGMENT_SHADER, f), vs = shader(gl.VERTEX_SHADER, v);
    gl.attachShader(p, vs); gl.attachShader(p, fs);
    gl.bindAttribLocation(p, 0, v === COPY || v === VERT ? 'p' : 'aR');
    if (v === WORLD_V) gl.bindAttribLocation(p, 1, 'aX');
    if (v === QUANTA_V) ['aA', 'aB', 'aD', 'aS'].forEach((n, i) => gl.bindAttribLocation(p, i + 1, n));
    if (v === SPARK_V) gl.bindAttribLocation(p, 1, 'aW');
    gl.linkProgram(p);
    return { p, fs, vs, ready: false, at: {} };
  }
  // asking a program for its status waits for the compiler, so ask only when it says it is done
  function usable(g) {
    if (g.ready || g.bad) return g.ready;
    if (parallel && !gl.getProgramParameter(g.p, parallel.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(g.p, gl.LINK_STATUS)) {
      g.bad = true;
      if (!gl.isContextLost()) console.error('shader:', gl.getShaderInfoLog(g.fs) || gl.getShaderInfoLog(g.vs) || gl.getProgramInfoLog(g.p));
      return false;
    }
    NAMES.forEach((n) => { g.at[n] = gl.getUniformLocation(g.p, n); });
    return (g.ready = true);
  }

  /* ---------- rooms to draw in ---------- */
  const rooms = {};
  function room(name, w, h) {
    const r = rooms[name] ||= { t: gl.createTexture(), f: gl.createFramebuffer() };
    r.w = Math.max(2, Math.round(w)); r.h = Math.max(2, Math.round(h));
    gl.bindTexture(gl.TEXTURE_2D, r.t);
    if (deep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, r.w, r.h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, r.w, r.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    gl.bindFramebuffer(gl.FRAMEBUFFER, r.f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, r.t, 0);
  }
  let quality = 1, box = { w: 1, h: 1, dpr: 1 };
  function fit() {
    const cap = (box.w < 760 ? 420000 : 1150000) * quality;
    const k = Math.min(box.dpr, 1.25, Math.sqrt(cap / (box.w * box.h)));
    const w = canvas.width = Math.max(2, Math.round(box.w * k)), h = canvas.height = Math.max(2, Math.round(box.h * k));
    room('full', w, h);
    ['a1', 'b1'].forEach((n) => room(n, w / 4, h / 4));
    ['a2', 'b2', 'a3', 'b3'].forEach((n) => room(n, w / 10, h / 10));
  }

  // the six worlds are only built once the page is up: nobody can reach them in the first second
  const LATER = [...WORLDS, THROWER, '#define CRACKS\n' + DICE, '#define BURST\n' + DICE, OUTWARD, SINGULAR, PRESENCE, HANDS];
  const world = (i) => (scenes[i] ||= i < 6 ? null : begin(VERT, LATER[i - 6]));
  // the letters that come out of the die
  function engrave() {
    if (seal || !word || !count) return;
    wordT = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, wordT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, word.pic);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    gl.activeTexture(gl.TEXTURE0);
    seal = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, seal); gl.bufferData(gl.ARRAY_BUFFER, word.seats(count, word.hold), gl.STATIC_DRAW);
  }
  // the drawing the giant is made after
  function pose() {
    if (folk || !sitter || !count) return;
    const c = document.createElement('canvas'), t = gl.createTexture(); c.width = c.height = 640; c.getContext('2d').drawImage(sitter, 0, 0, 640, 640);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    gl.activeTexture(gl.TEXTURE0);
    folk = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, folk); gl.bufferData(gl.ARRAY_BUFFER, portrait(sitter, count), gl.STATIC_DRAW);
  }
  function sow() {
    const n = box.w < 900 ? 34000 : 120000, r = new Float32Array(n * 4);
    for (let i = 0; i < r.length; i++) r[i] = Math.random();
    seeds = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, seeds); gl.bufferData(gl.ARRAY_BUFFER, r, gl.STATIC_DRAW);
    seats = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, seats); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(n * 2), gl.STATIC_DRAW);
    count = n;
    if (named) spell(named);
  }
  // give every spark a place somewhere inside the letters
  function spell(word) {
    named = word;
    const c = document.createElement('canvas'), W = c.width = 1000, H = c.height = 520, g = c.getContext('2d', { willReadFrequently: true });
    g.font = '900 300px Anybody, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
    const wide = g.measureText(word).width;
    g.translate(W / 2, 410); g.scale(Math.min(1.25, 940 / wide), 1); g.fillText(word, 0, 0);
    const d = g.getImageData(0, 0, W, H).data, spots = [];
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 120) spots.push(x, y);
    if (!spots.length) return;
    const out = new Float32Array(count * 2), k = box.w < 900 ? .92 : 1.55;
    for (let i = 0; i < count; i++) {
      const s = Math.floor(Math.random() * spots.length / 2) * 2;
      out[i * 2] = ((spots[s] + Math.random() * 2) / W - .5) * k; out[i * 2 + 1] = -((spots[s + 1] + Math.random() * 2) / W - .285) * k;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, seats); gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW);
  }

  function setup() {
    for (const k in rooms) delete rooms[k];
    tri = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tri);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    scenes = [BLACKHOLE, WORMHOLE, NEUTRON, BIGBANG, FIRSTLIGHT, DICE].map((f) => begin(VERT, f));
    [bright, blur, streak, lens] = [BRIGHT, BLUR, STREAK, LENS].map((f) => begin(COPY, f));
    sparks = begin(SPARK_V, SPARK_F); quanta = begin(QUANTA_V, SPARK_F); cast = folk = seal = null; chances = [];
    count = 0;
  }
  setup();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); canvas.style.visibility = 'hidden'; });
  canvas.addEventListener('webglcontextrestored', () => { setup(); fit(); if (named) { sow(); } canvas.style.visibility = ''; });

  const reach = (g, h) => { gl.uniform4fv(g.at.uHands, h.at); gl.uniform4fv(g.at.uHov, h.hov); gl.uniform4fv(g.at.uPose, h.pose); };
  const flat = () => { gl.disableVertexAttribArray(1); gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); };
  function into(r) { gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); gl.viewport(0, 0, r ? r.w : canvas.width, r ? r.h : canvas.height); }
  function pass(g, from, to, x, y) {
    into(to);
    gl.useProgram(g.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, from.t);
    gl.uniform1i(g.at.uTex, 0); gl.uniform2f(g.at.uPx, x / from.w, y / from.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // how long the graphics card takes to finish a frame. The page's own clock cannot tell: it only hands the work over
  let fence = null, handed = 0, late = 0, turn = 0;
  function watch() {
    if (!two) return;
    const now = performance.now();
    if (fence) { if (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) { late = Math.max(late, now - handed); return; } late += (now - handed - late) * .35; gl.deleteSync(fence); fence = null; }
    if (++turn % 6 === 0) { fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); handed = now; gl.flush(); }
  }
  return {
    lag: () => late,
    resize(w, h, dpr) { box = { w, h, dpr }; fit(); if (named) spell(named); },
    spell(word) { if (!count) sow(); spell(word); },
    // give up sharpness before smoothness
    ease() { if (quality > .3) { quality *= .7; fit(); return true; } return false; },
    // and take the sharpness back once there is room for it
    sharpen() { if (quality < 1) { quality = Math.min(1, quality / .7); fit(); } },
    full: () => quality === 1,
    ready: () => usable(scenes[0]) && [bright, blur, streak, lens].every(usable),
    // the first use of a program can stall, so use each once, on a single pixel, before anyone is looking
    warm(i) {
      const g = i < 19 ? world(i) : [sparks, quanta, cast ||= begin(WORLD_V, SPARK_F)][i - 19];
      if (!g) return true;
      if (!usable(g)) return !!g.bad;
      into(rooms.full); flat(); gl.useProgram(g.p);
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.SCISSOR_TEST);
      return true;
    },
    has: (i) => { const g = scenes[i]; return !!g && (usable(g) || !!g.bad); },
    ink(w) { if (seal) { gl.deleteBuffer(seal); gl.deleteTexture(wordT); seal = null; } word = w; engrave(); },
    sit(img) { sitter = img; pose(); },
    // four lists of places a particle might be, worked out one at a time while nothing else is happening
    deal() {
      if (!count) return false;
      const i = chances.length;
      if (i > 4) return true;
      const b = chances[i] = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, i < 3 ? cloud(i, count) : i < 4 ? hits(count) : lorenz(count), gl.STATIC_DRAW);
      return i === 4;
    },
    failed: () => scenes.slice(0, 6).every((g) => g.bad) || lens.bad,
    /** layers: [{ i, p, a, c:[x,y], zoom, iris:[x,y,r], mouth }], s: what they share */
    draw(layers, s) {
      watch();
      const W = canvas.width, H = canvas.height, lensed = [bright, blur, streak, lens].every(usable);
      into(lensed ? rooms.full : null);
      flat();
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const M = Math.min(W, H);
      layers.forEach((l, n) => {
        const g = world(l.i);
        if (l.a <= .002 || !usable(g)) return;
        gl.useProgram(g.p);
        gl.uniform2f(g.at.uRes, W, H);
        gl.uniform1f(g.at.uT, s.t);
        gl.uniform1f(g.at.uP, l.p);
        gl.uniform1f(g.at.uA, l.a);
        gl.uniform2f(g.at.uC, l.c[0], l.c[1]);
        gl.uniform1f(g.at.uZoom, l.zoom);
        gl.uniform2f(g.at.uM, s.m[0], s.m[1]);
        gl.uniform1f(g.at.uMass, s.mass);
        gl.uniform3f(g.at.uWave, s.wave[0], s.wave[1], s.wave[2]);
        gl.uniform1f(g.at.uGulp, s.gulp);
        gl.uniform3fv(g.at.uIris, l.iris || [0, 0, 9]);
        gl.uniform1f(g.at.uMouth, l.mouth || .04);
        if (g.at.uPair) gl.uniform4fv(g.at.uPair, l.pair || [0, 0, 0, 0]);
        if (g.at.uAge) gl.uniform1f(g.at.uAge, s.age || 0);
        if (g.at.uSeed) gl.uniform2fv(g.at.uSeed, s.seed);
        if (g.at.uFig) { pose(); flat(); gl.useProgram(g.p); gl.uniform1i(g.at.uFig, 4); }
        if (g.at.uInk) { engrave(); flat(); gl.useProgram(g.p); gl.uniform1i(g.at.uInk, 5); }
        if (l.fx) { gl.uniform4fv(g.at.uFx, l.fx); if (g.at.uBub) gl.uniform4fv(g.at.uBub, l.bub); }
        if (l.hands) reach(g, l.hands);
        if (l.die) { const d = l.die; gl.uniformMatrix3fv(g.at.uR, false, d.R); gl.uniformMatrix3fv(g.at.uV, false, d.V); gl.uniform3fv(g.at.uPos, d.pos); gl.uniform3fv(g.at.uEye, d.eye); gl.uniform4fv(g.at.uAct, d.act); gl.uniform3fv(g.at.uHit, d.hit); gl.uniform1f(g.at.uPeek, d.peek); gl.uniform2fv(g.at.uCrack, d.crack); }
        // never work out a pixel that the next scene is about to paint over
        const over = layers[n + 1], covers = over && over.a >= 1 && over.iris && scenes[over.i].ready;
        gl.uniform3fv(g.at.uCut, covers ? over.iris : [0, 0, 9]);
        // and a scene seen through an opening only needs the opening
        const o = l.iris, tight = o && o[2] < 8;
        if (tight) {
          const r = (o[2] * 1.1 + .3 * (.12 + o[2])) * M, x = W / 2 + o[0] * M, yy = H / 2 + o[1] * M, x0 = Math.max(0, Math.floor(x - r)), y0 = Math.max(0, Math.floor(yy - r));
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(x0, y0, Math.max(0, Math.min(W, Math.ceil(x + r)) - x0), Math.max(0, Math.min(H, Math.ceil(yy + r)) - y0));
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (tight) gl.disable(gl.SCISSOR_TEST);
      });
      if (s.sparks && count && usable(sparks)) {
        const g = sparks, k = s.sparks;
        gl.useProgram(g.p);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.bindBuffer(gl.ARRAY_BUFFER, seeds); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(1); gl.bindBuffer(gl.ARRAY_BUFFER, seats); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(g.at.uRes, W, H); gl.uniform2f(g.at.uC, k.c[0], k.c[1]);
        gl.uniform1f(g.at.uB, k.b); gl.uniform1f(g.at.uT, s.t); gl.uniform1f(g.at.uZoom, k.zoom); gl.uniform1f(g.at.uDot, Math.min(W, H) / 620);
        gl.uniform1f(g.at.uE, k.e || 0); gl.uniform1f(g.at.uAge, s.age || 0); gl.uniform2fv(g.at.uTorch, s.torch || [9, 9]); gl.uniform2fv(g.at.uSeed, s.seed);
        gl.drawArrays(gl.POINTS, 0, count);
        flat();
      }
      if (s.quanta && s.quanta.show > .002 && chances.length > 3 && usable(quanta)) {
        const g = quanta, k = s.quanta, d = k.die;
        gl.useProgram(g.p); gl.blendFunc(gl.ONE, gl.ONE);
        [seeds, ...chances.slice(0, 4)].forEach((b, i) => { gl.enableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0); });
        gl.uniform2f(g.at.uRes, W, H); gl.uniform2f(g.at.uC, k.c[0], k.c[1]); gl.uniform1f(g.at.uT, s.t); gl.uniform1f(g.at.uZoom, k.zoom); gl.uniform1f(g.at.uDot, Math.min(W, H) / 620);
        gl.uniformMatrix3fv(g.at.uR, false, d.R); gl.uniformMatrix3fv(g.at.uV, false, d.V); gl.uniform3fv(g.at.uPos, d.pos); gl.uniform3fv(g.at.uEye, d.eye);
        gl.uniform4fv(g.at.uQ, k.q); gl.uniform1f(g.at.uShow, k.show); gl.uniform1f(g.at.uPeek, d.peek);
        gl.drawArrays(gl.POINTS, 0, count);
        for (let i = 2; i < 5; i++) gl.disableVertexAttribArray(i);
        flat();
      }
      if (s.cast && (s.cast.n < 7 || s.cast.n > 8 || folk) && chances.length > 4 && cast && usable(cast)) {
        const g = cast, k = s.cast;
        gl.useProgram(g.p); gl.blendFunc(gl.ONE, gl.ONE);
        gl.bindBuffer(gl.ARRAY_BUFFER, seeds); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(1); gl.bindBuffer(gl.ARRAY_BUFFER, k.n === 9 && seal ? seal : k.n > 6 && k.n < 9 ? folk : chances[4]); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
        gl.uniform2f(g.at.uRes, W, H); gl.uniform2f(g.at.uC, k.c[0], k.c[1]); gl.uniform2f(g.at.uM, s.m[0], s.m[1]); gl.uniform1f(g.at.uT, s.t); gl.uniform1f(g.at.uP, k.p); gl.uniform1f(g.at.uN, k.n);
        gl.uniform1f(g.at.uZoom, k.zoom); gl.uniform1f(g.at.uDot, Math.min(W, H) / 620); gl.uniform4fv(g.at.uFx, k.fx); if (k.hands) reach(g, k.hands);
        gl.drawArrays(gl.POINTS, 0, count);
        flat();
      }
      gl.disable(gl.BLEND);
      if (!lensed) return;
      const r = rooms;
      pass(bright, r.full, r.a1, 1, 1);
      pass(blur, r.a1, r.b1, 1, 0); pass(blur, r.b1, r.a1, 0, 1);
      pass(blur, r.a1, r.a2, 1.5, 0); pass(blur, r.a2, r.b2, 0, 1.6); pass(blur, r.b2, r.a2, 1.8, 0); pass(blur, r.a2, r.b2, 0, 2);
      pass(streak, r.a1, r.a3, 2.2, 0); pass(streak, r.a3, r.b3, 1.6, 0);
      into(null);
      gl.useProgram(lens.p);
      [['uTex', r.full], ['uB1', r.a1], ['uB2', r.b2], ['uB3', r.b3]].forEach(([n, x], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniform1i(lens.at[n], i); });
      gl.uniform2f(lens.at.uRes, W, H); gl.uniform1f(lens.at.uT, s.t % 100);
      gl.uniform2f(lens.at.uF, .5 + s.focus[0] * Math.min(W, H) / W, .5 + s.focus[1] * Math.min(W, H) / H);
      gl.uniform1f(lens.at.uVel, s.vel); gl.uniform1f(lens.at.uWarp, s.warp); gl.uniform1f(lens.at.uTint, s.tint); gl.uniform2fv(lens.at.uGw, s.gw || [0, 0]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    },
  };
}
