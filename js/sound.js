// An original score, made as it plays: a few pipes, a very large room, and no recording anywhere.
// Each place has its own chords; near the horizon the music itself runs slow and low.
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const PLACES = [
  { chords: [[38, 57, 62, 64, 69], [34, 57, 62, 65, 72], [31, 58, 62, 65, 69], [33, 57, 62, 64, 67]], bells: [74, 76, 81, 86], len: 7.5, bell: .28 },
  { chords: [[41, 60, 64, 67, 72], [43, 59, 62, 69, 74], [40, 59, 62, 67, 71], [45, 60, 64, 71, 76]], bells: [84, 86, 88, 91, 93, 96], len: 4.8, bell: 1, run: true },
  { chords: [[37, 56, 61, 68], [33, 57, 64, 68], [40, 56, 59, 66], [35, 54, 63, 66]], bells: [80, 85, 87, 92], len: 6.5, bell: .3 },
  { chords: [[38, 57, 62, 66, 76], [40, 56, 64, 68, 74], [35, 57, 62, 66, 74], [43, 59, 66, 69, 74]], bells: [78, 81, 85, 86, 90, 93], len: 6, bell: .6 },
];
export function createSound() {
  let ac = null, out, duck, wet, tone, rumble, on = false, timer = 0, next = 0, step = 0, s = { leg: 0, slow: 0, hush: 0, boom: false, turn: 0 }, lastTurn = 0;
  function build() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    out = ac.createGain(); out.gain.value = 0;
    const squeeze = ac.createDynamicsCompressor(); squeeze.threshold.value = -16; squeeze.ratio.value = 4;
    out.connect(squeeze).connect(ac.destination);
    tone = ac.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 3200; duck = ac.createGain(); tone.connect(duck).connect(out);
    // the room: six seconds of fading noise
    const n = ac.sampleRate * 6, room = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const k = i / n; y += ((Math.random() * 2 - 1) - y) * (.75 - .6 * k); d[i] = y * (1 - k) ** 3.2; } }
    const hall = ac.createConvolver(); hall.buffer = room;
    wet = ac.createGain(); wet.gain.value = .95; wet.connect(hall).connect(tone);
    // what a very large thing sounds like from the inside
    const noise = ac.createBufferSource(), nb = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = nb.getChannelData(0);
    let b = 0; for (let i = 0; i < d.length; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.5; }
    noise.buffer = nb; noise.loop = true;
    const low = ac.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 130;
    rumble = ac.createGain(); rumble.gain.value = .1; noise.connect(low).connect(rumble).connect(out); noise.start();
  }
  // one organ pipe: a handful of stops with a slow breath
  function pipe(note, t, len, vol, bend) {
    const g = ac.createGain(), p = ac.createStereoPanner(); p.pan.value = Math.random() * .9 - .45;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * .32); g.gain.setValueAtTime(vol, t + len * .7); g.gain.linearRampToValueAtTime(0, t + len * 1.35);
    g.connect(p); p.connect(wet); p.connect(tone);
    [[.5, .35], [1, 1], [2, .5], [3, .16], [4, .2], [8, .05]].forEach(([m, a]) => {
      const f = hz(note) * m; if (f > 7000 || f < 24) return;
      const o = ac.createOscillator(), k = ac.createGain(); k.gain.value = a * .5;
      o.frequency.value = f; o.detune.setValueAtTime(Math.random() * 8 - 4, t); o.detune.linearRampToValueAtTime(-bend, t + len);
      o.connect(k).connect(g); o.start(t); o.stop(t + len * 1.4);
    });
  }
  function bell(note, t, vol) {
    const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(); p.pan.value = Math.random() * 1.6 - .8;
    o.frequency.value = hz(note); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + 2.6);
    o.connect(g).connect(p).connect(wet); o.start(t); o.stop(t + 2.7);
  }
  function thump(t, vol, f0 = 92, len = .5) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(30, t + len * .6); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g); g.connect(out); g.connect(wet); o.start(t); o.stop(t + len);
  }
  function plan() {
    if (!on) return;
    const now = ac.currentTime;
    while (next < now + .4) {
      const at = Math.max(next, now + .02), P = PLACES[s.leg], len = P.len * (1 + s.slow * 1.1), chord = P.chords[step++ % 4], quiet = 1 - s.hush;
      if (quiet > .05) {
        chord.forEach((n, i) => pipe(n, at + i * .09, len, (i ? .055 : .10) * quiet, s.slow * 70));
        const hits = P.run ? 16 : 4;
        for (let i = 0; i < hits; i++) if (Math.random() < P.bell * (P.run ? .75 : 1)) bell(P.bells[Math.floor(Math.random() * P.bells.length)], at + len * i / hits + (P.run ? 0 : Math.random() * .4), (P.run ? .028 : .05) * quiet);
      }
      next = at + len;
    }
  }
  return {
    on: () => on,
    async toggle(v) {
      if (v && !ac) build();
      on = v;
      if (!ac) return;
      if (v) { await ac.resume(); next = ac.currentTime + .05; clearInterval(timer); timer = setInterval(plan, 120); plan(); }
      else { clearInterval(timer); setTimeout(() => { if (!on) ac.suspend(); }, 900); }
      out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(v ? .85 : 0, ac.currentTime, v ? .8 : .2);
    },
    /** leg 0..3; slow: nearness to the horizon; hush: silence before the blast; blast: has it happened; turn: of the pulsar */
    set(v) {
      if (!ac || !on) { s = { ...s, ...v, boom: v.blast }; lastTurn = v.turn; return; }
      const now = ac.currentTime;
      // a new place should not wait for the last chord of the old one
      if (v.leg !== s.leg) next = Math.min(next, now + .5);
      if (v.blast && !s.boom) { thump(now, .95, 120, 3.6); next = now + 1.2; }
      if (v.leg === 2 && v.turn !== lastTurn) thump(now, .34);
      lastTurn = v.turn;
      s = { ...s, ...v, boom: v.blast };
      tone.frequency.setTargetAtTime((3600 - 2900 * v.slow) * (1 - v.hush * .9), now, .3);
      duck.gain.setTargetAtTime(1 - v.hush, now, v.hush > .5 ? .25 : .05);
      rumble.gain.setTargetAtTime([.10 + .34 * v.slow, .09, .05, .07][v.leg] * (1 - v.hush), now, .4);
    },
    hit(vol = .5) { if (on && ac) thump(ac.currentTime, vol, 70, 1.6); },
    pause(v) { if (ac && on) v ? ac.suspend() : ac.resume(); },
  };
}
