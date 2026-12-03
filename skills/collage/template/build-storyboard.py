"""Collage-style storyboard generator for a talking-head clip.   python build-storyboard.py   (run inside projects/<name>/)
Copy this file into projects/<name>/, fill in PLAN from the transcript (edit/words.json), run it, then `npm run check <name>`.
Rules baked in: theme collage, captions fixed in one place, no automatic sounds, a soft pop on landings, overlays only in the clear band
above the speaker's head (y 232-600) or under the speaker's chin (y ~1490); full-frame pieces are cutaways (they hide the speaker). Each overlay lands ON the spoken word:
set `start` to that word's start time from words.json (a hair before is fine, never after)."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
words = json.load(open(os.path.join(HERE, 'edit', 'words.json'), encoding='utf8'))['words'] if os.path.exists(os.path.join(HERE, 'edit', 'words.json')) else json.load(open(os.path.join(HERE, 'words.json'), encoding='utf8'))['words']
DURATION = round(words[-1]['end'] + 0.3, 3)          # or read it from footage.mp4 (ffprobe)

O = []
def ov(piece, start, end, props, **kw):
    O.append({'piece': piece, 'start': round(start, 2), 'end': round(end, 2), **kw, 'props': {'life': round(end - start, 2), **props}})
def kw(word, start, end, size=120): ov('text/collage-keyword', start, end, {'word': word, 'y': 390, 'size': size}, sound='pop')

# ---- PLAN: one entry per beat (a beat is a phrase, a new element lands about every 1.5-3 s) ---------------------------------
# kw('KEY WORD', start, end)                                                    heading in the top band, ransom-note letters
# ov('text/collage-strike', s, e, {'from': 'OLD', 'to': '*NEW*', 'swap': 2.5, 'y': 360, 'size': 105}, sound='pop')   word struck out and replaced
# ov('text/collage-lower', s, e, {'name': 'Your Name', 'role': 'creator', 'y': 1490}, sound='pop')                    lower third under the chin
# ov('text/collage-title', s, e, {'lines': ['Line one', 'a *key* word']}, cutaway=True, sound='pop')                  full-frame title card (cutaway)
# ov('text/collage-burst', s, e, {'word': 'LOOK', 'y': 370, 'size': 110}, sound='pop')                               burst sticker
# lists: kw('1 FIRST', ...), kw('2 SECOND', ...) on each spoken item
# kw(...) and ov(...) calls go here, in time order

zooms = [{'start': o['start'], 'end': o['end'], 'scale': 1.07, 'rampIn': .5, 'rampOut': .5} for o in O[1::3]]   # a small push every third beat
sb = {
    'title': 'collage edit', 'theme': 'collage', 'captions': 'column', 'captionPlacement': 'fixed', 'autoSounds': False,
    'footage': {'file': 'footage.mp4', 'duration': DURATION},
    'sounds': [{'name': 'pop', 'at': o['start'], 'gain': -24} for o in O if o.get('sound')],
    'captionTrack': [], 'zooms': zooms, 'effects': [], 'transitions': [],
    'overlays': [{k: v for k, v in o.items() if k != 'sound'} for o in O],
}
json.dump(sb, open(os.path.join(HERE, 'storyboard.json'), 'w', encoding='utf8'), indent=2, ensure_ascii=False)
print('overlays', len(O))
