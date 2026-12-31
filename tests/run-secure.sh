#!/bin/bash
# اختبار حماية «تمريني»: القواعد + التطبيق مع محاكي Firebase محلي (لا يلمس البيانات الحقيقية). يحتاج Java وnpm.
cd "$(dirname "$0")/.." || exit 1
W=$PWD/tests/.work/fb; mkdir -p "$W"
[ -d "$W/node_modules/firebase-tools" ] || (cd "$W" && npm init -y >/dev/null && npm i firebase-tools@13 firebase@9.23.0 >/dev/null 2>&1)
echo '{"rules":{".read":false}}' > "$W/r.json"
echo '{"database":{"rules":"r.json"},"emulators":{"database":{"port":9000},"auth":{"port":9099},"ui":{"enabled":false}}}' > "$W/firebase.json"
curl -s -o /dev/null http://127.0.0.1:8765/sports.html || { python3 -m http.server 8765 >/dev/null 2>&1 & }
export FBDIR=$W/node_modules/firebase R=$PWD NODE_PATH=${NODE_PATH:-$(npm root -g)}
cd "$W" && npx firebase emulators:exec --project demo-tamreeni 'cd "$R"; for t in ${T:-rules secure_ui admin mgr snap snap_safe sync photo_small}; do o=$(timeout 240 node tests/secure/test_$t.js 2>&1); echo "$t ok=$(echo "$o"|grep -c "^✓") fail=$(echo "$o"|grep -c "FAIL\|CRASH")"; echo "$o"|grep "FAIL\|CRASH"|head -5; echo "$o"|grep -q "FAIL\|CRASH" && f=1; done; exit ${f:-0}' 2>&1 | grep -E "ok=|FAIL|CRASH|Error"
cd "$W" && npx firebase emulators:exec --project demo-tamreeni 'cd "$R"; for t in ${T:-rules secure_ui admin mgr snap snap_safe sync}; do o=$(timeout 240 node tests/secure/test_$t.js 2>&1); echo "$t ok=$(echo "$o"|grep -c "^✓") fail=$(echo "$o"|grep -c "FAIL\|CRASH")"; echo "$o"|grep "FAIL\|CRASH"|head -5; echo "$o"|grep -q "FAIL\|CRASH" && f=1; done; exit ${f:-0}' 2>&1 | grep -E "ok=|FAIL|CRASH|Error"
cd "$W" && npx firebase emulators:exec --project demo-tamreeni 'cd "$R"; for t in ${T:-rules secure_ui admin mgr sync seed}; do o=$(timeout 240 node tests/secure/test_$t.js 2>&1); echo "$t ok=$(echo "$o"|grep -c "^✓") fail=$(echo "$o"|grep -c "FAIL\|CRASH")"; echo "$o"|grep "FAIL\|CRASH"|head -5; echo "$o"|grep -q "FAIL\|CRASH" && f=1; done; exit ${f:-0}' 2>&1 | grep -E "ok=|FAIL|CRASH|Error"
exit ${PIPESTATUS[0]}
