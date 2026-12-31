// «عين المدرب» بلا كرت شاشة: نسخة من النموذج في كل نواة. النتيجة مطابقة للنواة الواحدة، ولو تعطلت نسخة أو كلها أو أُغلقت الصفحة
// النموذج هنا بديل خفيف يجد المستطيلات الملونة ويتأخر وقتًا عشوائيًا، حتى تصل النتائج بغير ترتيب. والمقطع مرسوم ومسجّل من المتصفح
const { chromium } = require('playwright'), fs=require('fs'), W=__dirname+'/.work', URL0='http://127.0.0.1:8765/sports.html?local';
const ok=(c,m)=>{ if(!c){ console.log('❌ FAIL: '+m); process.exitCode=1;} else console.log('✓ '+m); };
const ORT=`self.__mk=[];self.ort={env:{wasm:{}},Tensor:function(t,d){this.data=d;},InferenceSession:{create:async function(m,o){ self.__mk.push(o.executionProviders[0]); return {inputNames:['images'],outputNames:['output'],run:async function(f){
  var I=f.images.data.slice(),n=409600,o=new Float32Array(8400*85),i=0,on=function(x,y){var k=y*640+x;return x>=0&&y>=0&&x<640&&y<640&&Math.max(I[k],I[2*n+k])-I[n+k]>50;}; await new Promise(function(r){setTimeout(r,Math.random()*(self.document?1:40));});
  for(var gy=0;gy<80;gy++)for(var gx=0;gx<80;gx++,i+=85){ var x=gx*8+4,y=gy*8+4,a=x,b=x,c=y,d=y; if(!on(x,y))continue; while(on(a-1,y))a--;while(on(b+1,y))b++;while(on(x,c-1))c--;while(on(x,d+1))d++; o[i]=(a+b+1)/16-gx;o[i+1]=(c+d+1)/16-gy;o[i+2]=Math.log((b-a+1)/8);o[i+3]=Math.log((d-c+1)/8);o[i+4]=1;o[i+5]=.9; }
  return {output:{data:o}}; }}; }}};`;
const HTML=`<body style="margin:0;background:#3c7832"><canvas id=c width=1280 height=720></canvas><script>var x=c.getContext('2d'),z=performance.now();(function f(){var t=(performance.now()-z)/1000;x.fillStyle='#3c7832';x.fillRect(0,0,1280,720);for(var i=0;i<90;i++){x.fillStyle=i%2?'#28501e':'#6ea05a';x.fillRect((i*197)%1240,(i*113)%700,22,14);}
for(var i=0;i<10;i++){var y=230+i*42,h=38+i*7,X=200+i*80+Math.sin(t*1.3+i)*90;x.fillStyle=i%2?'rgb(220,40,40)':'rgb(40,40,220)';x.fillRect(X,y-h,h*.4,h);} x.fillStyle='#fff';x.beginPath();x.arc(300+(t*160)%700,470,6,0,7);x.fill();requestAnimationFrame(f);})();</script>`;
(async()=>{
  fs.mkdirSync(W,{recursive:true}); const br=await chromium.launch(), errors=[];
  const rc=await br.newContext({viewport:{width:1280,height:720},recordVideo:{dir:W,size:{width:1280,height:720}}}), rp=await rc.newPage(); await rp.setContent(HTML); await rp.waitForTimeout(7000); const tmp=await rp.video().path(); await rc.close(); const CLIP=W+'/workers.webm'; fs.renameSync(tmp,CLIP);
  const names='سالم فهد ناصر خالد ماجد بدر تركي سعود يزيد راكان عمر زياد'.split(' '),players={},slots={A:{},B:{}}; names.forEach((n,i)=>{players['p'+i]={name:n,pos:i%6?'CM':'GK',age:25,attrs:{pac:70,sho:70,pas:70,dri:70,def:70,phy:70,gk:25}};slots[i<6?'A':'B']['s'+i%6]='p'+i;});
  const ses={num:1,date:'2026-12-20',time:'20:00',size:6,status:'open',created:1,att:Object.fromEntries(names.map((_,i)=>['p'+i,true])),teams:{A:{name:'أ',slots:slots.A},B:{name:'ب',slots:slots.B}},goals:{},ratings:{}};
  // o: n عدد النوى، bad ما يحدث للنسخ، gpu كرت شاشة
  const open=async o=>{ const cx=await br.newContext({viewport:{width:1100,height:844},locale:'ar',serviceWorkers:'block',...(o.ua?{userAgent:o.ua}:{})}), p=await cx.newPage(); p.setDefaultTimeout(60000); p.on('pageerror',e=>errors.push(e.message)); await cx.route(/^https:/,r=>r.abort());
    await cx.route(/vision\/ort\.webgpu/,r=>r.fulfill({contentType:'application/javascript',body:ORT})); await cx.route(/vision\/.*(wasm|onnx)$/,async r=>{ if(o.slow)await new Promise(q=>setTimeout(q,o.slow)); return o.net?r.abort():r.fulfill({contentType:'application/octet-stream',body:'x'}); });
    await p.addInitScript(([d,o])=>{ const def=(k,v)=>Object.defineProperty(navigator,k,{configurable:true,get:()=>v}); def('hardwareConcurrency',o.n); def('deviceMemory',o.mem||8); def('gpu',o.gpu?{requestAdapter:async()=>({})}:undefined);
      const R=Worker,G=window.__W={made:0,end:0,sent:0,L:[]}; window.Worker=function(u){ if(o.bad==='create')throw new Error('no worker'); const w=new R(u),i=G.made++,post=w.postMessage.bind(w),kill=w.terminate.bind(w); let dead=false,sent=0; G.L.push(w); w.terminate=()=>{if(!dead){dead=true;G.end++;}kill();};
        w.postMessage=(m,t)=>{ G.sent++;sent++; if(o.bad==='hang'&&i===1&&sent===3)return; post(m,t); if((o.bad==='one'&&i===0&&sent===4)||(o.bad==='all'&&sent===3)){kill();setTimeout(()=>w.onerror({message:'died'}),5);} }; if(o.bad==='late'&&i>0){kill();setTimeout(()=>w.onerror({message:'no memory'}),5);} return w; };
      if(o.bad==='hang'){const s=window.setInterval;window.setInterval=(f,t)=>s(f,t===5000?25:t);}
      const s=(k,v)=>localStorage.setItem('saff_sp_'+k,v); localStorage.setItem('saff_sports_v1',JSON.stringify(d)); s('open','*');s('tour','1');s('crowdintro','1');s('guide','1');s('me_skip_local','1');s('coach_local','1');s('news','["totm2","sim1","guide1","rules1","week1","mgr1","staff2","tour2"]'); },[{players,sessions:{s1:ses}},o]);
    await p.goto(URL0); await p.waitForSelector('#pg-home.active'); await p.waitForTimeout(500); await p.evaluate(()=>{closeModal();vidOpen('s1');}); await p.waitForSelector('#vuPick'); return p; };
  const start=async p=>{ await p.setInputFiles('#vuFile',CLIP); await p.waitForSelector('#vuCv'); await p.waitForTimeout(500); await p.evaluate(()=>VU._().setPts([[130,170],[1150,170],[1260,705],[20,705]])); await p.click('.vu-d summary'); await p.fill('#vuZ','0.09'); await p.click('#vuGo'); };
  const res=async p=>{ await p.waitForFunction(()=>{const s=VU._();const e=(document.getElementById('vuErr')||{}).textContent;if(e)throw new Error(e);return s&&!s.busy&&s.clips.length;}); return p.evaluate(()=>{const s=VU._();return {r:JSON.stringify([s.tr,s.clips]),tr:s.tr.length,box:s.tr.reduce((a,k)=>a+k.t.length,0),ball:s.clips[0].ball.length,th:s.tr.filter(k=>k.th.length).length,W:{made:__W.made,end:__W.end,sent:__W.sent},main:(window.__mk||[]).join(),pool:VU.pool()};}); };
  const go=async o=>{ const p=await open(o); await start(p); const q=await res(p); await p.context().close(); return q; };
  const A=await go({n:1}); console.log('  نواة واحدة: '+JSON.stringify([A.tr,A.box,A.ball,A.th,A.main])); ok(A.tr>=8&&A.box>100&&A.th>=8&&!A.W.made&&A.main==='wasm','نواة واحدة: كما كان، بلا نسخ');
  ok((await go({n:1})).r===A.r,'والمقطع نفسه يعطي النتيجة نفسها كل مرة');
  for(const n of [2,3]){ const q=await go({n}); ok(q.r===A.r&&q.W.made===n&&q.W.sent>20&&!q.main,n+' نسخ: المقاطع والكرة والصور المصغّرة مطابقة تمامًا ('+q.W.sent+' قطعة)'); ok(q.W.end===n&&!q.pool,'  وبعد التحليل تُغلق النسخ كلها'); }
  { const q=await go({n:4,bad:'one'}); ok(q.r===A.r&&q.W.made===3&&!q.main,'تعطلت نسخة في منتصف التحليل: تكمل الباقية والنتيجة نفسها'); }
  { const q=await go({n:4,bad:'hang'}); ok(q.r===A.r&&!q.main,'نسخة توقفت بلا رسالة: تُستبدل بعد مهلة والنتيجة نفسها'); }
  { const q=await go({n:4,bad:'all'}); ok(q.r===A.r&&q.main==='wasm','تعطلت كل النسخ: يكمل في الصفحة والنتيجة نفسها'); }
  { const q=await go({n:4,bad:'late'}); ok(q.r===A.r&&q.W.made===3&&!q.main,'لم تعمل إلا نسخة واحدة: النتيجة نفسها'); }
  { const q=await go({n:4,bad:'create'}); ok(q.r===A.r&&q.main==='wasm','المتصفح منع النسخ: يعمل بنواة واحدة والنتيجة نفسها'); }
  { const q=await go({n:4,net:1}); ok(q.r===A.r&&q.main==='wasm'&&!q.W.made,'تعذّر تنزيل النموذج للنسخ: يرجع إلى الطريقة الأولى'); }
  { const q=await go({n:4,gpu:1}); ok(q.r===A.r&&q.main==='webgpu'&&!q.W.made,'مع كرت شاشة: لا نسخ، والمسار كما كان'); }
  // الإغلاق أثناء التجهيز ثم أثناء التحليل، ثم تحليل جديد في الصفحة نفسها
  { const p=await open({n:4,slow:400}),end=()=>p.evaluate(()=>[__W.made,__W.end,(window.__mk||[]).length,VU.pool()].join()); await start(p); await p.waitForSelector('#vuBar'); await p.evaluate(()=>VU.close()); await p.waitForTimeout(1500); ok(await end()==='0,0,0,','الإغلاق أثناء التجهيز: لا تبدأ أي نسخة');
    await p.evaluate(()=>vidOpen('s1')); await p.waitForSelector('#vuPick'); await start(p); await p.waitForFunction(()=>__W.sent>12); const lag=await p.evaluate(()=>new Promise(r=>{const z=performance.now();setTimeout(()=>r(performance.now()-z),0);})); await p.evaluate(()=>VU.close()); await p.waitForTimeout(600); ok(await end()==='3,3,0,','الإغلاق أثناء التحليل: تُغلق النسخ الثلاث ('+Math.round(lag)+' مللي ثانية تأخر الضغط)');
    await p.evaluate(()=>vidOpen('s1')); await p.waitForSelector('#vuPick'); await start(p); ok((await res(p)).r===A.r,'ثم تحليل جديد بعد الإغلاق: النتيجة نفسها'); await p.context().close(); }
  // عدد النسخ
  { const p=await open({n:16}),c=(n,mem,ua,tp)=>p.evaluate(([n,mem,ua,tp])=>{const d=(k,v)=>Object.defineProperty(navigator,k,{configurable:true,get:()=>v});d('hardwareConcurrency',n);d('deviceMemory',mem);d('userAgent',ua);d('maxTouchPoints',tp||0);return VU.cores();},[n,mem,ua,tp]),PC='Windows NT 10.0',MAC='Macintosh; Mac OS X';
    ok([await c(1,8,PC),await c(2,8,PC),await c(4,8,PC),await c(16,8,PC)].join()==='1,2,3,3','عدد النسخ بعدد النوى وبحد أقصى 3'); ok([await c(8,4,PC),await c(8,2,PC)].join()==='2,2','ذاكرة 4 جيجابايت أو أقل: نسختان'); ok([await c(8,undefined,MAC),await c(undefined,undefined,MAC)].join()==='3,1','سفاري على الماك لا يذكر الذاكرة، فيُعامل بعدد النوى');
    ok([await c(6,undefined,'iPhone'),await c(8,8,'Android'),await c(8,undefined,MAC,5)].join()==='1,1,1','الجوال والآيباد: نواة واحدة كما كان'); await p.context().close(); }
  ok(!errors.length,'بدون أخطاء '+errors.join(' | ')); fs.unlinkSync(CLIP); await br.close();
})().catch(e=>{console.log('❌ CRASH '+e.message);process.exit(1);});
