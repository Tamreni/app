#!/bin/bash
# اختبارات «تمريني»: كل رياضة (فاتح/داكن) + نقاط وسيتات الطائرة
cd "$(dirname "$0")/.." || exit 1
W=$PWD/tests/.work; mkdir -p "$W"
curl -s -o /dev/null http://127.0.0.1:8765/sports.html || { python3 -m http.server 8765 >/dev/null 2>&1 & timeout 1 true; }
python3 build-sports.py --all >/dev/null || exit 1   # نسخة اختبار فيها كل الرياضات مفتوحة (الطائرة والبادل معلّقة في المنشورة)
fail=0
# نفس اختبارات «تمرين ساف» والنخبة على كورة «تمريني»
if [ ! -d "$W/fa/package" ]; then (cd "$W" && mkdir -p fa && cd fa && npm pack @vladmandic/face-api@1.7.13 --silent >/dev/null 2>&1 && tar xzf vladmandic-face-api-1.7.13.tgz && rm -f *.tgz) || echo "⚠️ ما قدرت أنزّل face-api"; fi
foot(){ o=$(timeout 280 node tests/as-football.js "$@" 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH\|Error')
  echo "football-full $(basename $1 .js) ${*:2} ok=$n fail=$f" | sed "s#$W ##"; echo "$o"|grep 'FAIL\|CRASH\|Error'|head -3; if [ "$f" -gt 0 ] || [ "$n" -eq 0 ]; then fail=1; fi; }
for m in "local light" "cloud dark" "local dark" "cloud light"; do foot tests/test_training.js "$W" $m; done
for t in potm_hidden potm_expire potm_archive attr_slider rate_input tabbar_blur; do foot tests/test_$t.js training; done
for th in light dark; do foot tests/test_kitty_open.js training $th; done
o=$(timeout 100 node tests/test_photo_queue.js sports 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH'); echo "photo-queue ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
for th in light dark; do
  o=$(timeout 150 node tests/test_soon_late.js $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH'); echo "soon+late $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done
for sp in football volleyball padel; do for th in light dark; do
  o=$(timeout 200 node tests/test_sports.js "$W" $sp $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "sports $sp $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done; done
for th in light dark; do
  o=$(timeout 250 node tests/test_volleyball.js "$W" $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "volleyball-match $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done
for th in light dark; do
  o=$(timeout 250 node tests/test_padel.js "$W" $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "padel-match $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done
for th in light dark; do
  o=$(timeout 250 node tests/test_padel_rounds.js "$W" $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "padel-rounds $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done
for th in light dark; do
  o=$(SHOT=$W/vbc_$th.png timeout 150 node tests/test_vb_custom.js $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH\|Error')
  echo "vb-custom $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH\|Error'|head -3; [ "$f" -gt 0 ] && fail=1
done
for th in light dark; do
  o=$(timeout 100 node tests/test_guide.js $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH'); echo "guide $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done
o=$(timeout 100 node tests/test_video_index.js 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH\|Error'); echo "video-index ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH\|Error'|head -3; [ "$f" -gt 0 ] && fail=1
o=$(timeout 200 node tests/test_video_workers.js 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH\|Error'); echo "video-workers ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH\|Error'|head -3; [ "$f" -gt 0 ] && fail=1
for th in light dark; do
  o=$(timeout 250 node tests/test_video.js $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH'); echo "video $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done
for th in light dark; do
  o=$(timeout 150 node tests/test_settings.js $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH'); echo "settings $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done
for th in light dark; do
  o=$(timeout 150 node tests/test_week.js $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH'); echo "week $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done
for th in light dark; do
  o=$(timeout 150 node tests/test_staff.js $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH'); echo "staff $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done
o=$(timeout 100 node tests/test_mirror.js 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH'); echo "mirror ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
for sp in volleyball padel; do for th in light dark; do
  o=$(timeout 150 node tests/test_sports_ui.js $sp $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "sports-ui $sp $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done; done
for th in light dark; do
  o=$(timeout 150 node tests/test_groups.js "$W" $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "groups $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done
for sp in football volleyball padel; do for th in light dark; do
  o=$(timeout 150 node tests/test_selfreg.js $sp $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "selfreg $sp $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done; done
o=$(timeout 150 node tests/test_selfreg_cloud.js 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH'); echo "selfreg-cloud ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
# ذاكرة الرسمة: نفس الصفحات والحسابات مع الذاكرة وبدونها
for sp in football volleyball padel; do
  o=$(timeout 100 node tests/test_render_memo.js sports-all $sp 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "render-memo $sp ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done
exit $fail
