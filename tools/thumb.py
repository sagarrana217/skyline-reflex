"""Devpost main thumbnail (1500x1000, 3:2) and YouTube thumbnail (1280x720)
in the game's own night-sky style.

    python tools/thumb.py   ->  docs/promo/devpost_thumb.jpg, docs/promo/yt_thumbnail.jpg
"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FD = "C:/Windows/Fonts/"
S = 2  # supersample
W, H = 1500 * S, 1000 * S


def F(name, size):
    return ImageFont.truetype(FD + name, int(size * S))


BLACK, BOLD, REG = "seguibl.ttf", "segoeuib.ttf", "segoeui.ttf"
WHITE = (255, 255, 255)
GOLD = (251, 191, 36)
CYAN = (56, 189, 248)
GREEN = (74, 222, 128)
PINK = (244, 114, 182)
SOFT = (191, 219, 254)


def sky(H=H):
    top, bot = (8, 17, 45), (37, 99, 200)
    im = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=tuple(int(a + (b - a) * t) for a, b in zip(top, bot)))
    # soft clouds like the game background
    cl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    c = ImageDraw.Draw(cl)
    for cx, cy, r in [(130, 820, 70), (420, 930, 90), (1380, 860, 80), (1180, 120, 60), (60, 140, 55), (760, 960, 70)]:
        for dx, dy, k in [(-0.8, 0.1, 0.9), (0, -0.2, 1.1), (0.8, 0.1, 0.9), (0.1, 0.35, 0.9)]:
            rr = r * k * S
            x, y = (cx + dx * r) * S, (cy + dy * r) * S
            c.ellipse((x - rr, y - rr, x + rr, y + rr), fill=(255, 255, 255, 20))
    im.paste(cl, (0, 0), cl)
    return im


def target(d, cx, cy, r, ring=CYAN):
    cx, cy, r = cx * S, cy * S, r * S
    d.ellipse((cx - r * 1.12, cy - r * 1.12, cx + r * 1.12, cy + r * 1.12), fill=(37, 99, 235))
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=WHITE)
    d.ellipse((cx - r * 0.62, cy - r * 0.62, cx + r * 0.62, cy + r * 0.62), fill=ring)
    d.ellipse((cx - r * 0.22, cy - r * 0.22, cx + r * 0.22, cy + r * 0.22), fill=WHITE)


def crosshair(d, cx, cy, r, col=WHITE):
    cx, cy, r = cx * S, cy * S, r * S
    w = int(4 * S)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=col, width=w)
    for a, b in [((cx - r * 1.5, cy), (cx - r * 0.45, cy)), ((cx + r * 0.45, cy), (cx + r * 1.5, cy)),
                 ((cx, cy - r * 1.5), (cx, cy - r * 0.45)), ((cx, cy + r * 0.45), (cx, cy + r * 1.5))]:
        d.line([a, b], fill=col, width=w)
    d.ellipse((cx - 5 * S, cy - 5 * S, cx + 5 * S, cy + 5 * S), fill=(239, 68, 68))


def framed(im, path, box, radius=22):
    x0, y0, x1, y1 = [v * S for v in box]
    shot = Image.open(path).convert("RGB")
    sw, sh = x1 - x0, y1 - y0
    # cover-crop
    k = max(sw / shot.width, sh / shot.height)
    shot = shot.resize((int(shot.width * k), int(shot.height * k)), Image.LANCZOS)
    ox, oy = (shot.width - sw) // 2, (shot.height - sh) // 2
    shot = shot.crop((ox, oy, ox + sw, oy + sh))
    # glow + shadow
    glow = Image.new("RGBA", im.size, (0, 0, 0, 0))
    g = ImageDraw.Draw(glow)
    g.rounded_rectangle((x0 - 14 * S, y0 - 14 * S, x1 + 14 * S, y1 + 14 * S), (radius + 12) * S, fill=(56, 189, 248, 90))
    glow = glow.filter(ImageFilter.GaussianBlur(26 * S))
    im.paste(glow, (0, 0), glow)
    mask = Image.new("L", (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, sw, sh), radius * S, fill=255)
    im.paste(shot, (x0, y0), mask)
    ImageDraw.Draw(im).rounded_rectangle((x0, y0, x1, y1), radius * S, outline=(147, 197, 253), width=3 * S)


def pill(d, x, y, text, col, size=26):
    f = F(BOLD, size)
    tw = d.textlength(text, font=f)
    h = (size + 22) * S
    x, y = x * S, y * S
    d.rounded_rectangle((x, y, x + tw + 44 * S, y + h), h / 2, fill=col)
    d.text((x + 22 * S + tw / 2, y + h / 2), text, font=f, fill=(8, 17, 45), anchor="mm")
    return (x + tw + 44 * S) / S


def main():
    im = sky()
    d = ImageDraw.Draw(im)

    # event line
    d.text((70 * S, 62 * S), "CLOUD9 x JETBRAINS  ·  EVENT MINI GAME", font=F(BOLD, 28), fill=SOFT)

    # title with a soft glow
    title_font = F(BLACK, 150)
    glow = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).text((62 * S, 92 * S), "SKYLINE", font=title_font, fill=(56, 189, 248, 170))
    ImageDraw.Draw(glow).text((62 * S, 238 * S), "REFLEX", font=title_font, fill=(56, 189, 248, 170))
    glow = glow.filter(ImageFilter.GaussianBlur(18 * S))
    im.paste(glow, (0, 0), glow)
    d = ImageDraw.Draw(im)
    d.text((62 * S, 92 * S), "SKYLINE", font=title_font, fill=WHITE)
    d.text((62 * S, 238 * S), "REFLEX", font=title_font, fill=GOLD)

    d.text((70 * S, 440 * S), "A one-minute aim test", font=F(BOLD, 46), fill=WHITE)
    d.text((70 * S, 500 * S), "for esports event booths", font=F(BOLD, 46), fill=SOFT)

    # three rounds
    y = 600
    rounds = [("FLICK", "hit fast", CYAN), ("REACT", "wait for green", GREEN), ("TRACK", "lead the target", PINK)]
    x = 70
    for name, sub, col in rounds:
        d.rounded_rectangle((x * S, y * S, (x + 196) * S, (y + 128) * S), 22 * S, fill=(8, 17, 45), outline=col, width=3 * S)
        d.text(((x + 98) * S, (y + 48) * S), name, font=F(BLACK, 38), fill=col, anchor="mm")
        d.text(((x + 98) * S, (y + 94) * S), sub, font=F(BOLD, 21), fill=SOFT, anchor="mm")
        x += 214

    # bottom chips
    cx = 70
    for text, col in [("60 s · mouse only", GOLD), ("Offline live leaderboard", CYAN)]:
        cx = pill(d, cx, 790, text, col) + 16

    d.text((70 * S, 905 * S), "Built with WebStorm  ·  plays in any browser", font=F(BOLD, 30), fill=WHITE)

    # hero screenshot: the results screen, kept upright so the text stays crisp
    framed(im, os.path.join(ROOT, "docs/screens/game-results.jpg"), (735, 170, 1440, 567))
    framed(im, os.path.join(ROOT, "docs/screens/board.png"), (835, 610, 1440, 950))

    d = ImageDraw.Draw(im)
    # gameplay decoration
    target(d, 1395, 120, 34)
    crosshair(d, 1300, 118, 26)

    out = im.resize((1500, 1000), Image.LANCZOS)
    path = os.path.join(ROOT, "docs/promo/devpost_thumb.jpg")
    out.save(path, quality=92)
    print(path, os.path.getsize(path))


def yt():
    """16:9 version: same pieces, tighter vertical rhythm, no footer line."""
    im = sky(844 * S)
    title_font = F(BLACK, 150)
    glow = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).text((62 * S, 30 * S), "SKYLINE", font=title_font, fill=(56, 189, 248, 170))
    ImageDraw.Draw(glow).text((62 * S, 176 * S), "REFLEX", font=title_font, fill=(56, 189, 248, 170))
    glow = glow.filter(ImageFilter.GaussianBlur(18 * S))
    im.paste(glow, (0, 0), glow)
    d = ImageDraw.Draw(im)
    d.text((62 * S, 30 * S), "SKYLINE", font=title_font, fill=WHITE)
    d.text((62 * S, 176 * S), "REFLEX", font=title_font, fill=GOLD)
    d.text((70 * S, 380 * S), "A one-minute aim test", font=F(BOLD, 46), fill=WHITE)
    d.text((70 * S, 440 * S), "for esports event booths", font=F(BOLD, 46), fill=SOFT)
    y, x = 540, 70
    for name, sub, col in [("FLICK", "hit fast", CYAN), ("REACT", "wait for green", GREEN), ("TRACK", "lead the target", PINK)]:
        d.rounded_rectangle((x * S, y * S, (x + 196) * S, (y + 128) * S), 22 * S, fill=(8, 17, 45), outline=col, width=3 * S)
        d.text(((x + 98) * S, (y + 48) * S), name, font=F(BLACK, 38), fill=col, anchor="mm")
        d.text(((x + 98) * S, (y + 94) * S), sub, font=F(BOLD, 21), fill=SOFT, anchor="mm")
        x += 214
    cx = 70
    for text, col in [("60 s · mouse only", GOLD), ("Offline live leaderboard", CYAN)]:
        cx = pill(d, cx, 718, text, col) + 16
    framed(im, os.path.join(ROOT, "docs/screens/game-results.jpg"), (735, 130, 1440, 527))
    framed(im, os.path.join(ROOT, "docs/screens/board.png"), (835, 568, 1440, 800))
    d = ImageDraw.Draw(im)
    target(d, 1395, 66, 30)
    crosshair(d, 1306, 64, 22)
    out = im.resize((1280, 720), Image.LANCZOS)
    path = os.path.join(ROOT, "docs/promo/yt_thumbnail.jpg")
    out.save(path, quality=92)
    print(path, os.path.getsize(path))


if __name__ == "__main__":
    main()
    yt()
