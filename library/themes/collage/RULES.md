# Collage rules

Source of truth: `theme.json` (the `colors` and `fonts` sections) (colours and fonts as roles). `kit.js` reads it (`C`, `F`); python effects read it too. Never write a hex or a font name in a piece: use `C.<role>` / `F.<role>`.
Roles: paper (cream), stone (sand), clay (kraft), card (white cards), ink, crimson (tomato), sun, sky, pink, wine (deep tomato). Never green. One loud accent per beat.

- Letters are ransom-note scraps (one tile per letter, different paper and font), torn edges with white fibre rims, tape strips, hand-drawn circles and arrows. No halftone dots.
- Everything that appears overshoots (elastic spring) and lands in 0.3 s or less; exits are a fall, not a fade. Jitter and boil on the 12 fps stepped clock.
- No text on a presenter's face: overlays sit in the band y 232-600 or under the chin (y ~1490); anything bigger is a cutaway.
- Pieces: text/pieces (collage-*), helpers `_collage.js` and `_fx.js`; picture effects in `effects/theme_effects.py`. Full piece list and the prompt-to-video workflow: `skills/collage/SKILL.md`.
