# Kedi seslerini sentezler: python3 studio/sounds.py → sounds/*.wav (22 kHz, 16 bit, tek kanal)
# Miyav: ses telleri (harmonik dizisi) + ağız boşluğunun formantları. Ağız "m" ile kapalı başlar, "a" ile açılır,
# "u" ile yuvarlanarak kapanır; perde önce yükselir sonra düşer. Yavruda perde ve formantlar yüksek, ses kısa ve ince.
# Mırlama: gırtlaktan saniyede ~25 kez gelen kısa, boğuk vuruşlar; nefes verirken güçlü, alırken zayıf ve biraz hızlı.
import numpy as np, wave, os

SR = 22050
rng = np.random.default_rng(7)
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, '..', 'sounds')

def env(n, a, r):                      # yumuşak giriş ve çıkış (örnek sayısı)
    e = np.ones(n)
    a, r = max(1, a), max(1, r)
    e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    e[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return e

def curve(t, pts):                     # (zaman oranı, değer) noktalarından düzgün eğri
    xs, ys = zip(*pts)
    return np.interp(t, xs, ys)

def formant_gain(f, F, B):             # tek rezonatörün f'deki kazancı
    return 1 / np.sqrt((1 - (f / F) ** 2) ** 2 + (f * B / F ** 2) ** 2)

def voice(dur, f0pts, F1, F2, F3, amp, breath=.015, vib=0.0, jitter=.004):
    n = int(dur * SR); t = np.linspace(0, 1, n)
    f0 = curve(t, f0pts) * (1 + vib * np.sin(2 * np.pi * 6 * t * dur)) * (1 + jitter * np.cumsum(rng.standard_normal(n)) / np.sqrt(n))
    ph = 2 * np.pi * np.cumsum(f0) / SR
    f1, f2, f3 = curve(t, F1), curve(t, F2), curve(t, F3)
    y = np.zeros(n)
    for k in range(1, 40):
        fk = k * f0
        g = (k ** -1.1) * (formant_gain(fk, f1, 160) + .8 * formant_gain(fk, f2, 220) + .5 * formant_gain(fk, f3, 320))
        g = np.where(fk < SR / 2 - 500, g, 0)
        y += g * np.sin(k * ph + rng.uniform(0, 6.28))
    noise = rng.standard_normal(n)
    noise = np.convolve(noise, np.ones(6) / 6, 'same')     # nefes: yumuşatılmış gürültü
    y = y / np.max(np.abs(y)) + breath * noise
    return y * curve(t, amp)

def lowpass(x, cut):
    a = np.exp(-2 * np.pi * cut / SR); y = np.zeros_like(x); s = 0.0
    for i, v in enumerate(x): s = (1 - a) * v + a * s; y[i] = s
    return y

def highpass(x, cut): return x - lowpass(x, cut)

def save(name, y, peak=.8, pad=.02):
    y = np.concatenate([y, np.zeros(int(pad * SR))])
    y = y / max(1e-9, np.max(np.abs(y))) * peak
    with wave.open(os.path.join(out, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((y * 32767).astype('<i2').tobytes())

def meow(dur, base, fs, shape):
    f0 = [(0, base * .78), (.18, base * 1.1), (.45, base * 1.2), (.8, base * .95), (1, base * .8)]
    F1 = [(0, 380 * fs), (.12, 450 * fs), (.35, 1050 * fs), (.65, 950 * fs), (.88, 620 * fs), (1, 480 * fs)]
    F2 = [(0, 1500 * fs), (.3, 1900 * fs), (.6, 1700 * fs), (.9, 1050 * fs), (1, 900 * fs)]
    F3 = [(0, 2900 * fs), (.5, 3300 * fs), (1, 2800 * fs)]
    amp = [(0, 0), (.06, .35), (.25, .95), (.6, 1), (.85, .55), (1, 0)] if shape == 0 else [(0, 0), (.05, .5), (.3, 1), (.7, .8), (1, 0)]
    return voice(dur, f0, F1, F2, F3, amp, vib=.012)

os.makedirs(out, exist_ok=True)
save('meow', meow(.72, 560, 1.0, 0))
save('meow2', meow(.5, 640, 1.06, 1))
save('kitten-meow', meow(.42, 1050, 1.3, 1), .7)
save('kitten-meow2', meow(.34, 1200, 1.38, 0), .7)

# cıvıltı ("mrrrp"): kapalı ağızla yükselen kısa ses, dil titreşimi gibi ~28 Hz genlik dalgası
n = int(.38 * SR); t = np.linspace(0, 1, n)
c = voice(.38, [(0, 420), (.6, 640), (1, 760)], [(0, 380), (.7, 520), (1, 800)], [(0, 1400), (1, 1800)], [(0, 2800), (1, 3100)], [(0, 0), (.1, .8), (.7, 1), (1, 0)], breath=.02)
c *= .55 + .45 * np.sin(2 * np.pi * 28 * t * .38) ** 2
save('chirp', c, .65)

# mırlama: 2 nefes döngüsü (verirken 24 Hz, alırken 27 Hz); vuruşlar boğuk gürültü + 1. harmonik
dur = 2.6; n = int(dur * SR); y = np.zeros(n); tt = 0.0
cycle = dur / 2
while tt < dur - .03:
    ph = (tt % cycle) / cycle; exhale = ph < .58
    rate = 24 if exhale else 27.5
    strength = (np.sin(np.pi * ph / .58) if exhale else .55 * np.sin(np.pi * (ph - .58) / .42)) * .9 + .1
    i = int(tt * SR); m = int(.03 * SR)
    burst = rng.standard_normal(m) * np.exp(-np.linspace(0, 6, m)) + 2.5 * np.sin(2 * np.pi * 95 * np.arange(m) / SR) * np.exp(-np.linspace(0, 4, m))
    y[i:i + m] += strength * burst[:max(0, min(m, n - i))]
    tt += 1 / rate
y = lowpass(lowpass(y, 700), 900)
save('purr', y * env(n, int(.12 * SR), int(.25 * SR)), .75)

# ekrana çizik: üç pençe camda sürtünür; takılıp kayan (stick-slip) cızırtı, perdesi düşer
dur = .34; n = int(dur * SR); t = np.linspace(0, 1, n)
z = rng.standard_normal(n)
squeal = np.sin(2 * np.pi * np.cumsum(curve(t, [(0, 3400), (1, 2100)])) / SR)
grain = (rng.random(n) < .035).astype(float)
grain = np.convolve(grain, np.exp(-np.linspace(0, 5, 40)), 'same')
s = highpass(z, 1800) * .5 + squeal * .35 * (.5 + .5 * np.sin(2 * np.pi * 37 * t * dur)) + grain * .6
s *= curve(t, [(0, 0), (.05, 1), (.6, .8), (1, 0)])
save('scratch', s, .55)

# cama pati: yumuşak, boğuk iki tık
m = int(.09 * SR); k = np.linspace(0, 1, m)
tap = (np.sin(2 * np.pi * 180 * k * .09) * np.exp(-k * 9) + .3 * lowpass(rng.standard_normal(m), 1200) * np.exp(-k * 14))
save('tap', np.concatenate([tap, np.zeros(int(.07 * SR)), tap * .7]), .5)
print('sounds/*.wav yazıldı')
