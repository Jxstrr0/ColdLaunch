"""Cuts the game's sounds out of the old recordings they come from.  python3 tools/sounds.py <folder of recordings> [names]

Needs numpy and ffmpeg. The recordings are listed in assets/sounds/sources.json: put each one in the folder under its key
(hatch_sub.flac and so on). Every sound is a list of layers cut from them: where it starts and ends in seconds, how loud,
and how fast (under 1 is slower and deeper). Loops are joined end to start here, so the game only has to repeat them.
"""
import os, subprocess, sys
import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "sounds")


def cut(src, a, b, v=1, rate=1, at=0, lo=30, hi=16000, rise=0.003, fall=None, snap=0.18, punch=None):
    return dict(src=src, a=a, b=b, v=v, rate=rate, at=at, lo=lo, hi=hi, rise=rise, fall=fall, snap=snap, punch=punch)


def soft(src, a, b, **k):  # no sudden start to line up on
    return cut(src, a, b, snap=0, **{"rise": 0.4, **k})


ONCE = {
    # hatches and launches
    "hatch": [cut("hatch_sub", 2.45, 3.45), cut("clank", 1.0, 1.4, v=0.3, rate=0.55)],
    "shut": [cut("hatch_sub", 3.42, 4.4)],
    "eject": [cut("ballast", 1.0, 3.7, fall=1.3, punch=0.3)],
    "light": [cut("smallrocket", 0, 1.85, snap=0), cut("titan", 4.0, 8.6, v=0.9, at=0.12, fall=3)],
    "away": [cut("fworks", 3.25, 3.95, v=0.9), cut("bazooka", 0, 2.8, snap=0, fall=1.6)],
    # guns and hits
    "cannon1": [cut("gallery", 8.3, 8.75, rate=0.62, hi=9000, snap=0.45, punch=0.07)],
    "cannon2": [cut("gallery", 10.9, 11.35, rate=0.62, hi=9000, snap=0.45, punch=0.07)],
    "cannon3": [cut("gallery", 16.9, 17.35, rate=0.62, hi=9000, snap=0.45, punch=0.07)],
    "tink1": [cut("clank", 0.3, 0.6)],
    "tink2": [cut("clank", 1.0, 1.4)],
    "clang": [cut("clank", 1.0, 1.45, v=0.8, rate=0.55), cut("metalcab", 13.3, 14.3, v=0.7)],
    "boom1": [cut("crisp", 3.0, 7.2, fall=2, punch=0.35)],
    "boom2": [cut("crisp", 9.5, 13.8, fall=2, punch=0.35)],
    "burst": [cut("eleven", 31.3, 33.9, fall=1.2, snap=0.5, punch=0.2)],
    "far1": [cut("farcannon", 3.2, 6.4, fall=1.6, hi=5000, punch=0.5)],
    "far2": [cut("farcannon", 15.6, 18.8, fall=1.6, hi=5000)],
    "hit": [cut("heavyrev", 0.1, 3.2, fall=1.5, snap=0.35, punch=0.4), cut("metaldebris", 5.8, 11, v=0.75, at=0.25, snap=0, rise=0.3, fall=2.5)],
    "splash1": [cut("depth", 5.6, 9.4, fall=2)],
    "splash2": [cut("depth", 18.4, 22.4, fall=2)],
    # sea, weather, ship
    "slap1": [soft("wavehits", 3.2, 10.5, fall=3)],
    "slap2": [soft("wavehits", 26, 33.5, fall=3)],
    "thunder1": [cut("thunclap", 0, 9.8, fall=4)],
    "thunder2": [soft("thunlong", 0.3, 12, fall=5)],
    "creak1": [soft("creaks", 18.4, 21.6, rate=0.75, hi=5000, fall=0.8)],
    "creak2": [soft("creaks", 22.9, 25.6, rate=0.75, hi=5000, fall=0.8)],
    "creak3": [soft("creaks", 48.2, 51, rate=0.7, hi=5000, fall=0.8)],
    # below deck: the hull working, somebody with a wrench, steam let go
    "groan1": [soft("girders", 47.6, 49.6, rate=0.42, lo=45, hi=900, rise=0.7, fall=2)],
    "groan2": [soft("girders", 30.2, 32, rate=0.34, lo=45, hi=800, rise=0.9, fall=2.2)],
    "groan3": [soft("crusher", 10.6, 12.6, rate=0.4, lo=45, hi=900, rise=0.9, fall=2.2)],
    "groan4": [soft("girders", 2.4, 4, rate=0.5, lo=60, hi=1100, rise=0.3, fall=1.6)],
    "knock1": [cut("pipe", 6.05, 6.6, rate=0.7, lo=120, hi=1800, fall=0.3)],
    "knock2": [cut("pipe", 8.55, 9.1, rate=0.66, lo=120, hi=1500, fall=0.3)],
    "knock3": [cut("pipe", 11.3, 11.65, rate=0.74, lo=120, hi=1600, fall=0.2)],
    "vent": [soft("steamburst", 0.5, 5, lo=300, hi=5000, rise=0.12, fall=3)],
    # her alarms: the other side's ships have one of their own
    "whoop": [soft("bursts", 2.9, 4.85, lo=300, hi=6000, rise=0.02, fall=0.15), soft("bursts", 5.35, 7.45, at=2.1, lo=300, hi=6000, rise=0.02, fall=0.15)],
    "buzz": [soft("buzzbursts", 7.45, 7.68, lo=180, hi=5000, rise=0.008, fall=0.03)],
    "bell": [soft("subbell", 0.1, 4.6, lo=350, hi=9000, rise=0.01, fall=1.2)],
    "telegraph": [soft("annun", 13.35, 15.8, lo=200, hi=9000, rise=0.02, fall=1.2)],
    "spark1": [soft("arcs", 11.25, 12.3, lo=300, hi=9000, rise=0.01, fall=0.3)],
    "spark2": [soft("arcs", 15.35, 16.25, lo=300, hi=9000, rise=0.01, fall=0.3)],
    # console
    "alarm": [cut("hornalarm", 0.98, 3.02, fall=0.1)],
    "key1": [cut("switches", 1.45, 1.75)],
    "key2": [cut("switches", 2.2, 2.5)],
    "key3": [cut("switches", 3.0, 3.35)],
    "clunk": [cut("hangup", 0.2, 0.68)],
    "guard": [cut("clicks", 19.3, 19.75), cut("hangup", 0.2, 0.6, v=0.4, rate=1.3)],
    "fire": [cut("clicks", 15.7, 16.1), cut("hangup", 0.2, 0.68, v=0.8, rate=0.65)],
    "load": [cut("metalcab", 4.6, 5.3), cut("clank", 1.0, 1.5, v=0.5, rate=0.5, at=0.18)],
    "teletype": [soft("teletype", 10, 13.2, rise=0.02, fall=0.1)],
    "static": [soft("static", 0.9, 11.6, rise=0.02, fall=0.1)],
}
# name: source, start, length, and how long the join is
LOOP = {
    "roar": ("atlas", 14, 7, 1),
    "rush": ("jetint", 30, 6, 1),
    "sea": ("bowwave", 8, 12, 2),
    "wind": ("storm", 8, 14, 3),
    "rain": ("rain", 47, 9, 2),
    "engine": ("topside", 10, 7, 1.5),
    "below": ("engroom", 60, 11, 2),
    "flood": ("flood", 20, 9, 2),
}
PAD = 0.15  # a loop repeats this much at each end, because mp3 adds a little silence there


def load(folder, key, a, b):
    path = next(os.path.join(folder, f) for f in os.listdir(folder) if f.split(".")[0] == key)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(a), "-t", str(b - a), "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def band(x, lo, hi):  # a gentle filter: 12 dB an octave each way
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9
    return np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (lo / f) ** 4) / np.sqrt(1 + (f / hi) ** 4), len(x))


def layer(folder, c):
    x = band(load(folder, c["src"], c["a"], c["b"]), c["lo"], c["hi"])
    if c["snap"]:  # start just before the first loud moment
        x = x[max(0, int(np.argmax(np.abs(x) > c["snap"] * np.abs(x).max())) - int(0.003 * SR)):]
    if c["rate"] != 1:
        x = np.interp(np.arange(0, len(x) - 1, c["rate"]), np.arange(len(x)), x)
    if c["punch"]:  # film sound has its peaks squashed flat. Give a bang its hard start back: seconds until it settles
        x *= 0.3 + 0.7 * np.exp(-np.arange(len(x)) / SR / c["punch"])
    n, m = min(len(x), int(c["rise"] * SR)), min(len(x), int((c["fall"] or 0.35 * len(x) / SR) * SR))
    x[:n] *= np.linspace(0, 1, n)
    x[-m:] *= np.linspace(1, 0, m) ** 2
    return np.concatenate([np.zeros(int(c["at"] * SR)), x / np.abs(x).max() * c["v"]])


def save(name, x, q):
    os.makedirs(OUT, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-q:a", str(q), os.path.join(OUT, name + ".mp3")], input=x.astype(np.float32).tobytes(), check=True)


if __name__ == "__main__":
    folder, only = sys.argv[1], sys.argv[2:]
    for name, cuts in ONCE.items():
        if only and name not in only:
            continue
        L = [layer(folder, c) for c in cuts]
        x = np.zeros(max(map(len, L)))
        for l in L:
            x[: len(l)] += l
        save(name, x / np.abs(x).max() * 0.9, 4)
    for name, (src, a, n, join) in LOOP.items():
        if only and name not in only:
            continue
        x = band(load(folder, src, a, a + n + join), 30, 14000)
        N, J = int(n * SR), int(join * SR)
        k = np.linspace(0, np.pi / 2, J)
        y = x[:N].copy()
        y[:J] = y[:J] * np.sin(k) + x[N : N + J] * np.cos(k)
        P = int(PAD * SR)
        y = np.concatenate([y[-P:], y, y[:P]])
        save(name, y * min(0.13 / np.sqrt((y**2).mean()), 0.95 / np.abs(y).max()), 5)
