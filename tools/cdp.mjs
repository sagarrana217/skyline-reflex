// Minimal Chrome DevTools Protocol client (Node 22+ built-in WebSocket; no dependencies).
import process from "node:process";
import { Buffer } from "node:buffer";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";

export async function launch({ width = 1920, height = 1080, port = 9333 } = {}) {
  const profile = mkdtempSync(join(tmpdir(), "skyline-chrome-"));
  const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`, "--hide-scrollbars", "--mute-audio", "--no-first-run", "about:blank"], { stdio: "ignore" });
  let tabs;
  for (let i = 0; i < 50; i++) {
    try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.length) break; } catch { /* starting */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  const page = tabs.find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const waiting = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id; waiting.set(i, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result)));
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || "evaluate failed");
    return r.result.value;
  };
  async function goto(url) {
    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url });
    for (let i = 0; i < 100; i++) { if (await evaluate("document.readyState === 'complete' && !!window.ready").catch(() => false)) return; await new Promise((r) => setTimeout(r, 100)); }
    // pages without window.ready: just wait for load
  }
  async function screenshot() {
    const r = await send("Page.captureScreenshot", { format: "png" });
    return Buffer.from(r.data, "base64");
  }
  const close = () => { try { ws.close(); } catch { /* */ } proc.kill(); };
  return { send, evaluate, goto, screenshot, close };
}
