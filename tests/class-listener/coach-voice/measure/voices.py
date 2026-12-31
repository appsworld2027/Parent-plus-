# Computer voices (Kokoro 82M, Apache-2.0) that read invented coaching sentences in Hindi and English.
# python voices.py <kokoro folder> <out folder> <part> <parts>      One WAV (16 kHz) per voice and sentence.
import os, sys
import numpy as np, sherpa_onnx, soundfile as sf
from scipy.signal import resample_poly

SAMPLE = ['Good evening everyone, please make a line and listen to me.', 'आज हम फॉरवर्ड रोल करेंगे, ध्यान से देखो और फिर ट्राई करो।', 'Slowly bend your knees, keep your back straight and look ahead.']
# Short, middle and long; other sentences for the voices the thresholds are set on than for the unseen ones.
TEXT = {'tune': {'en': ['Now turn around slowly and walk back to the blue mat, please.', 'Hold the bar with both hands, lift your chin a little, and wait there until I count to three, then come down softly.',
  'First we warm up with two easy rounds of the hall, after that we stretch our arms and legs together, and then every group goes to its own station and begins with the exercise from last week.'],
 'hi': ['सब लोग धीरे धीरे पीछे आओ और अपनी जगह पर खड़े हो जाओ।', 'दोनों हाथ ज़मीन पर रखो, कमर को सीधा रखो, और जब मैं बोलूँ तब धीरे से पैर ऊपर उठाओ, जल्दी मत करो।',
  'पहले हम थोड़ा वार्म अप करेंगे, उसके बाद दो दो की जोड़ी बनाकर बैलेंस की प्रैक्टिस करेंगे, और आखिर में सब मिलकर वही खेल खेलेंगे जो हमने पिछले हफ्ते सीखा था, ठीक है।']},
 'unseen': {'en': ['Put your feet together and jump over the rope one more time.', 'Keep your eyes on the wall in front of you, stretch your arms to the side, and take five small steps along the beam.',
  'Before we finish today I want to see the cartwheel once again from each side of the room, so please put the mats next to each other, leave some space between you, and start when I clap my hands.'],
 'hi': ['अपने जूते बाहर रखो और जल्दी से गोल घेरा बनाओ सब लोग।', 'घुटने थोड़े मोड़ो, हाथ आगे की तरफ फैलाओ, अब सामने देखते हुए आराम से नीचे बैठो और फिर वापस खड़े हो जाओ।',
  'आज बहुत मेहनत की है सबने, अब पानी पी लो और दो मिनट आराम करो, फिर हम रस्सी वाला अभ्यास शुरू करेंगे, जिसमें हर टीम को एक एक करके दूसरी तरफ जाना है और वापस आना है।']}}

if __name__ == '__main__':
    kok, out, part, parts = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); os.makedirs(out, exist_ok=True)
    def tts(lang):
        k = sherpa_onnx.OfflineTtsKokoroModelConfig(model=f'{kok}/model.onnx', voices=f'{kok}/voices.bin', tokens=f'{kok}/tokens.txt', data_dir=f'{kok}/espeak-ng-data', lang=lang)
        return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=k, num_threads=1), max_num_sentences=1))
    en, hi = tts('en-us'), tts('hi')
    for v in range(part, en.num_speakers, parts):
        split = 'tune' if v % 2 else 'unseen'
        jobs = [(f'sample{i}', hi if i == 1 else en, s) for i, s in enumerate(SAMPLE)] + [(f'{l}{i}', hi if l == 'hi' else en, s) for l in ('en', 'hi') for i, s in enumerate(TEXT[split][l])]
        for name, t, s in jobs:
            f = f'{out}/{split}-{v:02d}-{name}.wav'
            if os.path.exists(f): continue
            a = t.generate(s, sid=v, speed=1.0); sf.write(f, resample_poly(np.array(a.samples), 2, 3), 16000)
