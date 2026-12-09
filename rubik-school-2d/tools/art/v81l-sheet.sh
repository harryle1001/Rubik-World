#!/usr/bin/env bash
# v81l · ghép ảnh so sánh TRƯỚC | SAU (đầu ra của v81l-shots.js) thành JPG nhẹ để đưa vào repo.
# Dùng: bash tools/art/v81l-sheet.sh <thư-mục-chụp> <thư-mục-ra>
# Máy tính: mỗi cảnh × bậc Mượt / Đẹp / Đẹp GPU, mỗi nửa thu về 720 px. Điện thoại: bậc Mượt / Đẹp, mỗi nửa 390 px.
set -e
IN="$1"; OUT="$2"; mkdir -p "$OUT"
for s in trua hoanghon dem mua thu tuyet; do
  for t in muot dep dep-gpu; do f="$s-$t-desktop.png"; [ -f "$IN/sau/$f" ] || continue
    ffmpeg -loglevel error -y -i "$IN/truoc/$f" -i "$IN/sau/$f" -filter_complex "[0]scale=720:-1:flags=area[a];[1]scale=720:-1:flags=area[b];[a][b]hstack" -q:v 4 "$OUT/${f%.png}.jpg"; done
  for t in muot dep; do f="$s-$t-phone.png"; [ -f "$IN/sau/$f" ] || continue
    ffmpeg -loglevel error -y -i "$IN/truoc/$f" -i "$IN/sau/$f" -filter_complex "[0]scale=390:-1:flags=area[a];[1]scale=390:-1:flags=area[b];[a][b]hstack" -q:v 4 "$OUT/${f%.png}.jpg"; done
done
ls "$OUT" | wc -l; du -sh "$OUT"
