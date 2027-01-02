#!/bin/bash
# الاختبارات الكاملة للتطبيقين: كل تطبيق في 4 أوضاع (بدون إنترنت/قاعدة بيانات × فاتح/داكن)
# الاستخدام:  bash tests/run.sh            ← الكل
#             bash tests/run.sh training   ← تمرين ساف بس
#             bash tests/run.sh elite      ← نخبة السبت بس
cd "$(dirname "$0")/.." || exit 1
ROOT=$PWD; W=$ROOT/tests/.work; mkdir -p "$W"
# مكتبة التعرّف على الوجوه (لاختبار رفع الصور) — تنزل مرة وحدة
if [ ! -d "$W/fa/package" ]; then (cd "$W" && mkdir -p fa && cd fa && npm pack @vladmandic/face-api@1.7.13 --silent >/dev/null 2>&1 && tar xzf vladmandic-face-api-1.7.13.tgz && rm -f *.tgz) || echo "⚠️ ما قدرت أنزّل face-api (اختبار رفع الصور ممكن يفشل)"; fi
# سيرفر محلي على 8765
curl -s -o /dev/null http://127.0.0.1:8765/training.html || { python3 -m http.server 8765 >/dev/null 2>&1 & timeout 1 true; }
case "$1" in training) T="test_training.js";; elite) T="test_elite.js";; *) T="test_training.js test_elite.js";; esac
fail=0
for t in $T; do for m in "local light" "cloud dark" "local dark" "cloud light"; do
  o=$(timeout 280 node "tests/$t" "$W" $m 2>&1)
  n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH\|ERRORS')
  echo "$t $m ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH\|PAGEERR\|CONSOLE'|head -3
  [ "$f" -gt 0 ] && fail=1
done; done
# لاعب الشهر: الفائز مخفي عن اللاعبين
for app in training elite; do case "$1" in ""|$app)
  o=$(timeout 120 node tests/test_potm_hidden.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "potm-hidden $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
  o=$(timeout 200 node tests/test_potm_expire.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "potm-expire $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
  o=$(timeout 200 node tests/test_potm_archive.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "potm-archive $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac
done
# القطة تبقى مفتوحة بعد نهاية التمرين + نتيجة اللي تبدّل بين الشوطين
for app in training elite; do for th in light dark; do
  o=$(timeout 150 node tests/test_kitty_open.js $app $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH\|Error')
  echo "kitty-open $app $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH\|Error'|head -3; [ "$f" -gt 0 ] && fail=1
done; done
# اللاعب يغيّر صورته بنفسه
for app in training elite; do case "$1" in ""|$app) for m in local cloud; do
  o=$(timeout 150 node tests/test_myphoto.js $app $m 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "myphoto $app $m ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done;; esac; done
# صور اللاعبين: 3 معًا، والظاهر أولًا، ورسمات قليلة (ساف والنخبة)
for app in training elite; do case "$1" in ""|$app)
  o=$(timeout 100 node tests/test_photo_queue.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "photo-queue $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac
done
# مصغّرات الصور للعرض، والأصل للحفظ والمشاركة
for app in training elite sports; do case "$1" in ""|$app)
  o=$(timeout 150 node tests/test_thumbs.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "thumbs $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac
done
# الصورة الصغيرة من قاعدة البيانات أولًا، والأصل عند الحاجة
for app in training elite sports; do case "$1" in ""|$app)
  o=$(timeout 150 node tests/test_photo_small.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "photo-small $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac
done
for app in training elite sports; do case "$1" in ""|$app)
  o=$(timeout 150 node tests/test_open_idb.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "photo-small $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac
done
# مؤشرات الطاقات: السحب سلس (ما يعيد ترتيب العناصر)
for app in training elite; do case "$1" in ""|$app)
  o=$(timeout 100 node tests/test_attr_slider.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "attr-slider $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac
done
# تقييم اللاعبين: كتابة الرقم مباشرة
for app in training elite; do case "$1" in ""|$app)
  o=$(timeout 100 node tests/test_rate_input.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "rate-input $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac
done
# التوزيع التلقائي السريع = نفس الفريقين
for app in training elite sports; do case "$1" in ""|$app)
  o=$(timeout 150 node tests/test_balance.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "balance $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac
done
# الشريط السفلي بعد إغلاق لوحة المفاتيح/القائمة
for app in training elite; do case "$1" in ""|$app)
  o=$(timeout 100 node tests/test_tabbar_blur.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "tabbar-blur $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac
done
# قائمة المشاركة بعد التمرين (ساف والنخبة وتمريني)
for app in training elite sports; do case "$1" in ""|$app)
  o=$(timeout 100 node tests/test_share_menu.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "share-menu $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac
done
# كابتن كل فريق
for app in training elite sports; do case "$1" in ""|$app) for th in light dark; do
  o=$(timeout 150 node tests/test_captain.js $app $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "captain $app $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done;; esac; done
# الجولة في المزايا
for app in training elite sports; do case "$1" in ""|$app)
  o=$(timeout 150 node tests/test_tour.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "tour $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac
done
# البحث في كل القوائم
for app in training elite sports; do case "$1" in ""|$app)
  o=$(timeout 100 node tests/test_search.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "search $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac; done
# الصفحة الساكنة ما تشتغل بلا توقف (لمعة «في الفورمة» وساعة المباراة)
for app in training elite sports; do case "$1" in ""|$app) for th in light dark; do
  o=$(timeout 60 node tests/test_idle_motion.js $app $th 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "idle-motion $app $th ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1
done;; esac; done
# فحص النسخة الجديدة (رد 304 بدل تنزيل الصفحة كلها)
for app in training elite sports; do case "$1" in ""|$app)
  o=$(timeout 120 node tests/test_version_check.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "version-check $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac; done
# أول زيارة تحفظ التطبيق المفتوح بس، والصفحات الست تفتح بدون إنترنت
case "$1" in "") o=$(timeout 200 node tests/test_sw_offline.js 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "sw-offline ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac
# ذاكرة الرسمة: نفس الصفحات والحسابات مع الذاكرة وبدونها
for app in training elite; do case "$1" in ""|$app)
  o=$(timeout 100 node tests/test_render_memo.js $app 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "render-memo $app ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; [ "$f" -gt 0 ] && fail=1;; esac; done
# مهمة التذكيرات: قراءة أقل ونفس التذكيرات
case "$1" in "") o=$(timeout 60 node tests/test_push_light.js 2>&1); n=$(echo "$o"|grep -c '^✓'); f=$(echo "$o"|grep -c 'FAIL\|CRASH')
  echo "push-light ok=$n fail=$f"; echo "$o"|grep 'FAIL\|CRASH'|head -3; if [ "$f" -gt 0 ] || [ "$n" -eq 0 ]; then fail=1; fi;; esac
exit $fail
