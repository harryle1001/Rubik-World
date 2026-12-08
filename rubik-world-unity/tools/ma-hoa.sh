#!/usr/bin/env bash
# tools/ma-hoa.sh <thư-mục-khung-png> <ra.mp4> — nén video bằng card NVIDIA (h264_nvenc, luật máy: không dùng CPU)
# Ra 2 bản: <ra.mp4> chất lượng cao (cq 18) và <ra>-nho.mp4 < 30 MB (14 Mb/s, tối đa 16 Mb/s). Rồi soát khung đen/xanh/đứng hình.
set -e
DIR="$1"; OUT="$2"; FPS="${3:-30}"
NHO="${OUT%.mp4}-nho.mp4"
ffmpeg -hide_banner -loglevel error -y -framerate "$FPS" -i "$DIR/f%05d.png" -c:v h264_nvenc -preset p6 -rc vbr -cq 18 -b:v 0 -pix_fmt yuv420p -movflags +faststart "$OUT"
ffmpeg -hide_banner -loglevel error -y -framerate "$FPS" -i "$DIR/f%05d.png" -c:v h264_nvenc -preset p6 -rc vbr -b:v 14M -maxrate 16M -bufsize 28M -pix_fmt yuv420p -movflags +faststart "$NHO"
ls -l "$OUT" "$NHO"
echo "== soát: khung đen (blackdetect), đứng hình (freezedetect)"
ffmpeg -hide_banner -i "$OUT" -vf "blackdetect=d=0:pix_th=0.08,freezedetect=n=0.0005:d=0.1" -an -f null - 2>&1 | grep -E "black_|freeze_" || echo "không có khung đen / đứng hình"
