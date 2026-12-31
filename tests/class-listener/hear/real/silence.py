"""100 clips of 10 s in which nobody speaks, for the count of invented words. Put behind the sounds of sounds.mts, in the same folder. Same input, same output.
   python silence.py <folder of sounds.mts>      needs numpy and testing/v6/ai-measure/voices (voices.py)
25 almost silent (a faint hiss), 25 a loud hiss like a fan, 50 a made-up gym: hum, thuds of balls, whistles and far voices played backwards."""
import json, sys, wave
from pathlib import Path
import numpy as np
out, RATE, N = Path(sys.argv[1]), 16000, 160000
def read(f):
    with wave.open(str(f)) as w: x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; r = w.getframerate()
    return np.interp(np.arange(int(len(x) * RATE / r)) * r / RATE, np.arange(len(x)), x)
far = [read(f) for f in sorted(Path('testing/v6/ai-measure/voices').glob('*.wav')) if not f.name.endswith('_nobody.wav')][:20]
t = np.arange(N) / RATE; rows = [r for r in json.loads((out / 'list.json').read_text()) if not r['id'].startswith('nobody-')]
for i in range(100):
    g = np.random.default_rng(i); kind = 'still' if i < 25 else 'fan' if i < 50 else 'gym'
    if kind != 'gym': x = g.normal(0, 10 ** ((-65 + i % 25 * .4 if kind == 'still' else -45 + i % 25 * .8) / 20), N)
    else:
        x = np.cumsum(g.normal(0, 1, N)) / 1300; x -= np.convolve(x, np.ones(1500) / 1500, 'same'); x += .02 * g.normal(0, 1, N)
        for at in g.uniform(0, 10, 10): x += np.where(t >= at, np.exp(-np.maximum(t - at, 0) * 18) * np.sin(2 * np.pi * 85 * (t - at)), 0) * .5
        for at in g.uniform(0, 10, 2): x += np.where((t >= at) & (t < at + .35), np.sin(2 * np.pi * 2300 * t), 0) * .12
        for k in g.integers(0, len(far), 2): x += .5 * np.resize(far[k][::-1], N)
        x *= .08 / np.sqrt(np.mean(x ** 2))
    id = f'nobody-{kind}-{i:02}'; (np.clip(x, -1, 1) * 32767).astype('<i2').tofile(out / f'{id}.pcm')
    rows.append({'id': id, 'kind': 'note', 'language': 'none', 'room': kind, 'told': 'mixed', 'seconds': 10, 'notes': []})
(out / 'list.json').write_text(json.dumps(rows)); print(len(rows), 'sounds')
