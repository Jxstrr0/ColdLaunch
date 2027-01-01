"""Plays the game's music.  python3 tools/score.py <orchestra> <recordings> [names]

Needs numpy and ffmpeg. <orchestra> is VSCO 2 Community Edition (CC0, versilian-studios.com/vsco-community), the XRNI download,
unzipped: CelloEnsSpic.xrni and so on. <recordings> is the folder tools/sounds.py uses, for the ship's own steel.

The music at sea is four layers of the same 16 bars. src/score.js starts them together and turns each one up or down with
the danger, so they must all fit: one tempo, a D held underneath, and the same chord in the same bar. deep runs for 32 bars.
  deep   always there: basses, a far horn, the hull groaning
  pulse  something is happening: a heartbeat of drums, a pipe struck somewhere below
  clock  it is getting close: short bows, ticking
  high   seconds left: everybody
red and blue are the two sides' tunes, for the start screen. Both begin with the same two notes.
"""
import io, os, re, subprocess, sys, zipfile
import xml.etree.ElementTree as ET
import numpy as np

SR = 44100
PAD = 0.15  # a loop repeats this much at each end, because mp3 adds a little silence there
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "music")
LIB, REC = sys.argv[1:3]
rng = np.random.default_rng(7)  # the same small imperfections every time


def decode(path=None, data=None):
    cmd = ["ffmpeg", "-v", "error", "-i", path or "-", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, input=data, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)


class Instrument:
    def __init__(self, name):
        self.z = zipfile.ZipFile(os.path.join(LIB, name + ".xrni"))
        files = {int(m[1]): n for n in self.z.namelist() if (m := re.match(r"SampleData/Sample(\d+)", n))}
        self.map, self.got = [], {}
        for i, s in enumerate(ET.fromstring(self.z.read("Instrument.xml")).findall(".//Samples/Sample")):
            m = s.find("Mapping")
            if i in files:
                self.map.append((files[i], s.findtext("Name"), *(int(m.findtext(k)) for k in ("BaseNote", "NoteStart", "NoteEnd", "VelocityStart", "VelocityEnd"))))

    def sample(self, key, vel, called=None):
        if called:
            fits = [q for q in self.map if re.search(called, q[1])]
        else:
            # the nearest note that was recorded, then whoever played about this loud
            near = min(abs(q[2] - key) for q in self.map)
            fits = [q for q in self.map if abs(q[2] - key) == near]
            fits = [q for q in fits if q[5] <= vel <= q[6]] or [min(fits, key=lambda q: min(abs(q[5] - vel), abs(q[6] - vel)))]
        q = fits[rng.integers(len(fits))]
        if q[0] not in self.got:
            x = decode(data=self.z.read(q[0]))
            on = np.argmax(np.abs(x).max(1) > np.abs(x).max() * 0.02)  # skip the quiet before the note
            self.got[q[0]] = x[max(0, on - 200) :]
        return self.got[q[0]], q[2]


kit = {}
def band(name):
    return kit.setdefault(name, None) or kit.__setitem__(name, Instrument(name)) or kit[name]


class Take:
    """One piece of music being played. Times are in beats."""

    def __init__(self, bpm, bars):
        self.b = 60 / bpm
        self.n = int(round(bars * 4 * self.b * SR))
        self.dry, self.wet = np.zeros((self.n * 2, 2)), np.zeros((self.n * 2, 2))

    def put(self, x, at, db, pan, hall):
        i = int(at * self.b * SR)
        x = x[: len(self.dry) - i] * 10 ** (db / 20) * [min(1, 1 - pan), min(1, 1 + pan)]
        self.dry[i : i + len(x)] += x
        self.wet[i : i + len(x)] += x * hall

    def note(self, inst, key, at, beats, db, vel=40, pan=0.0, rise=0.02, fall=0.25, hall=0.35, swell=None, called=None, tune=0, loose=0.012):
        """swell: how loud along the way, such as (0.2, 1, 0.4). rise and fall are in seconds."""
        x, base = band(inst).sample(key, vel, called)
        rate = 2 ** ((key + tune - base) / 12) if not called else 2 ** (tune / 12)
        n = int(min(beats * self.b + fall, (len(x) - 2) / SR / rate) * SR)
        t = np.arange(n) * rate
        x = np.stack([np.interp(t, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
        # every note as loud as asked, whoever recorded it: a held one by its body, a struck one by its first moment
        x = x / (np.abs(x).max() / 0.4 if re.search("Perc|Timpani$|Pizz|Spic|Piano|Stac|Bells", inst) else np.sqrt((x[int(0.15 * SR) :] ** 2).mean()) / 0.1)
        env = np.ones(n)
        if swell:
            env = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(swell)), swell)
        r, f = min(n, int(rise * SR)), min(n, int(fall * SR))
        env[:r] *= np.sin(np.linspace(0, np.pi / 2, r))
        env[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2
        self.put(x * env[:, None], max(0, at + rng.normal(0, loose) / self.b), db + rng.normal(0, 0.5), pan, hall)

    def steel(self, src, a, b, at, db, rate=1.0, lo=40, hi=4000, pan=0.0, hall=0.8, rise=0.003, fall=0.5):
        """A piece of one of the ship's own recordings."""
        x = decode(os.path.join(REC, next(f for f in os.listdir(REC) if f.split(".")[0] == src)))[int(a * SR) : int(b * SR)].astype(float)
        x = np.stack([np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
        x = tone(x, lo, hi)
        n = len(x)
        r, f = int(rise * SR), min(n, int(fall * SR))
        x[:r] *= np.linspace(0, 1, r)[:, None]
        x[-f:] *= np.linspace(1, 0, f)[:, None] ** 2
        self.put(x / (np.abs(x).max() + 1e-9) * 0.5, at, db, pan, hall)

    def mix(self, lo=32, hi=14000, warm=0.0):
        """Into the hall, and joined end to start: what still rings at the end is heard over the beginning."""
        n = int(2.8 * SR)
        t = np.arange(n) / SR
        r = np.random.default_rng(3)
        ir = np.zeros((n, 2))
        for f0, f1, rt in ((60, 400, 2.9), (400, 2000, 2.3), (2000, 7000, 1.3)):
            ir += tone(r.normal(size=(n, 2)), f0, f1) * np.exp(-6.9 * t / rt)[:, None]
        ir[: int(0.018 * SR)] = 0
        ir /= np.sqrt((ir**2).sum(0))
        size = len(self.wet) + n
        y = np.fft.irfft(np.fft.rfft(self.wet, size, 0) * np.fft.rfft(ir, size, 0), size, 0)
        y[: len(self.dry)] += self.dry
        out = np.zeros((self.n, 2))
        for i in range(0, len(y), self.n):
            out[: len(y[i : i + self.n])] += y[i : i + self.n]
        out = tone(out, lo, hi)
        if warm:  # a phone can't play the lowest notes, so give it their overtones
            k = warm / np.abs(out).max()
            out = np.tanh(out * k * 3) / 3 / k
        return out


def tone(x, lo, hi):  # a gentle filter, 12 dB an octave each way. It wraps round, which is right for a loop
    f = np.fft.rfftfreq(len(x), 1 / SR)[:, None] + 1e-9
    return np.fft.irfft(np.fft.rfft(x, axis=0) / np.sqrt(1 + (lo / f) ** 4) / np.sqrt(1 + (f / hi) ** 4), len(x), 0)


BPM = 100
# Bar by bar: which chord. Everything sits on a low D, so the third one grinds against it on purpose.
CHORD = ["Dm"] * 4 + ["Bb"] * 4 + ["Eb"] * 4 + ["Gm"] * 2 + ["A"] * 2
D1, D2, A2, D3, A3, Bb3, D4, Eb4 = 26, 38, 45, 50, 57, 58, 62, 63


def deep():
    T = Take(BPM, 32)
    low = {"Dm": (45, 50), "Bb": (46, 50), "Eb": (43, 51), "Gm": (43, 50), "A": (45, 52)}
    for b in range(0, 32, 2):
        T.note("ContrabassSusVB", D2, b * 4, 9.5, -6, 30, rise=1.2, fall=1.4, hall=0.25, swell=(0.5, 1, 0.55))
        T.note("ContrabassSusVB", 28, b * 4 + 0.3, 9.2, -9, 30, rise=1.2, fall=1.4, hall=0.2, tune=-2, swell=(0.5, 1, 0.55))
        for k, pan in zip(low[CHORD[b % 16]], (-0.25, 0.25)):
            T.note("CelloEnsSusVib-Quiet", k, b * 4 + 0.2, 9, -6, 30, pan, rise=1.5, fall=1.6, hall=0.5, swell=(0.35, 1, 0.4))
    # a horn a long way off. The second time it says all of it: up, over, and gone
    for k, at, n in ((A3, 20, 2), (Bb3, 22, 4), (A3, 26, 6), (D3, 80, 2), (A3, 82, 2), (Eb4, 84, 5), (D4, 89, 7)):
        T.note("FHornMute", k, at, n, -8, 30, 0.3, rise=0.25, fall=0.9, hall=1.3, swell=(0.6, 1, 0.5))
    T.note("GM-StylePerc", 0, 0, 12, -9, called="bdrumnewhit_v2", hall=0.8, fall=2)
    T.note("GM-StylePerc", 0, 64, 12, -9, called="bdrumnewhit_v2", hall=0.8, fall=2)
    T.note("GM-StylePerc", 0, 32, 20, -17, called="gonghit_p", hall=0.8, fall=4, tune=-5)
    T.note("GM-StylePerc", 0, 54, 9, -21, called="suscymb1-bow-2", rise=1.5, fall=2, hall=0.9, tune=-3)
    T.note("TimpaniRolls", 42, 120, 8, -17, tune=-3.5, rise=3, fall=0.8, hall=0.6)
    for a, b, at, pan in ((47.6, 49.4, 9, -0.5), (30.2, 32, 46, 0.5), (2.4, 4.2, 74, -0.4), (47.9, 49.8, 110, 0.4)):
        T.steel("girders", a, b, at, -10, 0.3, 40, 700, pan, 1.1, rise=0.8, fall=3)
    return T.mix(warm=0.5), -23, 1


def pulse():
    T = Take(BPM, 16)
    for b in range(16):
        c, at = CHORD[b], b * 4
        for when, db in ((0, -9), (0.5, -14), (2, -13), (2.5, -17)):
            T.note("Timpani", 42, at + when, 1.5, db, 50, tune=-3.5, hall=0.45, fall=0.5)
        T.note("GM-StylePerc", 0, at, 3, -10, called="bdrumnewhit_v4", hall=0.4, fall=0.8)
        T.note("ContrabassPizz", D2, at, 2, -5, 90, hall=0.25)
        T.note("ContrabassPizz", D2, at + 2.5, 1.5, -9, 50, hall=0.25)
        for when, db in ((0, -6), (0.5, -10), (2, -9), (2.5, -12)):
            T.note("CelloEnsPizz", D3, at + when, 1, db, 60, 0.15, hall=0.4)
        if b % 2 == 0:
            for k in (D1, D2, D3):
                T.note("UprightPiano", k, at, 7, -6, 40, -0.2, hall=0.6, fall=1.5)
        if c in ("Eb", "A") and b % 2:
            T.note("UprightPiano", D3 + 1, at + 3, 4, -11, 40, -0.2, hall=0.7, fall=1.2)
        if b >= 8:
            for i in range(8):
                T.note("ContrabassSpic", D2, at + i / 2, 0.5, -13 + 3 * (i % 4 == 0) + b / 4 - 2, 50, hall=0.25)
    # somebody is working below: a pipe, and a hatch further off
    for i, (b, when) in enumerate(((1, 3), (3, 3), (3, 3.5), (5, 3), (7, 2), (7, 3), (9, 3), (11, 3), (11, 3.5), (13, 3), (14, 3), (15, 3))):
        a = (6.05, 6.7, 7.3, 8.55)[i % 4]
        T.steel("pipe", a, a + 0.55, b * 4 + when, -7 if when == 3 else -11, 0.62, 120, 2600, (-0.5, 0.45)[i % 2], 1.2, fall=0.3)
    for b in (7, 15):
        T.steel("hatch_sub", 3.42, 4.4, b * 4 + 1, -8, 0.7, 50, 1500, 0.3, 1.2)
    return T.mix(warm=0.55), -21, 1


def clock():
    T = Take(BPM, 16)
    tick = {"Dm": (50, 50, 51, 50, 57, 50, 51, 50), "Bb": (50, 50, 53, 50, 58, 50, 53, 50), "Eb": (50, 50, 51, 50, 55, 50, 58, 50), "Gm": (50, 50, 55, 50, 58, 50, 55, 50), "A": (52, 52, 53, 52, 57, 52, 58, 52)}
    for b in range(16):
        at, up = b * 4, b / 16
        for i, k in enumerate(tick[CHORD[b]]):
            hard = i in (0, 3, 6)
            T.note("CelloEnsSpic", k, at + i / 2, 0.5, (-5 if hard else -10) + 2 * up, 100 if hard else 50, -0.25, hall=0.3, fall=0.15, loose=0.008)
            if b >= 4:
                T.note("ViolaEnsSpic", k + 12, at + i / 2, 0.5, (-10 if hard else -15) + 3 * up, 90 if hard else 40, 0.3, hall=0.35, fall=0.15, loose=0.008)
            if b >= 12:
                T.note("ViolaEnsSpic", k + 12, at + i / 2 + 0.25, 0.25, -15 + 3 * up, 40, 0.3, hall=0.35, fall=0.15, loose=0.008)
            if b >= 8:
                T.note("GM-StylePerc", 0, at + i / 2, 0.5, (-15 if hard else -22) + 2 * up, called="snare2-taps_v2" if hard else "snare2-taps_v1", hall=0.5, fall=0.15, loose=0.006)
        for when in (0, 1.5, 3):
            T.note("ContrabassSpic", D2, at + when, 0.7, -7, 90, hall=0.25)
        for when in (1, 2, 3):
            T.steel("pipe", 9.2, 9.35, at + when, -19, 1.9, 900, 8000, 0.4, 0.5, fall=0.1)
    return T.mix(lo=60, warm=0.4), -21, 1


def high():
    T = Take(BPM, 16)
    top = {"Dm": (69, 74), "Bb": (70, 74), "Eb": (70, 75), "Gm": (70, 79), "A": (76, 82)}
    brass = {"Dm": (38, 45), "Bb": (38, 46), "Eb": (39, 46), "Gm": (38, 43), "A": (38, 45)}
    for b in range(0, 16, 2):
        c, up = CHORD[b], b / 16
        lo, hi = top[c]
        T.note("ViolaEnsTrem", lo - 12, b * 4, 8.3, -5 + 3 * up, 60, 0.3, rise=0.5, fall=0.6, hall=0.5, swell=(0.6, 0.8, 1, 0.8))
        T.note("ViolinEnsTrem", lo, b * 4, 8.3, -4 + 3 * up, 60, -0.35, rise=0.5, fall=0.6, hall=0.55, swell=(0.5, 0.8, 1, 0.8))
        T.note("ViolinEnsTrem", hi, b * 4 + 0.1, 8.3, -6 + 4 * up, 70, -0.5, rise=0.8, fall=0.6, hall=0.55, swell=(0.3, 0.7, 1, 0.8))
        if c == "Dm" or c == "Eb":  # a half step apart: nobody can relax
            T.note("ViolinEnsTrem", 75 if c == "Dm" else 74, b * 4 + 4, 4.3, -8, 50, 0.5, rise=1.5, fall=0.5, hall=0.6)
    for b in (0, 4, 8, 12, 14):
        n = 2 if b >= 12 else 4
        for k in brass[CHORD[b]]:
            T.note("TromboneSus", k, b * 4, n * 4 - 1.5, -4, 90, 0.35, rise=0.15, fall=0.6, hall=0.5, swell=(0.9, 0.35, 0.6, 1))
        T.note("TubaSus", brass[CHORD[b]][0], b * 4, n * 4 - 1.5, -6, 90, 0.2, rise=0.12, fall=0.6, hall=0.45, swell=(0.9, 0.4, 0.6, 1))
        T.note("GM-StylePerc", 0, b * 4, 6, -1, called="bdrumnewhit_v6", hall=0.6, fall=1.5)
        T.note("Timpani", 42, b * 4, 3, -2, 110, tune=-3.5, hall=0.5, fall=1)
        T.note("GM-StylePerc", 0, b * 4, 8, -15, called="gonghit_mf", hall=0.6, fall=3)
    for b in range(16):
        for when in (1.5, 3) if b % 4 != 3 else (1.5, 2, 2.5, 3, 3.5):
            T.note("Timpani", 42, b * 4 + when, 1, -7, 100, tune=-3.5, hall=0.45, fall=0.5)
            T.note("FHornStac" if b % 2 else "TromboneStac", D3, b * 4 + when, 0.6, -14, 90, 0.3, hall=0.6, fall=0.2)
    # the same call as in the deep, but close, and everybody hears it
    for at, call in ((8, ((D3, 1), (A3, 1), (Eb4, 3), (D4, 2.5))), (40, ((D3, 1), (A3, 1), (Eb4, 3), (D4, 2.5)))):
        for k, n in call:
            for who, pan in (("FHornSus", -0.3), ("TromboneSus", 0.25)):
                T.note(who, k, at, n, -1, 110, pan, rise=0.04, fall=0.3, hall=0.8, swell=(1, 0.8, 0.9))
            at += n
    T.note("GM-StylePerc", 0, 59, 5, -10, called="suscymb1-cresc-median", hall=0.5, fall=0.6)
    T.note("TimpaniRolls", 42, 56, 8, -8, tune=-3.5, rise=2.5, fall=0.4, hall=0.5)
    T.note("GM-StylePerc", 0, 60, 4, -17, called="snare2-rollsn_v1", rise=1.5, fall=0.2, hall=0.5)
    return T.mix(lo=40, warm=0.45), -18, 2


def tune(T, who, line, db, **k):
    at = 0
    for key, n in line:
        if key:
            for w, d in who:
                T.note(w, key, at, n + 0.15, db + d, **{"rise": 0.12, "fall": 0.45, "hall": 0.7, "swell": (0.75, 1, 0.8), **k})
        at += n


def chords(T, list_, db, parts):
    for b, keys in enumerate(list_):
        for (who, pan), k in zip(parts, keys):
            T.note(who, k, b * 4, 4.6, db, 30, pan, rise=0.6, fall=0.9, hall=0.6, swell=(0.6, 1, 0.7))


STRINGS = (("ContrabassSusVB", 0), ("CelloEnsSusVib-Quiet", -0.2), ("ViolaEnsSusVib-Quiet", 0.25), ("ViolaEnsSusVib-Quiet", 0.35), ("ViolinEnsSusVib-Quiet", -0.4))


def red():
    """The East: low strings and a bassoon, like something sung on a quay."""
    T = Take(60, 12)
    chords(T, [(38, 45, 53, 57, 62), (43, 46, 55, 58, 62), (43, 46, 55, 58, 62), (38, 45, 53, 57, 62), (38, 45, 53, 57, 62), (41, 48, 53, 57, 65), (38, 45, 53, 57, 62), (33, 45, 52, 57, 61), (38, 45, 53, 57, 65), (43, 46, 55, 58, 62), (33, 45, 52, 57, 61), (38, 45, 53, 57, 62)], -12, STRINGS)
    line = [(50, 2), (57, 2), (58, 3), (57, 1), (55, 2), (53, 1), (52, 1), (50, 4), (50, 2), (57, 2), (60, 3), (58, 1), (57, 2), (55, 1), (53, 1), (52, 3), (49, 1), (53, 2), (55, 1), (57, 1), (58, 2), (55, 2), (57, 2), (52, 2), (50, 4)]
    tune(T, (("CelloEnsSusVib", 0), ("BassoonSus", -7)), line, -5, vel=50, pan=-0.1)
    tune(T, (("FHornSus", 0),), [(0, 32)] + line[17:], -13, vel=30, pan=0.3)
    for b in range(0, 12, 2):
        T.note("TubularBells", 62, b * 4, 8, -19, 90, 0.4, hall=1.2, fall=3)
        T.note("GM-StylePerc", 0, b * 4, 6, -12, called="bdrumnewhit_v2", hall=0.7, fall=1.5)
    T.steel("girders", 47.6, 49.4, 14, -15, 0.3, 40, 700, -0.5, 1.1, rise=0.8, fall=3)
    return T.mix(warm=0.3), -20, 2


def blue():
    """The West: a horn over high strings, and a drum keeping step."""
    T = Take(60, 12)
    chords(T, [(38, 45, 57, 65, 74), (43, 47, 55, 62, 74), (36, 48, 55, 64, 76), (38, 45, 57, 65, 74), (38, 45, 57, 65, 74), (41, 48, 57, 65, 77), (34, 46, 58, 65, 74), (33, 45, 57, 64, 74), (34, 46, 58, 65, 77), (43, 46, 58, 62, 74), (33, 45, 57, 64, 73), (38, 45, 57, 62, 74)], -12, STRINGS)
    line = [(50, 2), (57, 2), (59, 3), (57, 1), (55, 2), (52, 1), (55, 1), (53, 4), (50, 2), (57, 2), (60, 3), (62, 1), (58, 2), (57, 1), (53, 1), (57, 4), (58, 2), (57, 1), (55, 1), (53, 2), (50, 2), (52, 3), (57, 1), (50, 4)]
    tune(T, (("FHornSus", 0),), line, -6, vel=50, pan=0.15, hall=0.9)
    tune(T, (("CelloEnsSusVib-Quiet", 0),), [(0, 32)] + line[16:], -10, pan=-0.3)
    for b in range(12):
        for when, db in ((0, -19), (1.5, -24), (1.75, -23), (2, -20), (3, -22), (3.5, -24), (3.75, -23)):
            T.note("GM-StylePerc", 0, b * 4 + when, 0.6, db, called="snare2-taps_v2", hall=1.1, fall=0.2, pan=-0.3)
        if b % 2 == 0:
            T.note("Timpani", 42, b * 4, 4, -14, 50, tune=-3.5, hall=0.6, fall=1)
    return T.mix(warm=0.3), -20, 2


def save(name, x, lufs, channels):
    """lufs: how loud, as people hear it."""
    if channels == 1:
        x = x.mean(1, keepdims=True)
    raw = lambda y: y.astype(np.float32).tobytes()
    at = ["-f", "f32le", "-ar", str(SR), "-ac", str(channels), "-i", "-"]
    heard = subprocess.run(["ffmpeg", "-hide_banner", *at, "-af", "ebur128", "-f", "null", "-"], input=raw(x), capture_output=True).stderr.decode()
    x = x * 10 ** ((lufs - float(re.findall(r"I:\s+(-?[\d.]+) LUFS", heard)[-1])) / 20)
    top = np.abs(x).max()
    if top > 0.89:  # round off the few highest peaks
        x = np.where(np.abs(x) > 0.6, np.sign(x) * (0.6 + 0.29 * np.tanh((np.abs(x) - 0.6) / 0.29)), x)
    P = int(PAD * SR)
    y = np.concatenate([x[-P:], x, x[:P]])
    os.makedirs(OUT, exist_ok=True)
    f = os.path.join(OUT, name + ".mp3")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *at, "-map_metadata", "-1", "-c:a", "libmp3lame", "-q:a", "6" if channels == 1 else "5", f], input=raw(y), check=True)
    print(f"{name}: {len(x) / SR:.3f} s, peak was {top:.2f}, {os.path.getsize(f) // 1024} kB")


if __name__ == "__main__":
    for f in (deep, pulse, clock, high, red, blue):
        if not sys.argv[3:] or f.__name__ in sys.argv[3:]:
            save(f.__name__, *f())
