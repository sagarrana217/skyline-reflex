// Booth page: wires the pure session to the canvas, mouse, sound and leaderboard.
import { W, H, RESULTS_MS, BOARD } from "./config.js";
import { createSession } from "./session.js";
import { createBoard } from "./leaderboard.js";
import { draw } from "./render.js";
import { play, setMuted } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const board = createBoard(window.localStorage);
const channel = "BroadcastChannel" in window ? new BroadcastChannel(BOARD.channel) : null;
const params = new URLSearchParams(location.search);
if (params.has("mute")) setMuted(true);

const game = createSession({
  seed: Date.now(),
  isTopTen: (score) => board.isTopTen(score),
  onFinish: (entry) => {
    const rank = board.add(entry);
    channel?.postMessage({ type: "update" });
    return rank;
  },
  onSound: play,
});

let view = { scale: 1, ox: 0, oy: 0 };
function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
  canvas.style.width = innerWidth + "px"; canvas.style.height = innerHeight + "px";
  const scale = Math.min(canvas.width / W, canvas.height / H);
  view = { scale, ox: (canvas.width - W * scale) / 2, oy: (canvas.height - H * scale) / 2, dpr };
}
addEventListener("resize", resize); resize();

function toLogical(ev) {
  const x = (ev.clientX * view.dpr - view.ox) / view.scale, y = (ev.clientY * view.dpr - view.oy) / view.scale;
  return { x, y };
}

canvas.addEventListener("pointerdown", (ev) => {
  ev.preventDefault();
  const { x, y } = toLogical(ev);
  game.click(x, y, performance.now());
});
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

// Esc returns to the attract screen (staff override); M toggles sound.
let muted = params.has("mute");
addEventListener("keydown", (e) => {
  if (e.key === "Escape") game.reset(performance.now());
  if (e.key === "m" || e.key === "M") { muted = !muted; setMuted(muted); }
});

let top = board.today(5), lastTopRead = 0;
channel && (channel.onmessage = () => { top = board.today(5); });

function frame(now) {
  game.tick(now);
  if (now - lastTopRead > 2000) { top = board.today(5); lastTopRead = now; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#0b1b3a"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  draw(ctx, game, { top, resultsMs: RESULTS_MS });
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// for automated checks and the demo recorder
window.__skyline = { game, board };
