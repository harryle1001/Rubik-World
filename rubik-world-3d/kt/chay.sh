#!/bin/bash
# Kiểm thử bản gộp trên cổng riêng 3977 (không đụng 3000/3900/3955). Chạy lần lượt, 1 trình duyệt một lúc.
cd "D:/CLAUDE CODE/Rubik-World-gop"
export PORT=3977
node server/index.js > kt/server.log 2>&1 &
SV=$!
until curl -s -o /dev/null http://localhost:3977/ocean.html; do sleep 1; done
echo "== full-playtest $(date +%T)"; GPU=1 node tools/full-playtest.mjs --size=desk --url=http://localhost:3977 --out=kt/playtest --json=kt/playtest.json > kt/playtest.log 2>&1; echo "exit $?"
echo "== collide sweep $(date +%T)"; GPU=1 node tools/collide-test.mjs kt/collide --sweep > kt/collide.log 2>&1; echo "exit $?"
echo "== opening-shot $(date +%T)"; GPU=1 node tools/opening-shot.mjs kt/opening --url=http://localhost:3977 > kt/opening.log 2>&1; echo "exit $?"
taskkill //PID $SV //F >/dev/null 2>&1; for p in $(netstat -ano | grep -E ":3977 .*LISTEN" | awk '{print $5}' | sort -u); do taskkill //PID $p //F >/dev/null; done
echo "== XONG $(date +%T)"
