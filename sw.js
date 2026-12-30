// Minimal service worker for PWA installability + offline shell.
// Caches static assets; never intercepts cross-origin requests
// (so Firebase Realtime DB / Google Fonts work normally).
var CACHE = 'wc2026-v51';
// لكل تطبيق ملفات أول شاشة عنده بس (الصفحة نفسها تنحفظ معها). أول زيارة تحفظ التطبيق المفتوح فقط،
// وبقية تطبيقات الموقع تنحفظ لما تنفتح: كان التثبيت ينزّل ملفاتها كلها ويزاحم أول تحميل.
var SHELL = {
  'index.html':    ['./manifest-en.json', './wc26.png', './logo-dark.png'],
  'saff-ar.html':  ['./manifest-ar.json', './wc26.png', './saff-white.png'],
  'gulf27.html':   ['./manifest-gulf.json', './saff-white.png'],
  'training.html': ['./manifest-training.json', './saff.png', './saff-white.png'],
  'elite.html':    ['./manifest-elite.json', './emblem.png?v=3'],
  'sports.html':   ['./manifest-sports.json?v=3', './icon-sports-192.png?v=3']
};
// مفتاح الصفحة بدون ?g= وغيره: نفس الملف لكل الروابط، فتفتح بدون إنترنت من أي رابط لها
function pageKey(u){ return new URL(u, self.location).pathname.replace(/\/$/, '/index.html'); }
// force-cache: الصفحة نزّلتها قبل لحظات، فتُؤخذ من ذاكرة المتصفح بدون تنزيل ثاني. والناقص ما يوقف التثبيت
function keep(c, u, key, only){
  return fetch(new Request(u, only ? {cache:'only-if-cached', mode:'same-origin'} : {cache:'force-cache'})).then(function(r){ if(r.ok) return c.put(key, r); }).catch(function(){});
}

// نسخة أقدم من المحفوظ: انقل صفحاتها وصورها الناقصة قبل حذفها، عشان ما يفقد أحد تطبيقًا كان يفتح عنده بدون إنترنت
function moveOld(k){
  return Promise.all([caches.open(CACHE), caches.open(k)]).then(function(x){
    var c = x[0], o = x[1];
    return o.keys().then(function(rs){
      return Promise.all(rs.filter(function(q){
        var u = new URL(q.url);
        return /(\/|\.(html|json|js|png|jpe?g|svg|webp))$/.test(u.pathname) && !/\/vision\//.test(u.pathname) && !/[?&]v=\d{10}/.test(u.search);
      }).map(function(q){
        return c.match(q).then(function(has){ return has || o.match(q).then(function(r){ return r && c.put(q, r); }); });
      }));
    });
  }).then(function(){ return caches.delete(k); }).catch(function(){});
}
self.addEventListener('install', function(e){
  e.waitUntil(
    Promise.all([caches.open(CACHE), self.clients.matchAll({type:'window', includeUncontrolled:true})]).then(function(x){
      var seen = {}, jobs = [];
      x[1].forEach(function(w){
        var k = pageKey(w.url); if(seen[k]) return; seen[k] = 1;
        jobs.push(keep(x[0], w.url.split('#')[0], k));
        (SHELL[k.split('/').pop().replace('-rooms', '')] || []).forEach(function(a){ jobs.push(keep(x[0], a, a, /training/.test(k))); }); // شعار ساف: نسخة لكل مظهر، نحفظ اللي نزّلته الصفحة بس
      });
      return Promise.all(jobs);
    }).catch(function(){}).then(function(){ return self.skipWaiting(); })
  );
});

// فحص النسخة (?v=الوقت) لا يُحفظ: كان كل فتح للتطبيق يترك نسخة كاملة من الصفحة في الجوال
function isVerCheck(u){ return /^\?v=\d{13}$/.test(new URL(u).search); }

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(ks){
      return Promise.all(ks.filter(function(k){return k!==CACHE;}).map(moveOld));
    }).then(function(){ return self.clients.claim(); })
  );
  // تنظيف النسخ القديمة المتراكمة (بدون تغيير CACHE حتى تبقى المقاطع والنماذج المحفوظة)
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
    e.respondWith(
      fetch(req).then(function(r){
        if(r.ok){ var cp = r.clone(); e.waitUntil(caches.open(CACHE).then(function(c){ return c.put(pageKey(req.url), cp); }).catch(function(){})); }
        return r;
      }).catch(function(){
        return caches.match(pageKey(req.url)).then(function(r){ return r || caches.match(req); }).then(function(r){ return r || caches.match('./index.html'); }).then(function(r){ return r || Response.error(); });
      })
    );
    return;
  }
  // بيانات وأكواد: من الشبكة أولًا، والمحفوظ للطوارئ فقط (حتى لا تبقى نسخة قديمة)
  if(/\.(json|js)$/.test(url.pathname) && !/\/vision\//.test(url.pathname)){
    e.respondWith(
      fetch(req).then(function(r){
        if(r && r.ok){ var cp = r.clone(); caches.open(CACHE).then(function(c){ c.put(req, cp); }); }
        return r;
      }).catch(function(){ return caches.match(req).then(function(r){ return r || Response.error(); }); })
    );
    return;
  }
  // الصور: المحفوظ يظهر فورًا، ثم تتحدث من الشبكة للمرة القادمة (كان الشعار القديم يبقى محفوظًا دائمًا)
  if(/\.(png|jpe?g|svg|webp)$/.test(url.pathname)){
    var net = fetch(req.url, {cache:'no-cache'}).then(function(r){
      if(r && r.ok){ var cp = r.clone(); return caches.open(CACHE).then(function(c){ return c.put(req, cp); }).then(function(){ return r; }); }
      return r;
    });
    e.waitUntil(net.catch(function(){}));
    e.respondWith(caches.match(req).then(function(r){ return r || net; }));
    return;
  }
  // cache-first for the rest (videos, models)
  e.respondWith(
    caches.match(req).then(function(r){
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
