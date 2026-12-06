from PIL import Image, ImageDraw, ImageFilter, ImageFont
import math

W, H = 1200, 630
base = Image.new("RGB", (W, H), (11, 17, 32))


def glow(cx, cy, r, color, alpha):
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    ld.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color + (alpha,))
    layer = layer.filter(ImageFilter.GaussianBlur(r * 0.55))
    base.paste(Image.alpha_composite(base.convert("RGBA"), layer).convert("RGB"), (0, 0))


glow(980, -40, 520, (243, 217, 141), 46)
glow(150, 540, 420, (127, 224, 200), 22)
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

# ---------- ecosystem motif: core hub + 8 verticals ----------
cx, cy = 952, 292
R = 196
for r, col in [(R + 46, (243, 217, 141, 30)), (R, (243, 217, 141, 52)), (86, (243, 217, 141, 80))]:
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=col, width=1)
for i in range(8):
    a = math.radians(-90 + i * 45)
    x, y = cx + R * math.cos(a), cy + R * math.sin(a)
    col = (127, 224, 200) if i % 3 == 0 else ((255, 142, 127) if i % 3 == 1 else GOLD)
    d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=col)
    d.line([(cx + 72 * math.cos(a), cy + 72 * math.sin(a)), (x - 6 * math.cos(a), y - 6 * math.sin(a))],
           fill=(243, 217, 141, 34), width=1)
d.ellipse([cx - 64, cy - 64, cx + 64, cy + 64], fill=(15, 24, 41), outline=(243, 217, 141, 170), width=1)
core_lbl = F(sans, 10)
core_nm = F(serif, 17)
lw = d.textlength("CORE HUB", font=core_lbl)
d.text((cx - lw / 2, cy - 30), "CORE HUB", font=core_lbl, fill=GOLD2)
lw2 = d.textlength("Everyfesta", font=core_nm)
d.text((cx - lw2 / 2, cy - 12), "Everyfesta", font=core_nm, fill=TEXT)
eng = F(sans, 10)
lw3 = d.textlength("9 SERIES", font=eng)
d.text((cx - lw3 / 2, cy + 18), "9 SERIES", font=eng, fill=(127, 224, 200))


def track(draw, xy, txt, font, fill, spacing=4.4):
    x, y = xy
    for ch in txt:
        draw.text((x, y), ch, font=font, fill=fill)
        x += draw.textlength(ch, font=font) + spacing


# ---------- copy ----------
track(d, (72, 78), "EVERY CULTURE  ·  K-CULTURE ECOSYSTEM 2026", F(sans, 17), GOLD, 3.6)
d.line([(72, 118), (140, 118)], fill=(243, 217, 141), width=2)

d.text((70, 140), "Every Culture", font=F(serif, 68), fill=GOLD)
d.text((70, 232), "K-Culture를 잇는", font=F(serif, 54), fill=TEXT)
d.text((70, 300), "AI·결제 통합 생태계", font=F(serif, 54), fill=TEXT)

d.text((72, 392), "Everyfesta를 중심으로 아홉 개의 K-Culture가 만나고,", font=F(sans, 20), fill=MUTED)
d.text((72, 422), "Every AI와 Every Pay가 한 번의 결제로 잇습니다", font=F(sans, 20), fill=MUTED)

# chips on their own layer so the translucent fill composites correctly
ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
od = ImageDraw.Draw(ov)
rows = [
    ["Everyfesta", "Every Webtoon", "Every Pick", "Every Stay", "Every Travel"],
    ["Every Music", "Every K-pop", "Every Date", "Every Study", "Every AI", "Every Pay"],
]
cf = F(sans, 17)
y = 474
for ri, chips in enumerate(rows):
    x = 74
    for c in chips:
        w = od.textlength(c, font=cf)
        fill = (243, 217, 141, 20) if ri == 1 and c in ("Every AI", "Every Pay") else (243, 217, 141, 14)
        outline = (243, 217, 141, 110) if ri == 1 and c in ("Every AI", "Every Pay") else (243, 217, 141, 70)
        od.rounded_rectangle([x, y, x + w + 28, y + 36], radius=18, outline=outline, width=1, fill=fill)
        od.text((x + 14, y + 7), c, font=cf, fill=(230, 238, 250, 245))
        x += w + 28 + 8
    y += 44

base = Image.alpha_composite(base.convert("RGBA"), ov).convert("RGB")
d = ImageDraw.Draw(base)

d.line([(72, 574), (1128, 574)], fill=(255, 255, 255, 30), width=1)
d.text((72, 592), "1 CORE HUB  ·  8 VERTICALS  ·  2 ENGINES", font=F(sans, 15), fill=MUT2)
d.text((946, 592), "everyfesta.com", font=F(sans, 15), fill=GOLD2)

base.save("og-cover.png", optimize=True)
print("saved", base.size)
