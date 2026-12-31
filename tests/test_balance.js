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
  // المرجع: نفس الدالة بلا اختصار، وبدالة التوزيع القديمة نفسها
  const cuts=await page.evaluate(()=>{ let n=0; const old=function(a){var n=a.length,m=a[0].length,INF=1e12,u=[],v=[],p=[],way=[],i,j;for(i=0;i<=n;i++)u.push(0);for(j=0;j<=m;j++){v.push(0);p.push(0);way.push(0);}for(i=1;i<=n;i++){p[0]=i;var j0=0,minv=[],used=[];for(j=0;j<=m;j++){minv.push(INF);used.push(false);}do{used[j0]=true;var i0=p[j0],delta=INF,j1=0;for(j=1;j<=m;j++)if(!used[j]){var cur=a[i0-1][j-1]-u[i0]-v[j];if(cur<minv[j]){minv[j]=cur;way[j]=j0;}if(minv[j]<delta){delta=minv[j];j1=j;}}for(j=0;j<=m;j++){if(used[j]){u[p[j]]+=delta;v[j]-=delta;}else minv[j]-=delta;}j0=j1;}while(p[j0]!==0);do{var jj=way[j0];p[j0]=p[jj];j0=jj;}while(j0);}var ans=[];for(j=1;j<=m;j++)if(p[j])ans[p[j]-1]=j-1;return ans;}; window.hungOld=old;
    const src=balanceSolve.toString().replace('cost(X,Y,best&&!useMemo?best.c:Infinity)',()=>{n++;return 'cost(X,Y)';}).replace('if(m>62||k*m>1024)r=hungarian(',()=>{n++;return 'if(true)r=hungOld(';}); window.balFull=(0,eval)('('+src+')'); return n; });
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
  // البحث الطويل (21 لاعبًا فأكثر) عشوائي بطبعه، والنسخة القديمة نفسها قد تعطي مرتين تقسيمين مختلفين. نتأكد أنه يعمل ومن نفس المستوى
  for(const size of [7,11]){ const r=await cmp(size,8,50); ok(r.n===8&&r.ex<r.n&&r.same>=6&&!/undefined|[a-z]{4}/i.test(r.bad),'البحث الطويل '+size+'×'+size+' يعمل: '+r.same+' من '+r.n+' متطابقة '+r.bad); }
  const h=await page.evaluate(()=>{let bad=0;for(let c=0;c<4000;c++){const n=1+c%11,m=n+c%4,a=[...Array(n)].map(()=>[...Array(m)].map(()=>c%2?Math.floor(Math.random()*6):Math.random()*1e5-5e4));if(hungarian(a).join()!==hungOld(a).join())bad++;}return bad;}); ok(h===0,'دالة التوزيع الجديدة = القديمة في 4000 حالة');
  ok(errors.length===0,'بدون أخطاء '+errors.slice(0,2).join(' | '));
  await browser.close();
})().catch(e=>{console.log('CRASH',e.message);process.exit(1);});
