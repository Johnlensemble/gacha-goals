#!/usr/bin/env python3
"""Synthesizes the app's three sounds into assets/sounds/*.wav (22.05 kHz, mono, 16-bit).

These are stand-ins made from damped resonances (small plastic shells knocking together).
Replace the files with real recordings any time; names and formats are all the app depends on.
"""
import wave
import numpy as np

SR = 22050
rng = np.random.default_rng(42)


def lowpass(x, cutoff):
    # simple one-pole low-pass, run forwards then backwards (zero phase)
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    acc = 0.0
    for i in range(len(x) - 1, -1, -1):
        acc = (1 - a) * y[i] + a * acc
        y[i] = acc
    return y


def knock(freq, decay_ms, amp, noise=0.35):
    """One short plastic 'tock': a damped ring plus a touch of noise, with a soft 1 ms attack."""
    n = int(SR * decay_ms * 6 / 1000)
    t = np.arange(n) / SR
    env = np.exp(-t / (decay_ms / 1000))
    env[: int(SR * 0.001)] *= np.linspace(0, 1, int(SR * 0.001))
    ring = np.sin(2 * np.pi * freq * t) + 0.5 * np.sin(2 * np.pi * freq * 2.3 * t)
    return amp * env * (ring + noise * rng.standard_normal(n))


def add_circular(buf, sig, pos):
    idx = (pos + np.arange(len(sig))) % len(buf)
    np.add.at(buf, idx, sig)


def write(name, x, peak):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    pcm = (x * 32767).astype("<i2")
    with wave.open(f"assets/sounds/{name}.wav", "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"{name}.wav  {len(x) / SR:.2f}s  {pcm.nbytes / 1024:.0f} KB")


# --- rattle: 2.4 s seamless loop of many small knocks -------------------------------------
dur = 2.4
rattle = np.zeros(int(SR * dur))
knocks = int(dur * 38)
for _ in range(knocks):
    pos = int(rng.integers(0, len(rattle)))
    freq = rng.uniform(700, 2600)
    decay = rng.uniform(5, 16)
    amp = rng.uniform(0.15, 1.0) ** 1.6
    add_circular(rattle, knock(freq, decay, amp), pos)
rattle = lowpass(rattle, 4800)  # keep it cozy, not harsh or metallic
write("rattle", rattle, 0.55)

# --- click: short mechanical handle click (two quick ticks) ---------------------------------
click = np.zeros(int(SR * 0.16))
add_circular(click, knock(420, 14, 1.0, noise=0.6), 0)
add_circular(click, knock(1100, 6, 0.6, noise=0.8), int(SR * 0.045))
click = lowpass(click, 3800)
write("click", click, 0.6)

# --- landing: soft thump then two small settling knocks -------------------------------------
landing = np.zeros(int(SR * 0.4))
add_circular(landing, knock(260, 40, 1.0, noise=0.15), 0)
add_circular(landing, knock(900, 10, 0.5), int(SR * 0.09))
add_circular(landing, knock(1300, 8, 0.3), int(SR * 0.15))
landing = lowpass(landing, 3000)
write("landing", landing, 0.5)
