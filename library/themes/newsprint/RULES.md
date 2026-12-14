# Newsprint rules

Warm paper with grain, near-black ink and ONE signal red, faceless from a script or on talking-head footage. Everything is code-drawn (SVG pieces, Python picture effects, GLSL transitions); no downloaded art.

Source of truth: `theme.json` (`colors` and `fonts` as roles). `kit.js`, captions, Lottie and python effects read it (`C`, `F`). Never write a hex or a font name in a piece: use `C.<role>` / `F.<role>`. A new look is a new theme with its own motion and object language, not a recolour.

## Look
- Warm paper ground with grain, ink type, ONE signal red per beat (the key word, a stamp, a circle). Blush and wine are quiet tints of that red, never a second hue.
- Headline: grotesk, built word by word, the key word in red italic serif. A small mono header strip (`// today` left, a red live label right) frames title cards.
- Objects are white cards with a soft shadow and a 28 px radius: phones, notifications, receipts, calendars, tickets, sticky notes, polls. Red rubber stamps slam in at a slight angle; red marker circles and underlines mark the one thing that matters.
- Motion model: one focal object at a time, objects fully in frame on the first frame of their spoken word, every entrance overshoots (a damped spring) and lands in about 0.3-0.45 s. Things slide, toss and drop; nothing fades in flat. Lists overflow instead of emptying. Unique SVG ids via `st.uid()`.
- Safe zone: nothing above y 220 or below y 1470, right edge 945 below y 1160 (`library/_shared/safe-zone.json`). Every caption style stays inside it, at its widest and through its entrance.
- Sample data is labelled illustrative. No invented facts: numbers come from the script, anything else is a round, clearly illustrative figure, and names and handles are placeholders (`@yourname`).

## Which object for which idea
One beat per idea, and for each the newsprint object that shows it with the sound off. The title cards (category `text`, full-frame: `"cutaway": true`):
- The hook or a headline: `headline-slam` (a phone notification drops in). The one sentence that matters: `statement` (an app post). Something said: `quote-card` (a chat bubble).
- A number: `big-number` (a receipt feeds out). A choice: `versus` (two option cards). Before and after: `split-stack` (a toggle flips).
- Steps: `agenda` (a to-do card ticks off). "Every day", a deadline: `countdown` (calendar pages rip away). A new part: `chapter` (a stack of file folders). Many things at once: `marquee-wall` (rows of tags). The ask: `end-card` (a follow button is tapped).

Over footage (category `text`): `keyword-slam`, `highlight-swipe`, `lower-third`, `side-text`, `marquee-band`, `corner-labels`, `pip-frame`, `sticker`. More in `overlays`; charts and 3D in `d3`, `three` and `lottie`. Each category's catalog says what a piece draws and the props it takes.

## In a storyboard
- On a presenter, small overlays stay clear of the face, above the head or under the chin; anything bigger is a title card and hides the speaker. A keyword lands ON the spoken word: start it at that word's start time, never before or after.
- Faceless (no footage): a run of title cards and overlays on the paper ground carries the whole video. Vary the card every beat and keep a breather now and then.
- Captions: `column` is the default and reads on any footage; keep `"captionPlacement": "fixed"`. The captions catalog says when each of the other six fits.

The method (visual plan, review, approval, quality check) is the same for every theme: the playbooks `make-video` and `video-rules`.
