# Makes the hall around freely licensed adult voices and turns every stretch into a voice print.
# python embed.py <tune|unseen> <data folder> <model.onnx> <out.npy>
# Real voices: LibriSpeech dev-clean (tune), test-clean (unseen), CC BY 4.0. Computer voices: voices.py.
# Rooms and noises: openslr.org/28, Apache-2.0. No room, noise or speaker of "tune" is used in "unseen".
import glob, os, subprocess, sys, tempfile
from multiprocessing import Pool
import numpy as np, sherpa_onnx, soundfile as sf
from scipy.signal import fftconvolve

RATE = 16000
split, data, model, out = sys.argv[1:5]
half = 0 if split == 'tune' else 1
LENGTHS = {'3 to 5 s': (3.0, 5.0), '5 to 10 s': (5.0, 10.0), 'over 10 s': (10.0, 16.0)}
SCENES = {'near, quiet': (False, (18, 28)), 'near, loud': (False, (4, 12)), 'far, quiet': (True, (12, 20)), 'far, loud': (True, (0, 8))}

def files(p): return sorted(glob.glob(p, recursive=True))
def read(f): x = sf.read(f, dtype='float32')[0]; return x if x.ndim == 1 else x[:, 0]
rirs = [f for i, f in enumerate(files(f'{data}/rirs/*/simulated_rirs/mediumroom/*/*.wav') + files(f'{data}/rirs/*/simulated_rirs/largeroom/*/*.wav')) if int(os.path.basename(os.path.dirname(f))[-3:]) % 2 == half]
noises = [f for i, f in enumerate(files(f'{data}/rirs/*/pointsource_noises/*.wav')) if i % 2 == half]
libri = f"{data}/libri/LibriSpeech/{'dev-clean' if split == 'tune' else 'test-clean'}"
sexes = {l.split('|')[0].strip(): l.split('|')[1].strip() for l in open(f'{data}/libri/LibriSpeech/SPEAKERS.TXT') if not l.startswith(';')}
# Kokoro's own list: the second letter of a voice's name.
KOKORO = 'F' * 11 + 'M' * 9 + 'F' * 4 + 'M' * 4 + 'FMMFFFMMFMFFFFMFMMFFFFMMMM'
speakers = [os.path.basename(p) for p in files(f'{libri}/*')]

def room(x, r, scene):
    far, (lo, hi) = SCENES[scene]; n = len(x)
    if far:
        h = read(rirs[r.integers(len(rirs))]); x = fftconvolve(x, h)[np.argmax(np.abs(h)):][:n]
    noise = np.zeros(n, 'float32')
    for _ in range(2):
        z = read(noises[r.integers(len(noises))]); z = np.tile(z, n // len(z) + 1)[:n]; noise += z / (np.sqrt(np.mean(z ** 2)) + 1e-6)
    if 'loud' in scene:                                          # four other people talking at once
        for _ in range(4):
            z = read(r.choice(files(f'{libri}/{speakers[r.integers(len(speakers))]}/*/*.flac'))); z = np.tile(z, n // len(z) + 1)[:n]; noise += z / (np.sqrt(np.mean(z ** 2)) + 1e-6)
    snr = r.uniform(lo, hi); y = x + noise * np.sqrt(np.mean(x ** 2)) / (np.sqrt(np.mean(noise ** 2)) + 1e-9) / 10 ** (snr / 20)
    return (y / (np.max(np.abs(y)) + 1e-9) * r.uniform(0.1, 0.7)).astype('float32')

def aac(parts):                                                  # as the recorder keeps it: AAC, 32 kbps
    with tempfile.TemporaryDirectory() as d:
        sf.write(f'{d}/a.wav', np.concatenate(parts), RATE); run = lambda *a: subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
        run('-i', f'{d}/a.wav', '-c:a', 'aac', '-b:a', '32k', f'{d}/a.aac'); run('-i', f'{d}/a.aac', '-ar', str(RATE), '-ac', '1', f'{d}/b.wav'); y = read(f'{d}/b.wav')
    at = np.cumsum([0] + [len(p) for p in parts]); return [y[a:b] for a, b in zip(at, at[1:])]

def one(job):
    kind, who = job; r = np.random.default_rng([half, kind == 'real', int(who)])
    if kind == 'real':
        fs = files(f'{libri}/{who}/*/*.flac'); long = {f: sf.info(f).duration for f in fs}
        first = os.path.dirname(fs[0]); sample = [f for f in fs if os.path.dirname(f) == first and 3.5 <= long[f] <= 7][:3]
        if len(sample) < 3: sample = [f for f in fs if 3 <= long[f] <= 9][:3]
        rest = [f for f in fs if os.path.dirname(f) != first] or [f for f in fs if f not in sample]
        sex, near = sexes[who], [read(f) for f in sample]
        def cut(lo, hi):
            f = r.choice([f for f in rest if long[f] >= lo] or [f for f in fs if f not in sample and long[f] >= lo]); x = read(f); n = min(len(x), int(r.uniform(lo, hi) * RATE)); s = r.integers(len(x) - n + 1); return x[s:s + n]
        clips = [(l, 'en', cut(*b)) for l, b in LENGTHS.items() for _ in range(2)]
    else:
        base = f'{data}/kokv/{split}-{int(who):02d}-'; sex = KOKORO[int(who)]; near = [read(f'{base}sample{i}.wav') for i in range(3)]; clips = []
        for lang in ('en', 'hi'):
            for i in range(3):
                x = read(f'{base}{lang}{i}.wav'); s = len(x) / RATE; l = next((k for k, (lo, hi) in LENGTHS.items() if lo <= s < max(hi, 99 if lo == 10 else hi)), None)
                if l: clips.append((l, lang, x))
    todo = [room(x, r, 'near, quiet') for x in near] + [room(x, r, sc) for _, _, x in clips for sc in SCENES]
    ex = sherpa_onnx.SpeakerEmbeddingExtractor(sherpa_onnx.SpeakerEmbeddingExtractorConfig(model=model, num_threads=1)); prints = []
    for y in aac(todo):
        st = ex.create_stream(); st.accept_waveform(RATE, y); st.input_finished(); e = np.array(ex.compute(st)); prints.append(e / np.linalg.norm(e))
    return dict(kind=kind, who=who, sex=sex, sample=np.array(prints[:3]), prints=np.array(prints[3:]), what=[(l, g, sc) for l, g, _ in clips for sc in SCENES])

if __name__ == '__main__':
    jobs = [('real', s) for s in speakers] + [('computer', str(v)) for v in range(54) if (v % 2 == 1) == (split == 'tune')]
    with Pool(4) as p: rows = p.map(one, jobs, chunksize=1)
    np.save(out, np.array(rows, dtype=object), allow_pickle=True); print(len(rows), 'voices,', sum(len(x['what']) for x in rows), 'stretches')
