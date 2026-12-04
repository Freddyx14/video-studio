"""Collage-style storyboard generator for a talking-head clip.   python build-storyboard.py   (run in a working folder of your own)
Hosted ContentSkills has no project folder on this machine, so this script only writes JSON; it never touches the service.
1. Save the project's words beside this file as words.json: the result of contentskills_get_words {"name"} ({"words": [...]}).
2. Fill in PLAN from the transcript and run it. It writes storyboard.json beside itself.
3. Save that with contentskills_save_storyboard {"name", "storyboard", "expectedRevision"} (the revision from contentskills_get_project):
   the save runs the check and returns its problems.
After the user trims the video the words and the storyboard move: fetch both again before re-running, or the trims are undone.
Rules baked in: theme collage, captions fixed in one place, no automatic sounds, a soft pop on landings, overlays only in the clear band
above the speaker's head (y 232-600) or under the speaker's chin (y ~1490); full-frame pieces are cutaways (they hide the speaker). Each overlay lands ON the spoken word:
set `start` to that word's start time from words.json (a hair before is fine, never after)."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
words = json.load(open(os.path.join(HERE, 'words.json'), encoding='utf8'))['words']
DURATION = round(words[-1]['end'] + 0.3, 3)          # or copy footage.duration from the storyboard contentskills_get_project returns
FOOTAGE = {'file': 'footage.mp4', 'duration': DURATION}   # if that storyboard's "footage" has more keys (an uncut clip has "uncut": true), copy them here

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
    'footage': FOOTAGE,
    'sounds': [{'name': 'pop', 'at': o['start'], 'gain': -24} for o in O if o.get('sound')],
    'captionTrack': [], 'zooms': zooms, 'effects': [], 'transitions': [],
    'overlays': [{k: v for k, v in o.items() if k != 'sound'} for o in O],
}
json.dump(sb, open(os.path.join(HERE, 'storyboard.json'), 'w', encoding='utf8'), indent=2, ensure_ascii=False)
print('overlays', len(O), '-> storyboard.json; save it with contentskills_save_storyboard')
