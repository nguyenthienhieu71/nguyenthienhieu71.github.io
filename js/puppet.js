// The drawing is one flat picture. Laid on a fine net with a few joints under it, it can move its arms,
// kick, turn its lamp-lit side to whatever is shining, and carry the hole in its visor.
import { hyper } from './hyper.js';
const J = (px, py, tx, ty, r, amp, speed, phase) => ({ px, py, tx, ty, r, amp, speed, phase });
export const POSES = {
  fall: { visor: [.212, .345, .058, .072], joints: [J(.33, .31, .42, .09, .10, .20, 1.5, 0), J(.23, .54, .35, .81, .10, .15, 1.15, 2), J(.565, .53, .91, .62, .11, .12, .95, 1), J(.52, .64, .82, .91, .11, .10, 1.2, 3.4), J(.40, .39, .63, .20, .07, .24, 1.9, .6)] },
  dive: { joints: [J(.61, .24, .565, .10, .09, .13, 1.7, 0), J(.78, .29, .91, .17, .09, .13, 1.7, 1.2), J(.43, .585, .12, .68, .12, .13, 2.3, 0), J(.49, .65, .35, .90, .12, .13, 2.3, 3.14), J(.565, .565, .67, .79, .08, .22, 1.6, 2)] },
  brace: { visor: [.668, .245, .046, .055], joints: [J(.35, .35, .15, .41, .10, .20, 2.1, 0), J(.47, .585, .31, .91, .11, .11, 1.7, 1), J(.585, .585, .63, .88, .11, .11, 1.9, 2.6), J(.31, .55, .09, .52, .07, .28, 4.2, 0)] },
  wonder: { joints: [J(.37, .29, .26, .52, .09, .10, .7, 0), J(.605, .29, .78, .52, .09, .10, .7, 2.9), J(.44, .585, .37, .90, .09, .07, .6, 1), J(.53, .585, .54, .93, .09, .07, .6, 3), J(.37, .51, .16, .70, .06, .16, .9, 2)] },
};
// some of the others are put together differently
const OTHERS = {
  free: { joints: [J(.41, .29, .14, .16, .10, .09, 1.3, 0), J(.53, .59, .67, .85, .09, .08, 1.7, 1), J(.62, .63, .84, .89, .09, .08, 1.7, 3.4), J(.71, .48, .91, .67, .10, .20, 3.1, 0), J(.43, .48, .34, .67, .09, .18, 2.9, 2)] },
  anti: { joints: POSES.fall.joints.map((j) => ({ ...j, px: 1 - j.px, tx: 1 - j.tx, phase: j.phase + Math.PI })) },
  hyper: { live: true, joints: POSES.fall.joints.map((j) => ({ ...j, amp: 0 })) },
  pixel: { joints: POSES.fall.joints.map((j) => ({ ...j, amp: 0 })) },
};
const V = `precision highp float;attribute vec2 p;uniform vec4 uJ[5];uniform vec3 uK[5];varying vec2 v;
void main(){vec2 q=p;
  for(int i=0;i<5;i++){vec2 a=uJ[i].xy,d=uJ[i].zw-a;float len=length(d);if(len<.01)continue;
    float t=dot(p-a,d)/(len*len);vec2 near=a+d*clamp(t,0.,1.1);
    float w=smoothstep(.0,.55,t)*smoothstep(uK[i].x*1.7,uK[i].x*.75,length(p-near));
    float g=uK[i].y*w+uK[i].z*w*w*sin(t*5.);vec2 r=q-a;float c=cos(g),s=sin(g);q=a+vec2(c*r.x-s*r.y,s*r.x+c*r.y);}
  v=p;gl_Position=vec4((q.x*2.-1.)*.92,(1.-q.y*2.)*.92,0.,1.);}`;
const F = `precision highp float;varying vec2 v;uniform sampler2D uTex;uniform vec4 uVis;uniform vec3 uCol,uSide;uniform vec2 uDir;uniform float uT,uPow;
void main(){vec4 c=texture2D(uTex,v);if(c.a<.004)discard;
  float lum=dot(c.rgb,vec3(.3,.55,.15))/max(c.a,.01);
  // light finds the edge that faces it, and spills over the pale panels
  float e1=c.a-texture2D(uTex,v+uDir*.010).a,e2=c.a-texture2D(uTex,v+uDir*.026).a,b1=c.a-texture2D(uTex,v-uDir*.010).a;
  vec3 col=c.rgb*(.93+.07*uPow);
  col+=uCol*(max(e1,0.)*.85+max(e2,0.)*.38)*uPow;
  col+=uCol*c.a*lum*.24*uPow*smoothstep(-.35,.45,dot(v-.5,uDir));
  col+=uSide*max(b1,0.)*.5;
  if(uVis.z>0.){vec2 d=(v-uVis.xy)/uVis.zw;float r=length(d);
    float glass=smoothstep(1.,.8,r)*smoothstep(.42,.2,lum)*c.a;
    vec2 q=d-vec2(.12*sin(uT*.6),.10*cos(uT*.47)-.02);q.y*=1.15;float ring=length(q);
    float hole=exp(-pow((ring-.46)*9.,2.))+.8*exp(-pow((q.y+q.x*.25)*11.,2.))*smoothstep(.95,.3,abs(q.x))*step(.40,ring);
    col=mix(col,col*.35,glass*.8);col+=uCol*hole*glass*(.75+.35*uPow);
    col+=vec3(1.)*glass*.55*smoothstep(.16,.0,length((d-vec2(-.42,-.45))*vec2(1.,1.6)));}
  gl_FragColor=vec4(min(col,vec3(c.a)*1.25),c.a);}`;

export function puppet(box, pose) {
  const img = box.querySelector('img'), canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: false });
  if (!gl) return null;
  if (gl.isContextLost()) return null;
  const prog = gl.createProgram();
  [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]].forEach(([k, s]) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error('puppet:', gl.getShaderInfoLog(x)); gl.attachShader(prog, x); });
  gl.bindAttribLocation(prog, 0, 'p');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const U = (n) => gl.getUniformLocation(prog, n), at = Object.fromEntries(['uJ', 'uK', 'uVis', 'uCol', 'uSide', 'uDir', 'uT', 'uPow'].map((n) => [n, U(n)]));
  const N = 36, pts = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = x / N, b = y / N, c = (x + 1) / N, d = (y + 1) / N; pts.push(a, b, c, b, a, d, c, b, c, d, a, d); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  let now = pose, loaded = false, glass = true, lost = false;
  function take() {
    if (!img.naturalWidth || lost || gl.isContextLost()) return;
    // a power of two on each side, so that small sizes stay clean
    const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(img, 0, 0, 1024, 1024);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    now = OTHERS[(img.src.match(/astro-(\w+)/) || [])[1]] || pose;
    glass = /astro-(fall|brace)/.test(img.src);
    if (!loaded) { loaded = true; box.append(canvas); box.classList.add('puppet'); }
  }
  let film = null, odd = 0;
  // one of them does not hold still for a picture: he is drawn again, a dimension down, every other frame
  function relive(clock) {
    if (odd++ % 2) return;
    film ||= Object.assign(document.createElement('canvas'), { width: 640, height: 640 }).getContext('2d');
    film.clearRect(0, 0, 640, 640);
    if (!hyper(film, 320, 320, 500, clock)) return;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, film.canvas);
  }
  img.addEventListener('load', () => img.decode().then(take, () => {}));
  if (img.complete) img.decode().then(take, () => {});
  canvas.addEventListener('webglcontextlost', () => { lost = true; box.classList.remove('puppet'); canvas.remove(); });
  let size = 0, wide = box.offsetWidth;
  // sizes are told to us, never asked for in the middle of a frame
  new ResizeObserver(() => { wide = box.offsetWidth; }).observe(box);
  const J4 = new Float32Array(20), K3 = new Float32Array(15);
  return {
    /** light: { col, side, dir:[x,y down], pow }, stir: how hard he is moving */
    draw(clock, light, stir = 1) {
      if (!loaded || lost) return;
      if (now.live) relive(clock);
      const want = Math.min(900, Math.round(wide * Math.min(devicePixelRatio || 1, 1.75) / .92));
      if (want !== size) { size = want; canvas.width = canvas.height = want; gl.viewport(0, 0, want, want); }
      now.joints.forEach((j, i) => {
        J4.set([j.px, j.py, j.tx, j.ty], i * 4);
        const t = clock * j.speed + j.phase;
        K3.set([j.r, j.amp * stir * (Math.sin(t) + .35 * Math.sin(t * 2.3 + 1)), j.amp * stir * .5 * Math.cos(t * 1.3)], i * 3);
      });
      gl.uniform4fv(at.uJ, J4); gl.uniform3fv(at.uK, K3);
      gl.uniform4fv(at.uVis, glass && pose.visor ? pose.visor : [0, 0, 0, 0]);
      gl.uniform3fv(at.uCol, light.col); gl.uniform3fv(at.uSide, light.side);
      const d = Math.hypot(...light.dir) || 1;
      gl.uniform2f(at.uDir, light.dir[0] / d, light.dir[1] / d); gl.uniform1f(at.uPow, light.pow); gl.uniform1f(at.uT, clock);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, pts.length / 2);
    },
  };
}
