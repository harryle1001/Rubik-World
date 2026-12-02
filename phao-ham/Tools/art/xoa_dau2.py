# Xóa dấu sao Gemini (góc phải dưới) cho ảnh thế giới: chép mảng cùng hoa văn cách 1 chu kỳ (các texture này lặp 2x2 bên trong).
import sys
sys.stdout.reconfigure(encoding="utf-8")
from PIL import Image
for ten, dx in {"mat_nuoc.png": -1024, "co.png": -1024, "cat.png": -1024, "da.png": -1024, "bau_troi.png": -420}.items():
    im = Image.open(ten).convert("RGB"); w, h = im.size; s = 178
    hop = (w - s, h - s, w, h)
    im.paste(im.crop((hop[0] + dx, hop[1], hop[2] + dx, hop[3])), hop[:2])
    im.save(ten); print(ten, im.size, "ok")
