# prep_concepts.py — cắt ảnh nhìn ngang (bên xích) từ concept Flow gốc 00–06: xoá chữ tiêu đề + ô 3/4, giữ thành phần lớn nhất.
# Dùng: python prep_concepts.py <thư mục concept gốc> <thư mục ra>   (ảnh ra: side-NN.png, nền kem phẳng)
import sys, os, glob
from collections import deque
import numpy as np
from PIL import Image, ImageDraw

BLANK = {  # toạ độ trên ảnh 1376 px ngang: [ô 3/4, chữ tiêu đề]
    '00': [(958, 30, 1345, 470), (35, 35, 585, 115)],
    '01': [(932, 22, 1345, 425), (35, 35, 385, 145)],
    '02': [(1098, 22, 1350, 400), (962, 22, 1350, 312), (35, 35, 445, 118)],
    '03': [(934, 22, 1345, 372), (35, 35, 405, 118)],
    '04': [(990, 30, 1345, 500), (922, 30, 1345, 402), (35, 35, 530, 108)],
    '05': [(940, 18, 1355, 343), (35, 35, 750, 112)],
    '06': [(1803 / 1.8721, 80 / 1.8721, 2490 / 1.8721, 725 / 1.8721), (80 / 1.8721, 95 / 1.8721, 1300 / 1.8721, 215 / 1.8721)],
}

def largest_object(arr, tol=0.07):
    H, W = arr.shape[:2]
    bg = np.median(np.concatenate([arr[0], arr[-1], arr[:, 0], arr[:, -1]]), axis=0)
    obj = np.linalg.norm(arr - bg, axis=2) > tol
    lab = np.zeros((H, W), np.int32); best, bestn, cur = 0, 0, 0
    for y0, x0 in zip(*np.nonzero(obj)):
        if lab[y0, x0]: continue
        cur += 1; lab[y0, x0] = cur; q = deque([(y0, x0)]); n = 0
        while q:
            y, x = q.popleft(); n += 1
            for dy in (-2, -1, 0, 1, 2):          # nối qua khe 1 px (nan hoa mảnh)
                for dx in (-2, -1, 0, 1, 2):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < H and 0 <= xx < W and obj[yy, xx] and not lab[yy, xx]:
                        lab[yy, xx] = cur; q.append((yy, xx))
        if n > bestn: best, bestn = cur, n
    return lab == best, bg

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
for k, rects in BLANK.items():
    f = glob.glob(os.path.join(src, f'{k}-*.jpg'))[0]
    im = Image.open(f).convert('RGB')
    if im.width != 1376: im = im.resize((1376, round(im.height * 1376 / im.width)), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255
    bg0 = np.median(np.concatenate([a[0], a[-1]]), axis=0)
    d = ImageDraw.Draw(im)
    for r in rects: d.rectangle([int(v) for v in r], fill=tuple(int(c * 255) for c in bg0))
    a = np.asarray(im).astype(np.float32) / 255
    m, bg = largest_object(a)
    ys, xs = np.nonzero(m); pad = 12
    y0, y1, x0, x1 = max(ys.min() - pad, 0), ys.max() + pad, max(xs.min() - pad, 0), xs.max() + pad
    a2 = a.copy(); a2[~m] = bg
    Image.fromarray((a2[y0:y1, x0:x1] * 255).astype(np.uint8)).save(os.path.join(out, f'side-{k}.png'))
    print(k, 'bbox', (x0, y0, x1, y1), 'tỉ lệ ngang/cao', round((x1 - x0) / (y1 - y0), 3))
