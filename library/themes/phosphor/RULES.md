# Phosphor rules

Source of truth: `theme.json`. `kit.js`, captions, Lottie and python effects read it. Never write a hex or a font name in a piece: use `C.<role>` / `F.<role>`.
Colour roles: paper, stone, fog, ink, umber, mute, wine, crimson, blush, clay, rule, maroon, card, night, night2.
Font roles: head = "Archivo", italic = "Instrument Serif Italic", serif = "Bodoni Moda", sans = "Archivo", grot = "Archivo", mono = "DM Mono".

- Near-black ground, one acid-lime accent. Mono readouts, outline line art, thin frames, flicker-in.
- The accent marks one thing per beat; everything else is paper-white type or grey line.
- Picture pieces draw their own signal art when no image is given; keep that, never leave a flat panel.
- Overlays on a presenter never cover the face; anything bigger is a cutaway.
- Sample data is labelled illustrative. No invented facts.

- Safe zone: nothing above y 220 or below y 1470, right edge 945 below y 1160 (`library/_shared/safe-zone.json`). Every caption style stays inside it, at its widest and through its entrance.

Prompt-to-video workflow: the `phosphor` skill (`contentskills_get_skill`).
