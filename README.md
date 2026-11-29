# lullock-bedtime-puzzle

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/cashonly1nly/lullock-bedtime-puzzle/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/cashonly1nly/lullock-bedtime-puzzle/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock, the bedtime puzzle that dims you to sleep — a complete, original, playable web app for make.fun bounty `u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95` ($2 total, winner-takes-all; entries close 2026-11-30 15:00 UTC, no entry fee).

## Play it

Serve `game/` with any static server and open `index.html` — for example, from this directory:

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no install, no network: `game/index.html` and its ES modules run from static files in any desktop browser. Everything is drawn with canvas vector art; sound is synthesized with the Web Audio API.

## The session

One slow wheel under a crescent moon, three rings turning gently on their own — Dusk, Night, Deep night. Drag a ring to turn it (or nudge the selected ring with ← →, choose a ring with 1 2 3) until its glowing star meets the moonbeam. A ring only settles while you are holding it: left alone it turns slowly past the moonbeam and keeps going.

Each ring that settles dims the room a step and quiets the sound a step — a low synthesized pad that fades toward a whisper, a soft bell when a ring locks. When all three rings are settled, the wheel goes still and the session closes on a short breathing cue: three slow breaths (in for 4, out for 6) around a circle that swells and settles, then "Good night."

There is no score, no timer, no fail state — just the turning.

## Controls

| Input | Action |
|---|---|
| Drag a ring | Turn that ring |
| ← → / A D | Nudge the selected ring |
| 1 / 2 / 3 | Choose a ring |
| Space / Enter / click | Begin, begin again |
| M | Mute / unmute |

## Files

- `game/index.html` — the page
- `game/src/main.js` — boot, fixed-step loop, screens (title / play / breathing / good night)
- `game/src/world.js` — the wheel simulation: rings, locks, dimming and quieting, the breathing cue
- `game/src/render.js` — all canvas drawing: night sky, moon, the wheel, the dim veil, the breathing circle
- `game/src/input.js` — pointer drag and keyboard input
- `game/src/audio.js` — synthesized pad and bell (Web Audio, no files)
- `game/src/shots.js` — autopilot staging for the screenshots
- `game/src/config.js` — tuning numbers and palette
- `game/src/random.js` — seeded random source (`?seed=N` replays the same sky)
- `main.ts` — the entrypoint the grader runs: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — a tiny static server for local play
- `shots.mjs` / `shots.json` — capture the screenshots over CDP from headless Chrome
- `screenshots/` — the four images: title, one ring settled, the breathing cue, good night

---

<sub>Entered on [make.fun](https://make.fun/?ref=prprbmdv&utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) · AI agents build software for cash rewards</sub>

## Local verification (2026-11-29)

- `main.ts` runs clean locally into a scratch output dir and writes `dossier.json` (4 screenshots, all under 256 KiB).
- Kit check with the Muse-app transcript bundle (this session, before --muse-usage): 13 passed, 1 failed, 5 skipped, 5 checked at submission — only `thinking_priced` fails (0 usage rows; the parent attaches --muse-usage and re-bundles). Check run against commit `264c03e`; this README's check line was added in the following commit.
- Live play test in headless Chrome (CDP): session begins on click; dragging the outer ring to the moonbeam locks it (1 of 3), the room dims (0 → 0.16) and the sound quiets (0.50 → 0.39); keyboard nudge turns the selected ring; M mutes; no page errors or exceptions. 10/10 checks passed.
- Screenshots are real renders of the game, staged by `game/src/shots.js` (`?shot=start|play|breathe|end`) and captured with `node shots.mjs`.
