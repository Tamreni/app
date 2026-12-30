// ذاكرة الرسمة: نفس الصفحات بالضبط مع الذاكرة وبدونها، وكل تعديل (تقييم، هدف، إنهاء، إعادة فتح) ينحسب من جديد
// node tests/test_render_memo.js <training|elite|sports|sports-all> [football|volleyball|padel]
const { chromium } = require('playwright');
const APP=process.argv[2]||'training', SP=process.argv[3]||'football', PFX={training:'saff_tr_',elite:'saff_el_'}[APP]||'saff_sp_';
(async()=>{
  const browser=await chromium.launch();
  const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
  try{ for(const coach of [true,false]){
    const who=coach?'الإدارة':'اللاعب', ctx=await browser.newContext({viewport:{width:390,height:844},locale:'ar',reducedMotion:'reduce',serviceWorkers:'block'});
    const page=await ctx.newPage(), errors=[]; page.on('pageerror',e=>errors.push(e.message));
    await page.route(/gstatic\.com|googleapis\.com|cdn\.jsdelivr/,r=>r.abort());
    await page.addInitScript(([p,c,s])=>{ localStorage.setItem(p+'tour','1'); localStorage.setItem(p+'sport',s); localStorage.setItem(p+'open','*'); if(c) localStorage.setItem(p+'coach','1'); },[PFX,coach,SP]);
    await page.clock.setFixedTime(new Date('2027-01-20T21:30:00'));
    await page.goto(`http://127.0.0.1:8765/${APP}.html?local`); await page.waitForFunction(()=>typeof ready!=='undefined'&&ready);
    const r=await page.evaluate(coach=>{
      const out={}, size=typeof DEFSIZE==='undefined'?7:DEFSIZE, form=Object.keys(FORMS[size])[0], pos=POS_ORDER, L={players:{},sessions:{},settings:{}}, ids=[];
      for(let i=0;i<16;i++){const id='q'+i; ids.push(id); L.players[id]={name:'لاعب '+'أبتثجحخدذرزسشصضط'[i],pos:pos[i%pos.length],age:20+i,attrs:{pac:55+i,sho:60,pas:62,dri:58,def:57,phy:61,gk:25}};}
      L.players.q15.hidden=true;
      for(let k=0;k<12;k++){const d=new Date(2026,10,3+k*7,20,0), s=L.sessions['s'+k]={date:fmtD(d),time:'20:00',num:k+1,size:size,formation:form,status:k===11?'open':'done',created:k,finished:+d+7200000,teams:{A:{name:'الأخضر',slots:{s0:ids[k%14]}},B:{name:'الأبيض',slots:{s0:ids[(k+1)%14]}}},att:{},ratings:{},goals:{g1:{t:'A',s:ids[k%14],a:ids[(k+2)%14],at:1}},kitty:{per:k%2?20:0,total:k%3?0:300,paid:{q1:true}}};
        ids.slice(0,14).forEach((id,i)=>{if((i+k)%6)s.att[id]=true; if((i+k)%6&&k<11)s.ratings[id]=5+(i*k)%5;}); if(k===11){delete s.finished; s.posFor={q2:pos[1],q3:pos[2]};} }
      isCoach=true; LOCAL=clone(L); S=normalize(clone(LOCAL)); isCoach=coach; render();
      const real=memoRun, tabs=['home','players','archive','stats'].concat(coach?['session']:[]);
      const snap=()=>tabs.map(t=>{curTab=t;render();return t+document.getElementById('pg-'+t).innerHTML;}).concat([()=>openPlayer('q1'),()=>openSessionDetail('s10'),()=>openPotmArchive(),()=>openTotmArchive()].map(f=>{f();render();const h=document.getElementById('modal').innerHTML;closeModal();return h;}));
      const same=()=>{const a=snap(); memoRun=f=>f(); const b=snap(); memoRun=real; return a.every((x,i)=>x===b[i])&&a.join('').length>5000;};
      out.same=same();
      // كم مرة ينحسب كل شي في رسمة وحدة
      const cnt0={}, wrap=n=>{const f=window[n]; cnt0[n]=0; window[n]=function(){cnt0[n]++;return f.apply(this,arguments);}; return ()=>window[n]=f;}, un=['doneSessions0','updSessions0','monthStats0'].map(wrap);
      curTab='players'; render(); out.once=JSON.stringify(cnt0); out.few=cnt0.doneSessions0===1&&cnt0.updSessions0<=1&&cnt0.monthStats0<=6; un.forEach(f=>f());
      out.off=MEMO===null; memoRun(()=>{const a=doneSessions(); a.reverse(); a.pop(); out.copy=doneSessions().length===11&&doneSessions()[0].id==='s10';});
      const rs=renderStats; renderStats=()=>{throw new Error('x');}; curTab='stats'; try{render();}catch(e){} renderStats=rs; out.err=MEMO===null;
      memoRun(()=>{const n=doneSessions().length; S=normalize(clone(LOCAL)); delete S.sessions.s0; out.newS=doneSessions().length===n-1;}); S=normalize(clone(LOCAL));
      if(!coach)return out;
      // التعديل داخل رسمة (وضع الجهاز يكتب ويرسم فورًا): ما يبقى رقم قديم
      const rh=renderHome; let once=0; renderHome=el=>{computeStats(); if(!once++)put('sessions/s10/ratings/q1',9.5); rh(el); out.nest=computeStats().q1.ratings.some(x=>x.r===9.5);}; curTab='home'; render(); renderHome=rh;
      // نفس سلسلة التعديلات مع الذاكرة وبدونها تعطي نفس البيانات
      let yes=null; askConfirm=(m,y)=>{yes=y;}; const base=clone(LOCAL), now=Date.now;
      const chain=()=>{LOCAL=clone(base); S=normalize(clone(LOCAL)); curTab='session'; closeModal(); render(); const o=()=>S.sessions.s11, log=[], put1=(k,v)=>putSync(o(),{['sessions/s11/'+k]:v}), st=()=>log.push(JSON.stringify(LOCAL),document.querySelector('.page.active').innerHTML);
        participants(o()).forEach((id,i)=>put1('ratings/'+id,5+i%5)); st(); put1('goals/g2',{t:'B',s:'q4',at:2}); st(); setRatingsPub(true); setMvp('q4'); st(); rate('q4',1); st(); put1('goals/g2',null); st();
        finishSession(); yes(); st(); log.push(S.sessions.s11.status+Object.keys(S.sessions.s11.upd||{}).length); reopenSession('s11'); yes(); st(); log.push(S.sessions.s11.status); rate('q5',2); finishSession(); yes(); st(); return log;};
      const a=chain(); memoRun=f=>f(); const b=chain(); memoRun=real; out.chain=a.length===b.length&&a.every((x,i)=>x===b[i]); out.steps=/^done[1-9]/.test(a[12])&&a[15]==='open'; out.same2=same();
      return out; },coach);
    ok(r.same,who+': كل الصفحات والنوافذ نفسها مع الذاكرة وبدونها'); ok(r.few,who+': صفحة اللاعبين تحسب القوائم مرة وحدة '+r.once);
    ok(r.off&&r.err,who+': الذاكرة تنمسح بعد الرسمة حتى لو صار خطأ'); ok(r.copy,who+': الترتيب والحذف في القائمة ما يغيّر المحفوظ'); ok(r.newS,who+': بيانات جديدة = حساب جديد');
    if(coach){ ok(r.nest,'تعديل داخل الرسمة يظهر فورًا'); ok(r.steps,'التمرين انتهى وتحدّثت الطاقات ثم انفتح'); ok(r.chain,'تقييم وأهداف وإنهاء وإعادة فتح: نفس البيانات بالضبط'); ok(r.same2,'وبعدها كل الصفحات نفسها'); }
    ok(!errors.length,who+': بدون أخطاء '+errors.slice(0,2).join(' | ')); await ctx.close();
  } }catch(e){ console.log('CRASH '+e.message); process.exitCode=1; }
  await browser.close();
})();
