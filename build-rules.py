# يكتب قسم «تمريني» (tm_groups, tm_secrets, tm_try, tm_members, tm) داخل database.rules.json، وباقي الأقسام تبقى مثل ما هي.
# الاستخدام: python3 build-rules.py
import json
F='database.rules.json'
G="'+$gid+'"
SEC="root.child('tm_secrets/"+G+"/%s')"
MEM="root.child('tm_members/"+G+"/'+auth.uid+'/%s')"
TRY="root.child('tm_try/"+G+"/'+auth.uid+'/%s')"
def has(k):  # الجهاز أثبت كلمة السر الحالية (j = كلمة الدخول، c = كلمة الإدارة)
    s=SEC%(k+'h'); return "(%s.exists() && %s.val() === %s.val())"%(s,MEM%k,s)
A="auth != null"
ADM="(root.child('tm_admin/h').exists() && root.child('tm_admin/dev/'+auth.uid).val() === root.child('tm_admin/h').val())"  # مدير التطبيق: جهاز أثبت كلمة سر المدير
CA="("+has('c')+" || "+ADM+")"
C=A+" && "+CA
OPEN="(root.child('tm_groups/"+G+"/name').exists() && !"+SEC%'jh'+".exists() && !root.child('tm_groups/"+G+"/jh').exists())"  # مجموعة قديمة بدون كلمة دخول
M=A+" && ("+CA+" || "+has('j')+" || "+OPEN+")"
def w(cond): return {".write": M+" && ("+cond+")"}
def secret(k):
    old="root.child('tm_groups/"+G+"/"+k+"')"
    return {".write": A+" && newData.isString() && newData.val().length <= 40 && ("+CA+
        " || (!data.exists() && "+old+".exists() && newData.val() === "+old+".val())"  # نقل البصمة القديمة كما هي
        " || (!data.exists() && !root.child('tm_groups/"+G+"').exists() && newData.parent().parent().parent().child('tm_groups/"+G+"/name').exists()))"}  # مجموعة جديدة
def oldhash(k): # البصمة القديمة المكشوفة: تنحذف فقط بعد ما تنتقل، وما تنكتب أبداً
    return {".write": A+" && !newData.exists() && data.val() === "+(SEC%k)+".val()", ".validate": False}
# حذف المجموعة: لمجلس إدارتها فقط، والأقسام الثلاثة (الاسم وكلمات السر والبيانات) لازم تنحذف بنفس الدفعة
def gone(*ps): return " && ".join([C,"!newData.exists()"]+["!newData.parent().parent().child('"+p+"/"+G+"').exists()" for p in ps])
def member(k):
    return {".write": A+" && auth.uid === $uid && (!newData.exists() || (newData.val() === "+(SEC%(k+'h'))+".val() && "+(TRY%'k')+".val() === '"+k+"' && "+(TRY%'h')+".val() === newData.val()))"}
# الإداري: لاعب اختاره مجلس الإدارة لتمرين واحد (sessions/<id>/mgr). جهازه أثبت أنه دخل باسمه بكلمة سره (tm_members/../p)، والتمرين مفتوح
PIN="root.child('tm/"+G+"/'+$sport+'/pins/'+%s)"
def mgr(se):
    m=se+".child('mgr').val()"
    return ("("+se+".child('mgr').isString() && "+se+".child('status').val() !== 'done' && "+(PIN%m)+".exists() && root.child('tm_members/"+G+"/'+auth.uid+'/p/'+$sport+'/'+"+m+").val() === "+(PIN%m)+".val())")
MGR_KEYS='num|title|date|time|size|formation|teams|att|conf|checkin|lateSet|lateMins|absent|goals|timer|matchEnd|notes|kitty|ref|refName|ko1|ko2|posFor|h2swap|rotDir|locks|apart|bal|balPri|noSubs|vb'
MGR_RATE='ratings|ratingsPub|mvp|voteEndAt'   # فقط إذا سمح له مجلس الإدارة بالتقييم (mgrR)
def mw(extra=''): return {".write":M+" && "+mgr("data.parent()")+extra}
ATTRS=['pac','sho','pas','dri','def','phy','gk','dv','hn','kc','rf','ps']
SELF=("!data.exists() && newData.child('selfReg').val() === true && newData.child('name').isString() && newData.child('name').val().length > 0 && newData.child('name').val().length <= 30"
      +''.join(" && (!newData.child('attrs/%s').exists() || newData.child('attrs/%s').val() <= 60)"%(a,a) for a in ATTRS))
IN="data.parent().child('name').exists()"   # اللاعب موجود
SES="data.parent().parent()"                # التمرين
def text(n): return w(IN+" && newData.isString() && newData.val().length <= %d"%n)
R={".read":M}
sport={
 ".read":C, ".write":C,
 "players":{**R,"$pid":{**w(SELF),
   "name":w(IN+" && newData.isString() && newData.val().length > 0 && newData.val().length <= 30"),
   "age":w(IN+" && (!newData.exists() || (newData.isNumber() && newData.val() >= 5 && newData.val() <= 99))"),
   "foot":text(2),"pos":text(5),"pos2":text(5),"pos3":text(5),"pos4":text(5),
   "bday":w(IN+" && (!newData.exists() || (newData.isString() && newData.val().length <= 10))"),
   "pv":w(IN+" && (!newData.exists() || newData.isNumber())")}},
 "photos":{**R,"$pid":w("!newData.exists() || (newData.isString() && newData.val().length < 3000000 && newData.val().beginsWith('data:image/'))")},
 "pins":{**R,"$pid":w("!data.exists() && newData.isString() && newData.val().length <= 40")},
 "sessions":{**R,"$sid":{
   "$k":mw(" && ($k.matches(/^("+MGR_KEYS+")$/) || (data.parent().child('mgrR').val() === true && $k.matches(/^("+MGR_RATE+")$/)))"),
   "votes":{"$me":w(SES+".child('date').exists() && "+SES+".child('status').val() !== 'done' && newData.isString() && newData.val().length <= 40")},
   "checkin":{**mw(),"$me":w(SES+".child('date').exists() && !data.exists() && newData.isNumber()")},
   "ciGeo":{"$me":w(SES+".child('date').exists() && newData.child('d').isNumber() && newData.child('a').isNumber()")},
   "kitty":{**mw(),"paid":{"$me":w(SES+".parent().child('date').exists() && ((!data.exists() && newData.val() === 'self') || (data.val() === 'self' && !newData.exists()))")}}}},
 "potm":{**R,"$ym":{
   "c":w("newData.exists() && (!data.exists() || data.parent().child('r').val() !== 2)"),
   "r":w("newData.val() === 2"),
   "v":{"$me":w("newData.isString() && newData.val().length <= 40")}}},
 "crowd":{**R,"$me":{"$k":w("(newData.isString() && newData.val().length <= 40) || newData.isNumber()")}},
 "push":{"$k":w("!newData.exists() || newData.child('s/endpoint').isString()")},
 "weeks":R,"settings":R,"inj":R,
 # phones و pushLog و sandbox: بدون قاعدة هنا = لمجلس الإدارة فقط
}
tm={
 "tm_rules":{".read":A},   # علامة يعرف منها التطبيق أن قواعد الحماية منشورة
 "tm_v2":{".read":A},      # نسخة القواعد: فيها صلاحية الإداري
 "tm_groups":{".read":A,"$gid":{
   ".write":"("+gone('tm_secrets','tm')+") || ("+A+" && !data.exists() && newData.child('name').isString() && newData.child('lk').val() === true && newData.parent().parent().child('tm_secrets/"+G+"/ch').exists() && newData.parent().parent().child('tm_secrets/"+G+"/jh').exists())",
   "name":{".write":C,".validate":"newData.isString() && newData.val().length > 0 && newData.val().length <= 30"},
   "created":{".validate":"newData.isNumber()"},
   "lk":{".write":A+" && newData.val() === true && "+(SEC%'jh')+".exists()"},
   "ch":oldhash('ch'),"jh":oldhash('jh'),"$other":{".validate":False}}},
 "tm_secrets":{"$gid":{".read":C,".write":gone('tm_groups','tm'),"ch":secret('ch'),"jh":secret('jh')}},
 "tm_try":{"$gid":{"$uid":{".read":A+" && auth.uid === $uid",
   ".write":A+" && auth.uid === $uid && newData.child('t').val() === now && newData.child('h').isString() && newData.child('h').val().length <= 40 && (newData.child('k').val() === 'j' || newData.child('k').val() === 'c' || newData.child('k').val() === 'a')"
     " && ((newData.child('n').val() === 1 && (!data.exists() || now - data.child('t').val() > 3600000)) || (data.exists() && newData.child('n').val() === data.child('n').val() + 1 && newData.child('n').val() <= 10))"}}},
 # __OWNER__: صفحة «مدير التطبيق» تبدّله برمز جهاز صاحب التطبيق وقت النسخ. في الملف نفسه ما يطابق أي جهاز
 "tm_admin":{
  "on":{".read":A,".write":A+" && newData.val() === true && (auth.uid === '__OWNER__' || "+ADM+")"},
  "h":{".write":A+" && newData.isString() && newData.val().length <= 40 && (auth.uid === '__OWNER__' || "+ADM+")"},
  "dev":{"$uid":{".read":A+" && auth.uid === $uid",
   ".write":A+" && auth.uid === $uid && (!newData.exists() || (newData.val() === root.child('tm_admin/h').val() && root.child('tm_try/_admin/'+auth.uid+'/k').val() === 'a' && root.child('tm_try/_admin/'+auth.uid+'/h').val() === newData.val()))"}}},
 "tm_members":{"$gid":{"$uid":{".read":A+" && auth.uid === $uid","j":member('j'),"c":member('c'),
   "p":{"$sport":{"$pid":{".write":A+" && auth.uid === $uid && (!newData.exists() || ("+M+" && newData.val() === "+(PIN%"$pid")+".val()))"}}}}}},
 "tm":{"$gid":{".write":gone('tm_groups','tm_secrets'),"$sport":{**sport,".write":C+" && $sport.matches(/^(football|volleyball|padel)$/)"}}},
}
d=json.load(open(F,encoding='utf-8'))
for k in list(d['rules']):
    if k=='tm' or k.startswith('tm_'): del d['rules'][k]
d['rules'].update(tm)
T=json.dumps(d,indent=2,ensure_ascii=False)+'\n'
for f in (F,'tamrini-rules.json'): open(f,'w',encoding='utf-8').write(T)  # الثاني يرتفع مع الموقع: تنسخه صفحة «مدير التطبيق»
print('تم تحديث',F)
