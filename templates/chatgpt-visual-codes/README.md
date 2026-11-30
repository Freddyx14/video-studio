# chatgpt-visual-codes: slash commands that make a picture in ChatGPT

A talking-head list of commands ("type slash poster and it turns your product photo into a street poster"). The speaker
fills the frame; the ChatGPT app shows each command being typed and sent, then the picture it made pops up.

| When | On screen | Above the head |
|---|---|---|
| Hook (until the first command) | the speaker | the label, one or two lines |
| Each command: said | the app's new-chat screen: the picture attached, the command typed as it is spoken | nothing |
| Each command: sent | the chat: the picture and the command, a status line, a rippling dot grid | nothing |
| Each command: what it does | the finished picture, popped up over the speaker | nothing |
| Closing ask | the speaker | the ask as a label |

Captions are one word at a time, heavy capitals with a black edge, at one fixed spot low in the frame. A command is
one caption, written as typed ("/POSTER").

```sh
cp templates/chatgpt-visual-codes/example.json my-codes.json        # fill it in; the agent then runs the commands in ChatGPT (below)
npm run template chatgpt-visual-codes my-codes.json my-codes        # cuts the raw take, prepares the footage, writes the storyboard
npm run frames my-codes 0.5 2 3.5 5 -- --sheet            # check the layout
npm run make my-codes -- --scale 1                        # after the storyboard is approved
```

## The script it expects

1. **Hook**, about a second, running straight into the first command: "If you upload a photo and type…".
2. **Each command**, 4 to 6 s: "…type **slash** poster, it will turn your product photo into a street poster." Say the
   word "slash", then the command, then what it does in one sentence.
3. **Closing ask**, 3 to 5 s, its own sentence: "Comment CODES and I'll send you the full list." Optional.

"Slash" is what places each screen. When a command is not heard right, the build stops and prints the words with their
numbers and times: give that item `"at"` (the second "slash" is said) and `"words"` (how many words the command takes,
"slash" included).

## What you supply

- `video`: the raw recording. The template cuts it first (dead air, fillers, repeated takes, levelled to your voice
  level); `"cut": {"drop": "12-15", "keep": "3-4"}` passes word numbers to the cut. An already edited clip takes
  `"uncut": true`.
- `upload`: the picture the commands are run on. Best as a 9:16 picture (1080 x 1920, the product in the middle with
  room around it): results tend to come back in the shape of the upload, and every result has to be 9:16.
- Per item: `command` as typed. The result pictures are **not** something the user supplies: the agent makes them (next
  section).
- `title` and `cta.lines`: the two labels.
- `"ownText": true` when the recording already has its own labels and captions in the picture (recorded or exported
  with text on): no label is added, and the captions run only while the app or a picture covers the clip's own.
  `"captionAt"` (the caption's bottom edge, y px) lines them up with the clip's. Look at a frame of the raw take first.

## Getting the results (the agent does this, not the user)

Every result on screen is the picture ChatGPT really gave back for that command on the `upload` picture. The agent
running this template gets them itself, in the browser it controls, before the build. Do not ask the user to run the
commands, and do not hand them a to-do list.

1. Tell the user in one line that you are about to run the commands in ChatGPT in their browser: it uses their
   ChatGPT account and image quota, and saves one picture per command. Then go ahead. Stop only if ChatGPT is not signed
   in (ask them to sign in; never type a password) or the image limit is reached (say how many are left to do).
2. Open chatgpt.com. For each item, in the order of the spec: start a **new chat**, attach the `upload` picture, type
   the command exactly as the spec has it (`/poster`, nothing added), send, and wait until the picture is finished.
3. **Every result is 9:16**, upright like the video, so each one fills the same frame. Get that shape from ChatGPT
   itself, in this order, stopping at the first that works:
   - Attach a 9:16 `upload` picture (see "What you supply"): the result usually keeps the shape of what it was given.
   - When it does not (about one in three), open the finished picture with Edit, then Resize, then Story 9:16. That
     sends "Make the aspect ratio 9:16" as a second message in the same chat; typing that message does the same.
     Keep the picture from that reply.
   The video still shows only the command being typed. Never crop, pad or stretch a result yourself.
4. Save the picture as `results/<nn>-<command>.png` beside the spec (`results/01-poster.png`; jpg and webp work too).
   The build finds it there; an item may name another file with `"result"`.
5. Look at each picture next to the item's `does` and what the script says. When it does not show that, run the command
   once more in a new chat. When it still does not, tell the user what came back and let them choose: change the line
   in the script, change the command, or drop the item. Never fix it by editing the picture.
6. Run the build. It stops and lists what is missing, with the path each file belongs at, until every result is there,
   and it stops on any result that is not 9:16 (within 4%), giving its size. `"anyShape": true` in the spec turns that
   check off, only when the user asks for other shapes.

Rules:

- **Only real results.** Never make one with another image model, never reuse a picture from another video, never
  show a result the command did not produce. A command that gives nothing usable is cut from the video.
- **Run them before the take when you can.** The commands are plain text the app interprets, not built-in features,
  so what comes back varies. Results first, then a script that describes what they really show.
- **Name a command after the picture it makes.** A bare topic word gets a question back instead of a picture
  (`/ingredients`: "an image, or a list?"); a name that ends in a picture word gets the picture (`/ingredientshot`,
  `/heroshot`, `/adset`, `/flatlay`). Try a command before it goes into a script.
- **Read every word in a result.** Pictures with text (graphics, ads) can carry claims nobody made ("results in one
  week"). Do not use those; run the command again or pick another.
- **Leave the account as you found it.** Use new chats only. Do not open, read or delete other conversations, do not
  change settings, and keep nothing from the account (names, suggestions, other chats) in the project.

## Recording

The label sits at y 240 to 430. Leave room above your head for it (the top of your hair at about a quarter of the way
down the frame); the build warns when the label would sit on your forehead. The phone screen and the pictures cover the
face while they are up: that is the format, and the quality check notes it (`overlay-on-face`).

## The rules

- **One command, three beats.** Typed while it is said, sent as the sentence turns to what it does ("it will…"), and
  the picture lands about a second later on a word (`WAIT` in `build.mjs`). `resultAt` or `resultSays` moves it.
- **Hard cuts.** The screen cuts in whole where the command's sentence starts and swaps to the chat in one frame, like
  a screen recording. Only the picture moves: it pops to full size in five frames.
- **The picture stays** until the next command's sentence starts, or the closing ask.
- **Every picture is 9:16** and sits in the same frame (x 90, y 180, 900 x 1600): most of the screen, with the
  caption line across its lower part. Its edges run past the app safe zone; keep what must be read away from them. `"result": {x, y, width, height}` moves the frame.
- **The speaker between commands** is off by default: a picture cuts straight to the next screen. `"faceBetween": 0.7`
  brings the speaker back for at least that long between two commands: the picture ends that much sooner and the next
  screen waits until just before "slash". Under about half a second it reads as a flicker.
- **The first screen** lands just before the word "type", never in the first half second: the label and the face get a beat.
- **Captions at one spot**, one word at a time, all the way through, over the app and the pictures too.
- **Labels are still.** The hook label is on screen from frame 0 to the first screen; the ask label from the closing
  ask to the end.
- **Sounds follow the picture**: keys while typing, a pop on the send, a fast whoosh under each picture.
- **Pace.** 4 to 6 s a command; the build warns past 8 s, or when a picture gets under 0.6 s.

The app screen's top bar and keyboard run past the app safe zone (the quality check warns): they are furniture. What
has to be read (the command as typed, the message, the caption) is inside it. `"screen": {"y": 230, "width": 700}`
makes the phone smaller if everything must stay inside.
