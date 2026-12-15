# Mesa Nights · concert venue (v1)

A single-user WebXR concert hall for Josh's Meta Quest 2. You stand on the floor of a low-poly Mesa Nights venue, facing a big curved stage screen that plays the show, with placeholder crowd figures around you. This is step 1 of the "watch concerts together in VR" idea.

**Live:** https://azweezey.github.io/mesa-concert/

Open it in the Meta Quest Browser and tap **enter VR**. On desktop, tap **play on desktop** to preview (drag to look, scroll to zoom).

## Controls (Quest 2)

| Action | Controllers | Hands |
|---|---|---|
| Teleport | Push thumbstick forward to aim the gold arc, release to jump. Or point at the floor and pull the trigger. | Point at the floor and pinch. |
| Turn | Flick thumbstick left/right for a 45° snap turn. | Turn your body. |
| Play / pause, restart | Point at the gold floating buttons (low, slightly right) and pull the trigger. | Pinch the button, or point and pinch. |

Teleport only lands inside the crowd floor area. You start mid-floor facing the stage. Nothing moves the camera for you.

Desktop: **play on desktop**, then the bottom **pause** / **restart** buttons (or spacebar). Esc brings the start card back.

## Swap the show video

Edit one line at the top of `main.js`:

```js
const SHOW_VIDEO = 'media/show.mp4';
```

Put the new file in `media/` (H.264 + AAC MP4; 720p keeps the Quest 2 happy) and push. Future real footage goes in `footage/`. Use 1280x720, and keep the file small.

The current `media/show.mp4` is a **placeholder**: a 60-second, 1280x720, 30fps gold-on-night-blue waveform/spectrum visualizer of Josh's own track "Show Me on the Floor" (Mesa Nights, *2AM on Main Street*), with that track's audio. It loops. Sound comes from the stage through positional audio.

## What's placeholder

- The **crowd figures** (9 capsule-and-sphere silhouettes with a small idle bob) are stand-ins marking where other real users will be. They are not people.
- The **show video** is a visualizer, not concert footage.

## Performance notes

About 18 draw calls and about 3.2k triangles. Two realtime lights (hemisphere + directional), no shadows, no post-processing. Foveation is set to 1 (maximum) for the Quest 2.

## Roadmap

1. **v1 (this):** single-user venue, placeholder show, placeholder crowd. Done, awaiting headset check.
2. Swap in real Mesa Nights performance footage (locked-off wide shot of the duo, no crowd). Remove any crowd from footage and add depth so the stage feels 3D rather than flat.
3. Multiplayer: join from one link, see other users as avatars in the crowd.
4. Opt-in proximity voice chat, with mute and block.
5. Music-taste matching: pick genres on join, get nudged toward people with similar taste, plus a "say hi" button.

Multiplayer and voice need a small realtime server. Free tiers can cover testing; nothing paid gets signed up for without Josh's OK.

Footage rights: only Mesa Nights' own performances or clearly licensed / public-domain footage. Other artists' concert videos need permission before anyone else can watch them.

## Status

The live URL, files, and desktop preview are checked. **The headset experience is not verified yet.** Only Josh in the Quest 2 can confirm VR entry, teleport, snap turn, buttons, hands, and audio.

## Files

- `index.html`: page, start card, import map (three.js 0.187.0 from jsDelivr)
- `main.js`: venue, video, controls
- `media/show.mp4`: placeholder show
- `proof/`: desktop verification screenshot
- `qr.png`: QR code for the live URL
