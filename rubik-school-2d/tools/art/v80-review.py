# v80 · ảnh so sánh trước/sau: mỗi hàng = 1 điểm chụp (TRƯỚC | SAU), vòng đỏ đánh số = 3 vùng đổi nhiều nhất (tự tìm theo độ lệch điểm ảnh).
# Dùng: python3 tools/art/v80-review.py docs/art-v80/before docs/art-v80/after docs/art-v80/review.png
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageChops
B, A, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
fs = sorted(f for f in os.listdir(B) if f.endswith('.png'))
S = .5; rows = []; n = 1
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18); fsm = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
except Exception: font = fsm = ImageFont.load_default()
for f in fs:
    b = Image.open(os.path.join(B, f)).convert('RGB'); a = Image.open(os.path.join(A, f)).convert('RGB')
    w, h = b.size; d = ImageChops.difference(b, a).convert('L'); BS = 96; cells = []
    for y in range(0, h - BS + 1, BS // 2):
        for x in range(0, w - BS + 1, BS // 2):
            cells.append((sum(d.crop((x, y, x + BS, y + BS)).resize((8, 8)).tobytes()), x, y))
    cells.sort(reverse=True); pick = []
    for s, x, y in cells:
        if all(abs(x - px) >= BS * 1.6 or abs(y - py) >= BS * 1.6 for _, px, py in pick): pick.append((s, x, y))
        if len(pick) == 3: break
    bw, bh = int(w * S), int(h * S); row = Image.new('RGB', (bw * 2 + 30, bh + 28), (34, 38, 52)); dr = ImageDraw.Draw(row)
    row.paste(b.resize((bw, bh), Image.LANCZOS), (10, 24)); row.paste(a.resize((bw, bh), Image.LANCZOS), (bw + 20, 24))
    name = f[:-4].split('-', 1)[1]
    dr.text((12, 4), 'TRƯỚC · ' + name, fill=(230, 230, 240), font=fsm); dr.text((bw + 22, 4), 'SAU · ' + name, fill=(230, 230, 240), font=fsm)
    for _, x, y in pick:
        for ox in (10, bw + 20):
            cx, cy, r = ox + (x + BS / 2) * S, 24 + (y + BS / 2) * S, BS * S * .62
            dr.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(235, 40, 40), width=3)
            dr.ellipse((cx + r * .55, cy - r - 4, cx + r * .55 + 24, cy - r + 20), fill=(235, 40, 40))
            dr.text((cx + r * .55 + 12, cy - r + 8), str(n), fill='white', font=font, anchor='mm')
        n += 1
    rows.append(row)
W = rows[0].width; H = sum(r.height for r in rows) + 40
out = Image.new('RGB', (W, H), (34, 38, 52)); ImageDraw.Draw(out).text((12, 10), os.environ.get('TITLE', 'Một nét vẽ cho cả thế giới') + ' — vòng đỏ = vùng thay đổi nhiều nhất', fill='white', font=font)
y = 40
for r in rows: out.paste(r, (0, y)); y += r.height
out.save(OUT, optimize=True); print(OUT, out.size, 'vòng', n - 1)
