import { FLICK, REACTION, PRECISION } from "./config.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Points for a flick hit, by time from target spawn to click. */
export function flickPoints(ms) {
  const f = clamp(1 - (ms - FLICK.fastMs) / (FLICK.slowMs - FLICK.fastMs), 0, 1);
  return Math.round(FLICK.hitMin + (FLICK.hitMax - FLICK.hitMin) * f);
}

/** Points for one reaction trial. */
export function reactionPoints(ms) {
  const f = clamp(1 - (ms - REACTION.bestMs) / (REACTION.worstMs - REACTION.bestMs), 0, 1);
  return Math.round(REACTION.maxPoints * f);
}

export function median(xs) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

export function mean(xs) {
  return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
}

export function accuracy(hits, misses) {
  const n = hits + misses;
  return n ? Math.round((100 * hits) / n) : null;
}

/**
 * Summarise a finished session into the numbers shown on the results screen
 * and stored on the leaderboard.
 */
export function summarize(stats) {
  const f = stats.flick, r = stats.reaction, p = stats.precision;
  const flickScore = Math.max(0, f.points - f.misses * FLICK.missPenalty);
  const reactionScore = Math.max(0, r.points - r.falseStarts * REACTION.falseStartPenalty);
  const precisionScore = Math.max(0, p.hits * PRECISION.hitPoints - p.misses * PRECISION.missPenalty);
  const out = {
    total: flickScore + reactionScore + precisionScore,
    flick: { score: flickScore, hits: f.hits, misses: f.misses, avgMs: mean(f.times), accuracy: accuracy(f.hits, f.misses) },
    reaction: { score: reactionScore, medianMs: median(r.times), bestMs: r.times.length ? Math.min(...r.times) : null,
                falseStarts: r.falseStarts, timeouts: r.timeouts },
    precision: { score: precisionScore, hits: p.hits, misses: p.misses, accuracy: accuracy(p.hits, p.misses) },
  };
  out.tag = skillTag(out);
  return out;
}

/** A one-line profile and a practice tip, from the weakest and strongest parts. */
export function skillTag(s) {
  // normalise each part to 0..1 against a strong player
  const parts = {
    flick: s.flick.avgMs == null ? 0 : clamp((FLICK.slowMs - s.flick.avgMs) / (FLICK.slowMs - 350), 0, 1) * ((s.flick.accuracy ?? 0) / 100),
    reaction: s.reaction.medianMs == null ? 0 : clamp((REACTION.worstMs - s.reaction.medianMs) / (REACTION.worstMs - 220), 0, 1),
    precision: clamp(s.precision.hits / 24, 0, 1) * ((s.precision.accuracy ?? 0) / 100),
  };
  const order = Object.entries(parts).sort((a, b) => b[1] - a[1]);
  const best = order[0][0], worst = order[2][0];
  const names = { flick: "Flick specialist", reaction: "Lightning reflexes", precision: "Steady crosshair" };
  const tips = {
    flick: "Practice snapping to a target and stopping dead on it, rather than sliding through.",
    reaction: "Watch the centre of the panel, not the edges, and keep your finger resting on the button.",
    precision: "Track moving targets with your arm and make small corrections with your wrist.",
  };
  let title = names[best];
  if (s.reaction.falseStarts >= 2) title = "Trigger happy";
  if (order[0][1] < 0.25) title = "Warming up";
  return { title, best, worst, tip: tips[worst], parts };
}
