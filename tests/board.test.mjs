import { test } from "node:test";
import assert from "node:assert/strict";
import { createBoard, dayKey } from "../web/js/leaderboard.js";
import { memoryStorage } from "./helpers.mjs";
import { resolvePath } from "../server.mjs";

const at = (d, h = 12) => () => new Date(2027, 0, d, h);

test("ranks by score, ties by who scored first", () => {
  const b = createBoard(memoryStorage(), { now: at(5) });
  assert.equal(b.add({ initials: "AAA", score: 500 }), 1);
  assert.equal(b.add({ initials: "BBB", score: 900 }), 1);
  assert.equal(b.add({ initials: "CCC", score: 500 }), 3);
  assert.deepEqual(b.today().map((e) => e.initials), ["BBB", "AAA", "CCC"]);
});

test("a new day starts a fresh board; all-time keeps the best", () => {
  const s = memoryStorage();
  createBoard(s, { now: at(5) }).add({ initials: "OLD", score: 1500 });
  const b = createBoard(s, { now: at(6) });
  assert.equal(b.today().length, 0);
  b.add({ initials: "NEW", score: 800 });
  assert.deepEqual(b.allTime().map((e) => e.initials), ["OLD", "NEW"]);
});

test("top-ten check", () => {
  const b = createBoard(memoryStorage(), { now: at(5) });
  for (let i = 1; i <= 10; i++) b.add({ initials: "X", score: i * 100 });
  assert.equal(b.isTopTen(100), false);
  assert.equal(b.isTopTen(101), true);
});

test("bad input is cleaned; corrupted storage does not crash", () => {
  const s = memoryStorage();
  const b = createBoard(s, { now: at(5) });
  b.add({ initials: "<script>", score: "12.7" });
  assert.equal(b.today()[0].initials, "---");
  assert.equal(b.today()[0].score, 13);
  s.setItem("skyline-reflex:v1", "{not json");
  assert.deepEqual(createBoard(s).today(), []);
});

test("old days are pruned and CSV export has every row", () => {
  const s = memoryStorage();
  for (let d = 1; d <= 35; d++) createBoard(s, { now: () => new Date(2027, 0, d) }).add({ initials: "D" + (d % 10), score: d, tag: 'say "hi"' });
  const b = createBoard(s, { now: () => new Date(2027, 1, 4) });
  assert.equal(Object.keys(b.raw().days).length, 30);
  const csv = b.csv().trim().split("\n");
  assert.equal(csv.length, 31);
  assert.match(csv[1], /^2027-01-06,1,D6,6,/);
  assert.ok(!csv[1].includes('""hi""'));
});

test("dayKey uses local date", () => {
  assert.equal(dayKey(new Date(2027, 0, 9, 23, 59)), "2027-01-09");
});

test("server refuses paths outside web/", () => {
  assert.ok(resolvePath("/index.html").endsWith("index.html"));
  assert.ok(resolvePath("/").endsWith("index.html"));
  assert.equal(resolvePath("/../package.json"), null);
  assert.equal(resolvePath("/%2e%2e/server.mjs"), null);
});
