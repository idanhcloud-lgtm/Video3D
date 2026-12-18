---
name: video-2-5d
description: Make one Vietnamese vertical TikTok video (1080x1920) in the user's "2.5D" style in the Remotion project Video3D: flat cut-out PNGs (ChatGPT image sheets on #00FF00) placed in CSS 3D space with studio backgrounds, big titles, chips, light sweeps and one-line karaoke subtitles, synced to the user's own voice; optionally real downloaded 3D models rendered sharp on a transparent background with camera moves. Use when the user sends a voice file and says "dựng 2,5D", asks for a 2.5D script, a competitor-clip remake "để mình dựng 2,5D", or wants to mix 3D into the 2.5D frame. Not for the full Blender 3D explainers (tiktok-3d-explainer) or the "lắp ráp" body/object series.
---

# Video 2.5D (Remotion, cut-out sprites + optional real 3D)

Reply in Vietnamese and call the user "anh". Project: `C:\Users\iDanh PC\Documents\Claude Code _ Video 3D\Video3D`.
Copies of the key files are in `files/` next to this SKILL.md, for reference or to rebuild the toolkit somewhere else.

## 0. Before anything
- Pick a short slug (e.g. `ghep25`) and check it is free: `ls public/voice src/data src/scenes tools | grep -i <slug>`.
- Exports go to `out/videos/YYYY-MM-DD/`.

## 1. Script (when asked)
- **Bike channel** formula: a question riders argue about → look inside → được gì / mất gì → vote "gõ 1 / gõ 2", about 40 s. No "lắp ráp" format on the bike channel.
- **Hook:** go straight to the point (a number or a paradox) in the first sentence; fast and loud.
- **Sales/cart scripts:** no downsides, no doubtful hooks; lead with the real benefit.
- **Competitor remake:** transcribe the clip with Whisper first. Then change the angle, metaphors and sentence shapes, and list the competitor phrases to avoid in the script file.
- **Medical/technical claims:** hedge them ("có thể", "chừng"), no death rates, and put the sources in the script file.
- **Comment bubbles** are questions, not invented quotes.
- When the user questions a choice, explain the reason before rewriting; the first pick may be what they want.
- Give the user a copy-ready spoken text, without tags.

## 2. Voice
- The user sends an mp3. Keep the original at `out/voice_orig/<slug>_orig.mp3`.
- Speed it up as asked: `ffmpeg -i in.mp3 -af atempo=1.2 public/voice/<slug>.mp3`. x1.1 and x1.2 are common; send both when asked.
- **Align:** copy a `tools/align_<old>.py` (e.g. `align_ghep25.py`), paste the SUBS list (id + text, one short line each), then run from `tools/`:
  `PYTHONIOENCODING=utf-8 ../.venv/Scripts/python align_<slug>.py` → writes `src/data/<slug>Voice.json`. Each phrase has `start`, `end` and per-word `words` times.
- **Whisper hallucination:** if Whisper invents text (e.g. "Hãy subscribe cho kênh…"), re-hear that span with `phrase_pass(t0, t1)` and `patch_cache(...)` from `tools/whisper_align.py`. Check the match count it prints.

## 3. Sprites (ChatGPT in the user's Chrome)
- Open chatgpt.com in a new tab (Claude in Chrome tools).
- Prompt for 6 objects per image: "vertical 2:3, flat pure green #00FF00 background, no shadow, no floor, glossy 3D render, 2-column x 3-row grid, wide gaps, nothing cut off, no text".
- Insert long prompts with JS: `document.querySelector('[contenteditable="true"]')` + `document.execCommand('insertText', false, p)`, then press Enter.
- **Download:** fetch the last `img` with `naturalWidth > 600` as a blob and click an `<a download>`. It lands in `Downloads`; move it to `public/<slug>/src/`.
- **Cut:** `python tools/green_cut.py public/<slug>/src/sheetA.png public/<slug> name1 … name6 --rows 3`. If it reports more objects than names, look at the sheet.
- **Sizes:** write `src/data/<slug>Sprites.json` as `{name: [w, h]}` from the PNGs.
- Check each cut-out against the script (e.g. a fuel-injected engine must not have a carburettor).
- **Bikes:** use real photos (the user's own if sent). Vary bike colours between videos.
- Close the Chrome tab when done.

## 4. Scene (`src/scenes/<Name>25.tsx`)
Copy the newest scene (`Ghep25.tsx` / `Xethai25.tsx`) and change the shots. The toolkit is `src/common/Fx25.tsx`:
- `Bg` looks: dark, white, blue, orange, red, pink, navy. Switch the look per idea.
- `Stage` (CSS 3D, push-in), `Sprite`/`P` (sweep, shadow, filter, rz, z), `Title` (mask-reveal words), `Pill` (chips).
- Helpers: `key`, `io`, `out`, `back`, `clamp`, `lin`.
- **Shot table:** a `CUT` map of shot id → `at('<phraseId>') - 0.02`. `Shot` takes wipe (`circle | left | up | fade`), a titles array `[t0, text, size, tone]` and children.
- **Subtitles:** `<Subtitle t phrases upcoming="#dfe4ea" />`. One line, no grey bar behind it. Keep the `GLUE` map empty unless a name must stay on one line.
- **Layout rules:**
  - The real subject stays big and central; metaphor objects stay small.
  - Text never sits on the main object; measure it on stills.
  - All text at least 80 px from the screen edges; long chips wrap.
  - No white flash overlays.
- **Register** in `src/Root.tsx`: import plus a `<Composition id=… durationInFrames={DURATION} …/>`.
- **Type-check:** `npx tsc --noEmit -p .`

## 5. Sound bed (`tools/<slug>_audio.py`, copy `ghep25_audio.py`)
- A quiet pad plus sounds on events only: thud, tick, pop, shine, heartbeat…
- **Never** a steady kick drum or running plucked notes under the voice.
- Whooshes only on big story turns, about 1 per 15 s.
- Output goes to `public/audio/<slug>_bed.wav`, which the scene plays under the voice.
- For sound complaints, send numbered stems first (`--stems`, `--mute name,…`).

## 6. Check stills, then export
- **Stills:**
  1. `node tools/stills.mjs <Comp> out/check/<slug>_stills 1.0,3.0,…` (one per shot).
  2. `python tools/stills_sheet.py out/check/<slug>_stills out/check/<slug>_sheet.jpg 8`.
  3. Look at the sheet: overlaps, edges, sprites too big over text.
- **Disk space:** after every stills or render run, delete `$TEMP/remotion-webpack-bundle-*`. They filled C: before.
- **Render:** `npx remotion render <Comp> raw.mp4`.
- **Encode:**
  - Main file: `ffmpeg -i raw.mp4 -c:v libx264 -crf 19 -preset slow -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k -movflags +faststart <name>-tiktok.mp4`.
  - Phone copy `_xem.mp4`: `-vf scale=720:-2 -crf 26`, under 30 MB.
- **Check the final MP4 before sending:**
  - decode: `ffmpeg -v error -i f -f null -`
  - loudness about −14 LUFS (`ebur128`)
  - YAVG jump scan with `signalstats`: no single-frame flashes; big jumps only at intended white-set cuts
  - contact sheet `fps=0.5,scale=270:480,tile=8x3`
- **Deliverables:** write `<name>-tiktok_mota.md` (description + hashtags + notes) and send the `_xem`, full file and `_mota` with SendUserFile.

## 7. Optional: real 3D inside the 2.5D frame
The user wants 3D that looks real and is as sharp as 2.5D, not the clay/toy style.
- **Models:** use downloaded glb files, not self-modelled ones. Good ones are in `blender/assets/xquang/` (caliper, muffler cut-away, spark plug). The throttle, gearbox and piston glbs have no materials.
- **Render:** `tools/combo3d_shot.py` (Blender 5.2, `-b --python … -- <shot> <outdir> [--preview] [--keys] [--spp 40]`).
  - Output: transparent PNGs at full 1080x1920, 30 fps.
  - Sharpness settings: OIDN with albedo+normal, filter 0.8, no DOF, no motion blur, no bloom, Standard view.
  - The light rig turns with the camera; a strip light sweeps across once per shot.
- **Camera moves:** a part turning on a stand is boring. Use macro slide → pull back, low-angle rise, dive into the detail, whip orbit to a 3/4 hero.
  - Preview the key poses with `--keys --preview` first.
  - Full shots take about 15–25 s per frame each; render in the background.
- **Composite:** `src/scenes/Combo3D2.tsx` shows the pattern: hard cuts with a punch-in, and the 3D layer masked to y 360–1240 so titles and subtitles never sit on the part. Accents like shake, red glow, chips and smoke are done in 2.5D.
- **Why the old 3D looked soft:** 67 % resolution, 16–32 samples with denoise, bloom, DOF and motion blur.
