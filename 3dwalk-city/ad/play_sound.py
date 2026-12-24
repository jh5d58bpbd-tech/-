# 紹介動画の音：街の自作BGMとざわめきに、押す音・スタンプ・提灯の音を足す。python play_sound.py bgm.f32 amb.f32 出力.wav
import sys, wave, numpy as np
R = 48000; N = R * 20; b, a = (np.fromfile(p, np.float32).reshape(-1, 2)[:N] for p in sys.argv[1:3]); t = np.arange(N) / R
rms = lambda x: np.sqrt((x ** 2).mean()) + 1e-9
m = b / rms(b) * .1 * np.clip((t - .9) / 1.4, .25, 1)[:, None] + a / rms(a) * .03; rng = np.random.default_rng(4)
def add(at, w, pan=.5): i = int(at * R); e = min(N, i + len(w)); m[i:e, 0] += w[:e - i] * (1 - pan) * 2; m[i:e, 1] += w[:e - i] * pan * 2
def tap(at): u = np.arange(int(R * .09)) / R; add(at, np.sin(2 * np.pi * (520 - 1400 * u) * u) * np.exp(-u * 60) * .16)
def stamp(at): u = np.arange(int(R * .25)) / R; add(at, np.sin(2 * np.pi * (150 - 160 * u) * u) * np.exp(-u * 22) * .42 + rng.standard_normal(len(u)) * np.exp(-u * 90) * .07)
def bell(at, f, g, pan): u = np.arange(int(R * 2.2)) / R; add(at, (np.sin(2 * np.pi * f * u) + .35 * np.sin(2 * np.pi * f * 2.76 * u) * np.exp(-u * 5)) * np.exp(-u * 2.4) * np.minimum(1, u / .004) * g, pan)
tap(1.33); tap(6.4); stamp(7.65)
for i, (at, f) in enumerate([(12.3, 523.25), (13.1, 622.25), (13.9, 783.99), (14.7, 1046.5)]): bell(at, f, .045, (.35, .65, .42, .58)[i])
bell(16.45, 523.25, .05, .5); bell(16.55, 783.99, .035, .5)
m *= np.minimum(1, t / .08)[:, None] * np.clip((20 - t) / 1.1, 0, 1)[:, None]; m = np.tanh(m * 1.5) / 1.5; m *= .84 / np.abs(m).max()
with wave.open(sys.argv[3], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((m * 32767).astype('<i2').tobytes())
