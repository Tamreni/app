// فحص النسخة الجديدة: ملف صغير بدل الصفحة كلها، بدون تكرار التحميل، والاحتياط إذا غاب الملف، وتنظيف المحفوظ القديم، وبدون إنترنت
// الاستخدام: node tests/test_version_check.js training|elite|sports
const { chromium } = require('playwright'), fs=require('fs'), http=require('http'), path=require('path'), os=require('os'), { execFileSync }=require('child_process');
const APP=process.argv[2]||'training', ROOT=path.join(__dirname,'..'), PG=APP+'.html', VF=APP+'-version.json';
(async()=>{
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); }, errors=[];
  // موقع مؤقت داخل مستودع git مؤقت، والنشر فيه بالسكربت الحقيقي
  const D=fs.mkdtempSync(path.join(os.tmpdir(),'ver-')); execFileSync('git',['init','-q',D]);
  for(const f of [PG,'sw.js']) fs.copyFileSync(path.join(ROOT,f),path.join(D,f));
  const put=(f,t)=>fs.writeFileSync(path.join(D,f),t), get=f=>fs.readFileSync(path.join(D,f),'utf8'), buildOf=()=>/var BUILD='([^']+)'/.exec(get(PG))[1];
  const stamp=()=>{ const b=buildOf(); do execFileSync('python3',[path.join(ROOT,'stamp-build.py'),PG],{cwd:D}); while(buildOf()===b); return buildOf(); };
  const setPage=b=>put(PG,get(PG).replace(/var BUILD='[^']+'/,"var BUILD='"+b+"'"));
  let log=[]; const T={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json'};
  const mk=()=>http.createServer((q,r)=>{ const u=q.url.split('?'), f=path.join(D,path.basename(u[0])), hit=u[0]!=='/'&&fs.existsSync(f), b=hit?fs.readFileSync(f):Buffer.from('404'); log.push({f:path.basename(u[0]),v:/^v=\d{13}$/.test(u[1]||''),n:b.length,nav:q.headers['sec-fetch-mode']==='navigate'});
    r.writeHead(hit?200:404,{'Content-Type':T[path.extname(f)]||'text/plain','Cache-Control':'max-age=600'}); r.end(b); });
  const listen=(s,p)=>new Promise(k=>s.listen(p,'127.0.0.1',k)); let srv=mk(); await listen(srv,0); const port=srv.address().port, BASE='http://127.0.0.1:'+port+'/';
  const down=()=>new Promise(k=>{srv.close(k);srv.closeAllConnections();}), up=()=>{srv=mk();return listen(srv,port);};
  const b0=stamp(); ok(get(VF)==='{"build":"'+b0+'"}\n','stamp-build.py يكتب '+VF+' بنفس رقم الصفحة');
  ok(execFileSync('git',['diff','--cached','--name-only'],{cwd:D}).toString().includes(VF),'ويضيفه إلى git حتى يرتفع مع الصفحة');

  const browser=await chromium.launch(), cx=await browser.newContext({viewport:{width:390,height:844},locale:'ar'}); await cx.route(/^https:/,r=>r.abort());
  const p=await cx.newPage(); p.setDefaultTimeout(10000); p.on('pageerror',e=>errors.push(e.message));
  // محفوظ قديم متراكم + مقطع ونموذج محفوظان
  put('seed.html','<p>'); const CN=/CACHE = '([^']+)'/.exec(get('sw.js'))[1]; await p.goto(BASE+'seed.html');
  await p.evaluate(async([cn,pg])=>{ const c=await caches.open(cn); for(const u of [pg+'?v=1766000000001',pg+'?v=1766000000002','elite.html?v=1766000000003','clip.mp4?v=3','video-core.js?v=20261227162002',pg+'?g=x']) await c.put(u,new Response('x')); },[CN,PG]);
  const keys=()=>p.evaluate(async cn=>(await(await caches.open(cn)).keys()).map(q=>q.url.split('/').pop()),CN);
  const nav=()=>log.filter(x=>x.f===PG&&x.nav).length, full=()=>log.filter(x=>x.f===PG&&x.v).length, small=()=>log.filter(x=>x.f===VF&&x.v);
  const back=async()=>{ await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));}); await p.waitForTimeout(900); await p.waitForLoadState('load'); };
  const cur=()=>p.evaluate(()=>BUILD), loaded=b=>p.waitForFunction(b=>typeof BUILD!=='undefined'&&BUILD===b,b).then(()=>true,()=>false);
  const open=async()=>{ await p.goto(BASE+PG+'?local'); await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>new Promise(k=>{(function f(){navigator.serviceWorker.controller?k():setTimeout(f,50);})();}))); await p.waitForTimeout(2200); };

  log=[]; await open(); ok(small().length===1&&full()===0&&nav()===1,'عند الفتح: الملف الصغير فقط ('+small().map(x=>x.n)+' بايت) وبدون تنزيل الصفحة مرة ثانية');
  let k=await keys(); ok(!k.some(x=>/\?v=\d{13}$/.test(x)),'النسخ القديمة المتراكمة انحذفت'); ok(['clip.mp4?v=3','video-core.js?v=20261227162002',PG+'?g=x'].every(x=>k.includes(x)),'والمقاطع وباقي المحفوظ كما هو');
  log=[]; for(let i=0;i<3;i++) await back(); ok(small().length===3&&log.length===3,'عند كل رجوع: طلب واحد صغير'); ok((await keys()).length===k.length,'والمحفوظ في الجوال ما زاد');

  const b1=stamp(); log=[]; await back(); ok(await loaded(b1),'نسخة جديدة: الصفحة تتحدّث لحالها عند الرجوع'); await p.waitForTimeout(2200); for(let i=0;i<3;i++) await back(); ok(nav()===1&&full()===0,'وتحمّل مرة واحدة فقط');

  put(VF,'{"build":"20990101000000"}'); log=[]; await back(); await p.waitForTimeout(2500); for(let i=0;i<4;i++) await back(); ok(nav()===1&&await cur()===b1,'رقم الملف لا يطابق الصفحة: تحميل واحد بدون تكرار ('+nav()+')');

  // الاحتياط: الملف غائب أو تالف
  let n=0; for(const [name,txt] of [['غائب',null],['فارغ',''],['مقطوع','{"build":"2026'],['صفحة ويب','<!DOCTYPE html><p>login</p>']]){
    txt===null?fs.unlinkSync(path.join(D,VF)):put(VF,txt); log=[]; await back(); const quiet=full()===1&&nav()===0; const b='2027010100000'+(n++); setPage(b); log=[]; await back(); const got=await loaded(b); await p.waitForTimeout(2200); await back(); ok(quiet&&got&&nav()===1,'الملف '+name+': يقرأ الصفحة نفسها ويصل التحديث مرة واحدة'); }
  // نُشرت الصفحة ونُسي ملفها: الرقم القديم ما يسبّب تحميلًا زائدًا، والتحديث التالي يصل
  put(VF,'{"build":"20200101000000"}'); log=[]; await back(); await back(); const calm=nav()===0&&full()===2; setPage('20270102000000'); log=[]; await back(); const g2=await loaded('20270102000000'); await p.waitForTimeout(2200); await back(); ok(calm&&g2&&nav()===1,'الملف أقدم من الصفحة: بدون تحميل زائد، والتحديث التالي يصل مرة واحدة');
  ok(!(await keys()).some(x=>/\?v=\d{13}$/.test(x)),'وحتى مع الاحتياط ما تنحفظ نسخ زائدة');

  // بدون إنترنت
  stamp(); await back(); await p.waitForTimeout(2200); const b2=buildOf(); await loaded(b2); await down(); await back(); ok(await cur()===b2,'بدون إنترنت: الرجوع ما يغيّر شيئًا');
  await p.reload(); await p.waitForTimeout(2200); ok(await cur()===b2,'والتطبيق يفتح من المحفوظ'); await up(); const b3=stamp(); await back(); ok(await loaded(b3),'وبعد رجوع الإنترنت يصل التحديث');
  ok(!errors.length,'بدون أخطاء '+errors.join(' | ')); await browser.close(); await down(); fs.rmSync(D,{recursive:true,force:true});
})().catch(e=>{console.log('❌ CRASH '+e.message);process.exit(1);});
