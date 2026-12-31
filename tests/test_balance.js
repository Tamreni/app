// التوزيع التلقائي: النسخة السريعة تعطي نفس الفريقين تمامًا مثل الحساب الكامل بلا اختصار
const { chromium } = require('playwright');
const APP = process.argv[2]||'training';
const PFX = {elite:'saff_el_',sports:'saff_sp_'}[APP]||'saff_tr_';
(async()=>{
  const browser=await chromium.launch();
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ar'});
  const page=await ctx.newPage(); const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/gstatic\.com|googleapis\.com|cdn\.jsdelivr/,r=>r.abort());
  await page.addInitScript(p=>{ localStorage.setItem(p+'tour','1'); localStorage.setItem(p+'coach','1'); localStorage.setItem(p+'open','*'); },PFX);
  await page.goto(`http://127.0.0.1:8765/${APP}.html?local`);
  await page.waitForSelector('#pg-home.active');
  // المرجع: نفس الدالة بعد إلغاء الاختصار (بلا حد cut)
  const cuts=await page.evaluate(()=>{ let n=0; const src=balanceSolve.toString().replace('cost(X,Y,best?best.c:Infinity)',()=>{n++;return 'cost(X,Y)';}).replace('cost(X2,Y2,c)',()=>{n++;return 'cost(X2,Y2)';}); window.balFull=(0,eval)('('+src+')'); return n; });
  ok(cuts===2,'المرجع بلا اختصار جاهز');
  const cmp=(size,cnt,limit)=>page.evaluate(([size,cnt,limit])=>{
    let sd=size*1000+cnt+limit; const R=()=>{sd=(sd*48271)%2147483647;return sd/2147483647;}, I=n=>Math.floor(R()*n), C=a=>a[I(a.length)];
    const FP=['CB','RB','LB','CM','RW','LW','ST'], real=Date.now, lim=BAL_LIMIT, out={n:0,same:0,ex:0,bad:''};
    for(let c=0;c<cnt;c++){
      const n=size*2+2-I(4), tie=c%4===0, gk=I(4), ids=[]; S.players={};
      for(let i=0;i<n;i++){ const id='q'+I(1e9).toString(36)+i, at={}, tr={}; ids.push(id);
        ATTR_KEYS.concat('gk').forEach(k=>at[k]=tie?60:30+I(65)); TRAITS.forEach(t=>{if(!tie&&R()<.3)tr[t[0]]=true;});
        S.players[id]={id,name:id,pos:i<gk?'GK':tie?C(['CM','ST']):C(FP),pos2:tie?'':C(FP),pos3:C(['','GK',...FP]),pos4:'',attrs:at,traits:tr,never:R()<.2?{[C(FP)]:true}:{}}; }
      const fm=Object.keys(FORMS[size]), s={id:'z',size,formation:fm[0],att:{},absent:{},locks:{},apart:{},teams:{A:{formation:C(fm),slots:{}},B:{formation:C(fm),slots:{}}},noSubs:R()<.3};
      ids.forEach(i=>s.att[i]=true); if(R()<.3)s.absent[C(ids)]=true;
      if(R()<.4)for(let k=0;k<3;k++){const t=C(['A','B','']);s.locks[C(ids)]={t,pos:t&&R()<.5?'':C(FP)};}
      if(R()<.4){const a=C(ids),b=C(ids);if(a!==b)s.apart.k={a,b};}
      // ساعة ثابتة الخطوات حتى تكون عدد المحاولات واحدة في البحث الطويل
      const go=f=>{let t=0;Date.now=()=>(t+=100);try{const r=f(s,['mix','str','pos'][c%3]);delete r.ms;return r;}catch(e){return {err:e.message};}finally{Date.now=real;}};
      BAL_LIMIT=limit||lim; const a=go(balFull), b=go(balanceSolve); BAL_LIMIT=lim;
      out.n++; if(a.exhaustive)out.ex++; if(JSON.stringify(a)===JSON.stringify(b)&&!a.err)out.same++; else out.bad=out.bad||(c+': '+(a.err||a.cost)+' / '+(b.err||b.cost));
    } return out; },[size,cnt,limit]);
  for(const [size,cnt] of [[5,60],[6,60],[7,30],[8,6]]){ const r=await cmp(size,cnt,0); ok(r.same===r.n&&r.ex>0,size+'×'+size+': نفس الفريقين في '+r.same+' من '+r.n+' '+r.bad); }
  for(const size of [6,7,9,11]){ const r=await cmp(size,12,50); ok(r.same===r.n&&r.ex<r.n,'البحث الطويل '+size+'×'+size+': نفس الفريقين في '+r.same+' من '+r.n+' '+r.bad); }
  ok(errors.length===0,'بدون أخطاء '+errors.slice(0,2).join(' | '));
  await browser.close();
})().catch(e=>{console.log('CRASH',e.message);process.exit(1);});
