// الصفحة ساكنة والمستخدم ما يلمس شي: ما فيه شغل متواصل
// 1) لمعة «في الفورمة» تتحرك بـtransform (بدون إعادة ترتيب الصفحة) وتقطع نفس المسافة القديمة (210% من البطاقة)
// 2) ساعة المباراة تغيّر النص نفسه كل ثانية بدون ما تصحّي مراقب القوائم (scanLists)
// 3) من يوقف الحركة في جواله: ما فيه حركة أبداً
const { chromium } = require('playwright');
const APP = process.argv[2]||'training', THEME = process.argv[3]||'light';
const PFX = {elite:'saff_el_',sports:'saff_sp_'}[APP]||'saff_tr_';
(async()=>{
  const browser=await chromium.launch();
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ar',colorScheme:THEME});
  const page=await ctx.newPage(); const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/gstatic\.com|googleapis\.com|cdn\.jsdelivr/,r=>r.abort());
  await page.addInitScript(p=>{ localStorage.setItem(p+'tour','1'); localStorage.setItem(p+'open','*'); },PFX);
  await page.goto(`http://127.0.0.1:8765/${APP}.html?local`);
  await page.waitForFunction(()=>typeof ready!=='undefined'&&ready);
  await page.evaluate(()=>{ var now=Date.now(), d=new Date(now-600000), y=new Date(now-7*864e5), D=function(x){return x.toLocaleDateString('en-CA');}, m={}, up={}, att={};
    ['a','b','c','d','e','f'].forEach(function(id,i){ m['players/'+id]={name:'لاعب'+i,pos:'ST',age:25,attrs:{pac:60,sho:60,pas:60,dri:60,def:60,phy:60,gk:25}}; att[id]=true; up[id]={ovrB:60,ovrA:i<4?61:60,g:0,a:0}; });
    m['sessions/old']={date:D(y),time:'20:00',status:'done',created:1,finished:+y,size:3,teams:{A:{name:'الأخضر'},B:{name:'الأبيض'}},att:att,upd:up,updAt:+y,voteSettled:true,ratingsPub:true};
    m['sessions/sx']={date:D(d),time:d.toTimeString().slice(0,5),status:'open',created:2,size:3,teams:{A:{name:'الأخضر'},B:{name:'الأبيض'}},att:att,timer:{run:true,st:now-600000,half:1}};
    isCoach=true; putMany(m); isCoach=false; closeModal(); go('players'); });
  await page.waitForTimeout(1500);
  const LAY=/^(left|right|top|bottom|inset.*|width|height|margin.*|padding.*|fontSize|border.*Width|lineHeight)$/;
  const shines=()=>page.evaluate(()=>document.getAnimations().filter(a=>a.animationName==='fxShine').length);
  ok(await page.evaluate(()=>document.querySelectorAll('.pcard.inform').length)===4&&await shines()===4,'أربع بطاقات «في الفورمة» وعلى كل وحدة لمعة');
  const bad=await page.evaluate(src=>{ var re=new RegExp(src), o=[], all=[]; document.getAnimations().forEach(function(a){ if(a.effect.getTiming().iterations!==Infinity)return; all.push(a.animationName); a.effect.getKeyframes().forEach(function(k){Object.keys(k).forEach(function(p){if(re.test(p))o.push(a.animationName+':'+p);});}); }); return {o:o,n:all.length}; },LAY.source);
  ok(bad.n>=4&&!bad.o.length,'الحركات المستمرة ما تلمس خصائص الترتيب '+bad.o.slice(0,2));
  const cdp=await ctx.newCDPSession(page); await cdp.send('Performance.enable');
  const lay=async()=>(await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='LayoutCount').value;
  const l0=await lay(); await page.waitForTimeout(2000); const l1=await lay();
  ok(l1-l0<=2,'صفحة اللاعبين ساكنة ثانيتين: إعادة الترتيب '+(l1-l0)+' مرة'); // القديم: قرابة 50
  const geo=await page.evaluate(()=>{ var a=document.getAnimations().filter(function(x){return x.animationName==='fxShine';})[0], c=a.effect.target; a.pause(); var X=function(t){a.currentTime=t; return new DOMMatrix(getComputedStyle(c,'::after').transform);}; var s=X(0), e=X(2310), r={x0:s.e,x1:e.e,rot:Math.atan2(e.b,e.a)*180/Math.PI,w:c.clientWidth}; a.play(); return r; });
  ok(geo.x0===0&&Math.abs(geo.x1-geo.w*2.1)<.1&&Math.abs(geo.rot-14)<.01,'اللمعة تقطع نفس المسافة بنفس الميل ('+geo.x1.toFixed(1)+' من عرض '+geo.w+')');
  // الساعة
  await page.evaluate(()=>go('home')); await page.waitForSelector('#pg-home.active [data-tm]'); await page.waitForTimeout(500);
  const ck=await page.evaluate(async()=>{ var e=document.querySelector('#pg-home [data-tm]'), n=e.firstChild, t0=e.textContent, k=0, calls=0, o=scanLists; scanLists=function(){calls++;o();};
    var mo=new MutationObserver(function(){k++;}); mo.observe(document.body,{childList:true,subtree:true}); await new Promise(function(r){setTimeout(r,3200);}); mo.disconnect(); scanLists=o;
    return {t0:t0,t1:e.textContent,same:e.isConnected&&e.firstChild===n,k:k,calls:calls,want:tmFmt(tmElapsed(tmOf(S.sessions.sx)))}; });
  const sec=t=>t.split(':').reduce((a,b)=>a*60+ +b,0);
  ok(sec(ck.t1)-sec(ck.t0)>=2&&Math.abs(sec(ck.t1)-sec(ck.want))<=1,'ساعة المباراة تمشي ('+ck.t0+' ← '+ck.t1+')');
  ok(ck.same&&ck.k===0&&ck.calls===0,'الساعة ما تصحّي مراقب القوائم (تبديل عناصر '+ck.k+'، scanLists '+ck.calls+')');
  const fb=await page.evaluate(async()=>{ var e=document.querySelector('#pg-home [data-tm]'); e.innerHTML='<b>x</b>'; await new Promise(function(r){setTimeout(r,1200);}); var a=e.textContent; e.textContent=''; await new Promise(function(r){setTimeout(r,1200);}); return [a,e.textContent]; });
  ok(fb.every(t=>/^\d+:\d\d/.test(t)),'لو كان العنصر فاضي أو فيه وسوم تنكتب الساعة عادي ('+fb.join(' ، ')+')');
  // إيقاف الحركة
  await page.emulateMedia({colorScheme:THEME,reducedMotion:'reduce'}); await page.evaluate(()=>go('players')); await page.waitForTimeout(300);
  ok(await shines()===0&&await page.evaluate(()=>getComputedStyle(document.querySelector('.pcard.inform'),'::after').content)==='none','مع «تقليل الحركة» ما فيه لمعة');
  ok(errors.length===0,'بدون أخطاء '+errors.slice(0,2).join(' | '));
  await browser.close();
})().catch(e=>{console.log('CRASH',e.message);process.exit(1);});
