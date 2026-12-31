// Minimal service worker for PWA installability + offline shell.
// Caches static assets; never intercepts cross-origin requests
// (so Firebase Realtime DB / Google Fonts work normally).
var CACHE = 'wc2026-v51';
// لا تغيّر هذا الاسم: فيه الصفحات والمقاطع والنماذج المحفوظة عند الناس، ولا يُحذف منه شيء عند التحديث.
// شعارات أول شاشة في كل التطبيقات. يُحفظ منها ما نزّلته الصفحة المفتوحة فقط، بدون تنزيل جديد
var LOGOS = ['icon-sports-192.png?v=3', 'emblem.png?v=3', 'saff.png', 'saff-white.png', 'wc26.png', 'logo-dark.png', 'gulf27-trophy.png', 'prize-jersey.png'];
// مفتاح الصفحة بدون ?g= وغيره: نفس الملف لكل الروابط، فتفتح بدون إنترنت من أي رابط لها
function pageKey(u){ return new URL(u, self.location).pathname.replace(/\/$/, '/index.html'); }
function keep(c, u, key, opt){ return fetch(u, opt).then(function(r){ if(r.ok) return c.put(key, r); }).catch(function(){/* الناقص ما يوقف التثبيت */}); }
// المخزن الحالي أولًا، ثم مخازن الإصدارات القديمة. وتعذّر الوصول إلى التخزين = غير محفوظ
function look(q){ return caches.open(CACHE).then(function(c){ return c.match(q); }).then(function(r){ return r || caches.match(q); }).catch(function(){}); }
// الصفحة بدون إنترنت: المحفوظ بمفتاحها، وإلا آخر نسخة بأي رابط (الإصدار السابق كان يحفظها مع ?g=)
function savedPage(k){
  return caches.open(CACHE).then(function(c){ return c.match(k).then(function(r){ return r || c.matchAll(k, {ignoreSearch:true}).then(function(a){ return a.pop(); }); }); })
    .then(function(r){ return r || caches.match(k, {ignoreSearch:true}); }).catch(function(){});
}
// تطبيق ما انفتح من قبل على هذا الجهاز: رسالة واضحة بدل صفحة تطبيق آخر
function notSaved(){
  return new Response('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>لا يوجد إنترنت</title>'
    + '<body style="margin:25vh 24px 0;text-align:center;font:18px/1.8 system-ui,sans-serif;background:#0f1a14;color:#fff"><b style="font-size:22px">لا يوجد إنترنت</b>'
    + '<p>افتح هذا التطبيق مرة واحدة والإنترنت يعمل، وبعدها يفتح بدون إنترنت.</p><p dir="ltr" style="font-size:15px;opacity:.75">You are offline. Open this app once while online first.</p>'
    + '<button onclick="location.reload()" style="font:inherit;padding:10px 28px;border:0;border-radius:12px;background:#fff;color:#0f1a14">إعادة المحاولة</button></body></html>', {status:503, headers:{'Content-Type':'text/html; charset=utf-8'}});
}

// التثبيت يحفظ الصفحة المفتوحة وحدها (من ذاكرة المتصفح، نزّلتها قبل لحظات). كان ينزّل ملفات بقية التطبيقات ويزاحم أول تحميل
self.addEventListener('install', function(e){
  e.waitUntil(
    Promise.all([caches.open(CACHE), self.clients.matchAll({type:'window', includeUncontrolled:true})]).then(function(x){
      return Promise.all(x[1].map(function(w){ return keep(x[0], w.url.split('#')[0], pageKey(w.url), {cache:'force-cache'}); })
        .concat(LOGOS.map(function(a){ return keep(x[0], a, a, {cache:'only-if-cached', mode:'same-origin'}); })));
    }).catch(function(){}).then(function(){ return self.skipWaiting(); })
  );
});

// فحص النسخة (?v=الوقت) لا يُحفظ: كان كل فتح للتطبيق يترك نسخة كاملة من الصفحة في الجوال
function isVerCheck(u){ return /^\?v=\d{13}$/.test(new URL(u).search); }

self.addEventListener('activate', function(e){
  e.waitUntil(self.clients.claim());
  // تنظيف النسخ القديمة المتراكمة من الفحص فقط، والباقي يبقى محفوظًا
  e.waitUntil(caches.open(CACHE).then(function(c){
    return c.keys().then(function(qs){ return Promise.all(qs.filter(function(q){return isVerCheck(q.url);}).map(function(q){return c.delete(q);})); });
  }).catch(function(){}));
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  // do not intercept cross-origin (Firebase, Google Fonts, gstatic, etc.)
  if(url.origin !== self.location.origin) return;
  if(req.mode !== 'navigate' && isVerCheck(req.url)) return;
  // network-first for HTML navigations -> always get fresh content when online
  if(req.mode === 'navigate'){
    var k = pageKey(req.url), page = fetch(req);
    e.waitUntil(page.then(function(r){ if(r.ok){ var cp = r.clone(); return caches.open(CACHE).then(function(c){ return c.put(k, cp); }); } }).catch(function(){}));
    e.respondWith(page.catch(function(){ return savedPage(k).then(function(r){ return r || notSaved(); }); }));
    return;
  }
  // بيانات وأكواد: من الشبكة أولًا، والمحفوظ للطوارئ فقط (حتى لا تبقى نسخة قديمة)
  if(/\.(json|js)$/.test(url.pathname) && !/\/vision\//.test(url.pathname)){
    e.respondWith(
      fetch(req).then(function(r){
        if(r && r.ok){ var cp = r.clone(); caches.open(CACHE).then(function(c){ c.put(req, cp); }); }
        return r;
      }).catch(function(){ return look(req).then(function(r){ return r || Response.error(); }); })
    );
    return;
  }
  // الصور: المحفوظ يظهر فورًا، ثم تتحدث من الشبكة للمرة القادمة (كان الشعار القديم يبقى محفوظًا دائمًا)
  if(/\.(png|jpe?g|svg|webp)$/.test(url.pathname)){
    var net = fetch(req.url, {cache:'no-cache'}).then(function(r){
      if(r && r.ok){ var cp = r.clone(); return caches.open(CACHE).then(function(c){ return c.put(req, cp); }).catch(function(){/* التخزين ممتلئ: الصورة تظهر ولا تُحفظ */}).then(function(){ return r; }); }
      return r;
    });
    e.waitUntil(net.catch(function(){}));
    e.respondWith(look(req).then(function(r){ return r || net; }));
    return;
  }
  // cache-first for the rest (videos, models)
  e.respondWith(
    look(req).then(function(r){
      return r || fetch(req).then(function(rr){
        if(rr && rr.ok){
          var cp = rr.clone();
          caches.open(CACHE).then(function(c){ c.put(req, cp); });
        }
        return rr;
      });
    })
  );
});

// ---------- تذكيرات «تمرين ساف» و«تمرين نخبة السبت» (Web Push) ----------
// لا تحذف هذا الجزء: التطبيقان يستخدمان نفس الـ Service Worker لاستقبال التذكيرات
self.addEventListener('push', function(e){
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch(x){ d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'تذكير', {
    body: d.body || '', icon: d.icon || 'icon-saff-192.png', badge: d.icon || 'icon-saff-192.png',
    tag: d.tag || undefined, data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', function(e){
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(ws){
    var page = url.replace(/^\.\//, '');
    for (var i = 0; i < ws.length; i++) { if (page && ws[i].url.indexOf(page) >= 0 && 'focus' in ws[i]) return ws[i].focus(); }
    return self.clients.openWindow(url);
  }));
});
