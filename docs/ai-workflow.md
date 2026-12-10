# AI-powered workflow: how Skyline Reflex was built

This is the case study for the "Best AI-Powered Workflow Story" bonus.

## Tools and what each did

| Tool | What it did |
| --- | --- |
| **Claude Code** (Anthropic's AI coding agent) | Read the hackathon brief, proposed the design, and wrote the game, the tests, the recorder and the docs, step by step. Between steps it ran the tests and played the game in a browser. |
| **WebStorm 2026.3.1** (JetBrains) | The project's IDE setup: `.idea/` with **Booth server** and **All tests** run configurations. Its headless code inspector reviewed every file. |
| **Node.js test runner** | 18 tests, including a soak test of 1,000 sessions. |
| **Headless Chrome + ffmpeg** | Recorded the demo video from the real game code. |

## What worked

**1. Design for testing, so the AI's work could be checked.** The first decision was to keep all game logic out of the page: `session.js` is a pure state machine that takes `tick` and `click` events. Because of that, the agent could write tests that play entire one-minute sessions in milliseconds with scripted players. That is how "booth-ready" was proven rather than assumed: the soak test runs 1,000 back-to-back sessions and checks every reset.

**2. Play it for real, then fix what the numbers hide.** All tests passed on the first run. Then the agent played a real session in a browser with real pointer events, and the results screen showed Flick at 10,847 points against 1,698 for React. The tests proved the scoring was consistent but not that it was fair. The scoring curves were rebalanced so each round is worth a similar amount.

**3. WebStorm inspections as a second reviewer.** WebStorm's inspector found 18 items across 6 inspections:
- 4 places where the AI-written code passed callbacks whose return types didn't match the inferred `void` defaults. Fixed with a JSDoc typedef.
- 3 unused symbols, which were removed.

The other 11 were checked and kept, with reasons, in [webstorm-inspections.md](webstorm-inspections.md). A second run confirmed the fixes. Running the IDE's inspector after an AI agent writes code is a cheap way to catch slips that tests don't.

**4. A reproducible demo video.** Instead of screen-capturing a live session, `web/record.html` runs the real game code on a fake clock with a scripted player and a visible cursor. `tools/record.mjs` pulls each frame through Chrome's DevTools protocol into ffmpeg. The footage is smooth, identical on every run, and shows exactly the code in the repository.

## What I would do differently

- Open the project in WebStorm from day one and use its test runner and debugger while writing, not only its inspector at the end.
- Try JetBrains Junie or Air on the same tasks to compare them with the agent used here.
