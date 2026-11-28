#!/usr/bin/env python3
"""Builds the InviteX sample library: background music (MP3) and moving
background videos (MP4) that any host can pick in the editor.

Everything here is made from scratch by this script (synthesised notes and
drawn shapes). No recordings, samples, loops or footage from anyone else are
used, so InviteX owns the result outright and it is released under CC0
(see media/library/LICENCE.md).

Run from the repository root (needs Python 3 with numpy + Pillow, and ffmpeg):
    python3 tools/make-sample-library.py            # everything
    python3 tools/make-sample-library.py music      # music only
    python3 tools/make-sample-library.py video      # videos only
"""
import math
import os
import subprocess
import sys

import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'media', 'library')
RNG = np.random.default_rng(2026)

# ----------------------------------------------------------------- helpers
SA = 261.63  # tonic (C4); every raga melody below is written in swaras relative to Sa
SWARA = {'S': 0, 'r': 1, 'R': 2, 'g': 3, 'G': 4, 'm': 5, 'M': 6, 'P': 7, 'd': 8, 'D': 9, 'n': 10, 'N': 11}


def hz(semi, base=SA):
    return base * 2 ** (semi / 12)


def swara(tok, base=SA):
    """'S', 'R', "P," (lower octave), "S'" (upper octave)."""
    s = SWARA[tok[0]]
    s += 12 * tok.count("'") - 12 * tok.count(',')
    return hz(s, base)


def env_adsr(n, a=0.02, d=0.1, s=0.8, r=0.2):
    a, d, r = int(a * SR), int(d * SR), int(r * SR)
    e = np.full(n, s, dtype=np.float64)
    a = min(a, n)
    e[:a] = np.linspace(0, 1, a, endpoint=False)
    dd = min(d, max(0, n - a))
    e[a:a + dd] = np.linspace(1, s, dd, endpoint=False)
    rr = min(r, n)
    e[n - rr:] *= np.linspace(1, 0, rr)
    return e


def add(buf, sig, t):
    i = int(t * SR) % len(buf)
    end = i + len(sig)
    if end <= len(buf):
        buf[i:end] += sig
    else:  # wrap round so the track loops without a gap
        k = len(buf) - i
        buf[i:] += sig[:k]
        buf[:len(sig) - k] += sig[k:]


def reverb(x, secs=2.2, wet=0.25, seed=1):
    """Convolution with a decaying-noise room; wraps round (circular) so loops stay seamless."""
    n = int(secs * SR)
    r = np.random.default_rng(seed)
    ir = r.standard_normal(n) * np.exp(-np.linspace(0, 7, n))
    ir = np.convolve(ir, np.ones(8) / 8, mode='same')  # darken the tail a little
    ir /= np.sqrt(np.sum(ir ** 2))
    L = len(x)
    y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L)
    return x * (1 - wet) + y * wet * 0.6


def lowpass(x, cutoff):
    """One-pole low-pass (vectorised via FFT response)."""
    L = len(x)
    f = np.fft.rfftfreq(L, 1 / SR)
    h = 1 / np.sqrt(1 + (f / cutoff) ** 2)
    return np.fft.irfft(np.fft.rfft(x) * h, L)


# ----------------------------------------------------------------- instruments
def glide_phase(freqs_at, n, vib_rate=5.5, vib_depth=0.006):
    t = np.arange(n) / SR
    f = freqs_at * (1 + vib_depth * np.sin(2 * np.pi * vib_rate * t) * np.clip(t / 0.35, 0, 1))
    return 2 * np.pi * np.cumsum(f) / SR


def reed(freq_curve, amp=0.5, bright=1.0):
    """Shehnai-like double reed: strong odd/even harmonics with a nasal formant."""
    n = len(freq_curve)
    ph = glide_phase(freq_curve, n, 5.8, 0.008)
    out = np.zeros(n)
    f0 = float(np.median(freq_curve))
    for k in range(1, 14):
        fk = f0 * k
        if fk > 9000:
            break
        formant = math.exp(-((fk - 1500) / 1100) ** 2) * 1.6 + 1 / k
        out += formant * np.sin(k * ph) * (bright if k > 4 else 1)
    out += 0.02 * RNG.standard_normal(n)  # breath
    return amp * out / 6


def flute(freq_curve, amp=0.5):
    n = len(freq_curve)
    ph = glide_phase(freq_curve, n, 4.8, 0.005)
    out = np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    breath = lowpass(RNG.standard_normal(n), 1800) * 0.035
    return amp * (out + breath) / 1.4


def phrase(notes, inst, tempo_beat, base=SA, amp=0.5, legato=True):
    """notes: list of (swara, beats). '-' is a rest. Builds one continuous gliding line."""
    total = sum(b for _, b in notes) * tempo_beat
    n = int(total * SR)
    curve = np.zeros(n)
    gain = np.zeros(n)
    pos = 0
    last = None
    for tok, beats in notes:
        m = int(beats * tempo_beat * SR)
        seg = slice(pos, min(n, pos + m))
        L = seg.stop - seg.start
        if tok == '-':
            curve[seg] = last or swara('S', base)
            gain[seg] = 0
        else:
            f = swara(tok, base)
            if last and legato:
                g = min(L, int(0.07 * SR))
                curve[seg] = f
                curve[seg.start:seg.start + g] = np.geomspace(last, f, g)
            else:
                curve[seg] = f
            gain[seg] = 1
            last = f
        pos += m
    # smooth the gain so notes and rests fade in and out
    k = int(0.04 * SR)
    gain = np.convolve(gain, np.ones(k) / k, mode='same')
    return inst(curve, amp) * gain


def karplus(freq, secs, amp=0.5, bright=0.5):
    """Plucked string (Karplus-Strong), processed block by block."""
    n = int(secs * SR)
    N = max(2, int(SR / freq))
    buf = RNG.uniform(-1, 1, N)
    buf = np.convolve(buf, [bright, 1 - bright], mode='same')
    out = np.zeros(n)
    out[:N] = buf
    i = N + 1
    decay = 0.996
    while i < n:
        j = min(n, i + N)
        out[i:j] = decay * 0.5 * (out[i - N:j - N] + out[i - N - 1:j - N - 1])
        i = j
    return amp * out * env_adsr(n, 0.001, 0.01, 1, 0.05)


def sitar(freq, secs, amp=0.4):
    s = karplus(freq, secs, amp, 0.2)
    # jawari buzz: soft clipping brings out bright upper partials
    s = np.tanh(s * 2.2) / 2.2
    # sympathetic shimmer one octave up
    s += 0.18 * karplus(freq * 2, secs, amp * 0.6, 0.1)
    return s


def tanpura(base, secs, amp=0.12, pa=True):
    """Four strings plucked in turn (Pa Sa' Sa' Sa), each ringing long with buzz."""
    out = np.zeros(int(secs * SR))
    cycle = 3.2
    strings = [hz(-5, base) if pa else hz(-7, base), base, base, base / 2]
    t = 0.0
    while t < secs:
        for k, f in enumerate(strings):
            tone = np.zeros(int(4.5 * SR))
            tt = np.arange(len(tone)) / SR
            for h in range(1, 12):
                tone += (1 / h) * np.sin(2 * np.pi * f * h * tt * (1 + 0.0008 * h)) * np.exp(-tt * (0.6 + 0.12 * h))
            tone *= env_adsr(len(tone), 0.01, 0.1, 1, 0.6)
            add(out, amp * tone / 3, t + k * cycle / 4)
        t += cycle
    return out


def bell(freq, secs, amp=0.4):
    n = int(secs * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for ratio, a, dec in [(1, 1, 1.2), (2.0, 0.6, 1.8), (2.76, 0.5, 2.4), (5.4, 0.25, 3.5), (8.93, 0.15, 5)]:
        out += a * np.sin(2 * np.pi * freq * ratio * t) * np.exp(-t * dec)
    return amp * out * env_adsr(n, 0.002, 0.01, 1, 0.1) / 2


def piano(freq, secs, amp=0.35):
    n = int(secs * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    B = 0.0004
    for k in range(1, 10):
        fk = freq * k * math.sqrt(1 + B * k * k)
        if fk > 10000:
            break
        out += (1 / k ** 1.3) * np.sin(2 * np.pi * fk * t) * np.exp(-t * (0.9 + 0.5 * k))
    out += 0.02 * RNG.standard_normal(n) * np.exp(-t * 60)  # hammer
    return amp * out * env_adsr(n, 0.003, 0.01, 1, 0.25)


def mallet(freq, secs, amp=0.35):
    """Marimba / glockenspiel-ish: fundamental + 4th partial, quick decay."""
    n = int(secs * SR)
    t = np.arange(n) / SR
    out = np.sin(2 * np.pi * freq * t) * np.exp(-t * 3.2) + 0.35 * np.sin(2 * np.pi * freq * 4 * t) * np.exp(-t * 9) + 0.15 * np.sin(2 * np.pi * freq * 10 * t) * np.exp(-t * 20)
    return amp * out * env_adsr(n, 0.001, 0.01, 1, 0.05)


def pad(freqs, secs, amp=0.1):
    n = int(secs * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for f in freqs:
        for det in (-0.12, 0, 0.12):
            ff = f * 2 ** (det / 12 / 4)
            out += np.sin(2 * np.pi * ff * t) + 0.3 * np.sin(4 * np.pi * ff * t)
    return amp * out / (len(freqs) * 3) * env_adsr(n, secs * 0.3, 0.1, 1, secs * 0.35)


def drum_low(secs=0.6, amp=0.6, f0=110, f1=55):
    n = int(secs * SR)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 18)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return amp * (np.sin(ph) * np.exp(-t * 6.5) + 0.15 * RNG.standard_normal(n) * np.exp(-t * 40))


def drum_high(secs=0.35, amp=0.35, f=420):
    n = int(secs * SR)
    t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.1 * t)
    return amp * (tone * np.exp(-t * 14) + 0.4 * RNG.standard_normal(n) * np.exp(-t * 70))


def clap(amp=0.25):
    n = int(0.2 * SR)
    t = np.arange(n) / SR
    x = RNG.standard_normal(n) * np.exp(-t * 30)
    return amp * np.convolve(x, [1, -0.9], mode='same')


def shaker(amp=0.08):
    n = int(0.08 * SR)
    t = np.arange(n) / SR
    x = RNG.standard_normal(n) * np.exp(-t * 50)
    return amp * (x - np.convolve(x, np.ones(6) / 6, mode='same'))


# ----------------------------------------------------------------- tracks
def track_shehnai():
    """Wedding welcome: shehnai in raag Yaman over tanpura, gentle dholak."""
    beat = 0.5
    base = SA * 2 ** (-1 / 12)  # B
    secs = 54.0
    buf = tanpura(base, secs, 0.10)
    A = [("N,", 1), ("R", 1), ("G", 2), ("M", 1), ("G", 1), ("R", 2),
         ("G", 1), ("M", 1), ("P", 3), ("-", 1),
         ("M", 1), ("D", 1), ("P", 2), ("M", 1), ("G", 1), ("R", 2),
         ("N,", 1), ("R", 1), ("S", 3), ("-", 1)]
    B = [("P", 1), ("D", 1), ("N", 2), ("S'", 2), ("N", 1), ("D", 1),
         ("P", 2), ("M", 1), ("G", 1), ("M", 2), ("D", 2),
         ("N", 1), ("R'", 1), ("S'", 2), ("N", 1), ("D", 1), ("P", 2),
         ("M", 1), ("G", 1), ("R", 2), ("S", 3), ("-", 1)]
    t = 0
    for part in (A, A, B, A):
        line = phrase(part, reed, beat, base, 0.42)
        add(buf, line, t)
        t += len(line) / SR
    # dholak: keherwa-ish, soft
    for bar in range(int(secs / (beat * 4)) * 2):
        t0 = bar * beat * 2
        if t0 < 4:  # let the reed enter alone first
            continue
        add(buf, drum_low(0.5, 0.22, 140, 80), t0)
        add(buf, drum_high(0.3, 0.12, 520), t0 + beat * 0.5)
        add(buf, drum_high(0.3, 0.10, 520), t0 + beat * 1.0)
        add(buf, drum_low(0.4, 0.15, 150, 90), t0 + beat * 1.5)
    return reverb(buf, 2.4, 0.3), secs


def track_dhol():
    """Sangeet / festival: bhangra-style dhol beat with a bright tumbi-like riff."""
    bpm = 104
    beat = 60 / bpm
    bars = 24
    secs = bars * 4 * beat
    buf = np.zeros(int(secs * SR))
    base = SA * 2 ** (2 / 12)  # D
    # chaal rhythm (dha - na dha - na) over 8 eighths
    pat_low = [0, 3, 4, 7]
    pat_high = [1, 2, 5, 6]
    for bar in range(bars):
        for e in range(8):
            t = (bar * 8 + e) * beat / 2
            if e in pat_low:
                add(buf, drum_low(0.5, 0.5, 120, 60), t)
            if e in pat_high:
                add(buf, drum_high(0.25, 0.25, 380), t)
            add(buf, shaker(0.06), t + beat / 4)
        if bar % 2:
            add(buf, clap(0.18), bar * 4 * beat + beat)
            add(buf, clap(0.18), bar * 4 * beat + 3 * beat)
    riff = ["S'", "S'", "R'", "S'", "N", "D", "P", "D", "N", "S'", "N", "D", "P", "M", "G", "R"]
    riff2 = ["G", "P", "D", "P", "G", "R", "S", "R", "G", "P", "D", "S'", "D", "P", "G", "-"]
    for bar in range(4, bars):
        r = riff if (bar // 2) % 2 == 0 else riff2
        half = (bar % 2) * 8
        for e in range(8):
            tok = r[half + e]
            if tok == '-':
                continue
            t = (bar * 8 + e) * beat / 2
            add(buf, karplus(swara(tok, base), 0.45, 0.22, 0.6), t)
    # harmonium-like pad holding Sa / Pa
    for bar in range(0, bars, 2):
        add(buf, pad([base / 2, hz(7, base) / 2], 8 * beat, 0.08), bar * 4 * beat)
    return reverb(buf, 1.4, 0.18), secs


def track_sitar():
    """Soft evening: sitar alaap and gentle gat in raag Bhupali over tanpura."""
    base = SA * 2 ** (1 / 12)  # C#
    secs = 60.0
    buf = tanpura(base, secs, 0.12)
    notes = [("S", 1.2), ("R", 0.6), ("G", 1.6), ("P", 0.8), ("G", 0.8), ("R", 1.6), ("S", 2.0),
             ("D,", 0.8), ("S", 0.8), ("R", 0.8), ("G", 2.0), ("P", 0.6), ("D", 0.6), ("P", 1.6),
             ("G", 0.6), ("P", 0.6), ("D", 1.0), ("S'", 2.4), ("D", 0.8), ("P", 0.8), ("G", 1.2), ("R", 0.8), ("S", 3.0)]
    t = 1.5
    while t < secs - 4:
        for tok, d in notes:
            if t > secs - 3:
                break
            add(buf, sitar(swara(tok, base), max(d, 1.4) + 1.0, 0.35), t)
            if d >= 1.6:  # meend-like repeat stroke
                add(buf, sitar(swara(tok, base), 1.2, 0.15), t + d * 0.5)
            t += d
        t += 2.0
    return reverb(buf, 2.8, 0.32), secs


def track_birthday():
    """Birthday party: cheerful mallets, claps and a bouncy bass (an original tune)."""
    bpm = 118
    beat = 60 / bpm
    bars = 24
    secs = bars * 4 * beat
    buf = np.zeros(int(secs * SR))
    base = SA * 2 ** (5 / 12)  # F major
    maj = {'1': 0, '2': 2, '3': 4, '4': 5, '5': 7, '6': 9, '7': 11, '8': 12, '9': 14, '0': 16}
    tune = "1 3 5 8 6 5 3 - 4 6 8 0 9 8 5 - 3 5 8 9 8 6 5 - 4 3 2 3 1 - - -".split()
    chords = [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]]
    for bar in range(bars):
        t0 = bar * 4 * beat
        ch = chords[bar % 4]
        # bass on 1 and 3
        add(buf, piano(hz(ch[0] - 24, base), beat * 1.5, 0.3), t0)
        add(buf, piano(hz(ch[0] - 17, base), beat * 1.5, 0.22), t0 + 2 * beat)
        # off-beat chord stabs
        for b in (1, 3):
            for s in ch:
                add(buf, mallet(hz(s, base), 0.5, 0.08), t0 + b * beat)
        add(buf, clap(0.15), t0 + beat)
        add(buf, clap(0.15), t0 + 3 * beat)
        for e in range(8):
            add(buf, shaker(0.05), t0 + e * beat / 2)
        add(buf, drum_low(0.4, 0.35, 100, 50), t0)
        add(buf, drum_low(0.4, 0.3, 100, 50), t0 + 2 * beat)
    for rep in range(bars // 8):
        if rep == 0:
            continue
        for i, tok in enumerate(tune):
            if tok == '-':
                continue
            t = rep * 32 * beat + i * beat
            add(buf, mallet(hz(maj[tok], base * 2), 0.9, 0.3), t)
    # glockenspiel sparkle intro
    for i, s in enumerate([0, 4, 7, 12, 16, 19, 24]):
        add(buf, bell(hz(s, base * 2), 1.5, 0.1), i * beat / 2)
    return reverb(buf, 1.2, 0.15), secs


def track_temple():
    """Puja / housewarming: temple bells, bansuri in raag Yaman Kalyan feel, soft drone."""
    base = SA * 2 ** (-3 / 12)  # A
    secs = 60.0
    buf = tanpura(base, secs, 0.11)
    for t in np.arange(0.0, secs, 8.0):
        add(buf, bell(hz(24, base), 5.0, 0.16), t)
        add(buf, bell(hz(31, base), 4.0, 0.08), t + 4.0)
    line = [("S", 2), ("R", 1), ("G", 2), ("-", 1), ("G", 1), ("M", 1), ("P", 3), ("-", 1),
            ("D", 1), ("P", 1), ("M", 1), ("G", 1), ("R", 2), ("S", 3), ("-", 2),
            ("P", 1), ("D", 1), ("N", 1), ("S'", 3), ("N", 1), ("D", 1), ("P", 2), ("-", 1),
            ("G", 1), ("M", 1), ("G", 1), ("R", 1), ("S", 4), ("-", 2)]
    t = 4.0
    while t < secs - 8:
        ph = phrase(line, flute, 0.55, base * 2, 0.32)
        add(buf, ph, t)
        t += len(ph) / SR + 1.5
    return reverb(buf, 3.2, 0.38), secs


def track_piano():
    """Calm and elegant: soft piano and strings, for anniversaries, corporate or any event."""
    bpm = 72
    beat = 60 / bpm
    bars = 18
    secs = bars * 4 * beat
    buf = np.zeros(int(secs * SR))
    base = SA * 2 ** (-5 / 12)  # G major
    prog = [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]]  # Imaj7 vi IV V
    mel = [12, 11, 7, 9, 11, 14, 12, 7, 9, 12, 11, 7, 4, 7, 9, 7]
    for bar in range(bars):
        t0 = bar * 4 * beat
        ch = prog[bar % 4]
        add(buf, piano(hz(ch[0] - 12, base), 4 * beat, 0.3), t0)
        for i, s in enumerate(ch[1:] + [ch[0] + 12]):
            add(buf, piano(hz(s, base), 3 * beat, 0.16), t0 + i * beat * 0.5 + beat)
        add(buf, pad([hz(s, base) for s in ch[:3]], 4 * beat + 1.0, 0.14), t0)
        if bar >= 2:
            for i in range(4):
                if (bar + i) % 3 == 2:
                    continue
                s = mel[(bar * 4 + i) % len(mel)]
                add(buf, piano(hz(s, base), 2.2, 0.22), t0 + i * beat)
    return reverb(buf, 2.6, 0.3), secs


MUSIC = [
    ('shehnai-welcome', track_shehnai),
    ('dhol-celebration', track_dhol),
    ('sitar-evening', track_sitar),
    ('birthday-party', track_birthday),
    ('temple-bells-flute', track_temple),
    ('soft-piano', track_piano),
]


def loudness_normalise(x, target_rms=0.12, peak=0.89):
    x = x - np.mean(x)
    rms = np.sqrt(np.mean(x ** 2)) or 1
    x = x * (target_rms / rms)
    m = np.max(np.abs(x))
    if m > peak:
        x = np.tanh(x / peak * 1.1) * peak / math.tanh(1.1)
    return x


def write_mp3(name, x):
    path = os.path.join(OUT, 'music', name + '.mp3')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-',
                    '-codec:a', 'libmp3lame', '-b:a', '80k', '-ac', '1',
                    '-metadata', f'title={name}', '-metadata', 'artist=InviteX', '-metadata', 'copyright=CC0 1.0 - InviteX sample library',
                    path], input=pcm, check=True)
    print(f'  {path}  {os.path.getsize(path) // 1024} KB')


def build_music():
    print('Music:')
    for name, fn in MUSIC:
        x, secs = fn()
        write_mp3(name, loudness_normalise(x))


# ----------------------------------------------------------------- videos
def build_video():
    from PIL import Image, ImageDraw, ImageFilter
    W, H, FPS, SECS = 960, 540, 24, 10
    NF = FPS * SECS
    TAU = 2 * math.pi

    def bg_gradient(c_in, c_out):
        y, x = np.mgrid[0:H, 0:W]
        d = np.sqrt(((x - W / 2) / (W * 0.62)) ** 2 + ((y - H / 2) / (H * 0.75)) ** 2)
        d = np.clip(d, 0, 1)[..., None]
        arr = np.array(c_in) * (1 - d) + np.array(c_out) * d
        return Image.fromarray(arr.astype(np.uint8), 'RGB')

    def run(name, frame_fn, poster_frame=NF // 3):
        path = os.path.join(OUT, 'video', name + '.mp4')
        os.makedirs(os.path.dirname(path), exist_ok=True)
        p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                              '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
                              '-an', '-metadata', 'copyright=CC0 1.0 - InviteX sample library', path], stdin=subprocess.PIPE)
        for f in range(NF):
            img = frame_fn(f / NF)
            p.stdin.write(img.tobytes())
            if f == poster_frame:
                img.resize((480, 270), Image.LANCZOS).save(path[:-4] + '.jpg', quality=78)
        p.stdin.close()
        p.wait()
        print(f'  {path}  {os.path.getsize(path) // 1024} KB')

    def glow_layer(draw_fn, blur=10):
        """Draw bright shapes on black at half size, blur them, return as an additive layer."""
        g = Image.new('RGB', (W // 2, H // 2))
        draw_fn(ImageDraw.Draw(g), 0.5)
        return g.filter(ImageFilter.GaussianBlur(blur)).resize((W, H), Image.BILINEAR)

    def screen(a, b):
        A = np.asarray(a, dtype=np.float32)
        B = np.asarray(b, dtype=np.float32)
        return Image.fromarray((255 - (255 - A) * (255 - B) / 255).astype(np.uint8))

    # 1. golden sparkles on deep maroon
    bg1 = bg_gradient((120, 18, 40), (38, 4, 14))
    sp = [dict(x=RNG.uniform(0, W), y=RNG.uniform(0, H), r=RNG.uniform(1.2, 3.6), k=int(RNG.integers(1, 3)),
               tw=int(RNG.integers(1, 4)), ph=RNG.uniform(0, TAU), sway=RNG.uniform(4, 18)) for _ in range(150)]

    def f_sparkles(t):
        def pts(d, s):
            for p in sp:
                y = (p['y'] - t * p['k'] * (H + 40)) % (H + 40) - 20
                x = p['x'] + p['sway'] * math.sin(TAU * t + p['ph'])
                a = 0.45 + 0.55 * (0.5 + 0.5 * math.sin(TAU * p['tw'] * t + p['ph']))
                r = p['r'] * (1.8 if s < 1 else 1) * s * 2.2
                c = (int(255 * a), int(200 * a), int(90 * a))
                d.ellipse([x * s - r, y * s - r, x * s + r, y * s + r], fill=c)
        im = screen(bg1, glow_layer(pts, 6))
        d = ImageDraw.Draw(im)
        for p in sp[::3]:
            y = (p['y'] - t * p['k'] * (H + 40)) % (H + 40) - 20
            x = p['x'] + p['sway'] * math.sin(TAU * t + p['ph'])
            a = 0.5 + 0.5 * math.sin(TAU * p['tw'] * t + p['ph'])
            if a > 0.75:
                L = p['r'] * 3 * a
                d.line([x - L, y, x + L, y], fill=(255, 236, 180), width=1)
                d.line([x, y - L, x, y + L], fill=(255, 236, 180), width=1)
        return im

    # 2. marigold petals falling on cream
    bg2 = bg_gradient((255, 248, 232), (246, 222, 190))
    petals = [dict(x=RNG.uniform(0, W), y=RNG.uniform(0, H), s=RNG.uniform(7, 15), k=int(RNG.integers(1, 3)),
                   rot=RNG.uniform(0, 360), spin=int(RNG.choice([-2, -1, 1, 2])), ph=RNG.uniform(0, TAU),
                   sway=RNG.uniform(15, 45), c=[(242, 140, 22), (250, 182, 30), (230, 92, 30), (214, 54, 74)][int(RNG.integers(0, 4))])
              for _ in range(70)]
    petal_cache = {}

    def petal_img(s, c):
        key = (round(s), c)
        if key not in petal_cache:
            S = int(s * 2.4)
            im = Image.new('RGBA', (S * 2, S * 2), (0, 0, 0, 0))
            d = ImageDraw.Draw(im)
            d.ellipse([S - s, S - s * 0.55, S + s, S + s * 0.55], fill=c + (235,))
            d.line([S - s * 0.8, S, S + s * 0.6, S], fill=tuple(max(0, v - 50) for v in c) + (160,), width=1)
            petal_cache[key] = im
        return petal_cache[key]

    def f_petals(t):
        im = bg2.copy()
        for p in petals:
            y = (p['y'] + t * p['k'] * (H + 60)) % (H + 60) - 30
            x = p['x'] + p['sway'] * math.sin(TAU * 2 * t + p['ph'])
            pi = petal_img(p['s'], p['c']).rotate(p['rot'] + 360 * p['spin'] * t, resample=Image.BICUBIC)
            im.paste(pi, (int(x - pi.width / 2), int(y - pi.height / 2)), pi)
        return im

    # 3. diyas glowing at night with floating lights
    bg3 = bg_gradient((34, 30, 78), (8, 8, 26))
    bokeh = [dict(x=RNG.uniform(0, W), y=RNG.uniform(0, H * 0.8), r=RNG.uniform(6, 22), ph=RNG.uniform(0, TAU),
                  k=int(RNG.integers(1, 3)), c=[(255, 190, 90), (255, 140, 60), (255, 220, 150)][int(RNG.integers(0, 3))]) for _ in range(40)]
    diyas = [(W * (i + 0.5) / 7, H * 0.84) for i in range(7)]

    def f_diyas(t):
        def light(d, s):
            for b in bokeh:
                y = (b['y'] - t * b['k'] * (H + 60)) % (H + 60) - 30
                a = 0.35 + 0.25 * math.sin(TAU * t * 2 + b['ph'])
                c = tuple(int(v * a) for v in b['c'])
                r = b['r'] * s
                d.ellipse([b['x'] * s - r, y * s - r, b['x'] * s + r, y * s + r], fill=c)
            for i, (x, y) in enumerate(diyas):
                fl = 1 + 0.12 * math.sin(TAU * (5 + i) * t + i) + 0.06 * math.sin(TAU * (11 + i) * t)
                r = 55 * s * fl
                d.ellipse([x * s - r, (y - 28) * s - r, x * s + r, (y - 28) * s + r], fill=(150, 80, 20))
        im = screen(bg3, glow_layer(light, 14))
        d = ImageDraw.Draw(im)
        for i, (x, y) in enumerate(diyas):
            d.chord([x - 30, y - 18, x + 30, y + 22], 0, 180, fill=(150, 62, 28))
            d.ellipse([x - 30, y - 6, x + 30, y + 4], fill=(196, 96, 40))
            d.line([x - 22, y + 8, x + 22, y + 8], fill=(240, 180, 70), width=2)
            fl = 1 + 0.15 * math.sin(TAU * (5 + i) * t + i) + 0.08 * math.sin(TAU * (13 + i) * t)
            sway = 2.5 * math.sin(TAU * (3 + i) * t + i * 1.7)
            h = 26 * fl
            d.polygon([(x - 7, y - 4), (x + 7, y - 4), (x + sway, y - 4 - h)], fill=(255, 170, 40))
            d.polygon([(x - 3.5, y - 4), (x + 3.5, y - 4), (x + sway * 0.6, y - 4 - h * 0.6)], fill=(255, 245, 200))
        return im

    # 4. balloons and confetti on a soft sky
    bg4 = bg_gradient((255, 246, 250), (214, 232, 255))
    bal = [dict(x=W * (i + 0.5) / 9 + RNG.uniform(-30, 30), y=RNG.uniform(0, H + 200), s=RNG.uniform(34, 52), k=1,
                ph=RNG.uniform(0, TAU), c=[(244, 92, 120), (255, 196, 60), (90, 170, 245), (130, 210, 140), (180, 120, 230)][i % 5]) for i in range(9)]
    conf = [dict(x=RNG.uniform(0, W), y=RNG.uniform(0, H), k=int(RNG.integers(1, 3)), w=RNG.uniform(5, 9), ph=RNG.uniform(0, TAU),
                 c=[(244, 92, 120), (255, 196, 60), (90, 170, 245), (130, 210, 140), (180, 120, 230)][int(RNG.integers(0, 5))]) for _ in range(90)]

    def f_balloons(t):
        im = bg4.copy()
        d = ImageDraw.Draw(im)
        for c in conf:
            y = (c['y'] + t * c['k'] * (H + 20)) % (H + 20) - 10
            x = c['x'] + 12 * math.sin(TAU * 2 * t + c['ph'])
            w = c['w'] * abs(math.cos(TAU * 3 * t + c['ph'])) + 1
            d.rectangle([x - w / 2, y - 3, x + w / 2, y + 3], fill=c['c'])
        for b in bal:
            y = (b['y'] - t * (H + 260)) % (H + 260) - 110
            x = b['x'] + 14 * math.sin(TAU * t + b['ph'])
            s = b['s']
            pts = [(x + 14 * math.sin(TAU * t + b['ph'] + k * 0.25), y + s * 1.1 + k * 22) for k in range(6)]
            d.line(pts, fill=(150, 150, 160), width=2)
            d.ellipse([x - s * 0.8, y - s, x + s * 0.8, y + s * 1.05], fill=b['c'])
            d.polygon([(x - 6, y + s * 1.12), (x + 6, y + s * 1.12), (x, y + s * 1.0)], fill=b['c'])
            d.ellipse([x - s * 0.45, y - s * 0.7, x - s * 0.15, y - s * 0.25], fill=tuple(min(255, v + 70) for v in b['c']))
        return im

    # 5. navy and gold bokeh (elegant, corporate or any event)
    bg5 = bg_gradient((24, 40, 72), (6, 12, 28))
    bk = [dict(x=RNG.uniform(0, W), y=RNG.uniform(0, H), r=RNG.uniform(14, 46), ph=RNG.uniform(0, TAU),
               kx=int(RNG.choice([-1, 1])), c=[(214, 175, 90), (240, 210, 140), (120, 160, 220)][int(RNG.integers(0, 3))]) for _ in range(34)]

    def f_bokeh(t):
        def lights(d, s):
            for b in bk:
                x = (b['x'] + t * b['kx'] * (W + 120)) % (W + 120) - 60
                y = b['y'] + 18 * math.sin(TAU * t + b['ph'])
                a = 0.35 + 0.3 * (0.5 + 0.5 * math.sin(TAU * 2 * t + b['ph']))
                c = tuple(int(v * a) for v in b['c'])
                r = b['r'] * s
                d.ellipse([x * s - r, y * s - r, x * s + r, y * s + r], fill=c)
        return screen(bg5, glow_layer(lights, 5))

    print('Videos:')
    run('golden-sparkles', f_sparkles)
    run('marigold-petals', f_petals)
    run('diya-lights', f_diyas)
    run('balloons-confetti', f_balloons)
    run('navy-gold-bokeh', f_bokeh)


if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if what in ('all', 'music'):
        build_music()
    if what in ('all', 'video'):
        build_video()
