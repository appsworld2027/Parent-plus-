"""Reads notes.json aloud with free computer voices (Piper) into voices/, which never goes into Git. Nobody real is recorded.
   python3 -m venv v && v/bin/pip install piper-tts numpy
   v/bin/python testing/v6/ai-measure/voices.py <folder with the .onnx voices and their .json, from huggingface.co/rhasspy/piper-voices>
Rooms: "quiet" as spoken; "noisy" with a made-up gym behind it, 10 dB below the voice: hum, thuds of balls, whistles, and other voices speaking backwards.
A note with an empty text is ten seconds of that room. The same note always gives the same noise."""
import json, sys, wave, zlib
from pathlib import Path
import numpy as np
from piper_tts import PiperVoice

HERE, MODELS, RATE = Path(__file__).parent, Path(sys.argv[1]), 22050
USE = {'en': ['en_GB-alan-medium', 'en_GB-aru-medium'], 'hi': ['hi_IN-pratham-medium', 'hi_IN-priyamvada-medium'], 'mixed': ['hi_IN-pratham-medium', 'hi_IN-priyamvada-medium'], 'gu': ['gu_IN-google-medium']}
loaded = {}

def speak(name, text):
    if name not in loaded: loaded[name] = PiperVoice.load(str(MODELS / f'{name}.onnx'))
    sound = np.concatenate([np.concatenate([c.audio_int16_array, np.zeros(int(c.sample_rate * .35), np.int16)]) for c in loaded[name].synthesize(text)]).astype(np.float64) / 32768
    rate = loaded[name].config.sample_rate
    return sound if rate == RATE else np.interp(np.arange(int(len(sound) * RATE / rate)) * rate / RATE, np.arange(len(sound)), sound)

def gym(n, rng, others):
    t = np.arange(n) / RATE; out = .15 * np.cumsum(rng.normal(0, 1, n)) / 200; out -= np.convolve(out, np.ones(2000) / 2000, 'same'); out += .02 * rng.normal(0, 1, n)
    for at in rng.uniform(0, n / RATE, max(3, n // RATE)): out += np.where(t >= at, np.exp(-np.maximum(t - at, 0) * 18) * np.sin(2 * np.pi * 85 * (t - at)), 0) * .5
    for at in rng.uniform(0, n / RATE, 1 + n // RATE // 8): out += np.where((t >= at) & (t < at + .35), np.sin(2 * np.pi * 2300 * t), 0) * .12
    for o in others: out += .5 * np.resize(o[::-1], n)
    return out

notes = [n for f in ('notes.json', 'notes-path.json') for n in json.loads((HERE / f).read_text('utf8'))['notes']]; (HERE / 'voices').mkdir(exist_ok=True)
crowd = [speak('en_GB-aru-medium', 'Come on, over here, pass it, my turn, wait for me, look at this one, again, again.'), speak('hi_IN-pratham-medium', 'इधर आओ, जल्दी करो, मेरी बारी है, देखो देखो, चलो फिर से।')]
for i, note in enumerate(notes):
    rng = np.random.default_rng(zlib.crc32(note['id'].encode())); voices = USE.get(note['language'], [None]); voice = voices[i % len(voices)]
    sound = speak(voice, note['text']) if note['text'] else np.zeros(RATE * 10); sound = np.concatenate([np.zeros(RATE // 2), sound, np.zeros(RATE // 2)])
    if note['room'] == 'noisy':
        noise = gym(len(sound), rng, crowd); level = np.sqrt(np.mean(sound[np.abs(sound) > .01] ** 2)) if note['text'] else .12; sound = sound + noise * level / np.sqrt(np.mean(noise ** 2)) * 10 ** (-10 / 20)
    sound = sound / max(1, np.abs(sound).max() / .95)
    with wave.open(str(HERE / 'voices' / f"{note['id']}_{voice or 'nobody'}.wav"), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes((sound * 32767).astype(np.int16).tobytes())
print(len(notes), 'recordings')
