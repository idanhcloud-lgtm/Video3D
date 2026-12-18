---
name: video-2-5d
description: Make one Vietnamese vertical TikTok video (1080x1920) in the user's "2.5D" style in this repo: flat cut-out PNGs (ChatGPT image sheets on #00FF00) placed in CSS 3D space with studio backgrounds, big titles, chips, light sweeps and one-line karaoke subtitles, synced to the user's own voice. Use when the user sends a topic or a voice file for a 2.5D video, asks for a 2.5D script, or a competitor-clip remake "để mình dựng 2,5D". Cloud version: no real 3D inserts, no Whisper, no Chrome.
---

# Video 2.5D (Remotion, cut-out sprites), cloud workflow

Reply in Vietnamese and call the user "anh". The original Windows skill is in `templates/video-2-5d/SKILL_goc.md`.

Workflow agreed with the user (2026-12-18):
1. User sends a topic → Claude writes the script.
2. User records the voice from that script and sends the mp3.
3. Claude writes ChatGPT prompts for the sprite sheets → user makes the images in ChatGPT and sends them back.
4. Claude cuts sprites, builds the scene, sound bed, checks stills, exports.
No real 3D inserts. Videos and stills are not committed (`out/` is ignored); send them with SendUserFile.

## 0. Setup
- Pick a short slug (e.g. `ghep25`) and check it is free: `ls public/voice src/data src/scenes tools | grep -i <slug>`.
- Python is `.venv/bin/python` (numpy, scipy, pillow). Shared sprites for every video live in `public/common25/` (sizes in `src/data/common25Sprites.json`). Exports go to `out/videos/YYYY-MM-DD/`.

## 1. Script
- **Bike channel**: a question riders argue about → look inside → được gì / mất gì → vote "gõ 1 / gõ 2", about 40 s. No "lắp ráp" format.
- **Hook**: straight to the point (a number or a paradox) in the first sentence.
- **Sales/cart scripts**: no downsides, no doubtful hooks; lead with the real benefit.
- **Competitor remake**: the clip cannot be transcribed here (no Whisper); ask the user for the text. Change angle, metaphors and sentence shapes; list the competitor phrases to avoid.
- **Medical/technical claims**: hedge ("có thể", "chừng"), no death rates, sources in the script file.
- **Comment bubbles** are questions, not invented quotes.
- When the user questions a choice, explain the reason before rewriting.
- Save the script as `scripts/<slug>.md` and give the user a copy-ready spoken text without tags. Split it already into short subtitle lines, because the user must read exactly that text (alignment depends on it).

## 2. Sprite prompts for ChatGPT (send with the script)
- One prompt per sheet, 6 objects each, listing the objects in reading order (row by row, left to right):
  "Vertical 2:3 image, flat pure green #00FF00 background, no shadow, no floor, glossy 3D render, 2-column x 3-row grid, wide gaps between objects, nothing cut off, no text. Objects: 1 …, 2 …, 3 …, 4 …, 5 …, 6 …"
- Check each object against the script (e.g. a fuel-injected engine has no carburettor).
- **Bikes**: ask for the user's real photos. Vary bike colours between videos.

## 3. Voice and alignment
- Keep the original at `out/voice_orig/<slug>_orig.mp3`; speed up as asked: `ffmpeg -i in.mp3 -af atempo=1.2 public/voice/<slug>.mp3` (x1.1 / x1.2 common).
- Copy `templates/video-2-5d/tools/align_template.py` to `tools/align_<slug>.py`, paste SUBS (id + text, one short line each, exactly as spoken), run `.venv/bin/python tools/align_<slug>.py` → `src/data/<slug>Voice.json`.
- `tools/syllable_align.py` counts one loudness peak per syllable. It prints peaks vs words: more than about 10 % off means the voice differs from SUBS (ad-lib, skipped words). Listen around the bad lines and fix SUBS to match what was said; `prominence`/`min_gap` can be tuned.
- Spot-check timing on stills at a few word starts.

## 4. Sprites
- Put the user's sheets in `public/<slug>/src/`.
- Cut: `.venv/bin/python tools/green_cut.py public/<slug>/src/sheetA.png public/<slug> name1 … name6 --rows 3`. If it reports more objects than names, look at the sheet.
- Sizes: write `src/data/<slug>Sprites.json` as `{name: [w, h]}` from the PNGs.

## 5. Scene (`src/scenes/<Name>25.tsx`)
Copy `templates/video-2-5d/scenes/Ghep25.tsx` or `Xethai25.tsx` and change the shots. Toolkit `src/common/Fx25.tsx`:
- `Bg` looks: dark, white, blue, orange, red, pink, navy. Switch the look per idea.
- `Stage` (CSS 3D, push-in), `Sprite`/`P` (sweep, shadow, filter, rz, z), `Title` (mask-reveal words), `Pill` (chips).
- Helpers: `key`, `io`, `out`, `back`, `clamp`, `lin`, `vis`.
- Shot table: `CUT` map of shot id → `at('<phraseId>') - 0.02`. `Shot` takes wipe (`circle | left | up | fade`), titles `[t0, text, size, tone]` and children.
- Subtitles: `<Subtitle t phrases upcoming="#dfe4ea" />` (`src/common/Captions.tsx`). One line, no grey bar. Keep `GLUE` empty unless a name must stay on one line.
- Layout: real subject big and central, metaphor objects small; text never on the main object; all text ≥ 80 px from edges; long chips wrap; no white flash overlays.
- **Depth kit** (makes cut-outs read as 3D; use it in most shots):
  - Camera drift: `Shot drift={40-70}` slides the camera across the shot; with sprites at different `z` this gives real parallax. Push-in alone looks flat.
  - Debris: `Shot debris={2}` adds floating small parts from `public/common25/` (nut, washer, bolt, spring, bushing, o-ring): far ones hazy, near ones big and blurred. Keep near ones out of the subtitle band (done in `Debris`).
  - `rim={0.4-0.7}` on `Sprite`/`P`: warm edge light top-left, cool fill bottom-right.
  - `Contact` under objects standing on a floor (white looks with `floorY`); `lift` shrinks it when the object rises.
  - `dof(z, focus)` returns blur + haze for a sprite at depth z.
  - `Turn`: turntable from photos of one object at several angles (`public/common25/noi0..noi90` = front pulley at 0/30/60/90 deg). Ask ChatGPT for "the SAME object shown 4 times: front, 30, 60, exact side, identical design and lighting".
- **3D relief from a sprite** (three.js, `src/common/DepthCard.tsx`) for 2-4 key shots of solid objects (pulleys, gauges, nozzles, sprockets; not chains, springs or whole bikes):
  - Maps: `.venv/bin/python tools/depth_card.py <sheet.png> public/<slug> <same names as green_cut> --rows N [--depth <sheet_depth.png>]`. The optional depth sheet comes from ChatGPT: upload the same sheet with "Create a grayscale depth map of this exact image, same size and same object positions. White = closest, black = farthest, background pure black." It returns a shaded clay render, so only its fine detail is used.
  - Use: `Card3D` in `src/scenes/Curoa25.tsx` (put it in the Shot's `over`, it fades with the shot). Animate `yaw` within about +-0.5 rad and sweep `light`; anything that must sit on top of the object goes after it in `over`.
  - Cost: about 0.5 s per frame on the cloud CPU for a shot with one card.
- Register in `src/Root.tsx` (import + `<Composition id=… durationInFrames={DURATION} fps={30} width={1080} height={1920} …/>`). Type-check: `npx tsc --noEmit -p .`

## 6. Sound bed
- Copy `tools/audio25_template.py` to `tools/<slug>_audio.py`, change the voice JSON path, output name and the event list.
- Quiet pad plus sounds on events only (thud, tick, pop, shine, heartbeat…). Never a steady kick or running plucked notes. Whooshes only on big story turns, about 1 per 15 s.
- Output `public/audio/<slug>_bed.wav`. For sound complaints send numbered stems first (`--stems`, `--mute name,…`).

## 7. Stills, export, checks
- Stills: `node tools/stills.mjs <Comp> out/check/<slug>_stills 1.0,3.0,…` (one per shot), then `.venv/bin/python tools/stills_sheet.py out/check/<slug>_stills out/check/<slug>_sheet.jpg 8`. Look at the sheet: overlaps, edges, sprites over text. Send the sheet to the user before the full render.
- Render: `npx remotion render <Comp> out/raw/<slug>.mp4` (CPU, 4 cores: about 10–20 min for 40 s).
- Encode main: `ffmpeg -i raw.mp4 -c:v libx264 -crf 19 -preset slow -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k -movflags +faststart <name>-tiktok.mp4`
- Phone copy `_xem.mp4`: `-vf scale=720:-2 -crf 26`, under 30 MB.
- Check before sending: decode (`ffmpeg -v error -i f -f null -`), loudness about −14 LUFS (`ebur128`), YAVG jump scan with `signalstats` (no single-frame flashes), contact sheet `fps=0.5,scale=270:480,tile=8x3`.
- Deliverables: `<name>-tiktok_mota.md` (description + hashtags + notes); send `_xem`, full file and `_mota` with SendUserFile.
- Commit code, data JSON, sprites and voice; never commit `out/`.
