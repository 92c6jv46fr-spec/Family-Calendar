// every animal scene, many moments: no figure may ever change its size. With an argument it also takes film strips to /tmp/sc-*.png
import{createRequire}from'node:module';const{chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');import fs from'node:fs';
const M=[['a','lion','#f7d9b4'],['b','cat','#e3dafb'],['c','bunny','#cbeedb']].map(([id,pet,color],order)=>({id,name:id,color,pet,order}));
const D={events:[],members:M};let h=fs.readFileSync('src/calendar.html','utf8').replace(/const SAMPLE=null;\n/,()=>'const SAMPLE='+JSON.stringify(D)+';\n').replace(/<link rel="stylesheet" href="https[^>]*>/,'');
h=h.replace("const hot=window.claude?.hot;","window.X={scene,pose,MOVE,DOES,TOGETHER,PACE,mid,FINE,skin,cg:c=>cur=c,idle,champion,M:()=>members,setPick:null};\nconst hot=window.claude?.hot;");
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}),p=await b.newPage({viewport:{width:1500,height:900},deviceScaleFactor:1.5});p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('http://t/',r=>r.fulfill({contentType:'text/html',body:h}));await p.goto('http://t/');await p.waitForTimeout(400);
await p.evaluate(()=>{const S=[],ms=X.M(),m=ms[0];for(const f of X.DOES){const[k,art]=f(X.skin(m));S.push([k,`<span class="idle ${k}" style="--w:66;${X.PACE[0]};width:230px"><svg viewBox="2 2 66 67"><g ${X.FINE}>${art(m)}</g></svg></span>`])}
for(const[k,draw,g]of X.TOGETHER){const gap=g||0,W=68+gap,at=(m,i,x)=>`<g transform="translate(${i*34+(i>X.mid(ms)?gap:0)} 0)" style="${X.PACE[i%6]}">${x}</g>`;S.push([k,`<span class="idle ${k}" style="--w:${W+60};${X.PACE[0]};width:${(W+60)*2.6}px"><svg viewBox="0 2 ${W+60} 67"><g ${X.FINE}>${draw(ms,at,W,47+X.mid(ms)*34+gap/2)}</g></svg></span>`])}
document.body.innerHTML=S.map(([k,x])=>`<div id="s-${k}" style="display:inline-block;padding:14px;background:#fff">${x}</div>`).join('')+`<div style="padding:14px;background:#fff;display:inline-block" id="s-champ"><div id="champ" style="position:static;--tall:200px;--up:0">${[0,1,2].map(i=>X.champion(ms[i],i,0)).join('')}</div></div>`;document.body.style.cssText='overflow:auto;height:auto;display:block'});
let bad=0;const ids=await p.$$eval('body>div',x=>x.map(y=>y.id));
for(const id of ids){const r=await p.evaluate(id=>{const q=document.getElementById(id),A=q.getAnimations({subtree:true}),H=[...q.querySelectorAll('[data-k=head]')].flatMap(h=>[h,h.parentNode]),R=H.map(()=>[9,0]),F=A.map(a=>a.animationName),mv={};
for(let t=0;t<40;t+=.25){A.forEach(a=>{a.pause();a.currentTime=t*1000});H.forEach((h,i)=>{const m=h.getScreenCTM(),x=Math.hypot(m.a,m.b),y=Math.hypot(m.c,m.d);R[i][0]=Math.min(R[i][0],x,y);R[i][1]=Math.max(R[i][1],x,y)})}return{size:R.map(([a,b])=>((b/a-1)*100).toFixed(1)+'%').join(' '),names:[...new Set(F)].join()}},id);const ok=!/[1-9]/.test(r.size);bad+=!ok;console.log(ok?'ok  ':'FAIL',id,ok?'':r.size,'|',r.names);
if(process.argv[2]){const T=[0,1.3,2.6,3.9,5.2,6.5];for(const[k,t]of T.entries()){await p.evaluate(([id,t])=>document.getElementById(id).getAnimations({subtree:true}).forEach(a=>a.currentTime=t*1000+3000),[id,t]);await p.locator('#'+id).screenshot({path:`/tmp/sc-${id}-${k}.png`})}}}
// the mailbox moves by its own clock
const mail=await p.evaluate(()=>{const d=document.createElement('div');d.style.width='160px';d.innerHTML=X.scene(X.M()[0],'m');document.body.append(d);const s=d.querySelector('svg'),z=[];for(let t=0;t<=X.MOVE.end;t+=50){X.pose(s,t);for(const k of['head','body','out']){const q=s.querySelector(`[data-k="${k}"]`),m=q.getScreenCTM();if(q.style.display!='none')z.push([k,Math.hypot(m.a,m.b)])}}
return['head','body','out'].filter(k=>{const v=z.filter(x=>x[0]==k).map(x=>x[1]);return Math.max(...v)/Math.min(...v)>1.0005})});
bad+=mail.length;console.log(mail.length?'FAIL mailbox '+mail:'ok   mailbox');
// the bird is part of the sky: its keyframes must not scale
const bird=[...h.matchAll(/@keyframes (b-\w+|proud|sway|groove|hum|nod)\{.*/g)].filter(x=>/scale/.test(x[0])).map(x=>x[1]);bad+=bird.length;console.log(bird.length?'FAIL scaled: '+bird:'ok   bird and body keyframes');
await b.close();process.exit(bad?1:0)
