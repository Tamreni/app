/* ===== الجديد يظهر قبل اكتمال السجل — «تمريني» فقط =====
   عند الفتح يصل اللاعبون والإعدادات وآخر التمارين أولًا، والتمارين القديمة آخرًا (startCloud). لا ننتظرها: نعرض الجديد فوق المحفوظ (sports-snap.js).
   للعرض فقط: SNAP والقفل باقيان حتى يكتمل كل شيء، وبعدها تحل البيانات الكاملة محل هذا العرض. */
function freshMix(raw,o,cut){ // تمارين المحفوظ من cut فما بعد تُستبدل كلها (فالمحذوف يختفي)، والأقدم تبقى من المحفوظ
  var s={}, out=Object.assign({},o,{players:{},photos:{}});
  Object.keys(raw.sessions||{}).forEach(function(k){ if(k<cut)s[k]=raw.sessions[k]; }); out.sessions=Object.assign(s,o.sessions);
  Object.keys(o.players||{}).forEach(function(id){ var p=out.players[id]=Object.assign({},o.players[id]); if(p.pv&&PH[id]&&PH[id].v===p.pv)out.photos[id]=PH[id].url; });
  return out;
}
function freshShow(o,cut){
  if(!SNAP||!SN.raw||!o.players)return; var same=SESS_CUR===SN.sc;
  SN.raw=freshMix(SN.raw,o,cut); SN.at=Date.now(); SN.fresh=1; if(same)SESS_CUR=''; // التمرين المعروض اختاره التطبيق لا المستخدم: يُختار من الجديد
  S=normalize(SN.raw); render(); if(same)SN.sc=SESS_CUR; snapHint();
}
function sesRecent(v,cut){ var o={}; CKEYS.forEach(function(k){ if(k!=='pins')o[k]=RAWC[k]; }); o.sessions=v; freshShow(o,cut); }
var _frLive=snapLive; snapLive=function(){ var r=_frLive(); if(r)SN.raw=null; return r; };
var _frHide=snapHide; snapHide=function(keep){ SN.raw=null; SN.fresh=0; _frHide(keep); }; // المعروض انشال: لا نبني عليه
