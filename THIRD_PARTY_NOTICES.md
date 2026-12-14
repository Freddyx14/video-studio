# Third-party notices

The project's own code is licensed under the MIT License (see `LICENSE`). The files below come from other projects and
keep their own licences. Each licence text sits beside the file it covers.

| What | Where | Licence file |
| --- | --- | --- |
| D3 7.9.2 | `library/_shared/vendor/d3-7.9.2.min.js` | `library/_shared/vendor/D3-LICENSE` |
| three.js 0.160.1 | `library/_shared/vendor/three-0.160.1.min.js` | `library/_shared/vendor/three-LICENSE.txt` |
| GSAP 3.12.5 | `library/_shared/vendor/gsap-3.12.5.min.js` | `library/_shared/vendor/gsap-LICENSE.md` |
| lottie-web 5.12.2 | `library/_shared/vendor/lottie-5.12.2.min.js` | `library/_shared/vendor/lottie-LICENSE.md` |
| YuNet face detector | `library/models/yunet/` | `library/models/yunet/YUNET-LICENSE` |
| PP-HumanSeg person segmentation | `library/models/pphumanseg/` | `library/models/pphumanseg/LICENSE` |
| Fonts | `library/**/fonts/`, `library/_shared/fonts/` | `<family>-LICENSE.txt` next to each font file |
| Shader transitions adapted from other authors | `library/_shared/shader_transitions.py` | `library/_shared/shader_transitions-NOTICES.md` |

Not bundled, downloaded by `npm run setup` into `.tools/` (git-ignored): the Kokoro voice model, the Whisper speech
model, a headless Chrome, and the Python packages named in `pipeline/requirements-*.txt`. Each is used under its own
licence.

## Sound and music

Every sound effect in `library/_shared/sfx/` is synthesized by this project's own code
(`library/_shared/sfx/generate.py`, `generate_extra.py`) and is covered by the project licence. No music ships.

## Example and gallery media

The example and gallery videos, showcase sheets and voice recordings of the upstream project (ContentSkills by Blotato)
show its author and carry her voice. The code licence gives no right to a person's likeness or voice, so they are not
part of Video Studio: `gallery/` ships empty, and `examples/` keeps only text files (storyboards, transcripts, scripts).
Product names and looks shown in the UI kits (`library/ui/`) belong to their owners and are used to depict those products.

The font files `library/_shared/fonts/` (Alfa Slab One, Bowlby One) keep their own licences, next to each file.

## The service

| What | Where | Licence |
| --- | --- | --- |
| The npm packages named in the `package.json` files | Installed by `npm install` into `node_modules/` (git-ignored) | Each under its own licence, in its folder |
| `packages/worker-render/seccomp/docker-default.json` | Docker's default seccomp profile (moby/moby) | Apache-2.0 |

A user's own uploads (footage, pictures, music, fonts) and private themes are theirs: they must have the right to use
what they add.
