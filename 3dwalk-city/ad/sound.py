# 広告の音：街の自作BGMとざわめきに、札をめくる音を足す。python sound.py bgm.f32 amb.f32 出力.wav
import sys, wave, numpy as np
R = 48000; N = R * 20; b, a = (np.fromfile(p, np.float32).reshape(-1, 2)[:N] for p in sys.argv[1:3]); t = np.arange(N) / R
rms = lambda x: np.sqrt((x ** 2).mean()) + 1e-9
def low(x, f):  # やわらかい低音だけにする
    X = np.fft.rfft(x, axis=0); q = np.fft.rfftfreq(len(x), 1 / R); return np.fft.irfft(X / (1 + (q / f) ** 4)[:, None], len(x), axis=0)
b = b / rms(b) * .1; a = a / rms(a) * .028; k = np.clip((t - 3.25) / .5, 0, 1)[:, None]; k = k * k * (3 - 2 * k)
m = (low(b, 320) * .75 * (1 - k) + b * k) + a * (.4 + .6 * k); rng = np.random.default_rng(4)
def swish(at, d, g, pan):
    n = int(R * d); w = rng.standard_normal(n); X = np.fft.rfft(w); q = np.fft.rfftfreq(n, 1 / R); w = np.fft.irfft(X * np.exp(-((np.log(q + 1) - np.log(2600)) / .75) ** 2), n); w = w / np.abs(w).max(); u = np.arange(n) / n; w *= np.sin(np.pi * u ** .6) ** 2 * g; i = int(at * R); m[i:i + n, 0] += w * (1 - pan); m[i:i + n, 1] += w * pan
for at in (1.15, 1.75, 2.3): swish(at, .28, .16, .3)
swish(2.95, .6, .2, .72)
def bell(at, f, g):
    n = int(R * 2.2); u = np.arange(n) / R; w = (np.sin(2 * np.pi * f * u) + .35 * np.sin(2 * np.pi * f * 2.76 * u) * np.exp(-u * 5)) * np.exp(-u * 2.4) * np.minimum(1, u / .004) * g; i = int(at * R); e = min(N, i + n); m[i:e] += w[:e - i, None]
bell(8.6, 783.99, .05); bell(15.4, 523.25, .06); bell(15.52, 783.99, .045)  # 手を振る所と、募集の文字
m *= np.minimum(1, t / .08)[:, None] * np.clip((20 - t) / 1.1, 0, 1)[:, None]; m = np.tanh(m * 1.5) / 1.5; m *= .84 / np.abs(m).max()
with wave.open(sys.argv[3], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((m * 32767).astype('<i2').tobytes())
