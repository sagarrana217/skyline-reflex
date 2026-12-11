# Skyline Reflex

A one-minute, mouse-only aim and reaction game for esports event booths, with an offline second-screen leaderboard.

Entry for the **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026**, Category 3 (Event Mini Game). Built with **WebStorm**.

**Play it in your browser:** https://sagarrana217.github.io/skyline-reflex/ (open [board.html](https://sagarrana217.github.io/skyline-reflex/board.html) in a second window of the same browser for the leaderboard). The site is deployed from `web/` by GitHub Actions after the tests pass.

![Results screen](docs/screens/game-results.jpg)

## How it plays

Click anywhere to start. After a 3-second countdown there are three rounds, about 60 seconds of play in total:

| Round | What you do | Skill it trains |
| --- | --- | --- |
| **1 · Flick** (25 s) | One target at a time, each at least 220 px from the last. Faster hits score more; misses cost points. | Snapping to a target and stopping on it |
| **2 · React** (5 trials) | Wait for the panel to turn green, then click. Clicking early is a false start. | Visual reaction time |
| **3 · Track** (18 s) | Three small targets drift and bounce around. Hit as many as you can. | Tracking a moving target |

The results screen shows the total, a breakdown per round (hits, average and median ms, accuracy), a short profile such as "Flick specialist" or "Trigger happy", and a practice tip for the weakest skill. A top-10 score for the day lets the player enter initials with an on-screen keyboard, so a keyboard is never needed.

## Built for a booth

- **Mouse only, no tutorial.** Each round has a one-line intro card.
- **Resets cleanly.** The results screen returns to the attract screen after 15 s, or on the next click. An abandoned initials screen saves the score as `---` after 25 s. Staff can press **Esc** to return to the attract screen at any time, and **M** mutes the sound.
- **Offline leaderboard.** Scores are stored in the browser's local storage and kept per day (the top 200 runs, for 30 days), plus an all-time top 10. Open `board.html` on a second monitor: it updates instantly when a game ends (BroadcastChannel), with a storage event and polling as fallbacks. **Ctrl+Alt+L** on the board page opens a staff panel to export a CSV or clear today's board.
- **No network and no dependencies.** It's plain JavaScript modules, Canvas 2D and synthesized WebAudio sounds. The only external program needed is Node.js, to serve the files.
- **Scales to any screen.** It uses a 1600x900 logical play field, letterboxed to fit.

## Run it

```
node server.mjs        # or: npm start
```

Open http://127.0.0.1:5179/ on the booth PC (use full screen, F11). Open http://127.0.0.1:5179/board.html in a second window on the second monitor.

Both pages must be served from the same origin so they share the leaderboard. Use the included server rather than opening the files directly.

## Test

```
npm test               # node --test, 18 tests
```

The game logic (`web/js/session.js`) is a pure state machine driven by `tick` and `click` events with a fake clock, so the tests play whole sessions with scripted players. The tests cover:
- the full loop: attract, countdown, three rounds, results, back to attract
- session length (about a minute)
- that faster, cleaner play scores higher
- false starts, and that a round score can never go negative
- the minimum flick jump distance
- that clicks are ignored during intros
- initials entry, including the timeout
- the staff reset
- the leaderboard: ranking, new days, top-10 check, bad input, corrupted storage, pruning, CSV
- that the server refuses paths outside `web/`
- a **soak test of 1,000 back-to-back sessions**, checking every reset and that storage stops growing at the cap

## JetBrains tools

**WebStorm 2026.3.1:**
- The project is a WebStorm project. `.idea/` is committed, with two run configurations: **Booth server** (`npm start`) and **All tests** (`npm test`).
- WebStorm's code inspector (`inspect.bat`) checked the whole project. It found 18 issues; the real ones were fixed and the second run is clean on them. The details are in [docs/webstorm-inspections.md](docs/webstorm-inspections.md).

How AI was used is described in [docs/ai-workflow.md](docs/ai-workflow.md).

## Project layout

```
web/index.html, web/js/main.js   booth page (canvas, pointer input, sound, leaderboard)
web/board.html                   second-screen leaderboard
web/js/session.js                game state machine (pure, tested)
web/js/scoring.js                scoring curves, summary, profile and tip
web/js/leaderboard.js            offline per-day leaderboard
web/js/render.js                 all drawing (original shapes, no image assets)
web/record.html, tools/          deterministic demo recorder used for the video and screenshots
server.mjs                       zero-dependency static server
tests/                           node --test suites
docs/                            methodology, WebStorm inspections, AI workflow, write-up, screenshots
```

## Originality

All names, artwork (drawn in code) and sounds (synthesized) are original. No Riot Games or other third-party game content is used. There are no Cloud9 or JetBrains logos in the game.

## Licence

MIT, Copyright (c) 2026 Sagar Rana. See [LICENSE](LICENSE).
