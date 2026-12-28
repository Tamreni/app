/* ---------- «عين المدرب»: إحصائيات من فيديو التمرين (كرة القدم فقط) ----------
   التحليل نفسه في video-core.js و video-ui.js (ينزلان عند الحاجة، ومعهما مجلد vision). هنا: العرض وأثر الإحصائيات على الطاقات.
   البيانات: sessions/<id>/vid = {at, p:{اللاعب:{m دقائق الرصد, d أمتار, ts أعلى سرعة كم/س, sp انطلاقات, hi نسبة الجري السريع, ev:{ps,pf,tk,sh,sv,kp,dr}}}} */
var VID_MIN=5, VID_NEED=6; // أقل دقائق رصد للاعب، وأقل عدد لاعبين حتى تكون المقارنة عادلة
var VID_EV={ps:['تمريرة صحيحة','pas'],pf:['تمريرة مقطوعة','pas'],sh:['تسديدة على المرمى','sho'],kp:['تمريرة مفتاحية','pas'],dr:['مراوغة ناجحة','dri'],tk:['قطع كرة','def'],sv:['تصدٍّ','rf']};
NOUN['انطلاقة']=['انطلاقة','انطلاقتان','انطلاقتين','انطلاقات','انطلاقةً','واحدة'];
NOUN['لقطة']=['لقطة','لقطتان','لقطتين','لقطات','لقطةً','واحدة'];
var VID_L={ps:'التمريرات الصحيحة',pf:'التمريرات المقطوعة',sh:'التسديدات',kp:'التمريرات المفتاحية',dr:'المراوغات',tk:'قطع الكرة',sv:'التصديات'};
NOUN['مقطع']=['مقطع','مقطعان','مقطعين','مقاطع','مقطعًا','واحد'];
function vidP(s){return (s&&s.vid&&s.vid.p)||{};}
function vidField(s){var v=vidP(s);return Object.keys(v).filter(function(id){return P(id)&&P(id).pos!=='GK'&&(v[id].m||0)>=VID_MIN;});}
function vidZ(list,f,floor){ var a=list.map(f),n=a.length,m=a.reduce(function(t,x){return t+x;},0)/n,sd=Math.sqrt(a.reduce(function(t,x){return t+(x-m)*(x-m);},0)/n); return function(x){return clamp((x-m)/Math.max(sd,floor),-2,2);}; }
// أثر الفيديو على طاقات اللاعب: نقارن ترتيبه المرصود بين لاعبي التمرين بترتيبه المتوقع من طاقته الحالية، مثل فكرة «إيلو»
function vidDelta(s,id,parts){
  var v=vidP(s), p=P(id), r={}; if(!p||!Object.keys(v).length)return null;
  var L=vidField(s);
  if(L.length>=VID_NEED&&L.indexOf(id)>=0){
    var x=v[id], pm=function(i){return v[i].d/v[i].m;}, sm=function(i){return (v[i].sp||0)/v[i].m;}, at=function(k){return function(i){return P(i).attrs[k];};};
    var pace=.7*vidZ(L,function(i){return v[i].ts;},1.5)(x.ts)+.3*vidZ(L,sm,.1)(sm(id));
    var eng=.6*vidZ(L,pm,6)(pm(id))+.4*vidZ(L,function(i){return v[i].hi;},4)(x.hi);
    r.pac=clamp(.35*(pace-vidZ(L,at('pac'),4)(p.attrs.pac)),-.8,.8);
    r.phy=clamp(.35*(eng-vidZ(L,at('phy'),4)(p.attrs.phy)),-.8,.8);
  }
  // اللقطات التي سجّلها المدرب: بالمقارنة بمتوسط لاعبي التمرين
  // من رُصد وقتًا أطول تظهر له لقطات أكثر، فنوحّد العدد على متوسط الدقائق. ومن رُصد قليلًا لا ينقص
  var av=L.length?L.reduce(function(t,i){return t+v[i].m;},0)/L.length:0, w=function(i){return av&&(v[i]||{}).m?clamp(av/v[i].m,.5,2):1;};
  var ps=function(i){var e=(v[i]||{}).ev||{};return ((e.ps||0)-(e.pf||0))*w(i);}, tp=L.reduce(function(t,i){return t+(((v[i]||{}).ev||{}).ps||0);},0);
  if(L.length>=VID_NEED&&L.indexOf(id)>=0&&tp>=2*L.length) r.pas=clamp(.06*(ps(id)-L.reduce(function(t,i){return t+ps(i);},0)/L.length),-.4,.4);
  Object.keys(VID_EV).forEach(function(e){ if(e==='ps'||e==='pf')return; var gk=e==='sv'; if((p.pos==='GK')!==gk)return;
    var el=parts.filter(function(i){return P(i)&&(P(i).pos==='GK')===gk;}), c=function(i){return (((v[i]||{}).ev||{})[e]||0)*w(i);}, tot=el.reduce(function(t,i){return t+c(i);},0); if(!tot)return;
    var d=clamp(.2*(c(id)-(gk?0:tot/el.length)),-.6,.6), k=VID_EV[e][1]; if(d<0&&av&&!((v[id]||{}).m>=VID_MIN))d=0; if(d)r[k]=(r[k]||0)+d; });
  Object.keys(r).forEach(function(k){var a=p.attrs[k]; r[k]*=r[k]>0?clamp((99-a)/14,.25,1):clamp((a-20)/14,.25,1);});
  return Object.keys(r).length?r:null;
}
function vidEvTxt(ev){return Object.keys(VID_EV).filter(function(e){return ev&&ev[e];}).map(function(e){return VID_L[e]+' '+ev[e];}).join(' · ');}
function vidRowsH(s){
  var v=vidP(s), ids=Object.keys(v).filter(function(id){return P(id);}).sort(function(a,b){return (v[b].m>=VID_MIN)-(v[a].m>=VID_MIN)||v[b].d/Math.max(v[b].m,.1)-v[a].d/Math.max(v[a].m,.1);});
  return ids.map(function(id){var x=v[id],few=!(x.m>=VID_MIN),e=vidEvTxt(x.ev);
    return '<div class="cell tap vidrow" data-id="'+id+'" onclick="openPlayer(\''+id+'\')">'+avatar(id)+'<div class="body"><div class="t">'+esc(pname(id))+'</div>'+
      (few?'<div class="s">'+(x.m?'رُصد أقل من '+VID_MIN+' دقائق، ولا تكفي للمقارنة':'لم تُرصد حركته')+'</div>':'<div class="s">أعلى سرعة '+x.ts+' كم/س'+(x.sp?' · '+cnt(x.sp,'انطلاقة'):'')+'</div><div class="s">رُصد '+cnt(x.m,'دقيقة')+'</div>')+
      (e?'<div class="s">'+e+'</div>':'')+'</div>'+(few?'':'<span style="text-align:center"><b class="num" style="font-size:19px">'+Math.round(x.d/x.m)+'</b><span class="small muted" style="display:block">متر/دقيقة</span></span>')+'</div>';}).join('');
}
function vidSecH(s){
  if(SPORT!=='football'||SBX)return ''; var has=Object.keys(vidP(s)).length; if(!has&&!isCoach)return '';
  var h='<div id="vidSec">'+gh('إحصائيات الفيديو');
  if(has) h+='<div class="card" id="vidRows">'+vidRowsH(s)+'</div><div class="foot" style="margin:8px 4px 0">أرقام تقريبية من فيديو التمرين، للدقائق التي رُصد فيها اللاعب. ولا تشمل كل التمريرات والتسديدات، لأن الكرة تختفي أحيانًا عن الكاميرا.</div>';
  if(isCoach) h+='<button class="btn tinted block" id="vidOpen" style="margin-top:12px" onclick="vidOpen(\''+s.id+'\')">'+ic('cam','s')+(has?'تعديل إحصائيات الفيديو':'حلّل فيديو التمرين')+'</button>';
  return h+'</div>';
}
var vidLd=null;
function vidOpen(sid){
  if(!isCoach||!S.sessions[sid])return;
  lsSet('saff_sp_vidseen2','1');
  if(!vidLd) vidLd=['video-core.js','video-ui.js'].reduce(function(p,f){return p.then(function(){return new Promise(function(ok,no){var e=document.createElement('script');e.src=f+'?v='+BUILD;e.onload=ok;e.onerror=function(){no(new Error(f));};document.head.appendChild(e);});});},Promise.resolve());
  vidLd.then(function(){closeModal();VU.open(sid);}).catch(function(){vidLd=null;toast('⚠️ تعذّر الفتح، تحقق من الإنترنت');});
}
// من الرئيسية: التمرين المفتوح إذا بدأ، وإلا آخر تمرين انتهى
function vidLast(){var o=openSession(); if(o&&participants(o).length&&Date.now()>new Date(o.date+'T'+o.time).getTime())return o; return doneSessions()[0]||o;}
function vidHome(){var s=vidLast(); if(!s){toast('أنشئ تمرينًا أولًا');return;} closeModal(); vidOpen(s.id);}
function vidHomeH(){ if(!isCoach||SBX||SPORT!=='football'||lsGet('saff_sp_vidseen2')||!vidLast())return '';
  return '<div class="sim-hero" id="vidHome" style="background:linear-gradient(135deg,#7A3E00,#C46A12);box-shadow:0 8px 20px rgba(196,106,18,.24)" onclick="vidHome()"><div class="sh-ic">🎥</div><div class="sh-b"><div class="sh-t">عين المدرب</div><div class="sh-s">تمريرات كل لاعب وقطعه وتسديداته من الفيديو</div></div><span class="sh-go" style="color:#8A4A06">افتح</span></div>'; }
// حفظ النتيجة، ومعها إعادة حساب الطاقات (التمرين المنتهي أيضًا)
function vidSave(sid,p){
  var s=S.sessions[sid], k='sessions/'+sid+'/vid', val=p&&Object.keys(p).length?{at:Date.now(),p:p}:null;
  if(s.status!=='done')return putSync(s,{[k]:val});
  var mp={}, s2=clone(s); if(val)s2.vid=clone(val); else delete s2.vid;
  if(s.upd){ var ch=withReverted(s,function(){return sessionChanges(s2);}), um=updMap(s,ch); Object.keys(um).forEach(function(x){mp[x]=um[x];}); }
  mp[k]=val; putMany(mp); return !!s.upd;
}
