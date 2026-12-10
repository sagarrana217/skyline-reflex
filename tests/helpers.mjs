// Drive a session with a fake clock and a scripted "player".
import { createSession } from "../web/js/session.js";
import { COUNTDOWN_MS, ROUND_INTRO_MS, FLICK, REACTION, PRECISION } from "../web/js/config.js";

export function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

/**
 * Plays one full session. `skill` controls the scripted player:
 *   flickMs: time to hit each flick target; flickMissEvery: miss once every N targets (0 = never)
 *   reactMs: reaction time; falseStarts: how many trials to click early
 *   precisionEveryMs: click a moving target this often; precisionMissEvery
 */
export function playSession(game, start, skill = {}) {
  const k = { flickMs: 400, flickMissEvery: 0, reactMs: 260, falseStarts: 0, precisionEveryMs: 700, precisionMissEvery: 0, ...skill };
  let now = start;
  const step = (ms, dt = 16) => { const end = now + ms; while (now < end) { now = Math.min(end, now + dt); game.tick(now); } };
  game.click(0, 0, now);                              // attract -> countdown
  step(COUNTDOWN_MS + ROUND_INTRO_MS + 20);
  // flick round
  let n = 0;
  const flickEnd = game.state.phaseStart + FLICK.durationMs;
  while (game.state.phase === "flick" && now + k.flickMs < flickEnd) {
    step(k.flickMs);
    n++;
    if (k.flickMissEvery && n % k.flickMissEvery === 0) game.click(5, 5, now);
    const t = game.state.target;
    if (t && game.state.phase === "flick") game.click(t.x, t.y, now);
  }
  while (game.state.phase !== "reaction") step(50);
  // reaction round
  for (let i = 0; i < REACTION.trials; i++) {
    const t = game.state.trial;
    if (i < k.falseStarts) { game.click(800, 450, now + 10); now += 10; }
    else { step(Math.max(0, t.goAt - now)); step(k.reactMs); game.click(800, 450, now); }
    while (game.state.phase === "reaction" && game.state.trialIndex === i) step(20);
  }
  while (game.state.phase !== "precision") step(50);
  // precision round
  let m = 0;
  const pEnd = game.state.phaseStart + PRECISION.durationMs;
  while (game.state.phase === "precision" && now + k.precisionEveryMs < pEnd) {
    step(k.precisionEveryMs);
    m++;
    if (k.precisionMissEvery && m % k.precisionMissEvery === 0) { game.click(3, 3, now); continue; }
    const t = game.state.targets[0];
    if (t) game.click(t.x, t.y, now);
  }
  while (game.state.phase === "precision") step(50);
  return now;
}

export { createSession };
