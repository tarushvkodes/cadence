"""Pins each caption word to the audio by forced alignment (wav2vec2 CTC), so cues, captions and pause
cuts land on the frame a word is spoken. Whisper's own word times drift by up to a second.

Reads the corrected words in src/pres/data/words.json, aligns their text against each presenter's
cleaned clip (public/pres/<id>.mp4), and writes the times back with a confidence `c` per word.

    ~/vidwork/tools/align/bin/python pres/align.py [speaker ...]
"""
import json, re, subprocess, sys
from pathlib import Path

import numpy as np
import torch, torchaudio

ROOT = Path(__file__).resolve().parent.parent
WORDS = ROOT / 'src/pres/data/words.json'

# How a written word is said, for the aligner's letters-only vocabulary.
SPOKEN = {
    'Tarushv': 'TARUSH', 'Zykira': 'ZAKIRA', 'Paetyn': 'PAYTON', 'Kosgi': 'KOSKI', 'Friscia': 'FRISHA',
    'Claude': 'CLAWD', 'HIIT': 'HIT', 'SDK': 'ESS DEE KAY', 'PCOS': 'PEE SEE OH ESS', 'FTC': 'EFF TEE SEE',
    'LLMs': 'ELL ELL EMS', 'AI': 'AY EYE', 'ChatGPT': 'CHAT GEE PEE TEE', 'Vite': 'VEET', 'Flo': 'FLOW',
    '102': 'ONE HUNDRED TWO', '75%': 'SEVENTY FIVE PERCENT', '13%': 'THIRTEEN PERCENT', '21%': 'TWENTY ONE PERCENT',
    '8': 'EIGHT', '6': 'SIX', '10': 'TEN', '17': 'SEVENTEEN', '18': 'EIGHTEEN', '19': 'NINETEEN', '25': 'TWENTY FIVE', '27': 'TWENTY SEVEN',
    '28': 'TWENTY EIGHT', '2021': 'TWENTY TWENTY ONE', '988': 'NINE EIGHT EIGHT', '5.5': 'FIVE POINT FIVE',
}

# Words the aligner places with no evidence, set by hand from a letter-by-letter decode of the audio
# (wav2vec2 large). Keyed by speaker, word and whisper's start rounded to the second.
PINS = {
    ('vincent', 'it.', 120): (120.01, 120.25),
}

bundle = torchaudio.pipelines.WAV2VEC2_ASR_BASE_960H
model = bundle.get_model().eval()
labels = bundle.get_labels()
idx = {c: i for i, c in enumerate(labels)}


def spoken(word):
    core = re.sub(r'^[^\w%.]+|[^\w%]+$', '', word)
    s = SPOKEN.get(core)
    if s is None:
        s = re.sub(r'[^A-Za-z\'-]', '', core).replace('-', ' ').upper()
    if not s:
        raise SystemExit(f'no spoken form for "{word}"; add it to SPOKEN')
    return s.replace(' ', '|')


def audio(speaker):
    pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(ROOT / f'public/pres/{speaker}.mp4'), '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(pcm, dtype=np.float32).copy()


def align(speaker, words):
    x = audio(speaker)
    with torch.inference_mode():
        # 20 s windows: attention over a whole 3-minute clip would need gigabytes.
        step = 16000 * 20
        chunks = [model(torch.from_numpy(x[i:i + step])[None])[0][0] for i in range(0, len(x), step) if len(x[i:i + step]) > 800]
        em = torch.log_softmax(torch.cat(chunks)[None], -1)
    tokens, owner = [], []
    for wi, w in enumerate(words):
        for ch in spoken(w['w']):
            tokens.append(idx['|'] if ch == '|' else idx[ch])
            owner.append(-1 if ch == '|' else wi)
        tokens.append(idx['|'])
        owner.append(-1)
    tokens, owner = tokens[:-1], owner[:-1]
    ali, scores = torchaudio.functional.forced_align(em, torch.tensor([tokens]), blank=0)
    spans = torchaudio.functional.merge_tokens(ali[0], scores[0].exp())
    assert len(spans) == len(tokens), (speaker, len(spans), len(tokens))
    ratio = len(x) / em.shape[1] / 16000
    got = {}
    for sp, o in zip(spans, owner):
        if o < 0:
            continue
        g = got.setdefault(o, {'s': sp.start * ratio, 'e': sp.end * ratio, 'c': []})
        g['s'] = min(g['s'], sp.start * ratio)
        g['e'] = max(g['e'], sp.end * ratio)
        g['c'].append(sp.score)
    out = []
    for i, w in enumerate(words):
        g = got[i]
        c = float(np.mean(g['c']))
        s, e = g['s'], g['e']
        pin = PINS.get((speaker, w['w'], round(w['s'])))
        if pin:
            s, e = pin
        out.append({'w': w['w'], 's': round(s, 3), 'e': round(e, 3), 'c': round(c, 2)})
    return out


data = json.loads(WORDS.read_text())
for speaker in sys.argv[1:] or list(data):
    before = data[speaker]
    data[speaker] = align(speaker, before)
    drift = np.median([abs(a['s'] - b['s']) for a, b in zip(data[speaker], before)])
    low = [f"{w['w']}@{w['s']:.1f}" for w in data[speaker] if w['c'] < 0.3]
    print(f'{speaker}: {len(before)} words, median shift from whisper {drift:.2f}s, {len(low)} low-confidence: {" ".join(low[:20])}')
WORDS.write_text(json.dumps(data))
