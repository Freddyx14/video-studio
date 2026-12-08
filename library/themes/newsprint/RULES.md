# Newsprint rules

Source of truth: `theme.json` (`colors` and `fonts` as roles). `kit.js`, captions, Lottie and python effects read it (`C`, `F`). Never write a hex or a font name in a piece: use `C.<role>` / `F.<role>`. A new look is a new theme with its own motion and object language, not a recolour.

- Warm paper ground with grain, ink type, ONE signal red per beat (the key word, a stamp, a circle). White cards with a soft shadow; rubber stamps; red marker circles.
- Motion model: one focal object at a time, objects fully in frame on the first frame of their spoken word, every entrance overshoots, lists overflow instead of emptying, unique SVG ids via `st.uid()`.
- Safe zone: nothing above y 220 or below y 1470, right edge 945 below y 1160 (`library/_shared/safe-zone.json`). Every caption style stays inside it, at its widest and through its entrance.
- Sample data is labelled illustrative. No invented facts.

Prompt-to-video workflow: the `newsprint` skill (`contentskills_get_skill`).
