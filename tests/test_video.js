// «عين المدرب»: الحسابات، الواجهة، الحفظ، أثرها على الطاقات. ومع مقطع حقيقي (VIDCLIP=ملف webm) تحليل كامل داخل المتصفح
const { chromium } = require('playwright'), fs=require('fs');
const THEME=process.argv[2]||'light', W=__dirname+'/.work', URL='http://127.0.0.1:8765/sports.html?local', CLIP=process.env.VIDCLIP, CORE=require('../video-core.js');
const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
// ---------- الحسابات ----------
{ const H=CORE.homography([[300,300],[900,310],[1200,680],[50,690]],40,25), z=[[300,300,0,0],[900,310,40,0],[1200,680,40,25],[50,690,0,25]].every(q=>{const m=CORE.map(H,q[0],q[1]);return Math.hypot(m[0]-q[2],m[1]-q[3])<1e-6;}); ok(z,'تحويل زوايا الصورة إلى أمتار صحيح');
  ok(!CORE.convex([[0,0],[10,10],[10,0],[0,10]])&&CORE.convex([[0,0],[10,0],[10,10],[0,10]]),'يكشف النقاط المتقاطعة');
  ok(CORE.assign([[1,2,9],[1,9,9]]).join()==='1,0','الإسناد يختار أقل مجموع');
  const run=(v,s)=>{const k={t:[],x:[],y:[]};for(let i=0;i<=s*5;i++){k.t.push(i/5);k.x.push(v*i/5);k.y.push(3);}return k;};
  const a=CORE.statsOf([run(2,60)]); ok(Math.abs(a.d/a.m-120)<3&&Math.abs(a.ts-7.2)<.2&&a.sp===0,'جري ثابت 2 م/ث = 120 مترًا في الدقيقة و7.2 كم/س ('+JSON.stringify(a)+')');
  const b=CORE.statsOf([run(6,5)]); ok(b.sp===1&&Math.abs(b.ts-21.6)<.3,'انطلاقة واحدة بسرعة 21.6 كم/س');
  ok(CORE.statsOf([run(20,10)]).m===0,'القفزة غير الممكنة لا تُحسب');
  const t=new CORE.Tracker(); for(let i=0;i<100;i++)t.step(i/5,[{x:i*.2,y:5,c:[200,0,0]},{x:20-i*.2,y:12,c:[0,0,200]}]); const f=t.finish(); ok(f.length===2&&f.every(k=>k.t.length===100),'لاعبان متباعدان = مقطعان كاملان');
  const t2=new CORE.Tracker(); for(let i=0;i<100;i++)t2.step(i/5,[{x:i*.2,y:5,c:[200,0,0]},{x:20-i*.2,y:5.1,c:[200,0,0]}]); ok(t2.finish().length>2,'التقاء لاعبين بنفس اللون يقطع التتبّع بدل التخمين'); }
(async()=>{
  const browser=await chromium.launch(process.env.GPU?{channel:'chrome',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--ignore-gpu-blocklist']}:{}), errors=[]; fs.mkdirSync(W,{recursive:true});
  const names=['سالم','فهد','ناصر','خالد','ماجد','بدر','تركي','سعود','يزيد','راكان','عمر','زياد'], players={}, slots={A:{},B:{}};
  names.forEach((n,i)=>{players['p'+i]={name:n,pos:i%6===0?'GK':'CM',age:25,attrs:{pac:70,sho:70,pas:70,dri:70,def:70,phy:70,gk:25}}; slots[i<6?'A':'B']['s'+i%6]='p'+i;});
  const mk=(id,status)=>({num:1,date:'2026-12-20',time:'20:00',size:6,status,created:1,...(status==='done'?{finished:1}:{}),att:Object.fromEntries(names.map((_,i)=>['p'+i,true])),teams:{A:{name:'الأخضر',slots:slots.A},B:{name:'الأبيض',slots:slots.B}},goals:{},ratings:Object.fromEntries(names.map((_,i)=>['p'+i,7]))});
  const open=async(coach,status,w)=>{ const p=await (await browser.newContext({viewport:{width:w||390,height:844},locale:'ar',colorScheme:THEME,deviceScaleFactor:w?1:2})).newPage(); p.setDefaultTimeout(9000); p.on('pageerror',e=>errors.push(e.message)); await p.route(/^https:/,r=>r.abort());
    await p.addInitScript(([d,coach])=>{ if(sessionStorage.getItem('__i'))return; sessionStorage.setItem('__i','1'); const s=(k,v)=>localStorage.setItem('saff_sp_'+k,v); localStorage.setItem('saff_sports_v1',JSON.stringify(d)); s('open','*');s('tour','1');s('crowdintro','1');s('guide','1');s('me_skip_local','1');s('news',coach?'["totm2","sim1","guide1"]':'["totm2","sim1"]'); if(coach)s('coach_local','1'); },[{players,sessions:{s1:mk('s1',status)}},coach]);
    await p.goto(URL); await p.waitForSelector('#pg-home.active'); await p.waitForTimeout(900); return p; };
  const fit=p=>p.evaluate(()=>{const o=document.getElementById('vidOv');return document.documentElement.scrollWidth<=innerWidth&&(!o||o.scrollWidth<=o.clientWidth);});
  const shot=(p,n)=>p.screenshot({path:`${W}/vid-${n}-${THEME}.png`});
  // اللاعب
  const u=await open(false,'done'); ok(await u.evaluate(()=>!vidHomeH()&&!vidSecH(S.sessions.s1)&&!newsPending().length),'اللاعب لا يرى زر التحليل ولا إعلانه'); await u.evaluate(()=>vidOpen('s1')); ok(!(await u.$('#vidOv')),'ولا تفتح له الصفحة');
  // الإدارة
  const b=await open(true,'open'); await b.waitForSelector('#newsBox'); await shot(b,'news'); await b.click('#newsLater'); await b.waitForTimeout(600); ok(await b.isVisible('#vidHome'),'بطاقة «عين المدرب» في الرئيسية'); await shot(b,'home');
  await b.click('#vidHome'); await b.waitForSelector('#vuPick'); await b.waitForTimeout(500); ok(await fit(b),'صفحة البداية بعرض الجوال'); await b.screenshot({path:`${W}/vid-start-${THEME}.png`});
  // مقاطع جاهزة: كل لاعب 6 دقائق، و p1 الأسرع و p2 الأبطأ
  const inject=p=>p.evaluate(()=>{ const s=VU._(),img='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; s.clips=[{name:'x',size:1,vw:1280,vh:720,a:0,z:400,L:40,W:25,pts:[[0,0],[1,0],[1,1],[0,1]]}]; s.tr=[];
    for(let i=0;i<12;i++){const k={id:'c0_'+i,ci:0,t:[],x:[],y:[],b:[],c:[0,0,0,0,0,0],th:[img,img,img]},v=i===1?3.2:i===2?.9:1.8+i*.02; let x=0,d=1; for(let j=0;j<=1800+i;j++){k.t.push(j/5);k.x.push(x);k.y.push(i*2);k.b.push([i*100,300,40,90]); const sp=i===1&&j%300<15?6.5:v; x+=d*sp/5; if(x>38||x<0)d=-d;} s.tr.push(k);} VU.naming(); });
  await inject(b); await b.waitForSelector('#vuTh'); ok((await b.$$('.vu-pl button')).length===12,'يعرض لاعبي الفريقين للاختيار'); await b.waitForTimeout(300); await shot(b,'name'); ok(await fit(b),'صفحة التسمية بعرض الجوال');
  const tap=async()=>{ const k=await b.evaluate(()=>{const s=VU._();const q=VC.nextAsk(s.tr,s.nm,s.skip);return q&&q.id;}); if(!k)return false; await b.click(`.vu-pl button[data-p="p${k.split('_')[1]}"]`); return true; };
  await tap(); ok(await b.evaluate(()=>document.querySelector('.vu-pl button[data-p=p11]').disabled),'لا يقبل اللاعب في مكانين في وقت واحد'); await b.click('#vuUndo'); ok(await b.evaluate(()=>!Object.keys(VU._().nm).length),'زر التراجع يعمل');
  while(await tap()); ok((await b.textContent('#vuProg')).includes('12 من 12'),'اكتملت دقائق الجميع');
  await b.evaluate(()=>{VU._().ev=[{p:'p3',e:'tk',t:5,ci:0},{p:'p3',e:'tk',t:9,ci:0},{p:'p0',e:'sv',t:9,ci:0}];}); await b.click('#vuRes'); await b.waitForSelector('#vuSave'); await b.waitForTimeout(300); await shot(b,'result'); ok(await fit(b),'صفحة النتيجة بعرض الجوال');
  const before=await b.evaluate(()=>JSON.stringify(sessionChanges(S.sessions.s1))); await b.click('#vuSave'); await b.waitForFunction(()=>!document.getElementById('vidOv'));
  const v=await b.evaluate(()=>S.sessions.s1.vid.p); ok(Object.keys(v).length===12&&v.p1.m>5.5&&v.p1.d/v.p1.m>v.p2.d/v.p2.m*2&&v.p3.ev.tk===2,'الإحصائيات انحفظت في التمرين ('+JSON.stringify(v.p1)+')');
  const dl=await b.evaluate(()=>{const s=S.sessions.s1,ps=participants(s),r={};ps.forEach(i=>r[i]=vidDelta(s,i,ps));return r;}); ok(dl.p1.pac>0&&dl.p1.phy>0&&dl.p2.phy<0,'الأسرع يرتفع والأبطأ ينزل ('+JSON.stringify(dl.p1)+JSON.stringify(dl.p2)+')');
  ok(Object.values(dl).every(d=>!d||Object.values(d).every(x=>Math.abs(x)<=1.4)),'الأثر ضمن الحد'); ok(dl.p3.def>0&&dl.p0.rf>0&&dl.p0.pac==null,'قطع الكرة يرفع الدفاع، والتصدي يرفع رد فعل الحارس فقط');
  const sum=await b.evaluate(()=>{const s=S.sessions.s1,ps=participants(s);return ps.reduce((t,i)=>t+((vidDelta(s,i,ps)||{}).pac||0),0);}); ok(Math.abs(sum)<.6,'مجموع الأثر قريب من صفر فلا تتضخم الطاقات ('+sum.toFixed(2)+')');
  ok(before!==await b.evaluate(()=>JSON.stringify(sessionChanges(S.sessions.s1))),'معادلة الطاقات تأخذ الفيديو في الحساب');
  await b.evaluate(()=>go('session')); await b.waitForTimeout(500); ok((await b.$$('#pg-session .vidrow')).length===12,'الإحصائيات ظاهرة في صفحة التمرين'); await b.evaluate(()=>document.getElementById('vidSec').scrollIntoView()); await b.waitForTimeout(300); await shot(b,'session');
  // التحديث ثم الإلغاء يرجّع الطاقات كما كانت
  const at=()=>b.evaluate(()=>JSON.stringify(Object.keys(S.players).sort().map(i=>[S.players[i].attrs,Object.values(S.players[i].carry||{}).some(x=>Math.abs(x)>.002)&&S.players[i].carry]))); const a0=await at(); await b.evaluate(()=>{const s=S.sessions.s1; putSync(s,{'sessions/s1/ratingsPub':1,'sessions/s1/mvp':'p5'});}); const a1=await at(); ok(a0!==a1&&await b.evaluate(()=>!!S.sessions.s1.upd),'الطاقات تحدّثت بعد التسليم');
  await b.evaluate(()=>vidSave('s1',null)); const a2=await at(); await b.evaluate(()=>{putSync(S.sessions.s1,{'sessions/s1/ratingsPub':null});}); ok(a2!==a1&&(await at())===a0,'حذف الفيديو يعيد الحساب، والإلغاء يرجّع الطاقات كما كانت');
  // الاستكمال بعد إغلاق الصفحة
  await b.reload(); await b.waitForSelector('#pg-home.active'); await b.waitForTimeout(600); await b.evaluate(()=>vidOpen('s1')); await b.waitForSelector('#vuResume'); ok(true,'التحليل محفوظ في الجهاز بعد إعادة الفتح'); await b.click('#vuResume'); ok((await b.textContent('#vuProg')).includes('12 من 12'),'والأسماء محفوظة'); await b.click('#vuX'); 
  // تمرين منتهٍ
  const d=await open(true,'done'); await d.evaluate(()=>{closeModal();}); const r=await d.evaluate(()=>{const s=S.sessions.s1; putMany(Object.assign(updMap(s,freshChanges(s)))); const x=JSON.stringify(S.players.p1.attrs), p={}; Object.keys(S.players).forEach((i,n)=>p[i]={m:10,d:900+n*30,ts:n===1?30:18,sp:n===1?20:1,hi:5}); const q=vidSave('s1',p); return [q,x,JSON.stringify(S.players.p1.attrs),JSON.stringify(S.players.p1.carry)];}); ok(r[0]===true&&JSON.parse(r[3]).pac!==undefined,'التمرين المنتهي يُعاد حسابه بعد حفظ الفيديو');
  // تحليل كامل لمقطع حقيقي
  if(CLIP){ const c=await open(true,'open',1200); c.setDefaultTimeout(400000); await c.evaluate(()=>{closeModal();vidOpen('s1');}); await c.waitForSelector('#vuPick'); await c.setInputFiles('#vuFile',CLIP); await c.waitForSelector('#vuCv'); await c.waitForTimeout(700);
    await c.evaluate(()=>VU._().setPts([[330,288],[1295,292],[1298,692],[5,692]])); await shot(c,'corners'); await c.fill('#vuL','52'); await c.fill('#vuW','68'); await c.fill('#vuZ',process.env.VIDMIN||'0.4'); const t0=Date.now(); await c.click('#vuGo'); await c.waitForFunction(()=>/الباقي/.test((document.getElementById('vuSt')||{}).textContent||'')); await c.waitForTimeout(1500); await shot(c,'run'); console.log('  تسريع الرسوميات: '+await c.evaluate(()=>VU.gpu())); await c.waitForSelector('#vuTh'); await c.waitForTimeout(300); await shot(c,'real-name');
    const q=await c.evaluate(()=>{const s=VU._(),z=s.clips[0].z,D=s.tr.map(VC.dur).sort((a,b)=>b-a);return {n:s.tr.length,z,long:D.filter(x=>x>z*.9).length,half:D.filter(x=>x>z*.5).length,cov:D.reduce((a,x)=>a+x,0)/z,D:D.slice(0,30).map(x=>Math.round(x))};}); console.log('  مقطع حقيقي: '+JSON.stringify(q)+' زمن '+((Date.now()-t0)/1000).toFixed(0)+'ث'); ok(q.long>=10,'أكثر اللاعبين تتبّعهم من أول المقطع إلى آخره');
    fs.writeFileSync(W+'/real-tracks.json',await c.evaluate(()=>JSON.stringify(VU._().tr.map(k=>({id:k.id,t:k.t,b:k.b,c:k.c})))));
    await c.click('.vu-pl button:not(:disabled)'); await c.click('#vuEv'); await c.waitForTimeout(1200); await shot(c,'events'); const hit=await c.evaluate(()=>{const s=VU._(),k=s.tr.find(k=>s.nm[k.id]),b=k.b[0],r=document.getElementById('vuCv').getBoundingClientRect(),C=s.clips[0];return [r.left+(b[0]+b[2]/2)*r.width/C.vw,r.top+(b[1]+b[3]/2)*r.height/C.vh];}); await c.mouse.click(hit[0],hit[1]); await c.waitForSelector('#vuEvs .cell'); await c.waitForTimeout(400); await shot(c,'event-pick'); await c.click('#vuEvs .cell'); ok(await c.evaluate(()=>VU._().ev.length===1),'تسجيل لقطة بالضغط على اللاعب'); }
  ok(!errors.length,'بدون أخطاء '+errors.join(' | ')); await browser.close();
})().catch(e=>{console.log('❌ CRASH '+e.message);process.exit(1);});
