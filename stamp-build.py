# يختم رقم نسخة جديد في الصفحات قبل النشر، حتى تتحدّث الجوالات تلقائياً
# ويكتب بجانب كل صفحة ملف رقمها (sports-version.json …): الجوال يقرأه بدل تنزيل الصفحة كلها
import os,re,subprocess,sys,time
stamp=time.strftime('%Y%m%d%H%M%S')
for f in sys.argv[1:]:
    s=open(f,encoding='utf-8').read()
    s2,n=re.subn(r"var BUILD='[^']*';","var BUILD='%s';"%stamp,s,count=1)
    assert n==1,f
    open(f,'w',encoding='utf-8').write(s2); print(f,stamp)
    v=re.sub(r'\.html$','',f)+'-version.json'
    open(v,'w',encoding='utf-8').write('{"build":"%s"}\n'%stamp)
    # يُضاف إلى git هنا: لو نُشرت الصفحة بدونه بقي الرقم القديم وما وصل التحديث
    if subprocess.run(['git','add','--',os.path.basename(v)],cwd=os.path.dirname(f) or '.',stderr=subprocess.DEVNULL).returncode: print('⚠️ أضف الملف بيدك مع الصفحة:',v)
    else: print(v)
