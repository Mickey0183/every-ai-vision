from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1200, 630
base = Image.new("RGB", (W, H), (11, 17, 32))


def glow(cx, cy, r, color, alpha):
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    ld.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color + (alpha,))
    layer = layer.filter(ImageFilter.GaussianBlur(r * 0.55))
    base.paste(Image.alpha_composite(base.convert("RGBA"), layer).convert("RGB"), (0, 0))


glow(980, -40, 520, (243, 217, 141), 46)
glow(180, 520, 420, (127, 224, 200), 22)
glow(760, 660, 480, (255, 142, 127), 26)

grid = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(grid)
for x in range(0, W, 64):
    gd.line([(x, 0), (x, H)], fill=(255, 255, 255, 9))
for y in range(0, H, 64):
    gd.line([(0, y), (W, y)], fill=(255, 255, 255, 9))
base = Image.alpha_composite(base.convert("RGBA"), grid).convert("RGB")
d = ImageDraw.Draw(base)

serif = "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf"
sans = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf"
F = lambda p, s: ImageFont.truetype(p, s)

GOLD = (243, 217, 141)
GOLD2 = (216, 185, 113)
TEXT = (237, 242, 251)
MUTED = (152, 166, 190)
MUT2 = (122, 136, 161)

# orbit motif
cx, cy = 940, 300
for r, col in [(250, (243, 217, 141, 40)), (190, (243, 217, 141, 58)), (128, (243, 217, 141, 88))]:
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=col, width=1)
d.ellipse([cx - 46, cy - 46, cx + 46, cy + 46], fill=(243, 217, 141))
d.ellipse([cx - 20, cy - 20, cx + 20, cy + 20], fill=(11, 17, 32))
d.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], fill=(243, 217, 141))
d.ellipse([cx - 252, cy - 234, cx - 238, cy - 220], fill=(127, 224, 200))
d.ellipse([cx + 150, cy + 208, cx + 165, cy + 223], fill=(255, 142, 127))


def track(draw, xy, txt, font, fill, spacing=4.4):
    x, y = xy
    for ch in txt:
        draw.text((x, y), ch, font=font, fill=fill)
        x += draw.textlength(ch, font=font) + spacing


track(d, (72, 84), "EVERYFESTA  ·  AI PLATFORM PROPOSAL 2026", F(sans, 17), GOLD, 4.2)
d.line([(72, 124), (140, 124)], fill=(243, 217, 141), width=2)

d.text((72, 158), "모두가 쉽게 AI를,", font=F(serif, 64), fill=TEXT)
d.text((72, 244), "재능은 K-Culture로", font=F(serif, 64), fill=GOLD)

d.text((74, 362), "기억하고, 실행하고, 창작하는", font=F(sans, 25), fill=MUTED)
d.text((74, 400), "K-Culture AI 허브로의 전환", font=F(sans, 25), fill=MUTED)

# chips on their own layer so the translucent fill composites correctly
ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
od = ImageDraw.Draw(ov)
chips = ["Everyfesta", "Stay", "Pick", "Travel", "K-Webtoon", "Game", "Stock"]
x, y = 74, 480
cf = F(sans, 18)
for c in chips:
    w = od.textlength(c, font=cf)
    od.rounded_rectangle([x, y, x + w + 30, y + 38], radius=19,
                         outline=(243, 217, 141, 80), width=1, fill=(243, 217, 141, 16))
    od.text((x + 15, y + 8), c, font=cf, fill=(216, 226, 242, 240))
    x += w + 30 + 9

base = Image.alpha_composite(base.convert("RGBA"), ov).convert("RGB")
d = ImageDraw.Draw(base)

d.line([(72, 566), (1128, 566)], fill=(255, 255, 255, 30), width=1)
d.text((72, 584), "5 ARCHITECTURES  ·  7 SERIES  ·  3 PHASES", font=F(sans, 15), fill=MUT2)
d.text((946, 584), "everyfesta.com", font=F(sans, 15), fill=GOLD2)

base.save("og-cover.png", optimize=True)
print("saved", base.size)
