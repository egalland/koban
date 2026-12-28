"""Montage des prises originales, sans transposition ni changement de timbre."""

import io
import json
import re
import subprocess
from itertools import pairwise
from pathlib import Path

import lameenc
import numpy as np
import soundfile as sf
from scipy import signal

RATE = 32000
KBPS = 80
FPS = 30


def contour(x, width=0.02):
    n = round(width * RATE)
    y = signal.fftconvolve(np.abs(x), np.hanning(n) * (2 / n), mode="same")
    return y / max(0.0001, float(np.quantile(y, 0.994)))


def clean(row, raw, rate):
    """Conserver les consonnes faibles et deux marges de sécurité pour le montage."""
    if rate != RATE:
        raw = signal.resample_poly(raw, RATE, rate)
    if raw.ndim != 1 or not np.isfinite(raw).all() or np.max(np.abs(raw)) < 1e-5:
        raise ValueError(f"Prise absente ou invalide pour {row['text']}")
    env = contour(raw)
    active = np.where(env > 0.017)[0]
    a = max(0, active[0] - round(0.042 * RATE))
    b = min(len(raw), active[-1] + round(0.065 * RATE))
    y = raw[a:b].copy()
    clock = np.arange(a, b) / RATE
    # Shorten dead air inside a sentence without cutting a word or a breath.
    small = env[a:b] < 0.009
    edges = np.flatnonzero(np.diff(small.astype(np.int8)))
    for left, right in reversed(list(pairwise(edges))):
        if (
            not small[(left + right) // 2]
            or right - left < 0.43 * RATE
            or left < 250
            or right > len(y) - 250
        ):
            continue
        x1 = left + round(0.129 * RATE)
        x2 = right - round(0.122 * RATE)
        blend = np.linspace(0, 1, 290)
        y = np.r_[y[:x1], y[x1 : x1 + 290] * (1 - blend) + y[x2 : x2 + 290] * blend, y[x2 + 290 :]]
        clock = np.r_[clock[:x1], clock[x2:]]
    return y, clock


def balance(x, row):
    """Atténuer le bruit grave. Garder la dynamique du jeu de l'acteur."""
    x = signal.sosfilt(signal.butter(2, 58, fs=RATE, btype="high", output="sos"), x)
    env = signal.fftconvolve(x * x, np.ones(2480) / 2480, mode="same")
    active = max(0.0001, float(np.sqrt(env[env > np.max(env) * 0.012].mean())))
    target = 0.118
    if row["text"] in ("Ha ha ha !", "Hé hé…", "Ho ho…", "Petite toux", "Hum, hum…", "Yosh !"):
        target = 0.095
    if row["text"] in ("Enfin…", "La bonne réponse est…", "Mmh ?"):
        target = 0.096
    x = x * (target / active)
    x /= 0.839 + 0.161 * np.sqrt(np.maximum(0, env)) / active
    return 0.94 * np.tanh(1.11 * x)


def accelerate(y, clock, factor):
    if factor <= 1:
        return y, clock
    # Le filtre décale les syllabes sans accélérer la vibration des cordes vocales.
    run = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-loglevel",
            "error",
            "-f",
            "f32le",
            "-ac",
            "1",
            "-ar",
            str(RATE),
            "-i",
            "pipe:0",
            "-af",
            f"atempo={factor:.6f}",
            "-f",
            "f32le",
            "pipe:1",
        ],
        input=y.astype("<f4").tobytes(),
        capture_output=True,
        check=True,
    )
    out = np.frombuffer(run.stdout, dtype="<f4").copy()
    times = np.interp(np.linspace(0, len(clock) - 1, len(out)), np.arange(len(clock)), clock)
    return out, times


def phoneme(value):
    sym = re.sub(r"[ˈːˌʲʰˑ]", "", value)
    for chars, pose in (
        ("pbm", 1),
        ("aɑæɛɐʌ", 2),
        ("ɔɒo", 3),
        ("ijeɪ", 4),
        ("fv", 6),
        ("szʃʒtsθð", 7),
        ("ɥyuwʊøœ", 8),
    ):
        if sym and sym[0] in chars:
            return pose
    return 5


def envelope(decoded, count):
    size = int(np.ceil(len(decoded) / count))
    y = np.pad(decoded, (0, count * size - len(decoded))).reshape(count, size)
    rms = np.sqrt(np.mean(y * y, axis=1))
    top = max(0.002, float(np.percentile(rms, 90)))
    return np.clip((rms / top) ** 0.7, 0, 1)


def synchronise(decoded, clock, phones, delay):
    # Align to encoded audio time, including the actual codec delay. A lip
    # closure is prepared a little before the burst of a b, p or m sound.
    count = round(len(decoded) * FPS / RATE)
    levels = envelope(decoded, count)
    ts = np.interp((np.arange(count) + 0.5) * RATE / FPS - delay, np.arange(len(clock)), clock)
    if phones:
        points = np.array([a / 1000 for a, b in phones])
        left = np.searchsorted(points, ts + 0.048).clip(0, len(points) - 1)
        right = (left - 1).clip(0)
        indices = np.where(
            abs(ts + 0.048 - points[left]) < abs(ts + 0.048 - points[right]), left, right
        )
    poses = []
    for i, amplitude in enumerate(levels):
        if amplitude < 0.066:
            poses.append(0)
            continue
        code = 2 if amplitude > 0.62 else 5
        if phones:
            j = indices[i]
            if abs(ts[i] - points[j]) < 0.207:
                code = phoneme(phones[j][1])
            if code == 1 and ts[i] - points[j] > 0.012:
                code = 5
        if amplitude < 0.245 and code == 2:
            code = 7
        poses.append(code)
    return "".join(str(v) for v in poses), "".join(format(round(v * 15), "x") for v in levels)


def encode(y, clock, phones):
    y = y.copy()
    edge = min(len(y) // 4, 176)
    y[:edge] *= np.linspace(0, 1, edge)
    y[-edge:] *= np.linspace(1, 0, edge)
    enc = lameenc.Encoder()
    enc.set_bit_rate(KBPS)
    enc.set_in_sample_rate(RATE)
    enc.set_channels(1)
    enc.set_quality(2)
    raw = bytes(enc.encode((32767 * y).astype("<i2").tobytes()) + enc.flush())
    decoded, sr = sf.read(io.BytesIO(raw))
    assert sr == RATE
    lag = int(np.argmax(signal.correlate(decoded, y, mode="valid", method="fft")))
    poses, power = synchronise(decoded, clock, phones, lag)
    return raw, poses, power


def master(row, directory, factor=1):
    """Un WAV mono. À côté, la liste JSON facultative des sons [temps en ms, API]."""
    name = Path(directory) / row["key"]
    y, rate = sf.read(name.with_suffix(".wav"))
    times = name.with_suffix(".phones")
    phones = json.loads(times.read_text(encoding="utf-8-sig")) if times.is_file() else []
    y, clock = clean(row, y, rate)
    y, clock = accelerate(y, clock, factor)
    return encode(balance(y, row), clock, phones)
