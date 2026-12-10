// Pure game logic. No DOM, no canvas, no real clock: the page feeds it
// {tick, now} and {click, x, y, now} events, and tests drive it the same way.
import { W, H, COUNTDOWN_MS, FLICK, REACTION, PRECISION, RESULTS_MS, ENTRY_MS, ROUND_INTRO_MS } from "./config.js";
import { flickPoints, reactionPoints, summarize } from "./scoring.js";
import { makeRng } from "./rng.js";

export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".split("");

/** On-screen initials keyboard layout (logical coordinates), shared with the renderer. */
export function keyboardLayout() {
  const keys = [];
  const cols = 12, size = 84, gap = 12;
  const x0 = (W - (cols * size + (cols - 1) * gap)) / 2, y0 = 430;
  LETTERS.forEach((ch, i) => {
    keys.push({ id: ch, label: ch, x: x0 + (i % cols) * (size + gap), y: y0 + Math.floor(i / cols) * (size + gap), w: size, h: size });
  });
  const y = y0 + 3 * (size + gap) + 10;
  keys.push({ id: "DEL", label: "⌫ Delete", x: W / 2 - 330, y, w: 300, h: 84 });
  keys.push({ id: "OK", label: "Save ✓", x: W / 2 + 30, y, w: 300, h: 84 });
  return keys;
}

const inRect = (k, x, y) => x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

function emptyStats() {
  return {
    flick: { hits: 0, misses: 0, points: 0, times: [] },
    reaction: { points: 0, times: [], falseStarts: 0, timeouts: 0 },
    precision: { hits: 0, misses: 0 },
  };
}

/**
 * @typedef {object} SessionOptions
 * @property {number} [seed] PRNG seed (target positions, reaction delays)
 * @property {(score: number) => boolean} [isTopTen] does this score earn initials entry?
 * @property {(entry: object) => (number|null|undefined)} [onFinish] stores a finished run, returns today's rank
 * @property {(kind: string) => void} [onSound] plays a sound effect
 */

/** @param {SessionOptions} [opts] */
export function createSession({ seed, isTopTen = () => false, onFinish = () => null, onSound = () => {} } = {}) {
  const rng = makeRng(seed ?? 1);
  let s;

  function reset(now = 0) {
    s = {
      phase: "attract", phaseStart: now, now,
      stats: emptyStats(), summary: null,
      target: null, targets: [], trial: null, trialIndex: 0, lastTarget: null,
      initials: "", entryDone: false, savedRank: null, effects: [],
    };
  }
  reset();

  const go = (phase, now) => { s.phase = phase; s.phaseStart = now; };
  const elapsed = (now) => now - s.phaseStart;

  function spawnFlick(now) {
    const m = FLICK.margin;
    let x, y, tries = 0;
    do {
      x = rng.range(m, W - m); y = rng.range(m + 60, H - m);
      tries++;
    } while (s.lastTarget && dist(x, y, s.lastTarget.x, s.lastTarget.y) < FLICK.minJumpPx && tries < 50);
    s.target = { x, y, r: FLICK.radius, born: now };
    s.lastTarget = { x, y };
  }

  function spawnPrecision(now) {
    const m = PRECISION.margin, sp = rng.range(PRECISION.minSpeed, PRECISION.maxSpeed), a = rng.range(0, Math.PI * 2);
    return { x: rng.range(m, W - m), y: rng.range(m + 60, H - m), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: PRECISION.radius, born: now };
  }

  function newTrial(now) {
    s.trial = { state: "wait", start: now, goAt: now + rng.range(REACTION.minDelayMs, REACTION.maxDelayMs), result: null, until: 0 };
  }

  function finish(now) {
    s.summary = summarize(s.stats);
    s.target = null; s.targets = [];
    go("results", now);
    s.entryDone = false; s.initials = ""; s.savedRank = null;
    if (s.summary.total > 0 && isTopTen(s.summary.total)) { go("entry", now); }
    else { s.savedRank = onFinish({ initials: "---", ...flat(s.summary) }); s.entryDone = true; }
  }

  function flat(sum) {
    return {
      score: sum.total, flickAvgMs: sum.flick.avgMs, flickAcc: sum.flick.accuracy,
      reactionMs: sum.reaction.medianMs, precisionHits: sum.precision.hits, tag: sum.tag.title,
    };
  }

  function saveEntry(now, initials) {
    s.savedRank = onFinish({ initials: initials || "---", ...flat(s.summary) });
    s.entryDone = true;
    go("results", now);
  }

  function tick(now) {
    const dt = Math.max(0, Math.min(100, now - s.now)) / 1000;
    s.now = now;
    s.effects = s.effects.filter((e) => now - e.t < 600);
    switch (s.phase) {
      case "countdown":
        if (elapsed(now) >= COUNTDOWN_MS) go("flickIntro", now);
        break;
      case "flickIntro":
        if (elapsed(now) >= ROUND_INTRO_MS) { go("flick", now); spawnFlick(now); }
        break;
      case "flick":
        if (elapsed(now) >= FLICK.durationMs) { s.target = null; go("reactionIntro", now); }
        break;
      case "reactionIntro":
        if (elapsed(now) >= ROUND_INTRO_MS) { go("reaction", now); s.trialIndex = 0; newTrial(now); }
        break;
      case "reaction": {
        const t = s.trial;
        if (t.state === "wait" && now >= t.goAt) { t.state = "go"; onSound("go"); }
        else if (t.state === "go" && now - t.goAt >= REACTION.timeoutMs) {
          t.state = "done"; t.result = { kind: "timeout" }; t.until = now + REACTION.feedbackMs; s.stats.reaction.timeouts++;
        } else if (t.state === "done" && now >= t.until) {
          s.trialIndex++;
          if (s.trialIndex >= REACTION.trials) { s.trial = null; go("precisionIntro", now); }
          else newTrial(now);
        }
        break;
      }
      case "precisionIntro":
        if (elapsed(now) >= ROUND_INTRO_MS) {
          go("precision", now);
          s.targets = Array.from({ length: PRECISION.targets }, () => spawnPrecision(now));
        }
        break;
      case "precision":
        for (const t of s.targets) {
          t.x += t.vx * dt; t.y += t.vy * dt;
          const m = PRECISION.margin;
          if (t.x < m || t.x > W - m) { t.vx = -t.vx; t.x = Math.max(m, Math.min(W - m, t.x)); }
          if (t.y < m + 60 || t.y > H - m) { t.vy = -t.vy; t.y = Math.max(m + 60, Math.min(H - m, t.y)); }
        }
        if (elapsed(now) >= PRECISION.durationMs) finish(now);
        break;
      case "results":
        if (elapsed(now) >= RESULTS_MS) reset(now);
        break;
      case "entry":
        if (elapsed(now) >= ENTRY_MS) saveEntry(now, s.initials);
        break;
    }
    return s;
  }

  function click(x, y, now) {
    tick(now);
    switch (s.phase) {
      case "attract":
        reset(now); go("countdown", now); onSound("start");
        break;
      case "flick": {
        const t = s.target;
        if (t && dist(x, y, t.x, t.y) <= t.r) {
          const ms = now - t.born;
          s.stats.flick.hits++; s.stats.flick.times.push(ms);
          const pts = flickPoints(ms);
          s.stats.flick.points += pts;
          s.effects.push({ kind: "hit", x: t.x, y: t.y, text: `+${pts}`, t: now });
          onSound("hit"); spawnFlick(now);
        } else {
          s.stats.flick.misses++;
          s.effects.push({ kind: "miss", x, y, text: `-${FLICK.missPenalty}`, t: now }); onSound("miss");
        }
        break;
      }
      case "reaction": {
        const t = s.trial;
        if (t.state === "wait") {
          t.state = "done"; t.result = { kind: "early" }; t.until = now + REACTION.feedbackMs;
          s.stats.reaction.falseStarts++; onSound("miss");
        } else if (t.state === "go") {
          const ms = Math.round(now - t.goAt);
          t.state = "done"; t.result = { kind: "ok", ms, pts: reactionPoints(ms) }; t.until = now + REACTION.feedbackMs;
          s.stats.reaction.times.push(ms); s.stats.reaction.points += reactionPoints(ms); onSound("hit");
        }
        break;
      }
      case "precision": {
        const i = s.targets.findIndex((t) => dist(x, y, t.x, t.y) <= t.r);
        if (i >= 0) {
          const t = s.targets[i];
          s.stats.precision.hits++;
          s.effects.push({ kind: "hit", x: t.x, y: t.y, text: `+${PRECISION.hitPoints}`, t: now });
          s.targets[i] = spawnPrecision(now); onSound("hit");
        } else {
          s.stats.precision.misses++;
          s.effects.push({ kind: "miss", x, y, text: `-${PRECISION.missPenalty}`, t: now }); onSound("miss");
        }
        break;
      }
      case "results":
        // a click after a short pause hands the booth to the next player
        if (elapsed(now) > 1500) reset(now);
        break;
      case "entry": {
        const k = keyboardLayout().find((k) => inRect(k, x, y));
        if (!k) break;
        if (k.id === "DEL") s.initials = s.initials.slice(0, -1);
        else if (k.id === "OK") { if (s.initials.length) saveEntry(now, s.initials); }
        else if (s.initials.length < 3) s.initials += k.id;
        onSound("key");
        break;
      }
    }
    return s;
  }

  /** Live score for the HUD, using the same rules as the final summary. */
  function liveScore() { return summarize(s.stats).total; }

  /** Seconds left in the current timed round, or null. */
  function timeLeft(now = s.now) {
    const d = s.phase === "flick" ? FLICK.durationMs : s.phase === "precision" ? PRECISION.durationMs : null;
    return d == null ? null : Math.max(0, Math.ceil((d - (now - s.phaseStart)) / 1000));
  }

  return { tick, click, reset, liveScore, timeLeft, get state() { return s; } };
}
