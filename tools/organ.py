"""Still Falling: a passacaglia for organ, written for this page.

The bass walks down eight steps and starts again, seven times over; everything else changes above it.
Every pipe is added up from its harmonics, and the church is a made-up echo. Needs only numpy.
    python tools/organ.py out.wav
"""
import sys, wave
import numpy as np

SR, BEAT, rng = 44100, .625, np.random.default_rng(71)
BAR, TAIL = 5 * BEAT, 9
NAMES = {'C': 0, 'C#': 1, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'Bb': 10}
note = lambda s: 12 * (int(s[-1]) + 1) + NAMES[s[:-1]]
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# bass, the hand's chord, the notes the running figure picks from
GROUND = [('D2', 'F3 A3 E4', 'D4 F4 A4 E5'), ('C2', 'F3 A3 G4', 'C4 F4 A4 G5'), ('Bb1', 'F3 A3 D4', 'Bb3 F4 A4 D5'), ('A1', 'F3 C4 G4', 'A3 F4 C5 G5'),
          ('G1', 'Bb3 D4 A4', 'G3 D4 Bb4 A5'), ('F1', 'A3 D4 E4', 'F3 D4 A4 E5'), ('E1', 'G3 C4 D4', 'E3 C4 G4 D5'), ('A1', 'A3 D4 E4', 'A3 E4 A4 D5')]
FIGURE = [0, 2, 1, 3, 2, 1, 0, 2, 3, 1]                # ten quavers, felt 3 + 3 + 4
TUNE = ['A4 3 D5 2', 'C5 4 G4 1', 'F5 3 D5 2', 'C5 5', 'Bb4 2 D5 1 G5 2', 'F5 3 E5 2', 'G5 2 E5 2 D5 1', 'D5 3 C#5 2']
HIGH = ['A5 3 F5 2', 'G5 2 A5 1 C6 2', 'Bb5 3 A5 2', 'A5 4 G5 1', 'Bb5 2 A5 1 G5 2', 'A5 3 D6 2', 'C6 2 G5 2 E5 1', 'E5 3 C#5 2']

# how loud each harmonic is, how slowly the pipe speaks, how much breath is in it
STOPS = {
    'flute': ([1, .10, .16, .02, .03], .070, .020), 'gedackt': ([1, .02, .30, .01, .08], .045, .030),
    'principal': ([1, .55, .38, .24, .15, .10, .06, .04], .040, .012), 'string': ([.7, .6, .55, .42, .34, .26, .2, .15, .1, .07], .16, .006),
    'pedal': ([1, .35, .12, .06], .10, .004), 'mixture': ([.0, .5, .5, .55, 0, .45, 0, .40, 0, 0, 0, .28, 0, 0, 0, .2], .025, .006),
}
total = int((len(GROUND) * 7 * BAR + 2 * BAR + TAIL) * SR)
dry = np.zeros((2, total + SR), np.float32)

def pipe(m, at, length, stop, gain):
    harm, speak, breath = STOPS[stop]
    f, n = hz(m) * 2 ** (rng.normal(0, 1.4) / 1200), int((length + .14) * SR)
    t = np.arange(n) / SR
    wind = 1 + .0016 * np.sin(2 * np.pi * (.7 * t + rng.random()))          # the bellows are never quite still
    ph = 2 * np.pi * f * (t + .0004 * np.sin(2 * np.pi * (.55 * t + rng.random())))
    x = sum(a * np.sin(k * ph + rng.random() * 6.28) * (1 - np.exp(-t / (speak / (1 + .15 * k)))) for k, a in enumerate(harm, 1) if a and k * f < 15000) * wind
    chiff = np.convolve(rng.normal(0, 1, n), np.ones(7) / 7, 'same') * breath * (np.exp(-t / .05) * 5 + .5)
    x = (x + chiff) * np.minimum(1, (length + .14 - t) / .14)
    pan = .5 + .32 * np.sin(m * 1.7)                                        # pipes stand on both sides of the case
    i = int(at * SR)
    for c, g in enumerate((np.cos(pan * np.pi / 2), np.sin(pan * np.pi / 2))):
        dry[c, i:i + n] += (x * g * gain)[:dry.shape[1] - i].astype(np.float32)

def play(words, at, stops, shift=0, gain=1.):
    w = words.split()
    for name, beats in zip(w[::2], w[1::2]):
        for s, up, g in stops: pipe(note(name) + shift + up, at, float(beats) * BEAT * .97, s, g * gain)
        at += float(beats) * BEAT

for v in range(7):
    for b, (bass, hand, run) in enumerate(GROUND):
        at, k = (v * 8 + b) * BAR, b / 8
        full = {4: .75, 5: 1}.get(v, 0)
        # the hand
        pads = [('gedackt', 0, .060)] if v in (0, 6) else [('gedackt', 0, .050), ('string', 0, .020 + .008 * min(v, 4))]
        if full: pads += [('principal', 0, .035 * full), ('principal', 12, .018 * full)]
        for name in hand.split():
            for s, up, g in pads: pipe(note(name) + up, at, BAR * .995, s, g)
        # the ground
        if v or b >= 4:
            for s, up, g in [('pedal', 0, .11 + .05 * full)] + ([('pedal', -12 if note(bass) > 31 else 0, .06 + .05 * full), ('principal', 0, .035 + .035 * full)] if 2 <= v < 6 else []):
                pipe(note(bass) + 12 * (v == 6) * 0 + up, at, BAR * .99, s, g)
        # the running figure
        if 1 <= v < 6 or (v == 6 and b < 4):
            r = [note(x) for x in run.split()]
            for i, p in enumerate(FIGURE):
                g = (.050 + .012 * (i in (0, 3, 6))) * (.55 + .45 * k if v == 1 else 1 - .8 * k * 2 if v == 6 else 1)
                t = at + i * BEAT / 2
                pipe(r[p] + 12, t, BEAT * .46, 'flute', g)
                if v >= 3 and v != 6: pipe(r[p], t, BEAT * .46, 'gedackt', g * .8)
                if v == 5:                                                  # twice as fast at the top
                    pipe(r[FIGURE[(i + 3) % 10]] + 12, t + BEAT / 4, BEAT * .22, 'flute', g * .8)
                    pipe(r[p] + 12, t, BEAT * .40, 'principal', g * .28)
        # the tune
        if v == 2: play(TUNE[b], at, [('principal', 0, .058), ('flute', 0, .05)])
        if v == 3: play(TUNE[b], at, [('principal', 0, .052), ('flute', 12, .026)]); play(HIGH[b], at, [('string', -12, .030)])
        if v == 4: play(HIGH[b], at, [('principal', 0, .062), ('principal', -12, .040), ('flute', 0, .04)])
        if v == 5: play(HIGH[b], at, [('principal', 0, .070), ('principal', -12, .055), ('mixture', -12, .034)]); play(TUNE[b], at, [('principal', 0, .036)])
        if v == 6: play(TUNE[b], at, [('flute', 0, .062 - .02 * k)])
# and it comes to rest in the major, once
end = 56 * BAR
for name, s, g in [('D2', 'pedal', .11), ('A3', 'gedackt', .05), ('D4', 'gedackt', .05), ('E4', 'flute', .03), ('G4', 'x', 0), ('A4', 'flute', .035), ('D5', 'flute', .035)]:
    if g: pipe(note(name), end, BAR * 1.7, s, g)
pipe(note('F4') + 1, end + BEAT, BAR * 1.7 - BEAT, 'gedackt', .045)

# a large stone room: high notes die first
n = int(5.5 * SR); t = np.arange(n) / SR; freq = np.fft.rfftfreq(n, 1 / SR); room = []
for c in range(2):
    ir = np.zeros(n)
    for lo, hi, rt, g in [(40, 250, 4.6, .8), (250, 900, 4.2, 1), (900, 2500, 3.2, .8), (2500, 6000, 1.9, .5), (6000, 12000, .9, .25)]:
        band = np.fft.irfft(np.fft.rfft(rng.normal(0, 1, n)) * np.exp(-((np.log(np.maximum(freq, 1)) - np.log((lo * hi) ** .5)) / np.log(hi / lo) * 2) ** 2), n)
        ir += g * band / np.std(band) * 10 ** (-3 * t / rt)
    ir *= 1 - np.exp(-t / .03); room.append(np.concatenate([np.zeros(int(.028 * SR)), ir / np.sqrt(np.sum(ir ** 2))]))
size = 1 << int(np.ceil(np.log2(dry.shape[1] + n + 2000)))
out = np.stack([d * .62 + .60 * np.fft.irfft(np.fft.rfft(d, size) * np.fft.rfft(r, size), size)[:dry.shape[1]] for d, r in zip(dry, room)])[:, :total]
spec, f = np.fft.rfft(out), np.fft.rfftfreq(total, 1 / SR)
out = np.fft.irfft(spec * (f ** 2 / (f ** 2 + 24 ** 2)), total)              # nothing below hearing
fade = int(5 * SR); out[:, -fade:] *= np.cos(np.linspace(0, np.pi / 2, fade)) ** 2; out[:, :2000] *= np.linspace(0, 1, 2000)
out *= .80 / np.max(np.abs(out))
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((out.T * 32767 + rng.uniform(-.5, .5, out.T.shape)).round().astype('<i2').tobytes())
db = lambda x: round(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9), 1)
print('seconds', round(total / SR, 1), 'level per variation, dB', [db(out[:, int(v * 8 * BAR * SR):int((v + 1) * 8 * BAR * SR)]) for v in range(7)], 'last half second', db(out[:, -SR // 2:]))
