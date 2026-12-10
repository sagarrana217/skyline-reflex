// Draws a session state onto a 2D canvas in logical W x H coordinates.
import { W, H, COUNTDOWN_MS, REACTION, ROUND_INTRO_MS } from "./config.js";
import { keyboardLayout } from "./session.js";

const C = {
  sky0: "#0b1b3a", sky1: "#123a7a", sky2: "#2f7fd8", ink: "#ffffff", dim: "#b9cdee",
  accent: "#38bdf8", gold: "#fbbf24", red: "#f87171", green: "#22c55e", panel: "rgba(8,20,45,0.72)",
};
const FONT = "'Segoe UI', system-ui, sans-serif";

function bg(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, C.sky0); g.addColorStop(0.6, C.sky1); g.addColorStop(1, C.sky2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // drifting clouds (simple original shapes)
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  for (let i = 0; i < 7; i++) {
    const x = ((i * 290 + t * (0.012 + i * 0.002)) % (W + 400)) - 200, y = 120 + ((i * 137) % 600);
    for (const [dx, dy, r] of [[0, 0, 60], [55, -20, 70], [120, 0, 55], [60, 20, 60]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function text(ctx, s, x, y, size, color = C.ink, align = "center", weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.fillText(s, x, y);
}

function target(ctx, x, y, r, now, born) {
  const grow = Math.min(1, (now - born) / 90);
  const rr = r * (0.6 + 0.4 * grow);
  ctx.beginPath(); ctx.arc(x, y, rr + 6, 0, Math.PI * 2); ctx.fillStyle = "rgba(56,189,248,0.25)"; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, rr * 0.62, 0, Math.PI * 2); ctx.fillStyle = C.accent; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, rr * 0.25, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill();
}

function hud(ctx, game, s, label) {
  ctx.fillStyle = C.panel; ctx.fillRect(0, 0, W, 64);
  text(ctx, label, 32, 32, 30, C.ink, "left");
  const tl = game.timeLeft(s.now);
  if (tl != null) text(ctx, `${tl}s`, W / 2, 32, 34, tl <= 5 ? C.red : C.ink);
  text(ctx, `${game.liveScore()} pts`, W - 32, 32, 30, C.gold, "right");
}

function effects(ctx, s) {
  for (const e of s.effects) {
    const a = 1 - (s.now - e.t) / 600;
    ctx.globalAlpha = Math.max(0, a);
    text(ctx, e.text, e.x, e.y - 40 - (1 - a) * 40, 28, e.kind === "hit" ? C.gold : C.red);
    ctx.globalAlpha = 1;
  }
}

function intro(ctx, s, n, title, line) {
  const p = Math.min(1, (s.now - s.phaseStart) / ROUND_INTRO_MS);
  text(ctx, `ROUND ${n} OF 3`, W / 2, H / 2 - 110, 30, C.dim);
  text(ctx, title, W / 2, H / 2 - 30, 96 + 6 * Math.sin(p * Math.PI));
  text(ctx, line, W / 2, H / 2 + 60, 34, C.dim, "center", 600);
}

export function draw(ctx, game, extra = {}) {
  const s = game.state, now = s.now;
  bg(ctx, now);
  switch (s.phase) {
    case "attract": {
      text(ctx, "SKYLINE REFLEX", W / 2, 190, 120, C.ink, "center", 900);
      text(ctx, "Flick · React · Track — one minute, mouse only", W / 2, 285, 38, C.dim, "center", 600);
      const pulse = 0.5 + 0.5 * Math.sin(now / 300);
      ctx.globalAlpha = 0.55 + 0.45 * pulse; text(ctx, "CLICK ANYWHERE TO PLAY", W / 2, 390, 54, C.gold, "center", 800); ctx.globalAlpha = 1;
      const top = extra.top ?? [];
      ctx.fillStyle = C.panel; ctx.fillRect(W / 2 - 360, 460, 720, 380);
      text(ctx, "TODAY'S BEST", W / 2, 500, 32, C.accent, "center", 800);
      if (!top.length) text(ctx, "No scores yet — be the first!", W / 2, 640, 34, C.dim);
      top.slice(0, 5).forEach((e, i) => {
        const y = 565 + i * 58;
        text(ctx, `${i + 1}`, W / 2 - 300, y, 34, i === 0 ? C.gold : C.dim, "left");
        text(ctx, e.initials, W / 2 - 220, y, 38, C.ink, "left", 800);
        text(ctx, e.tag, W / 2 - 60, y, 26, C.dim, "left", 600);
        text(ctx, String(e.score), W / 2 + 320, y, 38, C.gold, "right", 800);
      });
      // demo target floating around
      target(ctx, W / 2 + 560 + 60 * Math.sin(now / 700), 650 + 40 * Math.cos(now / 900), 30, now, 0);
      target(ctx, W / 2 - 560 + 50 * Math.cos(now / 800), 600 + 50 * Math.sin(now / 650), 22, now, 0);
      break;
    }
    case "countdown": {
      const left = Math.ceil((COUNTDOWN_MS - (now - s.phaseStart)) / 1000);
      text(ctx, "GET READY", W / 2, H / 2 - 120, 52, C.dim);
      text(ctx, String(Math.max(1, left)), W / 2, H / 2 + 20, 220, C.ink, "center", 900);
      text(ctx, "Flick to targets · click on green · hit the moving dots", W / 2, H / 2 + 190, 32, C.dim, "center", 600);
      break;
    }
    case "flickIntro": intro(ctx, s, 1, "FLICK", "Click each target as fast as you can. Misses cost points."); break;
    case "flick":
      hud(ctx, game, s, "ROUND 1 · FLICK");
      if (s.target) target(ctx, s.target.x, s.target.y, s.target.r, now, s.target.born);
      effects(ctx, s);
      break;
    case "reactionIntro": intro(ctx, s, 2, "REACT", "Wait for GREEN, then click. Too early is a false start."); break;
    case "reaction": {
      hud(ctx, game, s, `ROUND 2 · REACT  ${Math.min(s.trialIndex + 1, REACTION.trials)}/${REACTION.trials}`);
      const t = s.trial; if (!t) break;
      let fill = "#7f1d1d", msg = "WAIT…", sub = "Click when it turns green";
      if (t.state === "go") { fill = "#15803d"; msg = "CLICK!"; sub = ""; }
      if (t.state === "done") {
        fill = "#1e3a8a";
        if (t.result.kind === "ok") { msg = `${t.result.ms} ms`; sub = `+${t.result.pts}`; }
        else if (t.result.kind === "early") { msg = "TOO EARLY"; sub = `false start −${REACTION.falseStartPenalty}`; }
        else { msg = "TOO SLOW"; sub = "no click"; }
      }
      ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(W / 2 - 520, 170, 1040, 600, 36); ctx.fill();
      text(ctx, msg, W / 2, 430, 140, C.ink, "center", 900);
      if (sub) text(ctx, sub, W / 2, 560, 44, C.dim, "center", 700);
      break;
    }
    case "precisionIntro": intro(ctx, s, 3, "TRACK", "Small targets on the move. Hit as many as you can."); break;
    case "precision":
      hud(ctx, game, s, "ROUND 3 · TRACK");
      for (const t of s.targets) target(ctx, t.x, t.y, t.r, now, t.born);
      effects(ctx, s);
      break;
    case "results":
    case "entry": results(ctx, s, extra); break;
  }
}

function results(ctx, s, extra) {
  const r = s.summary; if (!r) return;
  ctx.fillStyle = C.panel; ctx.fillRect(80, 60, W - 160, H - 120);
  text(ctx, s.phase === "entry" ? "TOP 10 TODAY! ENTER YOUR INITIALS" : "YOUR RESULT", W / 2, 120, 40, C.accent, "center", 800);
  text(ctx, String(r.total), W / 2, 225, 130, C.gold, "center", 900);
  text(ctx, r.tag.title, W / 2, 320, 46, C.ink, "center", 800);
  if (s.phase === "entry") {
    const slots = (s.initials + "___").slice(0, 3).split("");
    slots.forEach((ch, i) => text(ctx, ch, W / 2 - 90 + i * 90, 385, 64, ch === "_" ? C.dim : C.ink, "center", 900));
    for (const k of keyboardLayout()) {
      ctx.fillStyle = k.id === "OK" ? "#15803d" : k.id === "DEL" ? "#7f1d1d" : "rgba(255,255,255,0.12)";
      ctx.beginPath(); ctx.roundRect(k.x, k.y, k.w, k.h, 14); ctx.fill();
      text(ctx, k.label, k.x + k.w / 2, k.y + k.h / 2, k.w > 100 ? 32 : 38, C.ink, "center", 800);
    }
    return;
  }
  const cols = [
    ["FLICK", `${r.flick.score}`, `${r.flick.hits} hits · ${r.flick.avgMs ?? "–"} ms avg`, `${r.flick.accuracy ?? "–"}% accuracy`],
    ["REACT", `${r.reaction.score}`, `median ${r.reaction.medianMs ?? "–"} ms`, `best ${r.reaction.bestMs ?? "–"} ms · ${r.reaction.falseStarts} early`],
    ["TRACK", `${r.precision.score}`, `${r.precision.hits} hits`, `${r.precision.accuracy ?? "–"}% accuracy`],
  ];
  cols.forEach(([h, sc, a, b], i) => {
    const x = W / 2 + (i - 1) * 440;
    ctx.fillStyle = r.tag.best === ["flick", "reaction", "precision"][i] ? "rgba(251,191,36,0.18)" : "rgba(255,255,255,0.07)";
    ctx.beginPath(); ctx.roundRect(x - 200, 380, 400, 250, 22); ctx.fill();
    text(ctx, h, x, 420, 30, C.accent, "center", 800);
    text(ctx, sc, x, 485, 64, C.ink, "center", 900);
    text(ctx, a, x, 555, 26, C.dim, "center", 600);
    text(ctx, b, x, 595, 26, C.dim, "center", 600);
  });
  text(ctx, `Tip: ${r.tag.tip}`, W / 2, 690, 28, C.ink, "center", 600);
  const rank = s.savedRank ? `#${s.savedRank} today` : "";
  text(ctx, rank, W / 2, 755, 44, C.gold, "center", 800);
  const left = Math.max(0, Math.ceil((extra.resultsMs - (s.now - s.phaseStart)) / 1000));
  text(ctx, `Next player: click anywhere  ·  resets in ${left}s`, W / 2, 810, 26, C.dim, "center", 600);
}
