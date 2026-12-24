"""The original score of PREDATOR: ECHOES OF GOTHAM, in three related cues.

    title        The Night Remembers   menus, story, results
    exploration  What the Walls Heard  chapters
    boss         Full Volume           the three boss fights

This script is the whole score and every instrument: it uses no samples and no
existing recording. To rebuild the files in the game:

    pip install numpy scipy
    python docs/music/compose_theme.py title title.wav
    ffmpeg -i title.wav -b:a 160k src/assets/soundtrack/title.mp3
"""
import sys

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
CUES = {"title": (72, 54), "exploration": (63, 44), "boss": (144, 72)}  # tempo, bars
CUE, OUT = sys.argv[1:3]
TEMPO, BARS = CUES[CUE]
BEAT = 60 / TEMPO
BAR = 4 * BEAT
N = int(BARS * BAR * SR)
rng = np.random.default_rng(1012)
NOTES = {n: i for i, n in enumerate("C C# D Eb E F F# G Ab A Bb B".split())}


def hz(name):
    return 440 * 2 ** ((NOTES[name[:-1]] + 12 * (int(name[-1]) + 1) - 69) / 12)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, "low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi):
    return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)


def saw(freq):
    """Band-limited sawtooth (polyBLEP) for a constant or moving pitch."""
    dt = freq / SR
    ph = (np.cumsum(dt) + rng.random()) % 1
    y = 2 * ph - 1
    a, b = ph < dt, ph > 1 - dt
    t = ph[a] / dt[a]
    y[a] -= 2 * t - t * t - 1
    t = (ph[b] - 1) / dt[b]
    y[b] -= t * t + 2 * t + 1
    return y


def env(n, attack, release, hold=1.0):
    """Smooth rise and fall; the release lies inside the note."""
    e = np.full(n, hold)
    a, r = min(int(attack * SR), n // 2), min(int(release * SR), n // 2)
    e[:a] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
    e[n - r :] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(r) / r)
    return e


class Stem:
    def __init__(self):
        self.buf = np.zeros((2, N))

    def add(self, x, at, vol, pan=0.0):
        i = int(at * SR)
        x = x[: max(0, N - i)]
        angle = (pan + 1) * np.pi / 4
        self.buf[0, i : i + len(x)] += x * vol * np.cos(angle)
        self.buf[1, i : i + len(x)] += x * vol * np.sin(angle)


def ensemble(stem, name, at, dur, vol, pan=0.0, players=5, attack=0.5, release=0.7, spread=9):
    """A string section: several slightly different players."""
    n = int((dur + release * 0.6) * SR)
    t = np.arange(n) / SR
    for k in range(players):
        cents = rng.normal(0, spread) + 5 * np.sin(2 * np.pi * rng.uniform(4.6, 5.8) * t + k)
        tone = saw(hz(name) * 2 ** (cents / 1200))
        late = rng.uniform(0, 0.03)
        width = (k / max(1, players - 1) - 0.5) * 0.7
        stem.add(tone * env(n, attack, release), at + late, vol / players, np.clip(pan + width, -1, 1))


def solo(stem, name, at, dur, vol, pan=0.0, slide=None):
    """One cello, with vibrato that arrives late and a small slide into the note."""
    n = int((dur + 0.18) * SR)
    t = np.arange(n) / SR
    cents = 14 * np.clip((t - 0.25) / 0.6, 0, 1) * np.sin(2 * np.pi * 5.3 * t)
    if slide:
        cents = cents + 1200 * np.log2(hz(slide) / hz(name)) * np.exp(-t / 0.045)
    bow = bp(rng.normal(0, 1, n), 900, 4200) * 0.025
    stem.add((saw(hz(name) * 2 ** (cents / 1200)) + bow) * env(n, 0.13, 0.22), at, vol, pan)


def brass(stem, name, at, dur, vol, pan=0.0):
    """Horns and trombones: they open up as they get louder."""
    n = int((dur + 0.25) * SR)
    t = np.arange(n) / SR
    e = env(n, 0.16, 0.4) * (0.75 + 0.25 * np.exp(-t / 0.5))
    tone = sum(saw(np.full(n, hz(name) * 2 ** (c / 1200))) for c in (-6, 1, 7)) / 3
    stem.add(lp(tone, 420) * e + 0.75 * lp(tone, 1900) * e**3, at, vol, pan)


def choir(stem, name, at, dur, vol, pan=0.0):
    n = int((dur + 0.6) * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k in range(6):
        cents = rng.normal(0, 10) + 12 * np.sin(2 * np.pi * rng.uniform(4.8, 6) * t + k * 2)
        out += saw(hz(name) * 2 ** (cents / 1200))
    ah = bp(out, 560, 760) + 0.6 * bp(out, 950, 1200) + 0.12 * bp(out, 2500, 3000) + 0.25 * lp(out, 400)
    stem.add(ah / 6 * env(n, 0.7, 0.9), at, vol, pan)


def struck(stem, freq, at, vol, partials, decay, pan=0.0, length=6.0):
    """Anything hit or plucked: partials that die away at their own speed."""
    n = int(length * SR)
    t = np.arange(n) / SR
    y = sum(a * np.sin(2 * np.pi * freq * m * t + rng.random()) * np.exp(-t * d / decay) for m, a, d in partials)
    y[:88] *= np.linspace(0, 1, 88)
    y[-4410:] *= np.linspace(1, 0, 4410)
    stem.add(y, at, vol, pan)


BELL = [(0.5, 0.5, 0.6), (1, 1, 1), (1.19, 0.6, 1.3), (1.5, 0.35, 1.7), (2, 0.6, 2), (2.52, 0.3, 3), (3.01, 0.2, 4), (4.17, 0.13, 6)]
HARP = [(1, 1, 1), (2, 0.45, 1.7), (3, 0.22, 2.6), (4, 0.12, 3.6), (5, 0.06, 5)]


def bell(at, vol, name="G2"):
    struck(bells, hz(name), at, vol, BELL, 3.2, 0.1, 9)


def harp(name, at, vol, pan=0.0):
    struck(plucked, hz(name), at, vol, HARP, 0.9, pan, 4)


def drum(at, vol, pitch=48):
    n = int(1.5 * SR)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * (pitch * t + 1.6 * (1 - np.exp(-t * 22)))) * np.exp(-t * 4.2)
    skin = lp(rng.normal(0, 1, n), 900) * np.exp(-t * 32)
    drums.add(body + (2.2 if CUE == "boss" else 0.9) * skin, at, vol)


def swell(end, dur, vol):
    """Breath that rises into the start of a section."""
    n = int(dur * SR)
    air = bp(rng.normal(0, 1, n), 500, 3200)
    drums.add(air * np.linspace(0, 1, n) ** 3, end - dur, vol)


def whisper(at, dur, vol, names, pan=0.0):
    """Breath heard through a wall: noise ringing at the notes of a chord."""
    n = int(dur * SR)
    air = rng.normal(0, 1, n)
    y = sum(bp(air, hz(m) * 0.985, hz(m) * 1.015) for m in names.split())
    synths.add(y * env(n, dur * 0.45, dur * 0.45), at, vol, pan)


def glass(name, at, dur, vol, pan=0.0):
    """A cold synth tone whose colour drifts."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = hz(name)
    drift = 1.1 + 0.9 * np.sin(2 * np.pi * 0.11 * t + pan * 3)
    y = np.sin(2 * np.pi * f * t + drift * np.sin(2 * np.pi * f * 2.003 * t))
    synths.add(y * env(n, dur * 0.4, dur * 0.5), at, vol, pan)


def throb(name, bar, bars, vol, pattern="x..x..x."):
    """A low analogue pulse."""
    for i in range(int(bars * 8)):
        if pattern[i % len(pattern)] != "x":
            continue
        n = int(0.42 * SR)
        t = np.arange(n) / SR
        f = np.full(n, hz(name))
        y = lp(saw(f), 210) + 0.7 * np.sin(2 * np.pi * hz(name) * t)
        synths.add(y * np.exp(-t * 7) * env(n, 0.012, 0.1), bar * BAR + i * BEAT / 2, vol)


def tick(at, vol, pan):
    n = int(0.06 * SR)
    drums.add(bp(rng.normal(0, 1, n), 2600, 5200) * np.exp(-np.arange(n) / SR * 110), at, vol, pan)


pads, low, cello, violins, horns, voices, plucked, bells, drums, shorts, synths = (
    Stem() for _ in range(11)
)

# G minor, with the flat second (A flat) leaning on the dominant.
CHORDS = [
    ("G2", "G3 Bb3 D4"), ("G2", "G3 Bb3 D4"), ("Eb2", "G3 Bb3 Eb4"), ("Eb2", "G3 Bb3 D4"),
    ("C2", "G3 C4 Eb4"), ("Ab2", "Ab3 C4 Eb4"), ("D2", "A3 D4 G4"), ("D2", "A3 D4 F#4"),
]
# (note, beats). A fifth up, a semitone beyond it, and the fall back.
THEME = [
    ("G", 4, 1.5), ("D", 5, 1.5), ("Eb", 5, 1), ("D", 5, 3), ("Bb", 4, 1),
    ("G", 4, 1.5), ("Bb", 4, 1.5), ("Eb", 5, 1), ("D", 5, 4),
    ("C", 5, 1.5), ("G", 5, 1.5), ("Ab", 5, 1), ("Ab", 5, 2.5), ("Eb", 5, 1.5),
    ("G", 5, 2), ("F#", 5, 2), ("D", 5, 4),
]


def theme(play, bar, octave=0, events=len(THEME)):
    at = bar * BAR
    before = None
    for name, o, beats in THEME[:events]:
        note = f"{name}{o + octave}"
        play(note, at, beats * BEAT, before)
        at += beats * BEAT
        before = note


def harmony(bar, vol, bars=8, players=4, start=0):
    for i in range(bars):
        root, upper = CHORDS[(start + i) % 8]
        for j, note in enumerate(upper.split()):
            ensemble(pads, note, (bar + i) * BAR, BAR, vol, (j - 1) * 0.4, players)
        ensemble(low, root, (bar + i) * BAR, BAR, vol * 1.5, 0.15, 3, spread=5)


def ostinato(bar, vol, bars=8):
    """Clock-like low strings: 3 + 3 + 2 within each half bar."""
    for i in range(bars):
        root, upper = CHORDS[i % 8]
        notes = [root[:-1] + "3", *upper.split()]
        for step in range(16):
            accent = 1.0 if step % 8 in (0, 3, 6) else 0.5
            note = notes[[0, 2, 1, 0, 2, 1, 0, 3][step % 8]]
            ensemble(shorts, note, (bar + i) * BAR + step * BEAT / 4, 0.1, vol * accent, -0.3, 3, 0.012, 0.09)


def phrase(bar, vol):
    """The theme's first bar on the harp, then its echoes, each further away."""
    for back, (gain, pan) in enumerate([(1, -0.2), (0.45, 0.55), (0.2, -0.7)]):
        at = bar * BAR + back * 3 * BEAT
        for name, start in [("G4", 0), ("D5", 1.5), ("Eb5", 2.5)]:
            harp(name, at + start * BEAT, vol * gain, pan)


# The drone runs from the first sample to the last, so the loop joins on it.
t = np.arange(N) / SR
for name, vol in [("G1", 0.5), ("G2", 0.34), ("D3", 0.12)]:
    f = hz(name)
    for cents, pan in [(-4, -0.5), (3, 0.5)]:
        wave = saw(np.full(N, f * 2 ** (cents / 1200)))
        low.add(lp(wave, 260) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.07 * t + cents)), 0, vol * 0.5, pan)

def full(bar, vol):
    harmony(bar, 0.27 * vol, players=5)
    ostinato(bar, 0.6 * vol)
    theme(lambda n, at, d, prev: brass(horns, n, at, d, 0.62 * vol, 0.2), bar, -1)
    theme(lambda n, at, d, prev: ensemble(violins, n, at, d, 0.5 * vol, -0.3, 7, 0.09, 0.25), bar)
    for i, (root, upper) in enumerate(CHORDS):
        at = (bar + i) * BAR
        brass(horns, root, at, BAR * 0.92, 0.5 * vol, -0.15)
        for j, note in enumerate(upper.split()[1:]):
            choir(voices, note[:-1] + str(int(note[-1]) + 1), at, BAR, 0.75 * vol, j - 0.5)
        for beat, hit in [(0, 0.95), (1.5, 0.5), (2.5, 0.65), (3.5, 0.4)]:
            drum(at + beat * BEAT, hit * vol, 46)


def title():
    """The Night Remembers."""
    # 1. The empty street (bars 0-7)
    for b, v in [(0, 0.5), (4, 0.42)]:
        bell(b * BAR, v)
    phrase(1, 0.3); phrase(3, 0.3); phrase(5, 0.34)
    harmony(4, 0.16, 4, start=4)

    # 2. The heron listens (8-15): solo cello
    harmony(8, 0.2)
    theme(lambda n, at, d, prev: solo(cello, n, at, d, 0.42, -0.12, prev), 8, -1)
    bell(8 * BAR, 0.3)
    for b in (11, 15):
        phrase(b, 0.16)

    # 3. Over the rooftops (16-23): the clock starts, violins take the theme
    swell(16 * BAR, 3, 0.10)
    harmony(16, 0.2)
    ostinato(16, 0.5)
    theme(lambda n, at, d, prev: ensemble(violins, n, at, d, 0.5, -0.25, 6, 0.12, 0.3), 16)
    theme(lambda n, at, d, prev: solo(cello, n, at, d, 0.2, 0.2, prev), 16, -1)
    for b in range(16, 24):
        drum(b * BAR, 0.5)
        drum((b + 0.625) * BAR, 0.28)

    # 4. Named (24-31): brass, choir and full drums
    swell(24 * BAR, 4, 0.16)
    bell(24 * BAR, 0.6); bell(28 * BAR, 0.5)

    full(24, 1)

    # 5. What the city forgot (32-39): almost nothing left
    bell(32 * BAR, 0.45)
    phrase(33, 0.3); phrase(35, 0.24)
    harmony(34, 0.15, 6, start=2)
    for name, at, beats in [("C4", 36, 6), ("Eb4", 37.5, 2), ("D4", 38, 6)]:
        solo(cello, name, at * BAR, beats * BEAT, 0.34, -0.1)

    # 6. The Great Bell (40-47): everything, with the bell counting
    swell(40 * BAR, 5, 0.2)
    full(40, 1.08)
    for b in range(40, 48, 2):
        bell(b * BAR, 0.6)
    for i, note in enumerate("D6 D6 Bb5 Bb5 Eb6 Eb6 D6 F#6".split()):
        ensemble(violins, note, (40 + i) * BAR, BAR, 0.2, 0.35, 5, 0.3, 0.5)

    # 7. Back into the rain (48-53)
    bell(48 * BAR, 0.5)
    harmony(48, 0.17, 2)
    theme(lambda n, at, d, prev: solo(cello, n, at, d, 0.32, -0.12, prev), 48, -1, 5)
    phrase(50, 0.24)
    for b in (0, 4, 34, 49):
        whisper(b * BAR, 4 * BAR, 0.9, "G4 Bb4 D5", 0.6 if b % 8 else -0.6)
    for b, note in [(2, "D6"), (6, "Eb6"), (34, "G5"), (38, "Ab5")]:
        glass(note, b * BAR, 2.5 * BAR, 0.035, 0.4)


def exploration():
    """What the Walls Heard: the theme in fragments, over a slow pulse and a ticking room."""
    throb("G1", 2, 40, 0.42)
    for b in range(4, 40):
        for step in range(8):
            if step in (0, 3, 6) or (b % 4 == 3 and step == 7):
                tick(b * BAR + step * BEAT / 2, 0.22 if step == 0 else 0.12, 0.7 if step % 2 else -0.7)
    for b, note in enumerate("G5 Ab5 D5 F#5 G5 Eb5 C5 D5 Bb5 Ab5".split()):
        glass(note, (1 + b * 4) * BAR, 3.4 * BAR, 0.04, -0.5 if b % 2 else 0.5)
        whisper((2 + b * 4) * BAR, 3 * BAR, 0.8, "G4 C5 D5" if b % 2 else "Bb4 Eb5 G5", 0.7 if b % 2 else -0.7)
    for b in (4, 9, 20, 30, 38):
        phrase(b, 0.2)
    for b in (0, 16, 32):
        bell(b * BAR, 0.36)

    # The cello finds the first half of the tune, then loses it.
    harmony(8, 0.13)
    theme(lambda n, at, d, prev: solo(cello, n, at, d, 0.3, -0.15, prev), 8, -1, 9)
    # Something moves behind it.
    harmony(16, 0.17)
    for b, (note, beats) in enumerate([("G2", 3), ("Ab2", 3), ("G2", 3), ("F#2", 3)]):
        brass(horns, note, (16 + b * 2) * BAR, beats * BEAT, 0.42, 0.2)
        drum((16 + b * 2) * BAR, 0.5, 42)
        drum((17.5 + b * 2) * BAR, 0.26, 42)
    ostinato(20, 0.2, 8)
    harmony(24, 0.14)
    theme(lambda n, at, d, prev: ensemble(violins, n, at, d, 0.5, -0.2, 6, 0.3, 0.5), 24, 0, 9)
    for b, note in [(28, "G4"), (30, "Ab4"), (31, "A4")]:
        choir(voices, note, b * BAR, (2 if b < 30 else 1) * BAR, 0.5, 0.3)
    harmony(33, 0.13, 7, start=1)
    for name, at, beats in [("Eb4", 34, 3), ("D4", 34.75, 5), ("C4", 36, 3), ("Bb3", 36.75, 5)]:
        solo(cello, name, at * BAR, beats * BEAT, 0.26, 0.1)


def boss():
    """Full Volume: the theme's three notes turned into an attack."""
    beats8 = [("x.x.xx.x", 1), ("x.x.xx.x", 1), ("x.x.x.xx", 1), ("xxx.x.xx", 1)]

    def engine(bar, bars, vol, heavy):
        """Low strings and drums. Each pair of bars groups as 3 3 3 3 2 2."""
        for i in range(bars):
            root, upper = CHORDS[(i // 2) % 8]
            third = upper.split()[1]
            for step in range(8):
                accent = 1.0 if (i % 2 * 8 + step) in (0, 3, 6, 9, 12, 14) else 0.55
                note = [root[:-1] + "3", root[:-1] + "3", third][step % 3] if accent == 1 else root[:-1] + "3"
                at = (bar + i) * BAR + step * BEAT / 2
                ensemble(shorts, note, at, 0.1, 0.62 * vol * accent, -0.25, 3, 0.01, 0.08)
                ensemble(shorts, root[:-1] + "2", at, 0.1, 0.62 * vol * accent, 0.25, 2, 0.01, 0.08)
                if beats8[i % 4][0][step] == "x" and (heavy or step in (0, 4)):
                    drum(at, (0.8 if step == 0 else 0.42) * vol, 50 if step % 4 else 44)
                tick(at, 0.16 * vol, 0.6 if step % 2 else -0.6)

    def stabs(bar, bars, vol):
        for i in range(0, bars, 2):
            root, upper = CHORDS[(i // 2) % 8]
            for beat, d in [(0, 1.2), (1.5, 1.2), (3, 0.8), (6, 0.8), (7, 0.8)]:
                for note in (root, root[:-1] + "3", upper.split()[-1]):
                    brass(horns, note, (bar + i) * BAR + beat * BEAT, d * BEAT, 0.3 * vol, 0.1)

    def broad(play, bar, octave=0):
        """The theme at half speed, so it strides over the fast strings."""
        at, prev = bar * BAR, None
        for name, o, b in THEME:
            play(f"{name}{o + octave}", at, 2 * b * BEAT, prev)
            at, prev = at + 2 * b * BEAT, f"{name}{o + octave}"

    def chords(bar, bars, vol):
        for i in range(0, bars, 2):
            root, upper = CHORDS[(i // 2) % 8]
            for j, note in enumerate(upper.split()):
                ensemble(pads, note, (bar + i) * BAR, 2 * BAR, vol, (j - 1) * 0.4, 4, 0.2, 0.4)
            ensemble(low, root, (bar + i) * BAR, 2 * BAR, vol * 1.5, 0.1, 3, 0.1, 0.3, 5)

    bell(0, 0.5)
    engine(2, 14, 0.75, False)
    stabs(8, 8, 0.8)
    swell(16 * BAR, 3, 0.18)
    # The theme arrives in the horns.
    bell(16 * BAR, 0.5)
    engine(16, 16, 1, True)
    chords(16, 16, 0.2)
    broad(lambda n, at, d, prev: brass(horns, n, at, d, 0.66, 0.2), 16, -1)
    # The floor drops out: pulse, whispers, one bell.
    bell(32 * BAR, 0.5)
    throb("G1", 32, 12, 0.6, "xx.xx.x.")
    engine(36, 8, 0.45, False)
    whisper(32 * BAR, 8 * BAR, 1.2, "G4 Ab4 D5", -0.5)
    whisper(37 * BAR, 7 * BAR, 1.4, "G4 C5 Eb5", 0.5)
    for i, note in enumerate("G4 Ab4 A4 Bb4 C5 D5".split()):
        choir(voices, note, (32 + i * 2) * BAR, 2 * BAR, 0.3 + i * 0.07, 0.2)
    swell(44 * BAR, 5, 0.24)
    # Everyone.
    for b in range(44, 60, 4):
        bell(b * BAR, 0.5)
    engine(44, 16, 1.05, True)
    stabs(44, 16, 0.75)
    chords(44, 16, 0.24)
    broad(lambda n, at, d, prev: ensemble(violins, n, at, d, 0.62, -0.3, 7, 0.07, 0.25), 44)
    broad(lambda n, at, d, prev: brass(horns, n, at, d, 0.5, 0.25), 44, -1)
    for i in range(0, 16, 2):
        for note in CHORDS[i // 2][1].split()[1:]:
            choir(voices, note[:-1] + str(int(note[-1]) + 1), (44 + i) * BAR, 2 * BAR, 0.7, 0)
    # Back to the engine, ready to go round again.
    engine(60, 10, 0.75, False)
    stabs(62, 6, 0.6)


{"title": title, "exploration": exploration, "boss": boss}[CUE]()


def room(seconds, dark):
    n = int(seconds * SR)
    t = np.arange(n) / SR
    ir = np.stack([lp(rng.normal(0, 1, n), dark) for _ in range(2)]) * 10 ** (-3 * t / seconds)
    ir[:, : int(0.022 * SR)] = 0
    return ir / np.sqrt((ir**2).sum(axis=1, keepdims=True))


HALL = room(3.6, 3800)
MIX = [  # stem, tone shaping, level, reverb send
    (pads, lambda x: hp(lp(x, 1500), 130), 1.0, 0.45),
    (low, lambda x: hp(lp(x, 520), 34), 0.9, 0.15),
    (cello, lambda x: hp(lp(x, 2300), 90) + 0.5 * bp(x, 220, 420), 0.8, 0.4),
    (violins, lambda x: hp(lp(x, 3400), 260), 0.8, 0.5),
    (shorts, lambda x: hp(lp(x, 1900), 110), 0.75, 0.25),
    (horns, lambda x: hp(x, 60), 1.0, 0.4),
    (voices, lambda x: x, 0.9, 0.7),
    (plucked, lambda x: x, 0.8, 0.6),
    (bells, lambda x: x, 0.55, 0.6),
    (drums, lambda x: x, 0.85 if CUE == "boss" else 0.62, 0.3),
    (synths, lambda x: hp(x, 32), 0.9, 0.5),
]
mix = np.zeros((2, N))
for stem, shape, level, send in MIX:
    for c in range(2):
        dry = shape(stem.buf[c]) * level
        mix[c] += dry + send * fftconvolve(dry, HALL[c])[:N]
# Less rumble and more air, so it still speaks on a phone.
mix = np.stack([hp(c, 42) + 0.7 * hp(c, 1100, 1) for c in mix])
# Gentle glue: loud passages lean into a soft ceiling instead of clipping.
block = mix[:, : N // SR * SR].reshape(2, -1, SR)
loud = np.percentile(np.sqrt((block**2).mean(axis=(0, 2))), 85)  # the loud passages
mix *= {"title": 0.16, "exploration": 0.10, "boss": 0.19}[CUE] / loud
mix = np.tanh(mix * 1.1) / 1.1
mix[:, :2205] *= np.linspace(0, 1, 2205)
mix *= min(1, 0.84 / np.abs(mix).max())
wavfile.write(OUT, SR, (mix.T * 32767).astype(np.int16))
print(f"{N / SR:.1f} s")
