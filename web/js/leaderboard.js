// Offline leaderboard kept in localStorage (or any storage-like object in tests).
// One record per day plus an all-time top 10; old days are pruned.
import { BOARD } from "./config.js";

export function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const INITIALS = /^[A-Z0-9-]{1,3}$/;

export function createBoard(storage, { now = () => new Date() } = {}) {
  function load() {
    try {
      const raw = storage.getItem(BOARD.storageKey);
      const data = raw ? JSON.parse(raw) : null;
      if (data && typeof data === "object" && data.days) return data;
    } catch { /* corrupted or blocked storage: start fresh */ }
    return { days: {}, allTime: [] };
  }
  function save(data) {
    try { storage.setItem(BOARD.storageKey, JSON.stringify(data)); } catch { /* storage full or blocked */ }
  }
  const byScore = (a, b) => b.score - a.score || a.at - b.at;

  function prune(data) {
    const keys = Object.keys(data.days).sort();
    while (keys.length > BOARD.keepDays) delete data.days[keys.shift()];
  }

  return {
    /** Adds a finished run; returns its 1-based rank for today. */
    add(entry) {
      const data = load();
      const day = dayKey(now());
      const e = {
        initials: INITIALS.test(entry.initials) ? entry.initials : "---",
        score: Math.max(0, Math.round(Number(entry.score) || 0)),
        flickAvgMs: entry.flickAvgMs ?? null, flickAcc: entry.flickAcc ?? null,
        reactionMs: entry.reactionMs ?? null, precisionHits: entry.precisionHits ?? 0,
        tag: String(entry.tag ?? "").slice(0, 40), at: now().getTime(),
      };
      const list = (data.days[day] ??= []);
      list.push(e); list.sort(byScore);
      const rank = list.indexOf(e) + 1;
      if (list.length > BOARD.perDay) list.length = BOARD.perDay;
      data.allTime.push(e); data.allTime.sort(byScore); data.allTime.length = Math.min(10, data.allTime.length);
      prune(data); save(data);
      return rank;
    },
    today(limit = 10) { return (load().days[dayKey(now())] ?? []).slice(0, limit); },
    allTime(limit = 10) { return load().allTime.slice(0, limit); },
    playsToday() { return (load().days[dayKey(now())] ?? []).length; },
    /** Would this score make today's top ten (and so earn initials entry)? */
    isTopTen(score) {
      const t = load().days[dayKey(now())] ?? [];
      return t.length < 10 || score > t[Math.min(9, t.length - 1)].score;
    },
    clearToday() { const d = load(); delete d.days[dayKey(now())]; save(d); },
    csv() {
      const d = load(); const rows = ["day,rank,initials,score,flick_avg_ms,flick_acc,reaction_ms,precision_hits,tag"];
      for (const day of Object.keys(d.days).sort()) {
        d.days[day].forEach((e, i) => rows.push([day, i + 1, e.initials, e.score, e.flickAvgMs ?? "", e.flickAcc ?? "",
          e.reactionMs ?? "", e.precisionHits, `"${e.tag.replace(/"/g, "'")}"`].join(",")));
      }
      return rows.join("\n") + "\n";
    },
    raw: load,
  };
}
