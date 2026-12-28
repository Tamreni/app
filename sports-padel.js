/* ===== «جولات البادل»: عدة ملاعب، وشركاء يتبدّلون كل جولة، وترتيب للّاعبين — بادل «تمريني» فقط =====
   كل شيء داخل sessions/<id>/vb (الإداري يستطيع الكتابة فيه، فلا تحتاج قواعد Firebase جديدة):
     f  = 'r' جولات · 'm' مباراة واحدة بفريقين ثابتين (sports-sets.js)
     ct = عدد الملاعب · gm = نتيجة المباراة: 4 أو 6 جيمات، أو 24 نقطة
     m  = {r<الجولة>c<الملعب>: {a1,a2,b1,b2: اللاعبون، x,y: النتيجة (غير موجودة = لم تُسجَّل)}} */
var PD_MAX=24, PD_COURTS=6;
function pdRaw(s){ return (s&&s.vb)||{}; }
function pdR(s){ if(SPORT!=='padel'||!s)return false; var v=pdRaw(s); if(v.f)return v.f==='r'; return !!v.m||!(v.sets||v.pt||hasLineup(s)); }
function pdM(s){ // كل المباريات مرتبة: الجولة ثم الملعب
  if(!pdR(s))return []; var m=pdRaw(s).m||{};
  return Object.keys(m).map(function(k){var q=k.match(/^r(\d+)c(\d+)$/), x=m[k]; if(!q||!x)return null; var on=typeof x.x==='number'&&typeof x.y==='number';
    return {k:k,r:+q[1],c:+q[2],a:[x.a1,x.a2],b:[x.b1,x.b2],x:on?x.x:0,y:on?x.y:0,on:on};}).filter(Boolean).sort(function(p,q){return p.r-q.r||p.c-q.c;});
}
function pdPlayed(s){ return pdM(s).filter(function(x){return x.on;}); }
function pdLast(s){ var M=pdM(s); return M.length?M[M.length-1].r:0; }
function pdIds(x){ return x.a.concat(x.b); }
function pdActive(s){ return attendees(s).filter(function(id){return P(id)&&!(s.absent||{})[id];}); }
function pdCourts(s){ var c=+pdRaw(s).ct; return c>=1&&c<=PD_COURTS?c:Math.max(1,Math.min(4,Math.floor(pdActive(s).length/4))); }
function pdGm(s){ var g=+pdRaw(s).gm; return g===4||g===24?g:6; }
function pdUnit(s,n){ return cnt(n,pdGm(s)===24?'نقطة':'جيم'); }
function pdRest(s,r){ var on={}, M=pdM(s).filter(function(x){return x.r===r;}); M.forEach(function(x){pdIds(x).forEach(function(id){on[id]=1;});}); return pdActive(s).filter(function(id){return !on[id];}); }
function pdNm(id){ return P(id)?pname(id):'لاعب محذوف'; }
function pdPair(p){ return pdNm(p[0])+' و'+pdNm(p[1]); }
// الترتيب: الفوز، ثم الفرق، ثم ما كسبه اللاعب
function pdTable(s){
  var t={}, get=function(id){return t[id]||(t[id]={id:id,n:0,w:0,d:0,l:0,f:0,g:0});};
  pdPlayed(s).forEach(function(x){ [[x.a,x.x,x.y],[x.b,x.y,x.x]].forEach(function(q){q[0].forEach(function(id){ if(!P(id))return; var o=get(id); o.n++; o.f+=q[1]; o.g+=q[2]; if(q[1]>q[2])o.w++; else if(q[1]<q[2])o.l++; else o.d++; });}); });
  return vals(t).sort(function(a,b){return b.w-a.w||(b.f-b.g)-(a.f-a.g)||b.f-a.f||pname(a.id).localeCompare(pname(b.id),'ar');});
}
// للإحصائيات: كل مباراة في الجولات تُحسب فوزًا أو خسارة
function pdRes(s,id){ if(!pdR(s))return null; return pdTable(s).filter(function(x){return x.id===id;})[0]||{w:0,d:0,l:0}; }
// أثر النتائج على الطاقات: متوسط نتائج مبارياته مقارنةً بقوة شريكه وخصومه
function pdElo(s,id){
  if(!pdR(s))return null; var n=0, t=0, k=pdGm(s)===24?.25:1, st=function(p){var L=p.filter(function(i){return P(i);}); return L.length?L.reduce(function(a,i){return a+ovr(P(i));},0)/L.length:60;};
  pdPlayed(s).forEach(function(x){ var mine=x.a.indexOf(id)>=0?1:x.b.indexOf(id)>=0?2:0; if(!mine)return; n++; var A=st(x.a), B=st(x.b); t+=mine===1?eloRes(x.x*k,x.y*k,A,B):eloRes(x.y*k,x.x*k,B,A); });
  return n?t/n:0;
}
// وجهاً لوجه بين لاعبين (صفحة المقارنة)
function pdH2H(s,a,b){ var o={n:0,a:0,b:0}; pdPlayed(s).forEach(function(x){ var ta=x.a.indexOf(a)>=0?'a':x.b.indexOf(a)>=0?'b':'', tb=x.a.indexOf(b)>=0?'a':x.b.indexOf(b)>=0?'b':''; if(!ta||!tb||ta===tb)return; o.n++; var d=(x.x-x.y)*(ta==='a'?1:-1); if(d>0)o.a++; else if(d<0)o.b++; }); return o; }
function pdNewVb(){ if(SPORT!=='padel')return null; var n=window._ns||{}, o={f:n.pdf==='m'?'m':'r'}; if(n.pct)o.ct=n.pct; if(n.pgm)o.gm=n.pgm; return o; }

/* ---------- توزيع الجولة: يلعب الأقل لعبًا، ثم لا يتكرر الشريك ما أمكن، ثم خصوم جدد وقوة متقاربة ---------- */
function pdDraw(s){
  var act=pdActive(s), c=Math.min(pdCourts(s),Math.floor(act.length/4)), M=pdM(s), last=pdLast(s); if(!c)return null;
  var play={}, prev={}, pa={}, op={}, key=function(a,b){return a<b?a+'|'+b:b+'|'+a;}, inc=function(o,a,b){var k=key(a,b);o[k]=(o[k]||0)+1;};
  M.forEach(function(x){ pdIds(x).forEach(function(id){play[id]=(play[id]||0)+1; if(x.r===last)prev[id]=1;}); inc(pa,x.a[0],x.a[1]); inc(pa,x.b[0],x.b[1]); x.a.forEach(function(i){x.b.forEach(function(j){inc(op,i,j);});}); });
  var rnd={}, o={}, pos={}; act.forEach(function(id){rnd[id]=Math.random(); o[id]=ovr(P(id)); pos[id]=prefsOf(P(id));});
  var pick=act.slice().sort(function(a,b){return (play[a]||0)-(play[b]||0)||(prev[a]||0)-(prev[b]||0)||rnd[a]-rnd[b];}).slice(0,c*4);
  var side=function(a,b){return pos[a][0]!==pos[b][0]?0:(pos[a].length>1||pos[b].length>1)?1.5:4;};
  var cost=function(L,i){ var a=L[i],b=L[i+1],x=L[i+2],y=L[i+3], p1=pa[key(a,b)]||0, p2=pa[key(x,y)]||0, h=0; [[a,x],[a,y],[b,x],[b,y]].forEach(function(q){var n=op[key(q[0],q[1])]||0;h+=n*n;});
    return 90*(p1*p1+p2*p2)+7*h+1.2*Math.abs(o[a]+o[b]-o[x]-o[y])/2+side(a,b)+side(x,y); };
  var total=function(L){var t=0;for(var i=0;i<L.length;i+=4)t+=cost(L,i);return t;}, best=null, bv=1e9;
  for(var z=0;z<40;z++){
    var L=pick.slice(); for(var i=L.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=L[i];L[i]=L[j];L[j]=t;}
    var v=total(L), go2=true;
    while(go2){ go2=false; for(var p=0;p<L.length;p++)for(var q=p+1;q<L.length;q++){ t=L[p];L[p]=L[q];L[q]=t; var nv=total(L); if(nv<v-1e-9){v=nv;go2=true;}else{L[q]=L[p];L[p]=t;} } }
    if(v<bv-1e-9){bv=v;best=L;}
  }
  var out=[]; for(var k=0;k<best.length;k+=4){ var f=function(a,b){return pos[a][0]==='LF'&&pos[b][0]!=='LF'?[b,a]:[a,b];}, A=f(best[k],best[k+1]), B=f(best[k+2],best[k+3]); out.push({a1:A[0],a2:A[1],b1:B[0],b2:B[1]}); }
  return out;
}
function pdPutRound(s,r,L){ var m={}, b='sessions/'+s.id+'/vb/'; pdM(s).forEach(function(x){if(x.r===r)m[b+'m/'+x.k]=null;}); L.forEach(function(x,i){m[b+'m/r'+r+'c'+(i+1)]=x;}); m[b+'f']='r'; if(!pdRaw(s).ct)m[b+'ct']=pdCourts(s); putMany(m); }
function pdNext(){
  var s=openSession(); if(!s||!isCoach||s.matchEnd)return; var n=pdActive(s).length;
  if(n<4){toast('⚠️ أضف 4 لاعبين على الأقل إلى قائمة التمرين');return;}
  var r=pdLast(s), left=pdM(s).filter(function(x){return x.r===r&&!x.on;}).length, run=function(){ var s2=openSession(), L=s2&&pdR(s2)&&pdDraw(s2); if(!L)return; pdPutRound(s2,pdLast(s2)+1,L); toast('الجولة '+(r+1)+' جاهزة'); };
  if(left) askConfirm('<b>'+(left===1?'مباراة لم تُسجَّل نتيجتها':'مباريات لم تُسجَّل نتائجها')+'</b><br><span class="small">تستطيع تسجيلها لاحقًا من «الجولات السابقة». هل نبدأ الجولة التالية؟</span>',run,'ابدأ'); else run();
}
function pdRedo(){ var s=openSession(); if(!s||!isCoach)return; var r=pdLast(s), b=clone(s); pdM(s).forEach(function(x){if(x.r===r)delete b.vb.m[x.k];}); var L=pdDraw(b); if(L){pdPutRound(s,r,L); toast('تغيّر توزيع الجولة');} }
function pdDelRound(){ var s=openSession(); if(!s||!isCoach)return; var r=pdLast(s); askConfirm('<b>حذف الجولة '+r+'؟</b><br><span class="small">تُحذف مبارياتها ونتائجها.</span>',function(){var s2=openSession(),m={}; if(!s2)return; pdM(s2).forEach(function(x){if(x.r===r)m['sessions/'+s2.id+'/vb/m/'+x.k]=null;}); putSync(s2,m);},'حذف'); }
function pdSet(k,v){ var s=openSession(), m={}; if(!s||!isCoach)return; m['sessions/'+s.id+'/vb/'+k]=v; putMany(m); }
function pdFormat(f){ var s=openSession(); if(!s||(f==='r')===pdR(s))return; pdSet('f',f); }
function pdEnd(){ var s=openSession(); if(!s||!isCoach)return; var T=pdTable(s), left=pdM(s).filter(function(x){return !x.on;}).length;
  askConfirm('<b>إنهاء الجولات؟</b><br><span class="small">'+(T.length?'المتصدر: '+esc(pname(T[0].id))+'<br>':'')+(left?'مباريات بلا نتيجة لن تُحسب: '+left+'<br>':'')+'يظهر الترتيب النهائي للاعبين، وتكمل التقييم وحفظ التمرين بعدها.</span>',function(){var s2=openSession(); if(s2){put('sessions/'+s2.id+'/matchEnd',Date.now()); toast('🏁 انتهت الجولات');}},'إنهاء الجولات'); }
function pdText(s){ var r=pdLast(s), rest=pdRest(s,r); return '🎾 الجولة '+r+'\n'+pdM(s).filter(function(x){return x.r===r;}).map(function(x){return 'ملعب '+x.c+': '+pdPair(x.a)+' ضد '+pdPair(x.b);}).join('\n')+(rest.length?'\nيرتاح: '+rest.map(pname).join('، '):''); }
function pdSend(){ var s=openSession(); if(!s)return; var t=pdText(s), bad=function(){toast('⚠️ تعذّر النسخ');}; gsShare({text:t},function(){ try{navigator.clipboard.writeText(t).then(function(){toast('تم نسخ الجولة، الصقها في القروب');},bad);}catch(e){bad();} }); }

/* ---------- نافذة المباراة: النتيجة وتغيير اللاعبين ---------- */
var PDE=null;
function pdOpen(k){ var s=openSession(), x=s&&pdM(s).filter(function(q){return q.k===k;})[0]; if(!x||!isCoach)return; PDE={sid:s.id,k:k,x:x.on?x.x:null,y:x.on?x.y:null}; openModal(''); pdInner(); modalRefresh=pdInner; }
function pdInner(){
  var s=S.sessions[PDE.sid], x=s&&pdM(s).filter(function(q){return q.k===PDE.k;})[0]; if(!x){closeModal();return;} var g=pdGm(s), hi=g===24?24:g+1;
  var row=function(f,p){ var o=''; for(var i=0;i<=hi;i++)o+='<button type="button" class="num'+(PDE[f]===i?' on':'')+'" data-v="'+i+'" onclick="pdTap(\''+f+'\','+i+')">'+i+'</button>'; return '<div class="card pad pd-pick" id="pd_'+f+'"><b>'+esc(pdPair(p))+'</b><div class="pd-nums" style="grid-template-columns:repeat('+(g===24?5:4)+',1fr)">'+o+'</div></div>'; };
  var act=pdActive(s).concat(pdIds(x)).filter(function(id,i,a){return P(id)&&a.indexOf(id)===i;}).sort(function(a,b){return pname(a).localeCompare(pname(b),'ar');});
  var sel=function(f,id){return '<select class="field" id="pd_'+f+'" aria-label="لاعب" onchange="pdSwap(\''+f+'\',this.value)">'+(P(id)?'':'<option value="">اختر لاعبًا</option>')+act.map(function(i){return '<option value="'+i+'"'+(i===id?' selected':'')+'>'+esc(pname(i))+'</option>';}).join('')+'</select>';};
  setModal(mh('الجولة '+x.r+' · ملعب '+x.c)+'<div class="foot" style="margin:0 4px 10px">'+(g===24?'اختر نقاط أحد الفريقين، والباقي من 24 يُحسب للفريق الآخر.':'اضغط عدد الجيمات لكل فريق.')+'</div>'+row('x',x.a)+row('y',x.b)+
    '<div class="m-foot">'+(x.on?'<button class="btn gray" id="pdClear" onclick="pdClear()">مسح النتيجة</button>':'')+'<button class="btn" id="pdSave" onclick="pdSave()">حفظ النتيجة</button></div>'+
    '<div class="gh sm-gh"><h2>تغيير اللاعبين</h2></div><div class="card pad"><div class="pd-sel">'+sel('a1',x.a[0])+sel('a2',x.a[1])+'</div><div class="pd-vs">ضد</div><div class="pd-sel">'+sel('b1',x.b[0])+sel('b2',x.b[1])+'</div></div><div class="foot">إذا اخترت لاعبًا في ملعب آخر من الجولة نفسها، يتبادل الاثنان مكانيهما.</div>');
}
function pdTap(f,v){ PDE[f]=v; if(pdGm(S.sessions[PDE.sid])===24)PDE[f==='x'?'y':'x']=24-v; pdInner(); }
function pdSave(){ var s=S.sessions[PDE.sid], m={}, b='sessions/'+PDE.sid+'/vb/m/'+PDE.k+'/'; if(!s||!isCoach)return;
  if(PDE.x==null||PDE.y==null){toast('⚠️ اختر نتيجة الفريقين');return;} if(!PDE.x&&!PDE.y){toast('⚠️ النتيجة 0 – 0 لا تُحسب');return;}
  m[b+'x']=PDE.x; m[b+'y']=PDE.y; putSync(s,m); closeModal(); toast('تم حفظ النتيجة'); }
function pdClear(){ var s=S.sessions[PDE.sid], m={}, b='sessions/'+PDE.sid+'/vb/m/'+PDE.k+'/'; if(!s||!isCoach)return; m[b+'x']=null; m[b+'y']=null; putSync(s,m); closeModal(); }
function pdSwap(f,id){
  var s=S.sessions[PDE.sid], x=s&&pdM(s).filter(function(q){return q.k===PDE.k;})[0]; if(!x||!P(id)||!isCoach)return; var raw=pdRaw(s).m, old=raw[x.k][f], m={}, b='sessions/'+s.id+'/vb/m/';
  if(old===id)return; pdM(s).forEach(function(q){ if(q.r===x.r)['a1','a2','b1','b2'].forEach(function(z){ if(raw[q.k][z]===id)m[b+q.k+'/'+z]=old||null; }); }); m[b+x.k+'/'+f]=id; putSync(s,m);
}

/* ---------- العرض ---------- */
function pdMatchH(s,x,C){ var me=myId(), nm=function(p){return p.map(function(id){return '<span'+(me&&id===me?' class="me"':'')+'>'+esc(pdNm(id))+'</span>';}).join('');}, w=x.on?(x.x>x.y?'a':x.y>x.x?'b':''):'';
  return '<div class="pd-m'+(C?' tap':'')+'" data-k="'+x.k+'"'+(C?' onclick="pdOpen(\''+x.k+'\')"':'')+'><div class="pd-c">ملعب '+x.c+'</div><div class="pd-r"><div class="pd-t'+(w==='a'?' win':'')+'">'+nm(x.a)+'</div><div class="pd-s num'+(x.on?'':' no')+'">'+(x.on?'<b>'+x.x+'</b><i>–</i><b>'+x.y+'</b>':C?'سجّل':'ضد')+'</div><div class="pd-t'+(w==='b'?' win':'')+'">'+nm(x.b)+'</div></div></div>'; }
function pdRoundH(s,r,C){ var rest=pdRest(s,r), cur=r===pdLast(s)&&s.status!=='done'; return pdM(s).filter(function(x){return x.r===r;}).map(function(x){return pdMatchH(s,x,C);}).join('')+(cur&&rest.length?'<div class="pd-rest"><b>يرتاح:</b> '+rest.map(function(id){return esc(pname(id));}).join('، ')+'</div>':''); }
function pdTableH(s){ var T=pdTable(s), me=myId(); if(!T.length)return '';
  return '<div class="card" id="pdTable"><div class="pd-th"><span></span><span class="n">اللاعب</span><span>لعب</span><span>فوز</span><span>الفرق</span></div>'+T.map(function(x,i){var d=x.f-x.g; return '<div class="pd-tr'+(x.id===me?' me':'')+'" data-id="'+x.id+'" onclick="openPlayer(\''+x.id+'\')"><span><i class="rank num'+(i<3?' r'+(i+1):'')+'">'+(i+1)+'</i></span><span class="n">'+esc(pname(x.id))+'</span><span class="num">'+x.n+'</span><span class="num"><b>'+x.w+'</b></span><span class="num ltr '+(d>0?'up':d<0?'dn':'muted')+'">'+(d>0?'+':d<0?'−':'')+Math.abs(d)+'</span></div>';}).join('')+'</div><div class="foot">الترتيب بعدد مرات الفوز، ثم بفرق '+(pdGm(s)===24?'النقاط':'الجيمات')+'.</div>'; }
function pdOldH(s,C,from){ var h=''; for(var r=from;r>0;r--)h+='<div class="pd-old">الجولة '+r+'</div><div class="card">'+pdRoundH(s,r,C)+'</div>'; return h; }
function pdSeg(id,opts,cur,fn){ return '<div class="seg" id="'+id+'">'+opts.map(function(o){return '<button type="button" data-v="'+o[0]+'" class="'+(o[0]===cur?'on':'')+'" onclick="'+fn(o[0])+'">'+o[1]+'</button>';}).join('')+'</div>'; }
var PD_F=[['r','جولات بشركاء يتبدّلون'],['m','مباراة واحدة']], PD_G=[[4,'إلى 4 جيمات'],[6,'إلى 6 جيمات'],[24,'24 نقطة']];
function pdSessionH(s){ // صفحة التمرين للإدارة
  var r=pdLast(s), n=pdActive(s).length, c=pdCourts(s), M=pdM(s).filter(function(x){return x.r===r;}), any=M.some(function(x){return x.on;}), end=!!s.matchEnd;
  var h=gh('جولات البادل',r?lnk('إرسال الجولة','pdSend()','pdSendB','upl'):'');
  var setup='', nextB='<button class="btn block" id="pdNext" onclick="pdNext()"'+(n<4?' disabled':'')+'>'+(r?'الجولة التالية':'توزيع الجولة الأولى')+'</button>';
  if(!end){ var use=Math.min(c,Math.floor(n/4)), rest=n-use*4;
    setup='<div class="card pad" id="pdSetup"'+(r?' style="margin-top:16px"':'')+'><span class="lbl" style="margin-top:0">عدد الملاعب</span>'+pdSeg('pdCt',[1,2,3,4,5,6].map(function(x){return [x,'<span class="num">'+x+'</span>'];}),c,function(v){return 'pdSet(\'ct\','+v+')';})+
      '<span class="lbl">نتيجة المباراة</span>'+(pdPlayed(s).length?'<div class="small muted" id="pdGmTxt">'+PD_G.filter(function(g){return g[0]===pdGm(s);})[0][1]+'</div>':pdSeg('pdGm',PD_G,pdGm(s),function(v){return 'pdSet(\'gm\','+v+')';}))+
      '<div class="foot" id="pdHint" style="margin:12px 0'+(r?' 0':'')+'">'+(n<4?'أضف 4 لاعبين على الأقل من «قائمة اللاعبين في التمرين»، ثم وزّع الجولة.':'في كل جولة يلعب '+cnt(use*4,'لاعب')+(rest?'، ويرتاح '+cnt(rest,'لاعب')+' بالتناوب':'')+'.'+(use<c?' عدد اللاعبين لا يكفي لكل الملاعب.':''))+'</div>'+(r?'':nextB)+'</div>'; }
  if(!r)h+=setup;
  if(r){ h+='<div class="pd-old" id="pdCur" style="margin-top:0">'+(end?'الجولة الأخيرة':'الجولة '+r)+'</div><div class="card">'+pdRoundH(s,r,true)+'</div>';
    if(!end)h+='<div class="pd-act">'+(any?'':'<button class="btn gray sm" id="pdRedo" onclick="pdRedo()">توزيع مختلف</button>')+'<button class="btn gray sm" id="pdDel" onclick="pdDelRound()">حذف الجولة</button></div><div style="margin-top:14px">'+nextB+'</div><button class="btn block tinted" id="pdEnd" style="margin-top:12px" onclick="pdEnd()">🏁 إنهاء الجولات</button>'+setup;
    else h+='<div class="pd-act"><button class="btn gray sm" id="undoEnd" onclick="undoEndMatch()">'+ic('undo','s')+'متابعة الجولات</button></div>'; }
  if(pdPlayed(s).length)h+=gh('ترتيب اللاعبين')+pdTableH(s);
  if(r>1)h+=gh('الجولات السابقة')+pdOldH(s,true,r-1);
  return h;
}
function pdDetailH(s){ if(!pdR(s)||!pdLast(s))return ''; var r=pdLast(s), h='', live=s.status!=='done'&&!s.matchEnd; // للاعبين والأرشيف
  if(live)h+=gh('الجولة '+r)+'<div class="card" id="pdLive">'+pdRoundH(s,r,false)+'</div>';
  var t=pdTableH(s); if(t)h+=gh('ترتيب اللاعبين')+t; if(!live||r>1)h+=gh(live?'الجولات السابقة':'الجولات')+pdOldH(s,false,live?r-1:r); return h; }
function pdTitle(s){ var T=pdTable(s), r=pdLast(s); return (r?cnt(r,'جولة'):'بلا جولات')+(T.length?' · الأول '+esc(shortName(T[0].id)):''); }
function pdPoster(s,D){ // صورة «النتائج والترتيب»: ترسم داخل drawPoster0
  var c=D.c, y=D.y, F=D.F, T=pdTable(s), r=pdLast(s); D.txt('نتائج البادل',D.R,y,F(900,76),PST.ink); y+=70;
  D.txt(cnt(r,'جولة')+' · '+cnt(pdPlayed(s).length,'مباراة'),D.R,y,F(700,28),PST.mute); y+=70; y=D.shead(y,'ترتيب اللاعبين');
  T.forEach(function(x,i){ var cy=y+42, d=x.f-x.g; D.rowBox(y,84); c.beginPath();c.arc(D.R-51,cy,25,0,Math.PI*2);c.fillStyle=i<3?[PST.gold,'#CFD8DE','#D79B63'][i]:PST.wa(.12);c.fill(); D.txt(String(i+1),D.R-51,cy+2,F(900,24),i<3?'#0A2C20':PST.ink,'center');
    D.circleImg(x.id,D.R-128,cy,30,null); c.font=F(800,32); D.txt(fitTxt(c,pname(x.id),370),D.R-178,cy+2,F(800,32),PST.ink);
    D.txt(cnt(x.w,'فوز'),D.P0+320,cy+2,F(800,28),PST.gold); c.save(); c.direction='ltr'; D.txt((d>0?'+':d<0?'−':'')+Math.abs(d),D.P0+90,cy+2,F(900,30),d>0?PST.up:d<0?PST.dn:PST.mute,'center'); c.restore(); y+=94; });
  return y+40; }

if(SPORT==='padel'){
  NOUN['جيم']=['جيم','جيمان','جيمين','جيمات','جيمًا','واحد']; NOUN['نقطة']=['نقطة','نقطتان','نقطتين','نقاط','نقطةً','واحدة']; NOUN['جولة']=['جولة','جولتان','جولتين','جولات','جولةً','واحدة']; NOUN['مباراة']=['مباراة','مباراتان','مباراتين','مباريات','مباراةً','واحدة']; NOUN['فوز']=['فوز','فوزان','فوزين','مرات فوز','فوزًا','واحد'];
  ICONS.ball='<circle cx="12" cy="12" r="9"/><path d="M5.6 5.7a9 9 0 0 1 0 12.6M18.4 5.7a9 9 0 0 0 0 12.6"/>';
  (function(){ var t=document.querySelector('.tab[data-t=session] svg'); if(t)t.innerHTML=ICONS.ball; })();
  PER_POS=99; INV_DEFAULT=INV_DEFAULT.replace('⚽️','🎾');
  GUIDE_TIMES=[['رسالة الدعوة','فور إنشاء التمرين'],['الجولة','بعد توزيع كل جولة، من زر «إرسال الجولة»'],['النتائج والترتيب','بعد إنهاء الجولات'],['أفضل لاعب','بعد انتهاء التصويت'],['التقييمات والطاقات','بعد إنهاء التمرين'],['مرشحو لاعب الشهر','أول يوم في الشهر الجديد']];
  NEWS=[{id:'padel1',ic:'🎾',t:'جديد: جولات البادل',h:'الكل يلعب، والشركاء يتبدّلون',s:'التطبيق يوزّع اللاعبين على الملاعب في كل جولة، ويحسب الترتيب.',
    rows:[['🔀','شريك جديد كل جولة','مع خصوم جدد وقوة متقاربة'],['⏸️','الراحة بالتناوب','إذا زاد العدد عن الملاعب'],['🏆','ترتيب مباشر','يتحدّث بعد كل نتيجة']],go:'ابدأ',act:'go(isCoach?\'session\':\'home\')'}];
  (function(){
    var mx=maxList, part=participants, live=liveState, act=tmActive, sc=scoreCard, up=upcomingCard, goals=goalsHTML, att=attDropdown, sess=renderSession, share=openShare, sb=openScoreBoard, sbx=sbxData, ns=openNewSession, size=nsSize, save=saveSessionSettings, tour=tourSteps, rules=rulesHTML;
    maxList=function(s){ return pdRaw(s).f==='m'||!pdR(s)?mx(s):PD_MAX; };
    canAdd=function(s,k){ if(listCount(s)+(k||1)<=maxList(s))return true; toast('⚠️ القائمة مكتملة: الحد '+cnt(maxList(s),'لاعب')+(pdR(s)?'':'. لإضافة المزيد اختر «جولات بشركاء يتبدّلون»')); return false; };
    participants=function(s){ var L=part(s); pdPlayed(s).forEach(function(x){pdIds(x).forEach(function(id){ if(id&&L.indexOf(id)<0)L.push(id); });}); return L; }; // من لعب ثم خرج من القائمة يبقى محسوبًا
    liveState=function(s){ var v=live(s); return v||(s&&s.status!=='done'&&pdPlayed(s).length?'live':''); };
    tmActive=function(s){ return pdR(s)?false:act(s); };
    openScoreBoard=function(m){ var s=openSession(); if(s&&pdR(s))return; sb(m); };
    var box=function(big,mid,small){return '<div class="score pd-score"><div class="pd-big">'+big+'</div>'+(mid?'<div class="meta">'+mid+'</div>':'')+(small?'<div class="meta">'+small+'</div>':'')+'</div>';};
    scoreCard=function(s,meta){ if(!pdR(s))return sc(s,meta); var T=pdTable(s), r=pdLast(s); return box(T.length?'🏆 '+esc(pname(T[0].id)):r?'🎾 الجولة '+r:'🎾 جولات البادل',T.length?(s.status==='done'||s.matchEnd?'الأول':'المتصدر')+' · '+cnt(r,'جولة'):'',meta); };
    upcomingCard=function(s){ if(!pdR(s))return up(s); return box('🎾 '+sessDay(s),niceDate(s.date),'الساعة '+fmtStart(s)); };
    goalsHTML=function(s,C){ return pdR(s)?'':goals(s,C); };
    attDropdown=function(s,ps){ var h=att(s,ps); return h.replace(' ('+s.size+' لكل فريق '+(s.noSubs?'والزائد احتياط':'+ بديل')+')',pdR(s)?' كحد أقصى':' ('+s.size+' لكل فريق)'); };
    renderSession=function(el){
      sess(el); var s=openSession(); if(!s||!isCoach)return; var R=pdR(s);
      if(R)['التشكيلة','لماذا هذه التشكيلة؟','تسجيل الجيمات','النتيجة (السيتات)'].forEach(function(k){ el.querySelectorAll('.gh[data-fold="'+k+'"]').forEach(function(g){ var n=g.nextElementSibling; if(n&&n.classList.contains('gfold'))n.remove(); g.remove(); }); });
      var box=document.createElement('div'); box.id='pdBox'; box.innerHTML='<span class="lbl">طريقة اللعب</span>'+pdSeg('pdF',PD_F,R?'r':'m',function(v){return 'pdFormat(\''+v+'\')';})+(R?pdSessionH(s):'');
      var a=document.getElementById('staffCard'); a.parentNode.insertBefore(box,a.nextSibling);
      if(R){ var L=el.querySelector('.gh[data-fold="قائمة اللاعبين في التمرين"]'); if(L&&!pdLast(s)){ var b=L.nextElementSibling; box.parentNode.insertBefore(L,box); box.parentNode.insertBefore(b,box); } foldSections(box); // قبل أول جولة: القائمة أولًا
        box.querySelectorAll('.gh').forEach(function(g){ if(g.getAttribute('data-fold')!=='الجولات السابقة'){ g.classList.remove('folded','foldable'); var n=g.nextElementSibling; if(n)n.style.display=''; var h2=g.querySelector('h2'), f=h2.querySelector('.fchev'); h2.onclick=null; h2.removeAttribute('role'); h2.removeAttribute('aria-expanded'); if(f)f.remove(); } }); }
    };
    openShare=function(sid){ share(sid); var s=sid?S.sessions[sid]:openSession(); if(!s||!pdR(s))return; document.querySelectorAll('#sh-lineup,#sh-rot').forEach(function(e){e.remove();}); var p=document.querySelector('#sh-post'); if(p){p.querySelector('.t').textContent='النتائج والترتيب'; p.querySelector('.s').textContent='ترتيب اللاعبين والمتأخرون وتذكير التصويت';} };
    simHomeH=function(s){ // الرئيسية: مباراة اللاعب الآن، أو حالة الجولات
      if(!pdR(s)||s.matchEnd)return ''; var me=isCoach?null:myId(), r=pdLast(s), M=pdM(s), T=pdTable(s), t='جولات البادل', d=r?'الجولة '+r+(T.length?' · المتصدر '+esc(shortName(T[0].id)):''):'وزّع اللاعبين على الملاعب في كل جولة', x;
      if(!r&&!isCoach)return '';
      if(me&&r){ x=M.filter(function(q){return q.r===r&&pdIds(q).indexOf(me)>=0;})[0];
        if(x){ var A=x.a.indexOf(me)>=0, mine=A?x.a:x.b, opp=A?x.b:x.a, ot=mine[0]===me?mine[1]:mine[0]; t=x.on?'انتهت مباراتك في الجولة '+r:'مباراتك الآن · ملعب '+x.c; d='أنت و'+esc(pdNm(ot))+' ضد '+esc(pdPair(opp))+(x.on?' · '+(A?x.x:x.y)+' مقابل '+(A?x.y:x.x):''); }
        else if(pdRest(s,r).indexOf(me)>=0){ t='ترتاح في الجولة '+r; d='دورك يأتي في جولة قادمة'; } }
      return '<div class="sim-hero" id="pdHome" style="background:linear-gradient(135deg,#16406E,#2C7BC7);box-shadow:0 8px 20px rgba(44,123,199,.24)" onclick="'+(isCoach?'go(\'session\')':'openSessionDetail(\''+s.id+'\')')+'"><div class="sh-ic">🎾</div><div class="sh-b"><div class="sh-t">'+t+'</div><div class="sh-s">'+d+'</div></div><span class="sh-go" style="color:#16406E">افتح</span></div>'; };
    sbxData=function(){ var d=sbx(), s=d.sessions.sbx1, a={}; Object.keys(d.players).slice(0,10).forEach(function(id){a[id]=true;}); s.att=a; s.vb={f:'r',ct:2}; return d; };
    // نموذج التمرين: طريقة اللعب أولًا، وأسماء الفريقين وألوانهما للمباراة الواحدة فقط
    var nsShow=function(){ var m=_ns.pdf==='m', e=document.getElementById('ns_two'); if(e)e.style.display=m?'':'none'; document.querySelectorAll('#ns_pdf button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')===_ns.pdf);}); };
    window.nsPd=function(f){ _ns.pdf=f; nsShow(); };
    openNewSession=function(id){
      ns(id); var el=document.getElementById('ns_size'); if(!el)return; var s=id?S.sessions[id]:sessArr().slice().sort(function(a,b){return startTs(b)-startTs(a);})[0], v=pdRaw(s);
      _ns.pdf=s&&!pdR(s)?'m':'r'; if(!id){_ns.pct=+v.ct||0;_ns.pgm=+v.gm||0;}
      var two=document.createElement('div'), lab=el.previousElementSibling, foot=document.getElementById('ns_save').parentNode, n=lab; two.id='ns_two'; lab.insertAdjacentHTML('beforebegin','<span class="lbl">طريقة اللعب</span>'+pdSeg('ns_pdf',PD_F,_ns.pdf,function(x){return 'nsPd(\''+x+'\')';}));
      lab.parentNode.insertBefore(two,lab); while(n&&n!==foot){var x=n.nextSibling;two.appendChild(n);n=x;} nsShow();
    };
    saveSessionSettings=function(id){ var f=_ns.pdf, s=id&&S.sessions[id], ch=s&&(pdR(s)?'r':'m')!==f; save(id); if(ch)put('sessions/'+id+'/vb/f',f); };
    tourSteps=function(){ var L=tour(), i=L.map(function(x){return x.sel;}).indexOf('#upcomingCard'); L.splice(i+1,0,{sel:'#pdHome',ic:'🎾',t:'جولات البادل',p:'في كل جولة تجد في الرئيسية ملعبك وشريكك وخصميك. وعند فتح التمرين ترى ترتيب اللاعبين بعد كل نتيجة.'}); L[i].p='في الرئيسية تجد موعد التمرين. اضغط على بطاقته لترى الجولات والنتائج.'; return L; };
    rulesHTML=function(){ return rules().replace('، الأساس الرياضي نفسه الذي يعتمده الاتحاد الدولي لكرة القدم (فيفا) في تصنيف المنتخبات منذ 2018،',''); };
  })();
  (function(){var st=document.createElement('style');st.textContent='html.sp-padel .pinfo{display:none}.pd-score{display:block!important;text-align:center}.pd-score .pd-big{font-size:22px;font-weight:800;line-height:1.4}.pd-score .meta{margin-top:4px;font-size:14px}#pdBox{margin-top:4px}#pdF,#ns_pdf{margin-bottom:4px}'+
    '.pd-old{font-size:16px;font-weight:800;margin:18px 4px 8px}.pd-m{padding:12px 14px 14px;border-top:.5px solid var(--sep)}.pd-m:first-child{border-top:0}.pd-m.tap{cursor:pointer}.pd-c{text-align:center;font-size:13px;font-weight:700;color:var(--label2);margin-bottom:6px}.pd-r{display:flex;align-items:center;gap:10px}.pd-t{flex:1 1 0;min-width:0;text-align:center}.pd-t span{display:block;font-size:16px;font-weight:600;line-height:1.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pd-t.win span{color:var(--green);font-weight:800}.pd-t span.me{text-decoration:underline;text-underline-offset:5px}'+
    '.pd-s{flex:none;min-width:78px;text-align:center;font-size:24px;font-weight:800;padding:8px 10px;border-radius:12px;background:var(--fill)}.pd-s i{font-style:normal;margin:0 6px;color:var(--label3)}.pd-s.no{font-size:15px;font-weight:700;color:var(--tint)}.pd-rest{padding:12px 14px;border-top:.5px solid var(--sep);font-size:14px;line-height:1.7;color:var(--label2)}.pd-act{display:flex;gap:8px;justify-content:center;margin-top:12px}'+
    '.pd-th,.pd-tr{display:grid;grid-template-columns:34px 1fr 42px 42px 52px;align-items:center;gap:4px;padding:10px 14px;text-align:center}.pd-th{font-size:12px;font-weight:700;color:var(--label2)}.pd-tr{border-top:.5px solid var(--sep);font-size:16px;cursor:pointer}.pd-tr.me{background:var(--fill)}.pd-tr i.rank{font-style:normal}.pd-th .n,.pd-tr .n{text-align:start;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pd-tr .n{font-weight:600}'+
    '.pd-pick{margin-bottom:12px}.pd-pick>b{display:block;font-size:16px;margin-bottom:10px}.pd-nums{display:grid;gap:8px}.pd-nums button{height:44px;border:0;border-radius:12px;background:var(--fill);color:var(--label);font-size:18px;font-weight:700}.pd-nums button.on{background:var(--tint);color:#fff}.pd-sel{display:flex;gap:10px}.pd-sel .field{flex:1;min-width:0;margin-top:0}.pd-vs{text-align:center;font-size:14px;color:var(--label2);margin:10px 0}#modal .field#pd_a1,#modal .field#pd_a2,#modal .field#pd_b1,#modal .field#pd_b2{padding-left:28px}';document.head.appendChild(st);})();
}
