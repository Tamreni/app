// البحث في كل القوائم: القوائم المنسدلة وقوائم الصفوف، مع اختلاف الهمزات والتاء المربوطة
const { chromium } = require('playwright'), fs=require('fs');
const APP=process.argv[2]||'training', THEME=process.argv[3]||'light', PFX={training:'saff_tr_',elite:'saff_el_',sports:'saff_sp_'}[APP], W=__dirname+'/.work';
(async()=>{
  const browser=await chromium.launch(); fs.mkdirSync(W,{recursive:true}); const errors=[];
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
  const page=await (await browser.newContext({viewport:{width:390,height:844},locale:'ar',colorScheme:THEME,hasTouch:true,isMobile:true,deviceScaleFactor:2})).newPage(); page.setDefaultTimeout(8000);
  page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load/.test(m.text()))errors.push(m.text());});
  await page.route(/^https:/,r=>r.abort());
  await page.addInitScript(p=>{ ['tour','crowdintro'].forEach(k=>localStorage.setItem(p+k,'1')); localStorage.setItem(p+'open','*'); localStorage.setItem(p+'news',JSON.stringify(['totm2','sim1','guide1','video1','rules1','week1','mgr1','staff2','tour2','cap1'])); },PFX);
  await page.goto(`http://127.0.0.1:8765/${APP}.html?local`); await page.waitForSelector('#pg-home.active');
  const shot=async n=>{ await page.waitForTimeout(450); await page.screenshot({path:`${W}/search-${APP}-${THEME}-${n}.png`}); };
  await page.evaluate(()=>{ newsSeenAll(); const N=['أحمد العتيبي','عبدالله الحربي','عبد الله سالم','أسامة','مؤيد','حمزة','إبراهيم','خالد','سعد','فهد','ناصر','يحيى','رائد','علي'], m={}, d=new Date();
    N.forEach((n,i)=>{m['players/p'+i]={name:n,pos:i<2?'GK':['CB','CM','ST','LW','RB','LB','RW'][i%7],age:25,attrs:{pac:70,sho:70,pas:70,dri:70,def:70,phy:70,gk:i<2?75:25}};});
    const at={},ci={}; N.forEach((n,i)=>{at['p'+i]=true;ci['p'+i]=Date.now()-3600e3;}); const s=new Date(Date.now()-3*3600e3), z=x=>String(x).padStart(2,'0');
    m['sessions/s1']={num:1,date:s.getFullYear()+'-'+z(s.getMonth()+1)+'-'+z(s.getDate()),time:z(s.getHours())+':'+z(s.getMinutes()),size:7,status:'open',created:1,att:at,checkin:ci,teams:{A:{name:'أ',slots:{}},B:{name:'ب',slots:{}}},goals:{},ratings:{}}; isCoach=true; putMany(m); isCoach=false; go('home'); });
  // 1) الدخول
  await page.evaluate(()=>askMe()); await page.waitForTimeout(450); const full=()=>page.$$eval('.qp-o',a=>a.map(e=>e.textContent)); await shot('login');
  await page.locator('#meSel').evaluate(e=>e.scrollIntoView({block:'center'})); const tap=async sel=>{const b=await page.locator(sel).first().boundingBox(); await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);};
  await tap('#meSel'); await page.waitForSelector('#qp'); ok((await full()).length===14,'الضغط على اسم المستخدم يفتح القائمة كاملة (14 لاعبًا)'); await shot('list');
  for(const [q,n] of [['احمد','أحمد العتيبي'],['اسامه','أسامة'],['مويد','مؤيد'],['حمزه','حمزة'],['ابراهيم','إبراهيم'],['يحيي','يحيى'],['رايد','رائد'],['عتيبي','أحمد العتيبي'],['عبدالله سالم','عبد الله سالم'],['عبد الله حربي','عبدالله الحربي']]){ await page.fill('#qpQ',q); const r=await full(); ok(r.length===1&&r[0].includes(n),`«${q}» يجد ${n}`); }
  await page.fill('#qpQ','زززز'); ok((await page.textContent('#qpL')).includes('لا توجد نتيجة'),'اسم غير موجود: رسالة واضحة');
  await page.fill('#qpQ','عبد'); ok((await full()).length===2,'«عبد» يعرض الاثنين'); await shot('find'); await page.fill('#qpQ','اسامه'); await page.tap('.qp-o');
  ok(!(await page.$('#qp'))&&await page.evaluate(()=>document.getElementById('meSel').value==='p3')&&await page.isVisible('#mePin'),'اختياره يعبّي الاسم وتظهر كلمة السر');
  await page.fill('#mePin','1234'); await page.fill('#mePin2','1234'); await page.click('#meOk'); await page.waitForTimeout(400); ok(await page.evaluate(()=>myId()==='p3'),'والدخول يتم');
  // 2) صفوف التصويت
  await page.evaluate(()=>openVote('s1')); await page.waitForSelector('.vopt'); await page.waitForTimeout(400); ok(await page.$$eval('.lq',a=>a.length)===1,'بحث في قائمة التصويت');
  await page.fill('.lq input','خالد'); ok((await page.$$eval('.vopt',a=>a.filter(e=>e.offsetParent).map(e=>e.dataset.id).join()))==='p7','التصويت: يبقى خالد وحده'); await shot('vote'); await page.tap('.vopt[data-id=p7]'); await page.waitForTimeout(400); ok(await page.evaluate(()=>S.sessions.s1.votes.p3==='p7'),'والتصويت له ينحفظ');
  await page.evaluate(()=>closeModal()); await page.waitForTimeout(400);
  // 3) الإدارة
  await page.evaluate(()=>{isCoach=true;go('session');}); await page.waitForTimeout(400);
  const viaSel=async(sel,q,check,m)=>{ await page.locator(sel).first().evaluate(e=>e.scrollIntoView({block:'center'})); await page.waitForTimeout(150); await tap(sel); await page.waitForSelector('#qp'); await page.fill('#qpQ',q); await page.tap('.qp-o'); await page.waitForTimeout(250); ok(await page.evaluate(check),m); };
  await viaSel('#mvpSel','رايد',()=>S.sessions.s1.mvp==='p12','أفضل لاعب: بحث واختيار');
  ok(await page.evaluate(()=>!!document.querySelector('#pg-session .rrow').parentNode.querySelector('.lq-c')),'بحث في تقييم اللاعبين');
  await page.evaluate(()=>{const i=document.querySelector('.rrow').parentNode.querySelector('.lq input'); i.focus(); i.value='فهد'; i.dispatchEvent(new Event('input')); render();}); ok(await page.evaluate(()=>{const c=document.querySelector('.rrow').parentNode, a=document.activeElement; return [...c.querySelectorAll('.rrow')].filter(e=>e.offsetParent).length===1&&a.value==='فهد'&&c.contains(a);}),'إعادة رسم الصفحة لا تمسح البحث ولا تُخرج الكاتب من الخانة'); await shot('rate');
  await page.evaluate(()=>openRef()); await page.waitForTimeout(400); await viaSel('#refSel','حمزه',()=>document.getElementById('refSel').value==='p5','الحكم'); await page.evaluate(()=>openGoal()); await page.waitForTimeout(400); await viaSel('#g_s','مويد',()=>window._g.s==='p4','الهدّاف');
  if(APP==='sports'&&await page.evaluate(()=>typeof openMgr==='function')){ await page.evaluate(()=>openMgr()); await page.waitForTimeout(400); await viaSel('#mgrSel','يحيي',()=>document.getElementById('mgrSel').value==='p11','الإداري'); }
  await page.evaluate(()=>{IF=null;openInjForm();}); await page.waitForTimeout(400); await viaSel('#injP','ناصر',()=>IF.id==='p10','المصاب');
  for(const [n,fn,row] of [['التحضير','openCheckin()','.cirow'],['القطة',"openKitty('s1')",'.krow'],['توقّع الطاقات','openSimPick()','#simPick .tap']]){ await page.evaluate(f=>{closeModal();eval(f);},fn); await page.waitForSelector(row); await page.waitForTimeout(400); await page.fill('#modal .lq input','سعد'); ok(await page.$$eval(row,a=>a.filter(e=>e.offsetParent).length)===1,n+': بحث بالاسم'); if(row==='.cirow'){ await shot('checkin'); await page.tap('.cirow:not(.lq-x) .ci-late'); await page.waitForTimeout(300); ok(await page.$$eval(row,a=>a.filter(e=>e.offsetParent).length)===1,'التحضير: البحث يبقى بعد تسجيل الحالة'); } }
  await page.evaluate(()=>{closeModal();const s=S.sessions.s1; autoBalance();}); await page.waitForTimeout(500); await page.evaluate(()=>openSlot('A',slotsOf(S.sessions.s1,'A')[2].id)); await page.waitForTimeout(450); ok(await page.$$eval('#modal .lq',a=>a.length)===1,'اختيار لاعب للمركز: بحث واحد للنافذة'); await page.fill('#modal .lq input','عبدالله'); ok(await page.$$eval('#modal .li',a=>a.filter(e=>e.offsetParent).length)===2,'ويبحث في كل المجموعات معًا'); await shot('slot');
  await page.evaluate(()=>closeModal()); await page.waitForTimeout(400); await page.evaluate(()=>{ui.attOpen=true;render();}); ok(await page.$$eval('#attSearchCell',a=>a.length)===1&&await page.evaluate(()=>!document.getElementById('attToggle').parentNode.querySelector('.lq')),'قائمة التأكيد: بحثها السابق فقط، بلا تكرار');
  await viaSel('.attrow[data-id=p7] .possel','دفاع',()=>!!S.sessions.s1.att.p7,'مركز اللاعب: بحث، والضغط عليه لا يخرجه من القائمة');
  // 4) قائمة قصيرة تبقى كما هي، والقوائم بعرض الشاشة
  ok(await page.evaluate(()=>!document.querySelector('.confsel.qs')),'القوائم القصيرة تبقى كما هي'); ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'بعرض الشاشة');
  ok(!errors.length,'بدون أخطاء '+errors.join(' | ')); await browser.close();
})().catch(e=>{console.log('❌ CRASH '+e.message);process.exit(1);});
