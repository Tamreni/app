// فحص النسخة الجديدة ببصمة الصفحة نفسها (ETag ورد 304): بدون تنزيل زائد، وبدون ملف إضافي في النشر، وبدون تكرار التحميل
// الاستخدام: node tests/test_version_check.js training|elite|sports
const { chromium } = require('playwright'), fs=require('fs'), http=require('http'), path=require('path'), os=require('os'), zlib=require('zlib'), { execFileSync }=require('child_process');
const APP=process.argv[2]||'training', ROOT=path.join(__dirname,'..'), PG=APP+'.html', VK={training:'saff_tr_ver',elite:'saff_el_ver',sports:'saff_sp_ver'}[APP];
(async()=>{
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); }, errors=[];
  const D=fs.mkdtempSync(path.join(os.tmpdir(),'ver-')), put=(f,t)=>fs.writeFileSync(path.join(D,f),t), get=f=>fs.readFileSync(path.join(D,f),'utf8');
  for(const f of [PG,'sw.js']) fs.copyFileSync(path.join(ROOT,f),path.join(D,f));
  const buildOf=()=>/var BUILD='([^']+)'/.exec(get(PG))[1], setB=(t,b)=>t.replace(/var BUILD='[^']+'/,"var BUILD='"+b+"'");
  // خادم مثل GitHub Pages: البصمة = وقت النشر + الحجم، وW/ مع gzip، وmax-age=600. و«حافة» قديمة عند الطلب
  let dep=0x67000000, tagOn=true, ignoreINM=false, edge=null, log=[]; const T={'.html':'text/html; charset=utf-8','.js':'application/javascript'};
  const mk=()=>http.createServer((q,r)=>{ const [pn,qs]=q.url.split('?'), f=path.basename(pn), nav=q.headers['sec-fetch-mode']==='navigate', x={f,v:/^v=\d{13}$/.test(qs||''),nav,st:200,n:0}; log.push(x);
    const pth=path.join(D,f); if(pn==='/'||!fs.existsSync(pth)){ x.st=404; r.writeHead(404); return r.end('404'); }
    let b=fs.readFileSync(pth), d=dep; if(f===PG&&edge){ const o=edge(nav); if(o){ b=Buffer.from(o.body); d=o.dep; } }
    const h={'Content-Type':T[path.extname(f)]||'text/plain','Cache-Control':'max-age=600','Vary':'Accept-Encoding'}, core='"'+d.toString(16)+'-'+b.length.toString(16)+'"';
    if(tagOn){ h.ETag='W/'+core; h['Last-Modified']=new Date(d*1000).toUTCString(); }
    if(tagOn&&!ignoreINM&&(q.headers['if-none-match']||'').replace('W/','')===core){ x.st=304; r.writeHead(304,h); return r.end(); }
    const z=zlib.gzipSync(b,{level:1}); x.n=z.length; h['Content-Encoding']='gzip'; r.writeHead(200,h); r.end(z); });
  const listen=(s,p)=>new Promise(k=>s.listen(p,'127.0.0.1',k)); let srv=mk(); await listen(srv,0); const port=srv.address().port, BASE='http://127.0.0.1:'+port+'/';
  const down=()=>new Promise(k=>{srv.close(k);srv.closeAllConnections();}), up=()=>{srv=mk();return listen(srv,port);};
  // النشر الحقيقي: stamp-build.py على الصفحة وحدها
  const publish=()=>{ const b=buildOf(); do execFileSync('python3',[path.join(ROOT,'stamp-build.py'),PG],{cwd:D}); while(buildOf()===b); dep+=60; return buildOf(); }, snap=()=>({body:get(PG),dep});
  publish(); ok(fs.readdirSync(D).sort().join()===[PG,'sw.js'].sort().join(),'النشر بالصفحة وحدها: ما فيه أي ملف إضافي');

  const browser=await chromium.launch(), mkctx=async()=>{ const c=await browser.newContext({viewport:{width:390,height:844},locale:'ar'}); await c.route(/^https:/,r=>r.abort()); return c; };
  const cx=await mkctx(), newp=async c=>{ const p=await c.newPage(); p.setDefaultTimeout(10000); p.on('pageerror',e=>errors.push(e.message)); return p; }; let p=await newp(cx);
  put('seed.html','<p>'); const CN=/CACHE = '([^']+)'/.exec(get('sw.js'))[1]; await p.goto(BASE+'seed.html');
  await p.evaluate(async([cn,pg])=>{ const c=await caches.open(cn); for(const u of [pg+'?v=1766000000001',pg+'?v=1766000000002','elite.html?v=1766000000003','clip.mp4?v=3','video-core.js?v=20261227162002',pg+'?g=x']) await c.put(u,new Response('x')); },[CN,PG]);
  const keys=()=>p.evaluate(async cn=>(await(await caches.open(cn)).keys()).map(q=>q.url.split('/').pop()),CN);
  const nav=()=>log.filter(x=>x.f===PG&&x.nav).length, full=()=>log.filter(x=>x.f===PG&&x.v&&x.st===200).length, same=()=>log.filter(x=>x.f===PG&&x.v&&x.st===304).length;
  const settle=async()=>{ await p.waitForTimeout(700); await p.waitForLoadState('load'); };
  const back=async()=>{ await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));}); await settle(); };
  const cur=()=>p.evaluate(()=>BUILD), loaded=b=>p.waitForFunction(b=>typeof BUILD!=='undefined'&&BUILD===b,b).then(()=>true,()=>false), rest=()=>p.waitForTimeout(2000);
  const ctl=()=>p.evaluate(()=>navigator.serviceWorker.ready.then(()=>new Promise(k=>{(function f(){navigator.serviceWorker.controller?k():setTimeout(f,50);})();})));
  const open=async()=>{ await p.goto(BASE+PG+'?local'); await ctl(); await rest(); };
  const later=min=>p.evaluate(m=>{ for(const k of Object.keys(sessionStorage)) if(/^saff_(reload_|old$)/.test(k)) sessionStorage.setItem(k,+sessionStorage.getItem(k)-m*6e4); },min);

  // ١) الاستعمال العادي
  await open(); ok(!(await keys()).some(x=>/\?v=\d{13}$/.test(x)),'النسخ القديمة المتراكمة انحذفت'); ok((await keys()).includes('clip.mp4?v=3')&&(await keys()).includes('video-core.js?v=20261227162002')&&(await keys()).includes(PG+'?g=x'),'والمقاطع وباقي المحفوظ كما هو');
  log=[]; await open(); ok(full()===0&&same()===1&&nav()===1,'عند الفتح: رد 304 بدون تنزيل الصفحة مرة ثانية');
  const k0=(await keys()).length; log=[]; for(let i=0;i<3;i++) await back(); ok(same()===3&&log.length===3,'عند كل رجوع: طلب واحد بدون محتوى'); ok((await keys()).length===k0,'والمحفوظ في الجوال ما زاد');

  // ٢) نسخة جديدة
  const upd=async(name,b,maxFull)=>{ log=[]; await back(); const g=await loaded(b); await rest(); for(let i=0;i<3;i++) await back(); ok(g&&nav()===1&&full()<=maxFull,name+' (تحميل '+nav()+'، قراءة كاملة '+full()+')'); };
  await upd('نسخة جديدة: تصل عند الرجوع، وتحميل واحد فقط',publish(),1);
  dep+=60; log=[]; for(let i=0;i<4;i++) await back(); ok(nav()===0&&full()===1&&same()===3,'تغيّرت البصمة بدون تغيّر الصفحة (نشر تطبيق ثانٍ): قراءة واحدة ثم 304، وبدون تحميل');
  await p.evaluate(k=>{const o=JSON.parse(localStorage[k]);o.t-=8*864e5;localStorage[k]=JSON.stringify(o);},VK); log=[]; await back(); await back(); ok(full()===1&&same()===1&&nav()===0,'احتياط أسبوعي: قراءة كاملة مرة ثم 304');
  await p.evaluate(k=>localStorage.setItem(k,'{خربان'),VK); await upd('البصمة المحفوظة تالفة: التحديث يصل',publish(),1);
  await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({b:'20200101000000',e:'W/"x"',t:Date.now()})),VK); log=[]; await back(); ok(full()+same()===1&&nav()===0,'بصمة نسخة أخرى ما تُستعمل');

  // ٣) خوادم بعضها قديم وبعضها جديد
  let old=snap(), a=buildOf(), b=publish(), c=0; edge=()=>old; log=[]; for(let i=0;i<3;i++) await back(); ok(nav()===0&&same()===3&&await cur()===a,'كل الخوادم ما زالت قديمة: لا شيء يتغيّر');
  edge=n=>n?old:null; log=[]; await back(); await rest(); for(let i=0;i<4;i++) await back(); ok(nav()===1&&await cur()===a,'الفحص يرى الجديدة والتحميل يرجع القديمة: تحميل واحد بدون تكرار');
  edge=null; await later(11); log=[]; await back(); ok(await loaded(b)&&nav()===1,'وبعد 10 دقائق يحاول مرة ثانية فتصل');
  await rest(); edge=n=>n?null:old; log=[]; for(let i=0;i<4;i++) await back(); ok(nav()===0&&await cur()===b,'الجوال على الجديدة وخادم يرد بالقديمة: ما يرجع للقديمة');
  old=snap(); a=b; b=publish(); c=0; edge=()=>(c++%2?old:null); log=[]; for(let i=0;i<10;i++) await back(); edge=null; await rest(); const mid=nav(); await later(11); await back(); await loaded(b); await rest(); log=[]; for(let i=0;i<3;i++) await back(); ok(mid<=1&&await cur()===b&&nav()===0,'خوادم متبدّلة في كل طلب (10 رجعات): تحميل '+mid+' ثم تستقر على الجديدة');
  // رجوع مقصود إلى نسخة أقدم
  put(PG,old.body); dep+=60; log=[]; await back(); await back(); const n1=nav(); await later(11); await back(); ok(n1===0&&await loaded(a)&&nav()===1,'رجوع مقصود لنسخة أقدم: يصل بعد 10 دقائق مرة واحدة'); await rest();

  // ٤) بدون بصمة، أو خادم يتجاهلها
  tagOn=false; b=publish(); await upd('الموقع بدون ETag: التحديث يصل مثل السابق',b,9); log=[]; await back(); ok(full()===1&&nav()===0,'وبدون ETag: قراءة الصفحة كما كان'); tagOn=true;
  ignoreINM=true; b=publish(); await upd('خادم يتجاهل البصمة: التحديث يصل',b,9); ignoreINM=false;
  // ٥) بدون إنترنت
  b=buildOf(); await down(); await back(); ok(await cur()===b,'بدون إنترنت: الرجوع ما يغيّر شيئًا'); await p.reload(); await rest(); ok(await cur()===b,'والتطبيق يفتح من المحفوظ'); await up(); b=publish(); await back(); ok(await loaded(b),'وبعد رجوع الإنترنت يصل التحديث'); await rest();
  ok(!(await keys()).some(x=>/\?v=\d{13}$/.test(x)),'وفي النهاية ما فيه نسخ زائدة محفوظة');

  // ٦) جوال ما زال على الكود السابق وsw.js السابق، ثم ينزل التحديث
  const NEW=get(PG), NSW=get('sw.js'), i0=NEW.indexOf("(function(){\n  var VK="), i1=NEW.indexOf("  window.addEventListener('load',function(){setTimeout(check,1500);});",i0);
  const OLDCHK=`(function(){
  function check(){
    if(BUILD==='dev'||!window.fetch)return;
    var u=location.pathname+'?v='+Date.now();
    fetch(u,{cache:'no-store'}).then(function(r){return r.ok?r.text():'';}).then(function(t){
      var m=/var BUILD='([^']+)'/.exec(t||''); if(!m||m[1]===BUILD)return;
      var k='saff_reload_'+m[1]; try{ if(sessionStorage.getItem(k))return; sessionStorage.setItem(k,'1'); }catch(e){}
      location.reload();
    }).catch(function(){});
  }
`;
  const OSW=NSW.replace("  if(req.mode !== 'navigate' && isVerCheck(req.url)) return;\n",'').replace(/  \/\/ تنظيف النسخ القديمة[\s\S]*?catch\(function\(\)\{\}\)\);\n/,''); ok(i0>0&&i1>i0&&OSW.length<NSW.length-200,'تجهيز النسخة السابقة');
  for(const sw of ['الجديد','القديم']){ put(PG,NEW.slice(0,i0)+OLDCHK+NEW.slice(i1)); put('sw.js',OSW); const o=publish(); await p.context().close(); const c2=await mkctx(); p=await newp(c2); await open(); await back();
    const was=await cur()===o&&(await keys()).some(x=>/\?v=\d{13}$/.test(x)); put(PG,NEW); if(sw==='الجديد') put('sw.js',NSW); b=publish(); log=[]; await back(); const g=await loaded(b); await rest(); for(let i=0;i<3;i++) await back();
    ok(was&&g&&nav()===1&&full()===1&&same()>=3,'جوال على الكود السابق مع sw.js '+sw+': ينتقل بتحميل واحد، وبعده 304'); const kk=(await keys()).filter(x=>/\?v=\d{13}$/.test(x)).length; for(let i=0;i<2;i++) await back(); const k2=(await keys()).filter(x=>/\?v=\d{13}$/.test(x)).length; ok(sw==='الجديد'?k2===0:k2===kk,'والمحفوظ '+(sw==='الجديد'?'انتظف':'ما عاد يزيد'));
    b=publish(); await upd('والتحديث الذي بعده',b,1); }
  ok(!errors.length,'بدون أخطاء '+errors.join(' | ')); await browser.close(); await down(); fs.rmSync(D,{recursive:true,force:true});
})().catch(e=>{console.log('❌ CRASH '+e.message);process.exit(1);});
