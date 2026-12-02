# Xóa dấu sao Gemini ở góc phải dưới: chép mảng cùng hoa văn cách đúng một chu kỳ (giữ texture lặp liền mạch).
import sys
sys.stdout.reconfigure(encoding="utf-8")
from PIL import Image
viec = {  # tệp: (dx, dy) dời nguồn
    "go_than.png": (0, -2048 // 6),
    "go_boong.png": (-2048 // 8, 0),
    "vai_buom.png": (0, -2048 // 4),
    "keyart.png": (-262, 0),
}
for ten, (dx, dy) in viec.items():
    im = Image.open(ten).convert("RGB")
    w, h = im.size
    s = 178 if ten != "keyart.png" else 160
    hop = (w - s, h - s, w, h)
    vung = im.crop((hop[0] + dx, hop[1] + dy, hop[2] + dx, hop[3] + dy))
    im.paste(vung, hop[:2])
    im.save(ten)
    print(ten, im.size, "đã xóa dấu ở", hop)
