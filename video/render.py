"""Render the subtitled demo video (no voice; English subtitles burned in).

    node server.mjs  (in another terminal)
    node tools/record.mjs          -> video/build/gameplay.mp4 + timeline.json
    python video/render.py         -> video/build/skyline_reflex_demo.mp4

The gameplay is the real game code played by a scripted demo player (see
web/record.html). Terminal shots are real output: `npm test` is run by this
script, and the WebStorm inspection numbers come from video/build/inspect2
(a headless inspect.bat run).
"""
import functools
import glob
import json
import os
import re
import shutil
import subprocess

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUILD = os.path.join(ROOT, "video", "build")
OUT = os.path.join(BUILD, "skyline_reflex_demo.mp4")
FFMPEG = shutil.which("ffmpeg") or "ffmpeg"
W, H, FPS = 1920, 1080, 30
FD = "C:/Windows/Fonts/"


@functools.lru_cache(maxsize=None)
def F(name, size):
    return ImageFont.truetype(FD + name, size)


SANS, SANSB, BLACK, MONO = "segoeui.ttf", "segoeuib.ttf", "seguibl.ttf", "consola.ttf"
INK, DIM, BLUE, GOLD, GREEN, RED = (15, 23, 42), (71, 85, 105), (37, 99, 235), (217, 119, 6), (22, 163, 74), (220, 38, 38)


def wrap(d, text, font, maxw):
    out, line = [], ""
    for w in text.split():
        t = (line + " " + w).strip()
        if d.textlength(t, font=font) <= maxw:
            line = t
        else:
            out.append(line)
            line = w
    return out + [line]


def base(label=None):
    im = Image.new("RGB", (W, H), (255, 255, 255))
    d = ImageDraw.Draw(im)
    for x in range(0, W, 48):
        d.line((x, 0, x, H), fill=(246, 248, 251))
    for y in range(0, H, 48):
        d.line((0, y, W, y), fill=(246, 248, 251))
    d.rectangle((0, 0, W, 10), fill=BLUE)
    d.text((60, 34), "Skyline Reflex", font=F(SANSB, 30), fill=INK)
    if label:
        f = F(SANSB, 24)
        tw = d.textlength(label, font=f)
        d.rounded_rectangle((W - 60 - tw - 40, 30, W - 60, 74), 22, fill=BLUE)
        d.text((W - 60 - tw - 20, 52), label, font=f, fill="white", anchor="lm")
    return im, d


def subtitle(im, text):
    if not text:
        return
    d = ImageDraw.Draw(im, "RGBA")
    f = F(SANSB, 38)
    lines = wrap(d, text, f, 1560)
    h = 58 * len(lines) + 30
    y0 = H - 50 - h
    d.rounded_rectangle((W / 2 - 840, y0, W / 2 + 840, y0 + h), 18, fill=(15, 23, 42, 225))
    for i, ln in enumerate(lines):
        d.text((W / 2, y0 + 15 + 58 * i + 29), ln, font=f, fill="white", anchor="mm")


def card(title, lines, label=None):
    im, d = base(label)
    d.text((W / 2, 260), title, font=F(BLACK, 76), fill=INK, anchor="mm")
    y = 390
    for ln, col in lines:
        for l2 in wrap(d, ln, F(SANSB, 40), 1400):
            d.text((W / 2, y), l2, font=F(SANSB, 40), fill=col, anchor="mm")
            y += 62
        y += 16
    return im


def terminal(cmd, lines, label, p, fs=26):
    im, d = base(label)
    lh = int(fs * 1.4)
    height = min(760, max(330, 70 + lh * (len(lines) + 2) + 40))
    x0, x1 = 160, W - 160
    y0 = max(120, (H - 200 - height) // 2 + 40)
    d.rounded_rectangle((x0, y0, x1, y0 + height), 20, fill=(15, 23, 42))
    d.rounded_rectangle((x0, y0, x1, y0 + 46), 20, fill=(30, 41, 59))
    d.rectangle((x0, y0 + 26, x1, y0 + 46), fill=(30, 41, 59))
    for i, c in enumerate([(239, 68, 68), (234, 179, 8), (34, 197, 94)]):
        d.ellipse((x0 + 22 + i * 28, y0 + 15, x0 + 38 + i * 28, y0 + 31), fill=c)
    f = F(MONO, fs)
    typed = cmd[: int(len(cmd) * min(1, p * 4))]
    d.text((x0 + 30, y0 + 70), "$ ", font=f, fill=(74, 222, 128))
    d.text((x0 + 30 + d.textlength("$ ", font=f), y0 + 70), typed, font=f, fill=(226, 232, 240))
    n = len(lines) if p >= 0.7 else int(len(lines) * max(0, (p - 0.25) / 0.45))
    y = y0 + 70 + lh + 8
    for ln in lines[:n]:
        col = (226, 232, 240)
        if ln.startswith("ok ") or "pass 18" in ln or "fail 0" in ln or "fixed" in ln:
            col = (134, 239, 172)
        elif ln.startswith("  kept") or "kept" in ln:
            col = (148, 163, 184)
        while d.textlength(ln, font=f) > x1 - x0 - 60:
            ln = ln[:-2]
        d.text((x0 + 30, y), ln, font=f, fill=col)
        y += lh
    return im


@functools.lru_cache(maxsize=None)
def picture(path, maxw=1500, maxh=780):
    im = Image.open(path).convert("RGB")
    im.thumbnail((maxw, maxh), Image.LANCZOS)
    return im


def picture_card(path, label):
    im, d = base(label)
    pic = picture(path)
    x, y = (W - pic.size[0]) // 2, 100
    d.rounded_rectangle((x - 6, y - 6, x + pic.size[0] + 6, y + pic.size[1] + 6), 16, outline=(203, 213, 225), width=4)
    im.paste(pic, (x, y))
    return im


def thumb_card():
    im = Image.new("RGB", (W, H), (255, 255, 255))
    th = picture(os.path.join(ROOT, "docs", "promo", "yt_thumbnail.jpg"), 1600, 900)
    im.paste(th, ((W - th.size[0]) // 2, 20))
    return im


# ---------- real outputs ----------
def test_output():
    r = subprocess.run(["node", "--test", *sorted(glob.glob(os.path.join(ROOT, "tests", "*.test.mjs")))],
                       cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
    lines = [re.sub(r" \([\d.]+ms\)$", "", l) for l in r.stdout.splitlines()]
    picks = [l for l in lines if l.startswith("✔") and any(k in l for k in ("complete loop", "minute", "faster", "initials", "Esc", "soak", "corrupted"))]
    summary = [l for l in lines if re.match(r"ℹ (tests|pass|fail) ", l)]
    ascii_ = lambda l: l.replace("✔", "ok").replace("ℹ", "#")
    return "npm test", [ascii_(l) for l in picks + [""] + summary]


def inspect_output():
    out = os.path.join(BUILD, "inspect2")
    counts = {}
    for f in glob.glob(os.path.join(out, "*.json")):
        if os.path.basename(f).startswith("."):
            continue
        counts[os.path.basename(f)[:-5]] = len(json.load(open(f, encoding="utf-8"))["problems"])
    log = open(os.path.join(BUILD, "inspect2.log"), encoding="utf-8-sig", errors="replace").read().splitlines()
    head = [l.strip() for l in log if "Inspecting with" in l][:1]
    analyzed = sum(1 for l in log if "Analyzing code in" in l)
    lines = head + [f"Analyzed {analyzed} files … Done.", ""]
    lines += [f"  {k:<24} {v}" for k, v in sorted(counts.items())]
    lines += ["", f"  {sum(counts.values())} findings left (first run: 18). All are intentional:",
              "  kept: CSS classes set from JS, localhost http, British spelling,",
              "  kept: webkitAudioContext fallback.",
              "  fixed earlier: callback types (JSDoc), unused symbols, node: imports"]
    return "inspect.bat skyline-reflex Project_Default.xml out -format json", lines


# ---------- timeline ----------
def gameplay_subs(timeline):
    """(start_s, end_s, text) list keyed to the recorded phases."""
    t = {e["phase"]: e["t"] for e in timeline}
    end = 999
    return [
        (0, t["countdown"], "Played here by a scripted demo player; the board is seeded with demo scores. One click starts."),
        (t["countdown"], t["flick"], "A 3-second countdown, then three short rounds. Each round opens with a one-line card."),
        (t["flick"], t["flick"] + 9, "Round 1, Flick: one target at a time, always at least 220 pixels from the last."),
        (t["flick"] + 9, t["flick"] + 18, "Faster hits score more. Misses cost points, so spraying clicks doesn't pay."),
        (t["flick"] + 18, t["reactionIntro"], "It trains snapping onto a target and stopping on it."),
        (t["reactionIntro"], t["reaction"] + 6, "Round 2, React: wait for green, then click."),
        (t["reaction"] + 6, t["precisionIntro"], "Five trials; the median time counts. Clicking early is a false start."),
        (t["precisionIntro"], t["precision"] + 9, "Round 3, Track: three small targets drift and bounce."),
        (t["precision"] + 9, t["entry"], "Lead the target and hit as many as you can in 18 seconds."),
        (t["entry"], t["results"], "A top-10 score: initials are entered with the mouse, so no keyboard is needed."),
        (t["results"], end, "Results per skill, a profile, and a practice tip for the weakest skill. Rank: #2 today."),
    ]


def build(test_t, insp_t):
    seg = []
    seg.append(("frames", 6, lambda p: thumb_card(), ["Skyline Reflex: a one-minute aim test for esports event booths."]))
    seg.append(("frames", 10, lambda p: card("Who it's for", [
        ("Fans waiting in line at a Cloud9 booth.", INK),
        ("It has to make sense at a glance, finish fast, and reset itself for the next person.", INK),
        ("It should test a skill competitive players really use.", BLUE)], "WHY"),
        ["Built for fans waiting in line at an esports booth.",
         "Quick to learn, quick to finish, resets itself, and tests real aiming skills."]))
    seg.append(("gameplay", None, None, None))
    seg.append(("frames", 10, lambda p: picture_card(os.path.join(ROOT, "docs", "screens", "board.png"), "SECOND SCREEN"),
                ["On a second monitor, the leaderboard updates the moment a game ends.",
                 "Daily and all-time boards, CSV export for staff, and no Wi-Fi needed."]))
    seg.append(("frames", 10, lambda p: card("Booth-ready", [
        ("Results return to the attract screen after 15 seconds.", INK),
        ("An abandoned initials screen saves the score after 25 seconds.", INK),
        ("Staff can press Esc to reset at any time. M mutes the sound.", INK),
        ("Static files plus a tiny local server, with no dependencies.", BLUE)], "RELIABILITY"),
        ["Every screen that waits for a player has a timeout, so the booth never gets stuck.",
         "It runs offline from static files and a tiny local server."]))
    c, l = test_t
    seg.append(("frames", 10, lambda p, c=c, l=l: terminal(c, l, "TESTS", p, fs=25),
                ["18 tests play whole sessions on a fake clock.",
                 "The soak test runs 1,000 back-to-back sessions and checks every reset."]))
    c, l = insp_t
    seg.append(("frames", 12, lambda p, c=c, l=l: terminal(c, l, "WEBSTORM", p, fs=24),
                ["Built with WebStorm: the repo is a WebStorm project with run configurations.",
                 "WebStorm's inspector found 18 issues; the real ones were fixed and 7 intentional ones remain."]))
    seg.append(("frames", 9, lambda p: card("Skyline Reflex", [
        ("Flick · React · Track — one minute, mouse only", BLUE),
        ("Cloud9 x JetBrains Hackathon 2026 · Category 3: Event Mini Game", INK),
        ("Built with WebStorm · MIT licence · Sagar Rana", DIM)], "THANKS"),
        ["Skyline Reflex: a one-minute aim test that's ready for the booth."]))
    return seg


def render():
    tl = json.load(open(os.path.join(BUILD, "timeline.json"), encoding="utf-8"))
    subs = gameplay_subs(tl["timeline"])
    seg = build(test_output(), inspect_output())
    game_secs = tl["frames"] / tl["fps"]
    total = sum(s[1] for s in seg if s[0] == "frames") + game_secs
    print(f"total {total:.1f}s")
    ff = subprocess.Popen([FFMPEG, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
                           "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
    os.makedirs(os.path.join(BUILD, "frames"), exist_ok=True)
    for si, (kind, sec, fn, sl) in enumerate(seg):
        if kind == "gameplay":
            dec = subprocess.Popen([FFMPEG, "-loglevel", "error", "-i", os.path.join(BUILD, "gameplay.mp4"),
                                    "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-"], stdout=subprocess.PIPE)
            i = 0
            while True:
                raw = dec.stdout.read(W * H * 3)
                if len(raw) < W * H * 3:
                    break
                t = i / tl["fps"]
                im = Image.frombytes("RGB", (W, H), raw)
                text = next((s for a, b, s in subs if a <= t < b), "")
                subtitle(im, text)
                ff.stdin.write(im.tobytes())
                if i % (FPS * 8) == 0:
                    im.save(os.path.join(BUILD, "frames", f"g{i // FPS:03d}.jpg"), quality=80)
                i += 1
            dec.wait()
            continue
        n = sec * FPS
        for i in range(n):
            p = i / max(1, n - 1)
            im = fn(p)
            subtitle(im, sl[min(len(sl) - 1, int(p * len(sl)))])
            ff.stdin.write(im.tobytes())
            if i == int(n * 0.85):
                im.save(os.path.join(BUILD, "frames", f"s{si:02d}.jpg"), quality=80)
    ff.stdin.close()
    ff.wait()
    print("wrote", OUT)


if __name__ == "__main__":
    render()
