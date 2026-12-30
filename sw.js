// Minimal service worker for PWA installability + offline shell.
// Caches static assets; never intercepts cross-origin requests
// (so Firebase Realtime DB / Google Fonts work normally).
var CACHE = 'wc2026-v51';
var ASSETS = [
  './',
  './index.html',
  './saff-ar.html',
  './gulf27.html',
  './manifest-en.json',
  './manifest-ar.json',
  './manifest-gulf.json',
  './icon-en-192.png',
  './icon-en-512.png',
  './icon-saff-192.png',
  './icon-saff-512.png',
  './icon-gulf-192.png',
  './icon-gulf-512.png',
  './gulf27-trophy.png',
  './prize-jersey.png',
  './gulf27-logo.png',
  './wc26.png',
  './saff-white.png',
  './logo-dark.png'
];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return Promise.all(ASSETS.map(function(a){
        return c.add(a).catch(function(){/* ignore missing */});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

// فحص النسخة (?v=الوقت) لا يُحفظ: كان كل فتح للتطبيق يترك نسخة كاملة من الصفحة في الجوال
function isVerCheck(u){ return /^\?v=\d{13}$/.test(new URL(u).search); }

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(ks){
      return Promise.all(ks.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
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
        var cp = r.clone();
        caches.open(CACHE).then(function(c){ c.put(req, cp); });
        return r;
      }).catch(function(){
        return caches.match(req).then(function(r){ return r || caches.match('./index.html'); });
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
