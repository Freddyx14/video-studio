# Templates

A **template** is a reusable video *structure*. A **theme** is a *style*. They are independent: a template says what happens and in what order, a theme says how it looks.

| Layer | What it is | Where |
|---|---|---|
| Piece | One animated element | `library/themes/<theme>/<category>/pieces/` |
| Theme | One visual style: pieces drawn alike | `library/themes/<theme>/` |
| **Template** | **A reusable structure: turns a short spec into a project** | **`templates/<name>/`** |
| Project | One video | `projects/<name>/` |

```sh
npm run template                                   # list the templates
npm run template <template> <spec.json> <project>  # build projects/<project>/ from a spec
npm run make <project> -- --scale 1                # render it (storyboard templates)
```

Start a spec by copying the template's `example.json`. Paths in a spec are relative to the spec file.

## The templates

| Template | Kind | What it makes |
|---|---|---|
| [compare-videos](compare-videos/) | direct | 2 to 4 videos side by side with labels (1080x960 for two, 1620x960 for three). |
| [watchlist](watchlist/) | storyboard | A talking-head list of recommended videos: an animated clip under the speaker for the hook, then one YouTube-style card per item, captions inside the window. |
| [reaction-demo](reaction-demo/) | storyboard | A short with no voice-over: a person reacting under one plain line, screen recordings of the app at work (sped up), then the finished result jumping through its best moments under a label, and an optional closing ask. |
| [video-effects-showcase](video-effects-showcase/) | storyboard | The Claude app types a slash command on your clip, the result reveals in the chat and zooms to full screen, item after item on the beat of your music (about 3 s each); ends on a comment-keyword card with a grid of every result. No voice. |
| [chatgpt-visual-codes](chatgpt-visual-codes/) | storyboard | A talking-head list of slash commands: a label over the hook, then for each command the ChatGPT app where it is typed and sent, and the picture it makes popping up; one-word captions at a fixed spot. Takes the raw recording. |
| [pointer-bad-good-great](pointer-bad-good-great/) | storyboard | A talking-head ranking: for each question, three tiles above the head under BAD, GOOD and GREAT stay blurred until the speaker points at each and names it; the question sits on a pill over the chest. |
| [pointer-paid-free](pointer-paid-free/) | storyboard | A talking-head comparison of paid tools and their free replacements: for each pair, two tiles above the head (the paid tool and its price under PAID, the free one and "$0" under FREE) stay blurred until the speaker points at each. |

## Making a template

A template is a folder in `templates/` with:

- `template.json`: `id`, `title`, `kind`, `summary`, `inputs` (what the spec takes) and `uses` (pieces, layouts, sounds it relies on).
- `build.mjs`: `export default async function build(ctx)`. `ctx` has `spec`, `resolve(path)` (relative to the spec), `dir` (the project folder), `project`, `root`, `templateDir`, `run(cmd, args, label)` and `python()` (the effects Python).
- `example.json` and `README.md`.

Two kinds:

- **storyboard**: `build` writes `projects/<project>/storyboard.json` (plus footage via `pipeline/footage.mjs`) and `npm run make` renders it. Everything the pipeline has works: themes, layouts, captions, sounds, the quality check. Prefer this kind.
- **direct**: `build` renders `projects/<project>/out/cut.mp4` itself, for outputs the 9:16 pipeline cannot make (a landscape comparison, say).

UI a template needs goes into a UI kit in `library/ui/<name>/` as pieces (the effects showcase draws the Claude app with `library/ui/claude/`, named `"theme": "ui/claude"` in a storyboard), never into the template folder, so other storyboards can use it too. A UI kit has the same folder layout as a theme but is not a style.
