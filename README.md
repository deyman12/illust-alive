# illust-alive

**Turn a still illustration into a living 2.5D animation — entirely in your
browser.** Upload an image, paint a hair mask, mark the eyes, and watch the
artwork sway, breathe, and blink. No server, no uploads: every pixel is
processed locally on your device, and the exported clip is recorded straight
from the canvas.

illust-alive is the web port of the hand-rolled 2.5D illustration animator
built for the
[lyric-motion-lab](https://github.com/deyman12/lyric-motion-lab) experiments
(originally Python + numpy/OpenCV). This is proof-of-concept v0: the manual
tools and the shader engine are in; machine-learning assistance is on the
roadmap.

## Quick start

- Requirements
  - Node.js 24 (any recent LTS works) and npm
  - A browser with WebGL2 (any current Chrome, Edge, Firefox, or Safari)
- Install and run the dev server
  - `npm install`
  - `npm run dev`
  - Open the URL Vite prints (usually `http://localhost:5173/illust-alive/`)
- Build for production
  - `npm run build` — static output in `dist/`
  - The build assumes it is served from `/illust-alive/` (the Vite `base`
    setting), matching GitHub Pages project sites
- Deployment
  - Pushes to `main` are built and deployed to GitHub Pages by the workflow
    in `.github/workflows/deploy.yml`
  - In the repo settings, set Pages → Build and deployment → Source to
    "GitHub Actions" once

## How to use the POC

- **Just want to see it work?** Press **Try Sample** on the empty stage
  (or at the top of the panel once an image is open): it loads a ready-made
  Kasane Teto example bundled in `public/sample/` — hair mask painted, eye
  points placed, and the "Override — Teto" preset applied — already
  animating, so you can export a clip or start tweaking immediately

1. **Open an image**
   - Drag and drop an illustration onto the stage, or use the "Open image"
     button
   - Working resolution is capped at 2048 px on the longest side; the
     original file is never modified or sent anywhere
2. **Paint the hair mask** (panel section 1)
   - Use the Brush to paint over the hair (and anything else that should
     sway: ribbons, loose sleeves, tails)
   - The Eraser removes paint; the brush size slider controls the brush
   - "Show mask overlay" tints the mask red so you can check coverage
   - Only the mask's vertical span matters for the motion model: the top of
     the painted region is treated as the roots, the bottom as the tips
3. **Mark the eyes** (panel section 2)
   - Switch to the Eyes tool and click once on each eye
   - Drag the numbered markers to fine-tune their positions
   - Adjust the eye radius so the guide circle roughly covers the eye plus
     eyelid
   - If the character's eyes are closed in the artwork, skip this step (or
     turn Blink off) — blinking is a squeeze around the markers, so markers
     on closed eyes would look wrong
4. **Direct the animation** (panel section 3)
   - Sway amount — how far the hair travels
   - Sway speed — how fast the wind blows
   - Gust amount — how strongly slow gusts swell and relax the motion
   - Breathing — strength of the subtle whole-image scale and bob
   - Pause the preview at any time to inspect a single moment
5. **Export a clip** (panel section 4)
   - Pick a format — **MP4** (H.264, plays anywhere) is the default where
     the browser can encode it, **WebM** is the fallback
   - Pick a length (3–15 s, default 5 s) and press "Record clip"
   - MP4 renders frame-by-frame at exact timestamps, so it takes a few
     seconds after you press record; WebM captures the live preview via
     `captureStream` + `MediaRecorder`, so keep the tab visible while it
     records
   - Download the resulting clip from the button that appears

## Architecture

- **Stack**
  - Vite + React + Tailwind CSS for the shell and editor UI
  - Raw WebGL2 for the render core — deliberately no three.js, so the engine
    stays a lean, auditable port of the Python math
  - No backend and no network calls: the built site is fully static and
    works offline once loaded
- **The displacement model**
  - The Python animator warped frames with `cv2.remap`: every output pixel
    sampled the source at a computed offset. The fragment shader in
    `src/gl/renderer.js` does exactly the same thing — the displayed colour
    is `texture(image, uv + offset(uv, t))` — except the GPU evaluates it
    for every pixel in parallel, in real time
  - Because every effect is a closed-form function of time, any frame can
    be rendered on its own; there is no simulation state to drift or crash
- **How each Python effect maps to the shader**
  - Hair sway (was: mesh warp with root→tip phase lag)
    - The painted mask is uploaded as a texture; its value weights the
      displacement per pixel
    - A per-pixel "depth" is derived from the mask's vertical bounds: 0 at
      the roots, 1 at the tips
    - Phase lag grows with depth, so the tips trail the roots; amplitude
      grows quadratically toward the tips
    - The wind is layered sine waves; a slow gust envelope (more layered
      sines) swells and relaxes the energy, scaled by the Gust slider
  - Blink (was: remap squeeze around detected eyes)
    - An analytic squeeze of `uv.y` toward each eye centre, with a smooth
      radial falloff set by the eye-radius slider
    - The blink envelope is computed on the CPU: one blink every ~3.4 s,
      closing over ~120 ms and reopening over ~120 ms
  - Breathing (was: per-frame scale and offset)
    - A global scale of ±0.4 % around the image centre plus a tiny vertical
      bob, both at ~0.25 Hz, applied to `uv` before anything else
  - Plate normalisation and layer splitting (Python pipeline stages)
    - Not in v0: the web tool works on a single flat image plus a painted
      mask instead of split layers. The mask is the one layer that matters
      for the signature sway effect
- **Editor state**
  - The mask lives in an offscreen grayscale canvas at working resolution
    and is re-uploaded as a texture as you paint
  - Eye positions are stored normalised (0..1), so they survive display
    resizing; the stage overlay is pure 2D canvas plus DOM markers
- **Export**
  - MP4 (H.264) via WebCodecs `VideoEncoder` + `mp4-muxer`: every frame is
    rendered explicitly at its exact timestamp (deterministic, exactly the
    chosen length) and muxed with fast-start so it streams from the first
    byte
  - WebM via `canvas.captureStream(30)` + `MediaRecorder`; VP9 is
    preferred, VP8 and plain WebM are fallbacks — used when the browser
    cannot encode H.264

## Roadmap

- **v0.1 — export and polish**
  - ~~MP4 export via WebCodecs + an MP4 muxer (WebM stays as fallback)~~ —
    done, MP4 is now the default export
  - Mask feathering control and a fill tool
  - Undo for mask strokes
- **v1 — manual-tool polish**
  - Multiple named masks (hair, clothes, accessories) with per-mask sway
    settings
  - Parallax: a second mask for foreground elements drifting against the
    background
  - Project save/load (image + masks + settings in one local file)
- **v2 — ML assist (still fully on-device)**
  - Anime character segmentation (ISNet-class model) via ONNX Runtime Web,
    proposing the hair/foreground masks automatically
  - Anime face detection proposing eye markers
  - Auto-proposals are always drafts: the manual tools remain the source of
    truth, and every proposal is correctable in seconds
- **v3 — optional self-trained hair segmentation**
  - A lightweight hair-specific segmentation model, if the v2 general model
    proves too coarse
  - Training data bootstrapped from a layer-decomposition pipeline
    (illustration → separated hair layer → image/mask pairs), so the dataset
    is produced by our own tooling rather than scraped

## Credits

- Web port of the hand-rolled 2.5D animator from
  [lyric-motion-lab](https://github.com/deyman12/lyric-motion-lab) — see that
  repo for the production notes, the failure reports, and the films the
  original Python version animated
- Built with Vite, React, Tailwind CSS, and raw WebGL2

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 deyman12 and brader.
Artwork you load into the tool is yours; the app never uploads, stores, or
claims anything about it.
