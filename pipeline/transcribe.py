"""Word-level transcript of a recording, made locally with faster-whisper (nothing leaves this machine).
  python pipeline/transcribe.py <video or audio> <words.json> <models dir> [--model small] [--language es|en|auto] [--clean] [--names "Claude Code, ChatGPT"]
Writes {"source", "transcriber", "duration", "words": [{"text", "start", "end"}]}, times in seconds.
The model (default "small", multilingual) and the language (default "es") come from the settings, "transcribe": {"model", "language"}
(settings/defaults.json); --model and --language win over them. "auto" lets the model listen and decide; a model that ends in
".en" (small.en) only knows English. The model is read from <models dir>/faster-whisper-<model>; if it is not there, it is
downloaded into that folder once (npm run setup does it ahead of time). By default the transcript is VERBATIM: Whisper is nudged
to write down fillers and restarts (um, uh / eh, este, o sea, repeated words) so the clean-up edit can find and cut them.
--clean turns that off. A short recording (one line of a voiceover) is only heard reliably without it. --names gives
the recogniser the spelling of names it could not know. Word times are its estimates, good to a few hundredths of a second.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel
from faster_whisper.utils import download_model
sys.path.insert(0, str(Path(__file__).resolve().parent))
from settings import settings

args = [a for a in sys.argv[1:] if not a.startswith('--')]
if len(args) < 3: sys.exit(__doc__)
source, output, models = args[0], args[1], Path(args[2])
def option(flag): return sys.argv[sys.argv.index(flag) + 1] if flag in sys.argv and sys.argv.index(flag) + 1 < len(sys.argv) else None
mine = settings().get('transcribe') or {}
name = option('--model') or mine.get('model') or 'small'
language = str(option('--language') or mine.get('language') or 'es').strip().lower()
if name.endswith('.en'): language = 'en'                  # an English-only model cannot be asked for anything else
elif language in ('auto', '', 'none'): language = None
else: language = language.split('-')[0]
local = models / f'faster-whisper-{name}'
if not (local / 'model.bin').exists():
    print(f'Downloading the {name} speech model into {local} (once)…')
    download_model(name, output_dir=str(local))
model = WhisperModel(str(local), device='cpu', compute_type='int8', cpu_threads=4, local_files_only=True)
# A prompt written the way the speech should be transcribed keeps the hesitations in. One per language: a prompt in
# another language would pull the recogniser toward it.
VERBATIM = {'en': 'Um, uh, so, like, you know, I, I mean, uh, okay.',
            'es': 'Eh, este, o sea, bueno, mmm, ¿no? Eh... pues, yo, yo creo que sí, eh, ¿ves?'}
names = sys.argv[sys.argv.index('--names') + 1] if '--names' in sys.argv else None
# Decode with FFmpeg so word times are clip times: a recording's audio track often starts a little after its
# picture (0.13 s on a phone), and first_pts=0 pads that gap instead of silently dropping it.
decoded = subprocess.run(['ffmpeg', '-v', 'error', '-i', source, '-vn', '-ac', '1', '-ar', '16000', '-af', 'aresample=async=1:first_pts=0', '-f', 'f32le', '-'], capture_output=True)
if decoded.returncode != 0 or not decoded.stdout: sys.exit('Could not read the audio of ' + source + '\n' + decoded.stderr.decode()[-500:])
audio = np.frombuffer(decoded.stdout, dtype=np.float32)
if language is None:
    language, chance, _ = model.detect_language(audio, vad_filter=True)
    print(f'Heard {language} ({chance:.0%} sure).')
verbatim = None if '--clean' in sys.argv else VERBATIM.get(language)
segments, info = model.transcribe(audio, language=language, word_timestamps=True, vad_filter=True,
                                  condition_on_previous_text=False, beam_size=5, initial_prompt=verbatim, hotwords=names or None)
words = []
for segment in segments:
    for word in segment.words or []:
        text = word.word.strip()
        if text and word.end > word.start: words.append({'text': text, 'start': round(float(word.start), 3), 'end': round(float(word.end), 3)})
Path(output).write_text(json.dumps({'source': Path(source).name, 'transcriber': f'faster-whisper {name} (local)', 'language': language, 'duration': round(float(info.duration), 3), 'words': words}, indent=1) + '\n')
print(f'Transcribed {len(words)} words locally -> {output}')
