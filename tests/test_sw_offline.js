// sw.js: أول زيارة تحفظ التطبيق المفتوح بس (بدون تنزيل ملفات غيره)، وكل تطبيق يفتح بدون إنترنت، والتحديث ما يفقد أحدًا المحفوظ عنده
// ROOT=مجلد ثاني يشغّله على نسخة أخرى للمقارنة
const { chromium } = require('playwright'), http=require('http'), fs=require('fs'), path=require('path');
const ROOT=process.env.ROOT||path.join(__dirname,'..'), APPS=['index','saff-ar','gulf27','training','elite','sports'];
const TYPE={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.png':'image/png'};
const title=a=>/<title>([^<]*)/.exec(fs.readFileSync(ROOT+'/'+a+'.html','utf8'))[1], startUrl=a=>'/'+a+'.html';
let port=0, log=[], swText=null, bad={}, srv;
const up=()=>new Promise(r=>{ srv=http.createServer((q,s)=>{ const p=q.url.split('?')[0].replace(/\/$/,'/index.html'), f=ROOT+p; let b; try{ b=p==='/sw.js'&&swText||fs.readFileSync(p==='/fbmock.js'?__dirname+p:f); if(/\.html$/.test(p)) b=Buffer.from(b.toString().replace(/https:\/\/www\.gstatic\.com\/firebasejs\/[\d.]+\//g,'/fbmock.js?')); /* مكتبة Firebase محلية: بدونها توقف الصفحة قبل التسجيل */ }catch(e){}
    const code=bad[p]||(b?200:404); log.push({u:q.url,sw:/sw\.js/.test(q.headers.referer||''),n:code===200?b.length:0,code}); s.writeHead(code,{'Content-Type':TYPE[path.extname(p)]||'application/octet-stream','Cache-Control':bad[p]?'no-store':p==='/sw.js'?'no-cache':'max-age=600'}); s.end(code===200?b:'x'); }).listen(port,'127.0.0.1',()=>{port=srv.address().port;r();}); });
const down=()=>new Promise(r=>{ srv.close(r); srv.closeAllConnections(); });
(async()=>{
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1; } else console.log('✓ '+m); };
  await up(); const br=await chromium.launch({args:['--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1']}); const at=u=>'http://127.0.0.1:'+port+u;
  const ctx=()=>br.newContext({viewport:{width:390,height:844},locale:'ar'});
  const visit=async(cx,u)=>{ const p=await cx.newPage(); await p.goto(at(u)); await p.waitForFunction(async()=>{ const r=await navigator.serviceWorker.getRegistration(); return r&&r.active&&r.active.state==='activated'; },null,{timeout:15000,polling:100}).catch(()=>ok(false,u+': الـ Service Worker ما اشتغل')); await p.waitForTimeout(700); await p.close(); };
  const offline=async(cx,u,a)=>{ const p=await cx.newPage(); const c=await cx.newCDPSession(p); await c.send('Network.clearBrowserCache'); await c.detach(); /* ذاكرة المتصفح (10 دقائق) تفتح الصفحة وحدها فتخفي نقص المحفوظ */ let r; try{ await p.goto(at(u),{timeout:8000}); await p.waitForTimeout(500);
      r=await p.evaluate(()=>({t:document.title,txt:document.body.innerText.trim().length,img:[...document.images].filter(i=>i.src.startsWith(location.origin)&&i.getAttribute('src')&&!i.loading.match(/lazy/)&&!i.naturalWidth).map(i=>i.src)})); }catch(e){ r={t:'',txt:0,img:[],e:e.message.split('\n')[0]}; }
    await p.close(); r.ok=r.t===title(a)&&r.txt>50&&!r.img.length; return r; };
  const show=r=>r.ok?'':' '+JSON.stringify(r);
  // القوائم مطابقة للصفحات
  const shell=(0,eval)('('+(/var SHELL = (\{[\s\S]*?\n\});/.exec(fs.readFileSync(ROOT+'/sw.js','utf8'))||[0,'{}'])[1]+')');
  for(const a of APPS){ const l=shell[a+'.html']||[], h=fs.readFileSync(ROOT+'/'+a+'.html','utf8'); ok(l.length&&l.every(f=>h.includes(f.slice(2))&&fs.existsSync(ROOT+'/'+f.split('?')[0])),a+': ملفاته المحفوظة موجودة ومذكورة في صفحته'); }
  for(const a of APPS){ const cx=await ctx(); log=[]; await visit(cx,startUrl(a)+'?g=x1'); const sw=log.filter(x=>x.sw&&!/[?&]v=\d{10}/.test(x.u)), kb=Math.round(sw.reduce((s,x)=>s+x.n,0)/1024);
    ok(kb<=5,`${a}: التثبيت نزّل ${kb} KB (${sw.length} طلب)`); await down();
    const r=await offline(cx,startUrl(a)+'?g=x1',a), r2=await offline(cx,startUrl(a),a); ok(r.ok,`${a}: يفتح بدون إنترنت بعد زيارة وحدة`+show(r)); ok(r2.ok,`${a}: ويفتح من أيقونة الجوال (رابط بدون ?g=)`+show(r2)); await up(); await cx.close(); }
  { const cx=await ctx(); await visit(cx,'/sports.html'); for(const a of APPS)if(a!=='sports')await visit(cx,startUrl(a)); await down(); for(const a of APPS){ const r=await offline(cx,startUrl(a),a); ok(r.ok,`${a}: يفتح بدون إنترنت لما كان «تمريني» أول تطبيق ينفتح`+show(r)); }
    await up(); bad['/sports.html']=503; const q=await cx.newPage(); await q.goto(at('/sports.html?t=2')).catch(()=>{}); await q.waitForTimeout(400); await q.close(); bad={}; await down(); const r=await offline(cx,'/sports.html?t=2','sports'); ok(r.ok,'خطأ مؤقت من الموقع (503) ما يستبدل النسخة المحفوظة'+show(r)); await up(); await cx.close(); }
  { const cx=await ctx(); bad={'/wc26.png':404,'/logo-dark.png':404,'/manifest-en.json':404}; await visit(cx,'/'); bad={}; await down(); const p=await offline(cx,'/index.html','index'); ok(p.t===title('index'),'ملفات ناقصة ما توقف التثبيت، و«/» تفتح كـindex.html'); await up(); await cx.close(); }
  // التحديث: من نسخة بنفس المخزن ومن نسخة أقدم، والمفتوح «تمريني» بس
  for(const v of ['wc2026-v51','wc2026-v49']){ const cx=await ctx(); swText=`self.addEventListener('install',e=>e.waitUntil(caches.open('${v}').then(c=>c.addAll(['./','./index.html','./saff-ar.html','./gulf27.html','./wc26.png','./saff-white.png','./logo-dark.png','./training.html','./saff.png','./elite.html?k=1','./emblem.png?v=3','./sports.html?v=1798658962420'])).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));`;
    await visit(cx,'/sports.html'); swText=null; const p=await cx.newPage(); await p.goto(at('/sports.html')); await p.evaluate(async()=>{ const r=await navigator.serviceWorker.ready, n=new Promise(k=>navigator.serviceWorker.addEventListener('controllerchange',()=>k(1))); await r.update(); await n; const c=navigator.serviceWorker.controller; if(c.state!=='activated') await new Promise(k=>c.addEventListener('statechange',()=>k(1))); }); await p.waitForTimeout(500);
    const ks=await p.evaluate(()=>caches.keys()), junk=await p.evaluate(async()=>!!(await (await caches.open((await caches.keys())[0])).match('sports.html?v=1798658962420'))); await p.close(); ok(ks.length===1&&(v.endsWith('51')||!junk),`تحديث من ${v}: مخزن واحد، ونسخ فحص التحديث ما تنتقل `+(ks.length>1||junk?ks+' '+junk:'')); await down();
    for(const a of APPS){ const r=await offline(cx,startUrl(a)+(a==='elite'?'?k=1':''),a); ok(r.ok,`تحديث من ${v}: ${a} ما زال يفتح بدون إنترنت`+show(r)); } await up(); await cx.close(); }
  await br.close(); await down();
})().catch(e=>{console.log('CRASH '+e.message);process.exit(1);});
