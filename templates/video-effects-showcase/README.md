# Video effects showcase

The Claude app (Code tab) running a slash command on your clip, item after item. Earlier name: `effects-showcase`. Fast pacing: about 3 s per item. `gallery/reels/library-showcase-20.mp4` was made with it.

Per item:

1. The composer with your clip attached. `/ef...` autocompletes to `/effects`, the item name is typed (autocomplete again), and it sends. 0.95 s.
2. The chat: your command as a pill, the spinning Claude spark with "Editing with <name>..." and SPED UP. The result reveals inside a card: a dim grid of pixels in blacklight colours (indigo, electric blue, violet, magenta), each popping on its own random beat, with little pixel mushrooms (magenta, coral, neon-green caps) popping up in it; the dots take the picture's colours, grow, and resolve into the result. Sped up to fit 1.2 s.
3. The card grows to full screen (0.1 s) and the result's ending plays at real speed (`full`, 0.85 s). Hard cut to the next item.

Optional, and on in the example:

- **On the beat** (`music`): the track becomes the audio (-14 LUFS, faded out) and every full-screen moment and every cut is moved onto the nearest beat (`beats.py`; half beats for slow songs). The sound effects drop 6 dB under it.
- **App realism** (`menu`, `stamp`): the first item opens on the slash-command list for a moment, and full-screen results carry a small "Edited by Claude" pill (`stamp`: `first`, `all` or `false`).
- **Comment-keyword ending** (`cta`): a new chat ("Evening" and the spark), the keyword typed and sent, Claude's reply streams in, then a card resolves from the same rippling dot matrix into a numbered grid of every result plus a "+N more" tile, grows to full screen and holds (`hold`, default 3.2 s).

Sounds: a key run while typing, a pop on send and a whoosh on the zoom. No voice (the storyboard says `"noVoice": true`, so the quality check does not ask for one).

```sh
cp templates/video-effects-showcase/example.json my-showcase.json   # set your items (keep example-music.wav's path, or give your own track)
npm run template video-effects-showcase my-showcase.json my-showcase
npm run link my-showcase                                            # the storyboard page: approve it there
npm run make my-showcase -- --scale 1                               # -> projects/my-showcase/out/cut.mp4
```

## Spec

| Key | Meaning |
|---|---|
| `command` | The slash command typed each time (default `/effects`) |
| `command_desc` | The autocomplete line under it |
| `clip` | Optional: the attached clip shown as the thumbnail (default: a frame of the first result) |
| `items` | One per result, in order (see below) |
| `end_hold` | Extra seconds on the last result (default 0.3) |
| `sfx` | `false` turns the sounds off |
| `keys_gain` | Loudness of the typing sounds in dB (default -10, so they are heard over the music) |
| `music` | `{file, start, gain, snap}`: soundtrack; zooms and cuts snap to its beats (`snap: false` to keep the fixed timing). Use a track you have the rights to; `example-music.wav` is original and synthesized (`make_example_music.py`) |
| `menu` | The slash-command list on the first item, `[[command, description], ...]`; `false` for none |
| `card` | Seconds the result works inside the chat card before filling the screen (default 1.2; 1.3 gives a tight 3.35 s item: 0.95 s typing, 1.3 s card + 0.1 s grow, 1.0 s full = 3.35 s per item, with `menu: false`, `first_pace: 1`, `music.snap: false`). A result shorter than card + full plays once at real speed and ends on its last frame |
| `menu_hold` / `first_pace` | How long the first item's slash-command list stays up (default 0.55 s) and how much slower its typing is (default 1.6x), so the opening is not rushed |
| `stamp` / `stamp_text` | `first` (default), `all` or `false`; the pill text (default "Edited by Claude") |
| `cta` | `{keyword, greeting, reply, title, subtitle, more, hold}`: the comment-keyword ending; `more` = how many results are not in the video |
| `outro` | `{title, steps, note, hold}`: a closing how-to screen (`overlays/setup-steps`): a title, numbered steps landing one by one (words in "double quotes" show in orange) and one closing line; `hold` seconds on screen (default 6.5). Comes after the `cta` ending when both are set |

Per item: `name` (typed after the command), `desc` (the autocomplete line), the result as `video` (any file) or `project` (a made project: its `out/cut.mp4`), `from` / `to` (seconds: show only that stretch of a longer video, such as one effect out of a finished reel; about 3 s works best), `full` (seconds shown full screen at the end, default 0.85; 1.4+ for long effects) and `label` (default SPED UP) and `tile_at` (seconds into the result for its end-card tile, default the middle) and `sounds` (`[{name, at, gain}]`, `at` in seconds of the result: e.g. a `key_run` where the result shows typing; it plays when that moment is on screen, sped up in the card or full screen).

The example cuts five 3-second moments out of the finished reels in `gallery/reels/` with `from` / `to`. To show your own results, make each one as a project and list it with `"project"`, or point `video` at any file.

## How it is built

- `build.mjs` schedules the items, then `assemble.py` writes one picture track: black under the composer, the result sped up with the reveal baked in, then the ending at real speed.
- The storyboard (UI kit `ui/claude`, in `library/ui/claude/`) puts `overlays/composer` over the footage while typing, `overlays/chat` behind the clip while it works, and a card layout (x 30, y 545, 632 x 1125) that ramps to `full`.
- Change timing in `build.mjs` (`T`), the app's look in `library/ui/claude/`.
