# Skyline Reflex

**Elevator pitch (≤200 chars):** A one-minute, mouse-only booth game that tests the three aiming skills competitive players care about: flick, reaction and tracking. Offline second-screen leaderboard. Built with WebStorm.

## Inspiration

A booth queue is a perfect audience for a skill test: people are waiting, they're competitive, and they love comparing numbers. But a booth game also has to explain itself in one look, finish fast, and reset for the next person without anyone stepping in. I wanted a game that feels like an aim trainer, teaches you something about your own skills, and can run all day on one PC with no Wi-Fi.

## What it does

Click anywhere and the game runs for about a minute:

1. **Flick** (25 s): one target at a time, each at least 220 px from the last. Faster hits score more and misses cost points.
2. **React** (5 trials): wait for green, then click. Clicking early is a false start.
3. **Track** (18 s): three small targets drift and bounce. Hit as many as you can.

The results screen shows the total and a breakdown per skill: hits, average and median times, and accuracy. It also gives a profile ("Flick specialist", "Lightning reflexes", "Steady crosshair", "Trigger happy") and a practice tip for your weakest skill. A top-10 score of the day lets you enter initials with an on-screen keyboard, so the whole game is mouse only.

A second page, `board.html`, is a leaderboard for another monitor. It updates the moment a game ends, keeps a board per day plus an all-time top 10, and has a staff panel for CSV export.

## Built for booth use

- Resets itself: results go back to the attract screen after 15 s, an abandoned initials screen saves the score after 25 s, and staff can press Esc to reset at any time.
- Fully offline: static files plus a tiny Node server, with no dependencies. Scores are stored locally.
- A soak test plays **1,000 back-to-back sessions** with varied scripted players. It checks every reset, and that stored data stops growing at the daily cap.

## How I built it

Plain JavaScript modules, Canvas 2D, and sounds synthesized with WebAudio, so there are no image or audio files and all the art is original. The key decision was to keep the game logic in a **pure state machine** (`session.js`) driven by `tick` and `click` events. That let the tests play whole sessions on a fake clock in milliseconds. 18 tests cover the full loop, scoring, false starts, initials entry and its timeout, the leaderboard (ranking, new days, bad input, corrupted storage, CSV) and the server's path check.

**JetBrains tools:** WebStorm 2026.3.1.
- The repository is a WebStorm project. `.idea/` is committed with **Booth server** and **All tests** run configurations.
- WebStorm's code inspector reviewed every file and found 18 items. I fixed the real ones: callback types that didn't match their defaults, and unused symbols. I kept the rest with reasons, and a second inspection run confirmed the fixes. The details are in `docs/webstorm-inspections.md`.

**AI:** I used Claude Code as a coding agent to write the code, tests, recorder and docs. `docs/ai-workflow.md` covers that workflow.

The demo video is recorded from the real game code. A recorder page runs the game on a fake clock with a scripted player and a visible cursor, and each frame goes through Chrome's DevTools protocol into ffmpeg.

## Challenges

- **Fair scoring.** The first version passed every test, but when I played it, Flick scored about six times more than React. I rebalanced it so each round is worth a similar amount.
- **Never getting stuck.** A booth game can't wait forever for an abandoned initials screen, so every screen that waits for a player has a timeout.
- **Reliable tooling.** WebStorm's headless inspector left a stale lock file after its first run. I documented the workaround.

## Accomplishments

- A complete loop, from start through play to score and back, that a fan can learn in seconds.
- Per-skill feedback that gives players a reason to try again.
- Booth reliability proven by a soak test, not assumed.

## What I learned

Separating game logic from rendering makes a game testable, and testable makes it trustworthy at an event. Real play still catches things tests miss.

## What's next

- Difficulty presets for kids and pros.
- A "daily challenge" seed so everyone in a day gets the same target pattern.
- Gamepad support.

## Built with

JavaScript · HTML5 Canvas · Web Audio API · Node.js · WebStorm · Claude Code
