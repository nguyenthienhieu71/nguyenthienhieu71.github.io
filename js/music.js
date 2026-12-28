// One piece, on repeat: "Still Falling", a passacaglia for organ written for this page (tools/organ.py plays it).
// Browsers refuse to make a sound before the reader has touched the page, so it starts at the first click or key.
export function createMusic({ button, store }) {
  let song = null, want = false, held = false, level = 1;
  const touch = ['pointerup', 'keydown'];
  const listen = (v) => touch.forEach((n) => window[v ? 'addEventListener' : 'removeEventListener'](n, play, true));
  function play() {
    if (!want || held) return;
    song.play().then(() => { listen(false); if (!want || held) song.pause(); }, () => {});
  }
  function set(v) {
    want = v;
    button.setAttribute('aria-pressed', String(v));
    listen(v);
    if (!v) { song?.pause(); return; }
    if (!song) {
      song = new Audio('audio/still-falling.m4a'); song.loop = true; song.volume = level;
      song.addEventListener('error', () => { song = null; set(false); }, { once: true });
    }
    play();
  }
  button.addEventListener('click', () => { const v = !want; store.set('music', v ? '1' : '0'); set(v); });
  return {
    // on unless it was turned off here before
    start() { if (!want && store.get('music') !== '0') set(true); },
    /** 0 silent .. 1 full */
    level(v) { v = Math.min(1, Math.max(0, v)); if (Math.abs(v - level) < .01 && v > 0 && v < 1) return; level = v; if (song && song.volume !== v) song.volume = v; },
    hold(v) { if (v === held) return; held = v; if (song && want) v ? song.pause() : play(); },
  };
}
