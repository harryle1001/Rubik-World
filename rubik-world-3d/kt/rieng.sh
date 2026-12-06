cd "D:/CLAUDE CODE/Rubik-World-gop"; export PORT=3977
node server/index.js > kt/server2.log 2>&1 & SV=$!
until curl -s -o /dev/null http://localhost:3977/ocean.html; do sleep 1; done
for c in bike house destiny lighthouse ferry; do
  echo "== $c"; GPU=1 node tools/full-playtest.mjs --size=desk --only=$c --url=http://localhost:3977 --out=kt/rieng-$c --json=kt/rieng-$c.json 2>&1 | grep -E "^(PASS|FAIL) " | grep -vE "^(PASS|FAIL)  (load|guest|intro)"
done
kill $SV; echo XONG
