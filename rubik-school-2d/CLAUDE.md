# HA QUAN RUBIK SCHOOL 2D — hướng dẫn cho Claude

## Nguồn chính và các nơi chạy game
- **Nguồn chính = repo này** (github.com/harryle1001/rubikschool2d, nhánh main). Mọi nâng cấp làm ở đây.
- **Web:** https://harryle1001.github.io/RubikSchool2D/ — GitHub Pages (nhánh `main`, gốc `/`, có `.nojekyll`), tự cập nhật 1–2 phút sau khi push. Netlify đã bỏ (từ v76).
- **Giám đốc dự án:** agent `giam-doc-du-an` (`.claude/agents/`) — soát tình trạng, chạy kiểm tra, lên kế hoạch vNN, ghi `docs/giam-doc/tinh-trang.md`. Gọi nó sau mỗi bản cập nhật và trước khi push.
- **Artifact claude.ai:** https://claude.ai/artifact/TwTDUtsCB7WB8wjDz41oKv — bản cũ (~v42, 2026-11-17). Chỉ cập nhật khi người dùng yêu cầu, từ thư mục này (index.html, sw.js, css/, dist/, js/, assets/ cần dùng). Giới hạn artifact: tối đa 511 file/bản, 255 file/lần đăng. assets/cc0 có ~1.180 file nên chỉ đưa lên file game thực sự dùng.
- Trong claude.ai game dùng window.claude (db/room/user); ngoài claude.ai thì `js/fb-bridge.js` nối Firebase (`firestore.rules`).

## Chạy trên máy
- Thử: `node tools/build/serve.js . 8761` → http://localhost:8761 (chế độ dev, nạp từng file trong js/).
  Muốn chạy giống web thật (bản gói + service worker) thì mở http://127.0.0.2:8761/.
- Trong Claude desktop: preview `rubik2d-dev` (cấu hình ở `D:\CLAUDE CODE\.claude\launch.json`).

## Sửa code
- Sửa bất kỳ file trong `js/` thì phải build lại trước khi push: `cd tools/build && npm i && node build.js` (xem tools/build/README.md). Không sửa tay `sw.js` và `dist/`.
- Lớp mở rộng mới: `js/ext/vNN-*.js`, thêm vào danh sách FILES (index.html + tools/build/build.js).
- Quy tắc vẽ/hiệu năng/điện thoại: skill `truong-rubik-game-dev`. Kiểm tra ở 390×844, 844×390, 1440×900.
- **Kiểm tra tự động sau mỗi lần sửa** (máy chủ 8761 đang chạy): `PLAYWRIGHT_BROWSERS_PATH='D:\ai-cache\ms-playwright' node tools/build/phonecheck.js`
  → `tools/build/phonecheck-out/report.md` + ảnh. Đo FPS đứng/đi, nhân vật đi được bao xa (vuốt ngón tay thật trên điện thoại, phím trên máy tính),
  lỗi console, tràn ngang, nút < 44px, chữ < 14px. Chặn Firebase, vào game bằng nhân vật thử qua `__dbg` (không tạo tài khoản thật).
  FPS máy tính trong Chromium headless thấp hơn máy thật (không GPU) — chỉ so giữa các lần chạy.
- Toàn bộ chữ hiển thị bằng tiếng Việt.
