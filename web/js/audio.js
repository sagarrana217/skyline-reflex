// Tiny synthesized sound effects (WebAudio), so the game ships with no audio files.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }

function tone(freq, dur, type = "sine", gain = 0.12, slide = 0) {
  if (muted) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  } catch { /* audio not available: play silently */ }
}

export function play(kind) {
  if (kind === "hit") tone(880, 0.09, "triangle", 0.12, 1.5);
  else if (kind === "miss") tone(180, 0.12, "sawtooth", 0.06, 0.7);
  else if (kind === "go") tone(660, 0.15, "square", 0.08);
  else if (kind === "start") { tone(523, 0.1); setTimeout(() => tone(784, 0.15), 90); }
  else if (kind === "key") tone(1200, 0.04, "triangle", 0.05);
}
