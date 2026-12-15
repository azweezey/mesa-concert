# Mesa Nights · concert venue (v1)

A single-user WebXR concert hall for Josh's Meta Quest 2. You stand on the floor of a low-poly Mesa Nights venue, facing a big curved stage screen that plays the show, with placeholder crowd figures around you. This is step 1 of the "watch concerts together in VR" idea.

**Live:** https://azweezey.github.io/mesa-concert/ (now showing the real stage clip)

Open it in the Meta Quest Browser and tap **enter VR**. On desktop, tap **play on desktop** to preview (drag to look, scroll to zoom).

## Controls (Quest 2)

| Action | Controllers | Hands |
|---|---|---|
| Teleport | Push thumbstick forward to aim the gold arc, release to jump. Or point at the floor and pull the trigger. | Point at the floor and pinch. |
| Turn | Flick thumbstick left/right for a 45° snap turn. | Turn your body. |
| Play / pause, restart | Point at the gold floating buttons (low, slightly right) and pull the trigger. | Pinch the button, or point and pinch. |

Teleport only lands inside the crowd floor area. You start mid-floor facing the stage. Nothing moves the camera for you.

Desktop: **play on desktop**, then the bottom **pause** / **restart** buttons (or spacebar). Esc brings the start card back.

## The show

The show is the **real Mesa Nights stage clip**: Josh and Bree performing "Show Me on the Floor", a locked-off wide shot of the duo on stage (Josh approved using his and Bree's likeness).

- `media/stage.mp4`: Quest-friendly copy. 1920x1080, 24 fps, H.264 High profile level 4.1, yuv420p, about 5.0 Mbps video, AAC 128k stereo, faststart, 83.3 s, 54.0 MB. It loops, and the sound comes from the stage through positional audio.
- The screen is 8 m x 4.5 m (16:9), the same aspect as the clip, so the picture isn't stretched.
- `media/stage-poster.jpg`: 1280x720 still made from the master still (same framing), shown on the screen before playback.
- The raw source footage stays local in `footage/`, which is gitignored and not published.
- The old visualizer placeholder `media/show.mp4` is still in `media/` but unused.

## Swap the show video

Edit the lines at the top of `main.js`:

```js
const SHOW_VIDEO = 'media/stage.mp4';
const SHOW_POSTER = 'media/stage-poster.jpg'; // '' = no poster
```

Put the new file in `media/` (H.264 + AAC MP4, 16:9) and push. Keep files under 100 MB (GitHub's limit).

## If it gets stuck loading

An inline non-module script shows a gold-bordered box at the top of the screen if a file fails to load or the script hits an error. If the venue hasn't started after 15 seconds, it shows a "Still loading after 15 seconds" message. The page uses plain ES modules plus an import map (supported in Chromium 89+), with no build step. Checked with esbuild: `main.js` and the three.js 0.187.0 files have no syntax newer than Chrome 89.

An inline polyfill (before the modules) adds `roundRect` to `CanvasRenderingContext2D`, `OffscreenCanvasRenderingContext2D` and `Path2D`, plus `Array.prototype.at`, `String.prototype.at`, `Object.hasOwn` and a basic `structuredClone`, for older Quest Browser builds (the label walk-through crashed there with `s.roundRect is not a function`). The venue itself doesn't draw with `roundRect`. Tested in headless Chromium with those APIs deleted before load: no errors.

## What's placeholder

- The **crowd figures** (9 capsule-and-sphere silhouettes with a small idle bob) are stand-ins marking where other real users will be. They are not people.

## Performance notes

About 18 draw calls and about 3.2k triangles. Two realtime lights (hemisphere + directional), no shadows, no post-processing. Foveation is set to 1 (maximum) for the Quest 2.

## Roadmap

1. **v1 (this):** single-user venue with the real stage clip and placeholder crowd. Built, awaiting headset check.
2. Depth treatment on the stage footage so it feels 3D rather than flat (the clip already has no crowd).
3. Multiplayer: join from one link, see other users as avatars in the crowd.
4. Opt-in proximity voice chat, with mute and block.
5. Music-taste matching: pick genres on join, get nudged toward people with similar taste, plus a "say hi" button.

Multiplayer and voice need a small realtime server. Free tiers can cover testing; nothing paid gets signed up for without Josh's OK.

Footage rights: only Mesa Nights' own performances or clearly licensed / public-domain footage. Other artists' concert videos need permission before anyone else can watch them.

## Status

The live URL, files, and desktop preview are checked. **The headset experience is not verified yet.** Only Josh in the Quest 2 can confirm VR entry, teleport, snap turn, buttons, hands, video playback, and audio.

## Files

- `index.html`: page, start card, import map (three.js 0.187.0 from jsDelivr), inline load-error watchdog
- `main.js`: venue, video, controls
- `media/stage.mp4`: the show (real stage clip, Quest-friendly copy)
- `media/stage-poster.jpg`: still shown before playback
- `media/show.mp4`: old visualizer placeholder (unused)
- `.gitignore`: keeps the raw `footage/` folder out of the repo
- `proof/`: desktop verification screenshot, error-overlay test
- `qr.png`: QR code for the live URL
