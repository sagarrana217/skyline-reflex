// Tunables for one booth session (about 60 seconds of play).
export const W = 1600; // logical play-field size; the canvas is scaled to fit the screen
export const H = 900;

export const COUNTDOWN_MS = 3000;

export const FLICK = {
  durationMs: 25000,
  radius: 30,
  minJumpPx: 220,     // each new target spawns at least this far from the last one
  margin: 80,
  hitMax: 60,         // points for a hit at or under fastMs
  hitMin: 15,         // points for a hit at or over slowMs
  fastMs: 180,
  slowMs: 1200,
  missPenalty: 10,
};

export const REACTION = {
  trials: 5,
  minDelayMs: 1100,
  maxDelayMs: 2600,
  feedbackMs: 700,    // how long the result of each trial stays on screen
  bestMs: 180,        // maxPoints at or under this
  worstMs: 600,       // 0 points at or over this
  maxPoints: 600,
  falseStartPenalty: 150,
  timeoutMs: 1500,    // no click after "GO" for this long counts as a miss
};

export const PRECISION = {
  durationMs: 18000,
  targets: 3,
  radius: 17,
  minSpeed: 90,       // px per second
  maxSpeed: 170,
  margin: 60,
  hitPoints: 110,
  missPenalty: 15,
};

export const RESULTS_MS = 15000;   // results screen returns to attract on its own
export const ENTRY_MS = 25000;     // initials entry gives up after this (saved as anonymous)
export const ROUND_INTRO_MS = 1400;

export const BOARD = {
  perDay: 200,        // entries kept per day
  keepDays: 30,
  storageKey: "skyline-reflex:v1",
  channel: "skyline-reflex",
};
