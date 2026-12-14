# Gallery

The web app's **Gallery** page reads `index.json` and shows what is listed there. It is empty in Video Studio: the example
reels and showcase sheets of the upstream project show its author's face and voice, so they were removed.

To show your own finished videos, put them in this folder (videos are stored with Git LFS, see `.gitattributes`) and add
a section to `index.json`:

```json
{ "sections": [ { "id": "reels", "title": "Finished reels", "summary": "...", "items": [ { "title": "...", "src": "reels/name.mp4", "description": "..." } ] } ] }
```

Only media you own, or have the right to show, goes here.
