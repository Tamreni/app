// الفتح لا ينتظر ذاكرة الجوال (IndexedDB): بطيئة أو معلّقة، والصور المحفوظة المتأخرة تظهر ولا تنزل من جديد (قاعدة وهمية)
const { chromium } = require('playwright');
const fs=require('fs');
const APP=process.argv[2]||'training', SP=APP==='sports', PFX=SP?'saff_sp_':APP==='elite'?'saff_el_':'saff_tr_', ROOT=SP?'tm/g1/football':APP==='elite'?'training_elite':'training';
(async()=>{
  const browser=await chromium.launch(), errors=[];
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
  const mock=fs.readFileSync(__dirname+'/fbmock.js','utf8');
  const open=async coach=>{ const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,locale:'ar'}), page=await ctx.newPage(); page.on('pageerror',e=>errors.push(e.message));
    await page.route(/gstatic\.com|googleapis\.com|cdn\.jsdelivr/,r=>{const u=r.request().url(); if(u.includes('firebase-app-compat'))return r.fulfill({status:200,contentType:'application/javascript',body:mock}); if(u.includes('firebasejs'))return r.fulfill({status:200,contentType:'application/javascript',body:'/**/'}); return r.abort();});
    await page.addInitScript(([p,sp,root,coach])=>{ window.__PERSIST=true; Object.defineProperty(Navigator.prototype,'onLine',{get:()=>true}); try{ ['open','tour','crowdintro','guide','rules'].forEach(k=>localStorage.setItem(p+k,k==='open'?'*':'1')); if(coach)localStorage.setItem(p+(sp?'coach_g1':'coach'),'1'); else {localStorage.setItem(p+'me_skip','1');localStorage.setItem(p+'me_skip_g1','1');} localStorage.setItem(p+'news',JSON.stringify(['totm2','sim1','guide1','vid2','rules1','week1','mgr1','staff2','tour2','cap1','padel1'])); }catch(e){}
      window.mk=(c,w)=>{ const x=document.createElement('canvas'); x.width=x.height=w; const g=x.getContext('2d'); g.fillStyle=c; g.fillRect(0,0,w,w); for(let i=0;i<3500;i++){ g.globalAlpha=.25+.5*((i*37%97)/97); g.fillStyle=i%3?c:'#fff'; g.fillRect((i*131)%w,(i*197)%w,14,14); } return x.toDataURL('image/jpeg',.88); };
      window.U={a:mk('#c33',1024),b:mk('#3a3',1024),c:mk('#33c',1024),d:mk('#aa3',1024)}; window.s=mk('#c33',256); window.sv=(u,v)=>u.replace(';base64,',';v='+v+';base64,');
      window.node=()=>{let t=__fbTree();root.split('/').forEach(k=>t=(t||{})[k]);return t||{};};
      if(!sessionStorage.__fb){ const pl=(n,pv)=>({name:n,pos:'CM',age:25,pv:pv,attrs:{pac:61,sho:62,pas:63,dri:64,def:65,phy:66,gk:25},created:1}), T={tm_groups:{g1:{name:'شباب الحي',created:1,ch:'x'}}}; let o=T; root.split('/').forEach(k=>o=o[k]=o[k]||{});
        o.players={pa:pl('أحمد',100),pb:pl('بدر',101),pc:pl('جابر',102),pd:pl('داود',103)};
        o.photos={pa:U.a,pb:U.b,pc:U.c,pd:U.d,pa_s:sv(s,100),pb_s:sv(s,99),pd_s:'data:image/jpeg;v=103;base64,"><b>'}; sessionStorage.__fb=JSON.stringify(T); } },[PFX,SP,ROOT,coach]);
    page.go=async()=>{ await page.goto(`http://127.0.0.1:8765/${APP}.html${SP?'?g=g1':''}`); await page.waitForFunction(()=>typeof ready!=='undefined'&&ready); };
    page.reads=()=>page.evaluate(()=>__reads.filter(r=>/photos\//.test(r[1])).map(r=>r[1].split('photos/')[1])); await page.go(); return page; };
  const H=m=>p.context().addInitScript(m=>{ if(!localStorage.__slow)return; const o=indexedDB.open.bind(indexedDB); indexedDB.open=(n,v)=>{ const r=o(n,v); if(localStorage.__slow==='hang')return {}; let f; Object.defineProperty(r,'onsuccess',{set(x){f=x;r.addEventListener('success',e=>setTimeout(()=>f.call(r,e),+localStorage.__slow));}}); return r; }; });
  const p=await open(true); await p.waitForFunction(()=>['pa','pb','pc','pd'].every(k=>photoSrc(P(k)))); await p.waitForTimeout(2500); await H();
  for(const [v,m] of [['hang','معلّقة'],['1200','بطيئة']]){ await p.evaluate(v=>{localStorage.__slow=v;},v); const t=Date.now(); await p.goto(`http://127.0.0.1:8765/${APP}.html${SP?'?g=g1':''}`); await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&!window.SNAP&&!!P('pa'),null,{timeout:15000}).catch(()=>{}); const d=Date.now()-t;
    ok(await p.evaluate(()=>ready&&!!P('pa'))&&d<5000,'الذاكرة '+m+': فتح بعد '+d+' مللي'); await p.waitForFunction(()=>['pa','pb','pc','pd'].every(k=>thumbSrc(P(k))),null,{timeout:12000}).then(()=>ok(true,'  والصور تظهر'),()=>ok(false,'  والصور تظهر'));
    if(v==='1200'){ await p.waitForTimeout(500); const r=await p.reads(); ok(!r.length,'  من المحفوظ، بلا تنزيل '+r.join()); } }
  await p.evaluate(()=>{delete localStorage.__slow;}); await p.go(); await p.waitForTimeout(600); ok(!(await p.reads()).length&&await p.evaluate(()=>['pa','pb','pc','pd'].every(k=>photoSrc(P(k)))),'الفتح العادي: الصور محفوظة بلا تنزيل');
  ok(errors.length===0,'بدون أخطاء '+errors.slice(0,3).join(' | ')); await browser.close();
})().catch(e=>{console.log('CRASH',e.message);process.exit(1);});
