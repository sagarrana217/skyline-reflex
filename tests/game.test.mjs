import { test } from "node:test";
import assert from "node:assert/strict";
import { createSession, playSession, memoryStorage } from "./helpers.mjs";
import { createBoard } from "../web/js/leaderboard.js";
import { flickPoints, reactionPoints, summarize, median } from "../web/js/scoring.js";
import { keyboardLayout } from "../web/js/session.js";
import { RESULTS_MS, ENTRY_MS, FLICK, COUNTDOWN_MS } from "../web/js/config.js";

test("scoring curves are monotonic and bounded", () => {
  assert.equal(flickPoints(100), 60);
  assert.equal(flickPoints(2000), 15);
  assert.ok(flickPoints(300) > flickPoints(600));
  assert.equal(reactionPoints(150), 600);
  assert.equal(reactionPoints(700), 0);
  assert.ok(reactionPoints(250) > reactionPoints(350));
  assert.equal(median([300, 100, 200]), 200);
  assert.equal(median([]), null);
});

test("complete loop: attract -> countdown -> 3 rounds -> results -> attract", () => {
  const finished = [];
  const g = createSession({ seed: 7, onFinish: (e) => { finished.push(e); return 1; } });
  assert.equal(g.state.phase, "attract");
  let now = playSession(g, 1000);
  assert.equal(g.state.phase, "results");
  assert.equal(finished.length, 1);
  const s = g.state.summary;
  assert.ok(s.total > 0);
  assert.ok(s.flick.hits >= 40, `flick hits ${s.flick.hits}`);
  assert.equal(s.reaction.medianMs, 260);
  assert.ok(s.precision.hits >= 20);
  // results screen resets itself for the next player
  for (let t = 0; t <= RESULTS_MS + 50; t += 50) g.tick(now + t);
  assert.equal(g.state.phase, "attract");
});

test("a whole session takes about a minute of play", () => {
  const g = createSession({ seed: 3 });
  const start = 0;
  const end = playSession(g, start);
  const secs = (end - start) / 1000;
  assert.ok(secs > 50 && secs < 75, `session length ${secs}s`);
});

test("faster, cleaner players score higher", () => {
  const run = (skill, seed) => { const g = createSession({ seed }); playSession(g, 0, skill); return g.state.summary.total; };
  const good = run({ flickMs: 300, reactMs: 210, precisionEveryMs: 500 }, 11);
  const ok = run({ flickMs: 550, reactMs: 320, precisionEveryMs: 800 }, 11);
  const sloppy = run({ flickMs: 550, reactMs: 320, precisionEveryMs: 800, flickMissEvery: 2, falseStarts: 2, precisionMissEvery: 2 }, 11);
  assert.ok(good > ok && ok > sloppy, `${good} > ${ok} > ${sloppy}`);
});

test("false starts are penalised and shown in the profile", () => {
  const g = createSession({ seed: 5 });
  playSession(g, 0, { falseStarts: 3 });
  const s = g.state.summary;
  assert.equal(s.reaction.falseStarts, 3);
  assert.equal(s.tag.title, "Trigger happy");
});

test("misses never make a round score negative", () => {
  const s = summarize({ flick: { hits: 0, misses: 40, points: 0, times: [] }, reaction: { points: 0, times: [], falseStarts: 5, timeouts: 0 },
    precision: { hits: 0, misses: 30 } });
  assert.equal(s.total, 0);
  assert.equal(s.flick.score, 0);
});

test("flick targets jump at least the minimum distance", () => {
  const g = createSession({ seed: 9 });
  g.click(0, 0, 0);
  let now = 0; while (g.state.phase !== "flick") { now += 16; g.tick(now); }
  let prev = { ...g.state.target };
  for (let i = 0; i < 60; i++) {
    now += 200; g.tick(now); g.click(g.state.target.x, g.state.target.y, now);
    const t = g.state.target;
    assert.ok(Math.hypot(t.x - prev.x, t.y - prev.y) >= FLICK.minJumpPx - 1e-9);
    prev = { ...t };
  }
});

test("clicks during countdown and intros are ignored", () => {
  const g = createSession({ seed: 1 });
  g.click(0, 0, 0);
  g.click(100, 100, 500);
  assert.equal(g.state.phase, "countdown");
  assert.equal(g.state.stats.flick.misses, 0);
  g.tick(COUNTDOWN_MS + 10);
  g.click(100, 100, COUNTDOWN_MS + 20);
  assert.equal(g.state.phase, "flickIntro");
});

test("top-ten player enters initials with the mouse; entry times out to anonymous", () => {
  const store = memoryStorage();
  const board = createBoard(store);
  const g = createSession({ seed: 2, isTopTen: (s) => board.isTopTen(s), onFinish: (e) => board.add(e) });
  let now = playSession(g, 0);
  assert.equal(g.state.phase, "entry");
  const keys = keyboardLayout();
  const press = (id) => { const k = keys.find((k) => k.id === id); now += 200; g.click(k.x + 5, k.y + 5, now); };
  press("S"); press("R"); press("X"); press("DEL"); press("K"); press("Q"); // 4th letter ignored
  assert.equal(g.state.initials, "SRK");
  press("OK");
  assert.equal(g.state.phase, "results");
  assert.equal(board.today()[0].initials, "SRK");
  assert.equal(g.state.savedRank, 1);
  // second player walks away at the initials screen
  for (let t = 0; t <= RESULTS_MS + 50; t += 50) g.tick(now + t);
  now += RESULTS_MS + 100;
  now = playSession(g, now);
  assert.equal(g.state.phase, "entry");
  for (let t = 0; t <= ENTRY_MS + 50; t += 50) g.tick(now + t);
  assert.equal(g.state.phase, "results");
  assert.equal(board.playsToday(), 2);
  assert.ok(board.today().some((e) => e.initials === "---"));
});

test("Esc-style reset mid-round returns cleanly to attract with no carry-over", () => {
  const g = createSession({ seed: 4 });
  g.click(0, 0, 0);
  let now = 0; while (g.state.phase !== "flick") { now += 16; g.tick(now); }
  g.click(g.state.target.x, g.state.target.y, now + 300);
  g.reset(now + 400);
  assert.equal(g.state.phase, "attract");
  assert.equal(g.state.stats.flick.hits, 0);
  assert.equal(g.liveScore(), 0);
});

test("soak: 1000 back-to-back booth sessions stay consistent and storage stays bounded", () => {
  const store = memoryStorage();
  const board = createBoard(store, { now: () => new Date(2027, 0, 10, 14, 0, 0) });
  const g = createSession({ seed: 99, isTopTen: () => false, onFinish: (e) => board.add(e) });
  let now = 0, prevBytes = 0;
  for (let i = 0; i < 1000; i++) {
    const skill = { flickMs: 300 + (i % 7) * 60, reactMs: 200 + (i % 5) * 40, precisionEveryMs: 500 + (i % 4) * 150,
      flickMissEvery: i % 3, falseStarts: i % 4 === 0 ? 1 : 0, precisionMissEvery: i % 5 };
    now = playSession(g, now, skill);
    assert.equal(g.state.phase, "results");
    assert.ok(Number.isFinite(g.state.summary.total));
    for (let t = 0; t <= RESULTS_MS + 50; t += 100) g.tick(now + t);
    now += RESULTS_MS + 100;
    assert.equal(g.state.phase, "attract");
    if (i === 500) prevBytes = store.getItem("skyline-reflex:v1").length;
  }
  assert.equal(board.today(1000).length, 200); // capped per day
  assert.ok(store.getItem("skyline-reflex:v1").length <= prevBytes * 1.05, "storage does not grow once the cap is reached");
});
