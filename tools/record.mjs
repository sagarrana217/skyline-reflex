// Records the demo gameplay (real game code, fake clock, scripted player) and the stills.
//   node server.mjs &  then  node tools/record.mjs
import process from "node:process";
import { Buffer } from "node:buffer";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { launch } from "./cdp.mjs";

const BASE = process.env.BASE || "http://127.0.0.1:5179";
const OUT = "video/build", SHOTS = "docs/screens";
mkdirSync(OUT, { recursive: true }); mkdirSync(SHOTS, { recursive: true });
const FPS = 30;

const b = await launch();
await b.goto(`${BASE}/record.html`);
const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
  "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", `${OUT}/gameplay.mp4`], { stdio: ["pipe", "inherit", "inherit"] });

const timeline = []; let last = "", frame = 0, doneAt = null;
const stills = { attract: 2.0, countdown: 4.5, flick: 15.0, reaction: 36.6, precision: 58.0 };
const taken = new Set();
while (true) {
  const url = await b.evaluate(`window.step(${1000 / FPS}, 0.92)`);
  const buf = Buffer.from(url.split(",")[1], "base64");
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
  const info = await b.evaluate("window.info()");
  const t = frame / FPS;
  if (info.phase !== last) { timeline.push({ t: +t.toFixed(2), phase: info.phase }); last = info.phase; }
  const want = Object.entries(stills).find(([k, at]) => !taken.has(k) && at != null && t >= at);
  if (want) { taken.add(want[0]); writeFileSync(`${SHOTS}/game-${want[0]}.jpg`, buf); }
  if (info.phase === "entry" && !taken.has("entry") && t - timeline.at(-1).t > 2.2) { taken.add("entry"); writeFileSync(`${SHOTS}/game-entry.jpg`, buf); }
  if (info.phase === "results" && info.rank && doneAt == null) doneAt = t;
  if (doneAt != null && !taken.has("results") && t - doneAt > 1.0) { taken.add("results"); writeFileSync(`${SHOTS}/game-results.jpg`, buf); }
  if (doneAt != null && t - doneAt > 7) break;
  frame++;
}
ff.stdin.end(); await new Promise((r) => ff.on("close", r));
writeFileSync(`${OUT}/timeline.json`, JSON.stringify({ fps: FPS, frames: frame, timeline }, null, 1));
const boardData = await b.evaluate("window.boardData()");

// second-screen leaderboard with the same day's data
await b.goto(`${BASE}/board.html`);
await b.evaluate(`localStorage.setItem("skyline-reflex:v1", ${JSON.stringify(boardData)}); true`);
await b.send("Page.reload"); await new Promise((r) => setTimeout(r, 1200));
writeFileSync(`${SHOTS}/board.png`, await b.screenshot());
b.close();
console.log(JSON.stringify({ frames: frame, seconds: frame / FPS, timeline }));
