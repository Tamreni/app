// مهمة التذكيرات تقرأ آخر 10 تمارين فقط بدل السجل كله، ونفس التذكيرات بالضبط. قاعدة بيانات وهمية ووضع DRY: ما ينرسل شي وما يُكتب شي
process.env.DRY='1'; const fs=require('fs'),path=require('path'),F=path.join(__dirname,'../.github/push/send.js'),J=require(F);
const ok=(c,m)=>{ console.log((c?'✓ ':'❌ FAIL: ')+m); if(!c)process.exitCode=1; }, H=36e5, key=t=>'s'+t.toString(36)+'abcde';
// النص نفسه مع تصدير main (لأنه ما يشتغل إلا كبرنامج)
const src=fs.readFileSync(F,'utf8').replace('if (require.main === module) main()','module.exports = main; if (0) main()').replace(/module\.exports = \{ plan/,'0 && { plan');
let DB, reads, bad; const M={exports:{}};
const fetchM=async(u,o={})=>{ if(/accounts:signUp/.test(u))return {json:async()=>({idToken:'t'})}; if(o.method){bad++;return {ok:true};}
  const x=new URL(u), p=x.pathname.slice(1).replace(/\.json$/,'').split('/'); let v=DB; for(const k of p)v=(v||{})[k]; const n=+x.searchParams.get('limitToLast');
  if(n){ if(x.searchParams.get('orderBy')!=='"$key"')bad++; v=v&&Object.fromEntries(Object.keys(v).sort().slice(-n).map(k=>[k,v[k]])); } reads.push([p.join('/'),v?Object.keys(v).length:0]); return {ok:true,json:async()=>v?JSON.parse(JSON.stringify(v)):null}; };
new Function('module','exports','require','process','fetch','console',src)(M,M.exports,require,process,fetchM,{log:(...a)=>out.push(a.join(' ')),error:(...a)=>out.push(a.join(' '))}); let out=[];
(async()=>{
  // 60 تمرينًا أسبوعيًا، والأخير مفتوح. نمر على أسبوعين كل 10 دقائق ونقارن مع الحساب على السجل كله
  const T0=Date.UTC(2026,9,1,17), S={}, W=7*24*H; for(let i=0;i<60;i++){ const c=T0-(59-i)*W, d=new Date(c+3*24*H); S[key(c)]={num:i+1,created:c,date:d.toISOString().slice(0,10),time:'20:00',status:i<59?'done':'open'}; }
  const sid=key(T0), log={}, subs={a:{s:{endpoint:'https://x/a'}},b:{s:{endpoint:'https://x/b'}}}; let diff=0, due=0, kinds=new Set(), maxS=0, subReads=0, needSub=0; bad=0;
  for(const app of J.APPS)log[app.root]={};
  for(let t=T0-H;t<T0+2*W;t+=6e5){ const vis=t<T0?Object.fromEntries(Object.entries(S).filter(([k])=>k!==sid)):S; DB={}; reads=[]; out=[]; process.env.NOW=String(t);
    for(const app of J.APPS)DB[app.root]={sessions:vis,pushLog:log[app.root],push:subs};
    await M.exports(); let want=[];
    for(const app of J.APPS){ const p=J.plan(app,vis,log[app.root],t); p.forEach(x=>{ want.push('  [تجربة] '+x.kind+' '+(x.send?JSON.stringify(x.msg):'')); (log[app.root][x.sid]=log[app.root][x.sid]||{})[x.kind]=t; kinds.add(x.kind); }); if(p.some(x=>x.send))needSub++; }
    if(want.length)due++; if(want.join('\n')!==out.filter(x=>/تجربة/.test(x)).join('\n'))diff++;
    reads.forEach(([p,n])=>{ if(/sessions$/.test(p))maxS=Math.max(maxS,n); if(/push$/.test(p))subReads++; }); }
  ok(!diff&&due===4,'نفس التذكيرات في كل الأوقات (مرات الإرسال '+due+'، اختلاف '+diff+')'); ok(['new','pre','ci','vote'].every(k=>kinds.has(k)),'الأنواع الأربعة كلها انحسبت');
  ok(maxS===10,'يقرأ 10 تمارين من 60'); ok(subReads===needSub&&needSub===8,'قائمة الجوالات تُقرأ وقت الإرسال فقط: '+subReads); ok(!bad,'بدون أي كتابة، والترتيب بالمفتاح');
  // قسم فاضي، وتمرين مفتوح أقدم من غيره لكنه ضمن العشرة
  DB={}; reads=[]; out=[]; await M.exports(); ok(out.length===2&&out.every(x=>/لا شي/.test(x)),'قاعدة فاضية ما توقفه');
  const ks=Object.keys(S).sort(), S2=JSON.parse(JSON.stringify(S)); S2[ks[59]].status='done'; S2[ks[51]].status='open'; DB={training:{sessions:S2,push:subs}}; process.env.NOW=String(J.startTs(S2[ks[51]])-H); out=[]; await M.exports(); ok(out.some(x=>/\] pre /.test(x)),'تمرين مفتوح بعده 8 تمارين يوصل تذكيره');
  // مفاتيح غريبة: رقمية (تأتي أولًا في ترتيب Firebase) أو من تطبيق قديم لا تحجب التمرين المفتوح
  const S3=JSON.parse(JSON.stringify(S)); for(let i=0;i<20;i++)S3[String(i)]=S3['-Nold'+i]=S3['old'+i]={status:'done',created:1,date:'2024-01-01'}; DB={training:{sessions:S3,push:subs}}; process.env.NOW=String(J.startTs(S[sid])-H); out=[]; await M.exports(); ok(out.some(x=>/\] pre /.test(x)),'مفاتيح غريبة ما تحجب التمرين المفتوح');
})().catch(e=>{console.log('CRASH',e);process.exit(1);});
