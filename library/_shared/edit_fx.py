"""Edit effects: seven full-frame "/edit" looks around the person, from the "Claude edited this" showcase. Original work.

  layers_3d        the shot tips back in 3D and comes apart into room, title, person and captions, then slams shut
  sunset_rise      the room swings away, a huge sun rises behind her over the sea, warm light on her hair
  scrapbook_cutout she becomes a paper cut-out on a collage: torn paper, tape, ransom-note words, a drawn crown
  neon_storyboard  the room powers down and lines of light draw a storyboard around her
  title_slice      a big title card behind her is cut in half, then in quarters, and a new line drops in
  giant_city       she towers over a miniature night city; the tower windows spell a word
  schedule_week    her clips land in a week calendar and nine platform badges get their checks (Blotato)

Web ones (edit3d.py with web=True, one file each in edit-fx/web/; the list is NAMESWEB below, how to write one in edit-fx/web/README.md):
  thirty designed looks: huge type, charts, cards and panels behind her head and under her face, every piece entering with
  overshoot (myth_marker, roadmap_metro, poll_glass, streak_grid, coming_soon_splitflap, ...)

3D ones (edit3d.py, one file each in edit-fx/3d/: real three.js objects in front of and behind her, with shadows on both):
  claw_machine     the shot becomes a claw machine full of capsules; the claw grabs her head, lifts her, then slips
  foil_inflate     limp foil balloon letters fill with air, pop to full size, then foil confetti
  gift_unbox       a wrapped gift hops on a desk; the lid flies off, she springs out and the letters spin
  glass_shatter    a thick glass plate cracks in front of her, bursts at the lens, hangs in the air, then rebuilds behind her head
  block_castle     wooden toy blocks rain down and stack into a wall; the keystone slams in and the wall flips to words
  origami_flock    a paper sheet folds into a crane, a flock bursts out, one lands on her shoulder
  domino_platforms one "clip" domino tips a ring of dominoes; nine platform tiles slam down and get check pins (Blotato)

More 3D ones, from the "Living Screens" and "Living Art" showcases (same runner):
  inbox_bury       toy chat bubbles rain down and bury the person to the chin; a gust blows them away, "Done." lands
  voice_wall       the wall becomes soft blocks rippling like a voice meter; words punch out in relief
  keys_spell       a chunky keyboard plays itself, the keycaps blast off and spell the line behind the head
  windows_snap     a messy desktop of windows snaps into a grid that becomes one poster
  focus_lens       a lens hunts for focus, the iris fires, black-and-white copies of the person fan out
  route_map        the room becomes a miniature town, a route draws round the person and a pin drops
  relay_slab       a slab above the head flips comment > DM > post > SCHEDULED while light runs along a cable
  marble_statue    stone climbs up the person with a burning edge in a sunlit colonnade; gold cracks spread
  popart_print     a silk-screen print pulled colour by colour by a squeegee, then 2x2 and 3x3 panels
  mosaic_flood     the shot breaks into thousands of tiles that flip to stone, glass and gold; water floods over it
  woodblock_print  a carved block is inked by a roller and printed block by block; a seal stamps; leaves blow out
  oil_portrait     sketch, big then fine oil strokes; the camera pulls back to a gilded frame with a brass plate
  stained_glass    lead lines close, panes turn to glass, the sun rises behind; glass butterflies fly out

Each effect lives in its own file in edit-fx/ (one class `Effect`, its options in `OPTS`) and uses the drawing helpers of
element_fx.py. Contract (same as signature.py and element_fx.py): fn(img, progress, amount, frame, seed, props=None) -> img
(BGR uint8, source never modified, deterministic, no state carried between frames). `props` is the storyboard effect entry's
"props"; the pipeline adds `seconds` (the effect's length, default 3) and `fps`. Every option has a default.
Common prop: label ("/edit layers" style chip at the foot; "" or missing = none). The other options per effect are listed in
edit-fx/catalog.json; each is a line of text or a list of lines, at most 80 characters a line and 8 lines (more is cut).
Frames of any size work: the look is drawn at 1080x1920 and scaled to the frame.
The person is found with lighting.py's person segmenter. Needs Pillow (pipeline/requirements-effects.txt).
"""
import importlib.util, inspect, json, sys
from pathlib import Path
import cv2
import numpy as np
import lighting as _L
from element_fx import W, H

HERE = Path(__file__).resolve().parent / 'edit-fx'
NAMES = ('layers_3d', 'sunset_rise', 'scrapbook_cutout', 'neon_storyboard', 'title_slice', 'giant_city', 'schedule_week')


def _load(name):
    """edit-fx/<name>.py as a module of its own (kept in sys.modules, so its code can be fingerprinted like any other)."""
    spec = importlib.util.spec_from_file_location('edit_fx_' + name, HERE / f'{name}.py')
    mod = importlib.util.module_from_spec(spec); sys.modules[spec.name] = mod; spec.loader.exec_module(mod)
    return mod


TEXT, LINES = 80, 8          # the most one option holds: characters in a line, lines in a list


def _option(v, many=None):
    """One option as the effect files take it: a line of text, or a few lines (`many`: the effect wants a list; None = as given).
    A storyboard is written by people and agents, and the effects lay text out letter by letter: a 20,000-character line cost
    neon_storyboard 19 GB. So a line is cut at TEXT characters and a list at LINES lines, a number becomes its text, one line
    given where lines are wanted becomes a list of one (and the other way round), and anything else (null, an object) is
    left out, so the effect draws its default."""
    text = lambda x: isinstance(x, (str, int, float)) and not isinstance(x, bool)
    if text(v): return [str(v)[:TEXT]] if many else str(v)[:TEXT]
    if isinstance(v, (list, tuple)):
        lines = [str(x)[:TEXT] for x in v[:LINES] if text(x)]
        return ' '.join(lines)[:TEXT] if many is False else lines
    return None


def _make3d(name):
    import edit3d
    return edit3d.make(name)


def _make(name):
    try: mod = _load(name)
    except Exception as err:                       # one broken file must not take the other effects down with it
        def broken(img, progress, amount, frame, seed, props=None): raise RuntimeError(f'edit effect {name}: {err}')
        broken.__name__ = name; broken.takes_props = True
        return broken
    cls, opts, built = mod.Effect, tuple(getattr(mod, 'OPTS', ())), {}
    # which options are lists of lines, read from the effect's own defaults (title=("I DIDN'T", 'EDIT THIS') is one)
    many = {k: isinstance(p.default, (list, tuple)) if isinstance(p.default, (str, list, tuple)) else None for k, p in inspect.signature(cls.__init__).parameters.items()}

    def fx(img, progress, amount, frame, seed, props=None):
        o = dict(props or {})
        dur = max(.05, float(o.get('seconds', 3.0))); t = progress * dur
        kw = {'label': _option(o.get('label'), False) or ''}
        for k in opts:
            v = _option(o.get(k), many.get(k))
            if v is not None: kw[k] = v
        key = json.dumps(kw, sort_keys=True)
        if key not in built:
            if len(built) >= 8: built.clear()
            try: built[key] = cls(**kw)
            except Exception as err:
                raise RuntimeError(f'edit effect {name}: these options could not be drawn: {key} ({type(err).__name__}: {err}). Its options are {", ".join(opts)}, each a line of text or a list of lines (library/_shared/edit-fx/catalog.json has an example).') from err
        eff = built[key]
        h0, w0 = img.shape[:2]
        src = img if (w0, h0) == (W, H) else cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA if w0 > W else cv2.INTER_CUBIC)
        M2 = _L.person_mask(img, frame)
        if M2.shape[:2] != (H, W): M2 = cv2.resize(M2, (W, H), interpolation=cv2.INTER_LINEAR)
        M2 = np.ascontiguousarray(M2, dtype=np.float32)
        res = np.clip(eff(src.astype(np.float32), M2[..., None], M2, t, dur), 0, 255)
        if (w0, h0) != (W, H): res = cv2.resize(res, (w0, h0), interpolation=cv2.INTER_AREA if w0 < W else cv2.INTER_CUBIC)
        out = np.rint(img.astype(np.float32) + (res - img.astype(np.float32)) * amount)
        return np.clip(out, 0, 255).astype(np.uint8)
    fx.__name__ = name; fx.takes_props = True
    return fx


class _Later:
    """An edit effect whose file is read the first time the effect is used. Every compositing process imports this module
    (up to eight at once), whether the video has an edit effect or not, and two of the files build about 100 MB of
    full-frame pictures each as they load: loaded up front, that is 230 MB a process for nothing.
    `__wrapped__` is what inspect.unwrap follows, so pipeline/effect_stamps.py still fingerprints the effect's own code."""
    takes_props = True

    def __init__(self, name): self.__name__, self._fx = name, None

    @property
    def __wrapped__(self):
        if self._fx is None: self._fx = _make(self.__name__)
        return self._fx

    def __call__(self, img, progress, amount, frame, seed, props=None): return self.__wrapped__(img, progress, amount, frame, seed, props)


EDIT = {n: _Later(n) for n in NAMES}
NAMES3D = ('claw_machine', 'foil_inflate', 'gift_unbox', 'glass_shatter', 'block_castle', 'origami_flock', 'domino_platforms',
            'inbox_bury', 'voice_wall', 'keys_spell', 'windows_snap', 'focus_lens', 'route_map', 'relay_slab',
            'marble_statue', 'popart_print', 'mosaic_flood', 'woodblock_print', 'oil_portrait', 'stained_glass')

EDIT.update({n: _make3d(n) for n in NAMES3D})

# Web ones (edit3d.py with web=True, one file each in edit-fx/web/, how to write one in its README): designed type, cards and
# charts in HTML and SVG, behind her head and under her face, every piece entering with overshoot.
NAMESWEB = ('myth_marker', 'roadmap_metro', 'proof_glass', 'do_dont_cards', 'launch_shipping',
            'podcast_wave', 'hot_take_fire', 'cheat_sheet_chalk', 'series_part_rail', 'gauge_dial',
            'chapter_cinema', 'poll_glass', 'unpopular_acid', 'live_onair', 'pros_cons_split',
            'checklist_notebook', 'newsletter_airmail', 'routine_sunpath', 'stop_doing_tape', 'streak_grid',
            'top_3_podium', 'toolkit_dock', 'notes_app_phone', 'bts_film', 'secret_redacted',
            'hook_bigtype', 'steps_numeral', 'coming_soon_splitflap', 'milestone_chrome', 'collab_venn')


def _makeweb(name):
    import edit3d
    return edit3d.make(name, web=True)


EDIT.update({n: _makeweb(n) for n in NAMESWEB})
