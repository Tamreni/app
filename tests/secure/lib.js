// أدوات مشتركة: محاكي Firebase محلي (لا يلمس قاعدة البيانات الحقيقية أبداً)
const fs=require('fs'), path=require('path'), NS='wc-2026-predictions---saff-default-rtdb', B='http://127.0.0.1:9000', A='http://127.0.0.1:9099';
const own={Authorization:'Bearer owner'};
const req=async(m,p,body,tok)=>{const r=await fetch(B+'/'+p+'.json?ns='+NS+(tok&&tok!=='owner'?'&auth='+tok:''),{method:m,headers:tok==='owner'?own:{},body:body===undefined?undefined:JSON.stringify(body)}); return {ok:r.ok,status:r.status,v:await r.json().catch(()=>null)};};
exports.req=req; exports.admin=(p,v)=>v===undefined?req('GET',p,undefined,'owner').then(r=>r.v):req('PUT',p,v,'owner');
exports.rules=async f=>{const r=await fetch(B+'/.settings/rules.json?ns='+NS,{method:'PUT',headers:own,body:fs.readFileSync(f)}); if(!r.ok)throw Error('rules '+await r.text());};
exports.anon=async()=>(await (await fetch(A+'/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"returnSecureToken":true}'})).json());
exports.hash=(gid,code)=>{let x='tm-coach|'+gid+'|'+code+'|saff',a=0x811c9dc5,b=5381;for(let i=0;i<x.length;i++){const c=x.charCodeAt(i);a=Math.imul(a^c,16777619)>>>0;b=(Math.imul(b,33)+c)>>>0;}return a.toString(16)+'.'+b.toString(16);};
exports.OLD=path.join(__dirname,'old.rules.json'); exports.NEW=path.join(__dirname,'../../database.rules.json');
exports.ok=(c,m)=>{ if(!c){console.log('❌ FAIL: '+m);process.exitCode=1;} else console.log('✓ '+m); };
exports.seed=(gid,o={})=>({tm_groups:{[gid]:{name:'شباب الحي',created:1,ch:exports.hash(gid,'2468'),...(o.open?{}:{jh:exports.hash(gid,'join|play1')})}},
  tm:{[gid]:{football:{players:{p1:{name:'سالم',age:25,foot:'R',pos:'CM',attrs:{pac:70},created:1},p2:{name:'فهد',age:26,foot:'R',pos:'ST',attrs:{pac:70},created:1}},phones:{p1:'966500000000'},settings:{a:1},
   sessions:{s1:{date:'2026-12-20',time:'20:00',status:'open',kitty:{paid:{p2:true}}},s0:{date:'2026-12-01',time:'20:00',status:'done'}}}}}});
