// يشغّل اختبارات «تمرين ساف» و«نخبة السبت» نفسها على كورة «تمريني» (sports.html)، فأي ميزة تنقص الكورة هناك تطلع كخطأ
// الاستخدام: node tests/as-football.js <ملف الاختبار> [نفس مدخلاته]
const fs=require('fs'), path=require('path'), Module=require('module');
const file=path.resolve(process.argv[2]), args=process.argv.slice(3), cloud=args.includes('cloud'), GID='gtest';
function grpHash(gid,code){let x='tm-coach|'+gid+'|'+code+'|saff',h1=0x811c9dc5,h2=5381;for(let i=0;i<x.length;i++){const c=x.charCodeAt(i);h1=Math.imul(h1^c,16777619)>>>0;h2=(Math.imul(h2,33)+c)>>>0;}return h1.toString(16)+'.'+h2.toString(16);}
const gid=cloud?GID:'local', q=cloud?'?g='+GID:'?local', seed={tm_groups:{[GID]:{name:'تمريني',created:1,ch:grpHash(GID,'062001')}}};
let s=fs.readFileSync(file,'utf8');
s=s.replace(/saff_tr_(coach|meh|me_skip|me)(?![a-z_])/g,(m,k)=>'saff_sp_'+k+'_'+gid).replace(/saff_tr_/g,'saff_sp_').replace(/تمرين ساف/g,'تمريني');
s=s.replace(/\bp\+'(me|meh|coach)'/g,(m,k)=>"p+'"+k+'_'+gid+"'");
s=s.replace(/(\$\{APP\}|training)\.html(\$\{MODE==='local'\?'\?local':''\}|\?local)?/g,'sports.html'+q);
if(cloud){ if(!s.includes('await page.route('))throw new Error('ما فيه page.route'); s=s.replace('await page.route(','await page.addInitScript(x=>{window.__SEED=window.__SEED||x;},'+JSON.stringify(seed)+');\n  await page.route('); }
process.argv=[process.argv[0],file].concat(args);
const m=new Module(file,module); m.filename=file; m.paths=Module._nodeModulePaths(path.dirname(file)); m._compile(s,file);
