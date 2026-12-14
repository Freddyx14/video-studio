"""Stage 1b: narrate a storyboard with the free local Kokoro voice.
Writes projects/<name>/voice/<shot>.wav and voice/voice.json (durations + word timings).
Run through `npm run voice <project>`; no network or paid call is made.
The language and voice come from the storyboard's "voice": {"language": "es", "voice": "ef_dora", "speed": 1.0}, else from the
settings (voice.language, voice.voice, voice.speed: Spanish by default). Voices (Kokoro v1.0): Spanish ef_dora, em_alex,
em_santa; American English af_heart, af_bella, am_adam…; British English bf_emma, bm_george… A voice's first letter says its language.
"""
import json, re, sys
from pathlib import Path
import numpy as np
import soundfile as sf
import onnxruntime as ort
from kokoro_onnx import Kokoro
from phonemizer import phonemize

sys.path.insert(0, str(Path(__file__).resolve().parent))
from settings import settings as user_settings

project, models = Path(sys.argv[1]), Path(sys.argv[2])
storyboard = json.loads((project / 'storyboard.json').read_text())
# language -> (espeak language for the phonemes, Kokoro language, the voice to use when none is named)
LANGUAGES = {'es': ('es-419', 'es', 'ef_dora'), 'en': ('en-us', 'en-us', 'af_heart'), 'en-gb': ('en-gb', 'en-gb', 'bf_emma')}
BY_LETTER = {'e': 'es', 'a': 'en', 'b': 'en-gb'}
def language_of(value):
    """'es', 'es-MX', 'Spanish' -> 'es'; 'en-GB' -> 'en-gb'; anything else -> None."""
    v = str(value or '').strip().lower().replace('_', '-')
    if v in ('en-gb', 'british'): return 'en-gb'
    return {'es': 'es', 'spanish': 'es', 'en': 'en', 'english': 'en'}.get(v.split('-')[0])
def voice_language(voice): return BY_LETTER.get(str(voice or '')[:1]) if len(str(voice or '')) > 2 and str(voice)[2] == '_' else None
mine, wanted = user_settings().get('voice') or {}, storyboard.get('voice') or {}
language = language_of(wanted.get('language')) or voice_language(wanted.get('voice')) or language_of(mine.get('language')) or voice_language(mine.get('voice')) or 'es'
# The user's usual voice only when it speaks the language this video is in; else that language's own default.
usual = mine.get('voice') if voice_language(mine.get('voice')) == language else None
settings = {'provider': 'kokoro', 'speed': mine.get('speed', 1.0), **wanted, 'language': language, 'voice': wanted.get('voice') or usual or LANGUAGES[language][2]}
if settings['provider'] != 'kokoro':
    sys.exit(f"Only the local 'kokoro' voice is wired into the pipeline so far (storyboard asks for '{settings['provider']}').")
out = project / 'voice'; out.mkdir(exist_ok=True)
index_file = out / 'voice.json'
previous = json.loads(index_file.read_text()) if index_file.exists() else {}
same_voice = all(previous.get(k) == settings[k] for k in ('provider', 'voice', 'speed', 'language'))

options = ort.SessionOptions(); options.intra_op_num_threads = 4
for file in ('kokoro-v1.0.onnx', 'voices-v1.0.bin'):
    if not (models / file).exists(): sys.exit(f'The voice model {file} is not installed in {models} (the Spanish voices need it). Run:  npm run setup')
session = ort.InferenceSession(str(models / 'kokoro-v1.0.onnx'), sess_options=options, providers=['CPUExecutionProvider'])
kokoro = Kokoro.from_session(session, str(models / 'voices-v1.0.bin'))
espeak, spoken_as, fallback = LANGUAGES[language]
if settings['voice'] not in kokoro.voices.files:
    # a storyboard written for an older voice name (af_maple) still narrates, in this language's own voice
    print(f"  voice {settings['voice']!r} is not in the voice file; using {fallback}")
    settings['voice'] = fallback

def spread(tokens, duration):
    """Fallback timing: share the real duration between words by letter count."""
    weights = [len(t) + 2 for t in tokens]; total = sum(weights); at = 0.0; words = []
    for token, weight in zip(tokens, weights):
        end = at + duration * weight / total; words.append({'text': token, 'start': round(at, 3), 'end': round(end, 3)}); at = end
    return words

shots = {}
for shot in storyboard['shots']:
    # A shot id becomes a file name here: the same rule as the check (pipeline/timeline.js), so it cannot name a path.
    if not re.fullmatch(r'[a-z0-9-]+', str(shot.get('id') or '')):
        sys.exit(f"Shot {str(shot.get('id'))[:40]!r} needs an \"id\" made of lowercase letters, digits and dashes. Run the check on the storyboard first.")
    text = (shot.get('narration') or '').strip()
    if not text: continue
    old = previous.get('shots', {}).get(shot['id'])
    if same_voice and old and old['text'] == text and (out / old['file']).exists():
        shots[shot['id']] = old; print(f"  {shot['id']}: unchanged, kept"); continue
    raw = phonemize(text, language=espeak, preserve_punctuation=True, with_stress=True).strip()
    phones = raw.replace('ɚ', 'əɹ').replace('ɝ', 'ɜːɹ').replace('ɐ', 'ə').replace('ɬ', 'l') if language != 'es' else raw
    phones = ''.join(c for c in phones if c in kokoro.tokenizer.vocab)
    audio, rate, timings = kokoro.create_timed(phones, voice=settings['voice'], speed=settings['speed'], lang=spoken_as, is_phonemes=True, sentence_pause=.12, clause_pause=.05)
    duration = len(audio) / rate
    # Group phoneme timings into words at the spaces the model actually spoke.
    words, group = [], []
    for t in [*timings, None]:
        if t is not None and t.phoneme != ' ': group.append(t); continue
        spoken = [p for p in group if p.phoneme not in '.,!?;:…']
        if spoken: words.append({'start': round(float(spoken[0].start), 3), 'end': round(float(spoken[-1].end), 3)})
        group = []
    tokens = text.split()
    if len(words) == len(tokens):
        for word, token in zip(words, tokens): word['text'] = token
        timing = 'model'
    else:
        words, timing = spread(tokens, duration), 'spread'
    file = f"{shot['id']}.wav"
    sf.write(out / file, audio, rate, subtype='PCM_16')
    shots[shot['id']] = {'text': text, 'file': file, 'duration': round(duration, 3), 'timing': timing, 'words': words}
    print(f"  {shot['id']}: {duration:.2f}s, {len(words)} words ({timing} timing)", flush=True)

index_file.write_text(json.dumps({**settings, 'shots': shots}, indent=2) + '\n')
print(f"Narrated {len(shots)} shots with Kokoro {settings['voice']} -> {out.name}/")
