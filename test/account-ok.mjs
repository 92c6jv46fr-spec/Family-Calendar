// OK in the account window, without a server: a stand-in for the login service; pictures in /tmp/acok-*.png
import{createRequire}from'node:module';const{chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');import fs from'node:fs';
const FAKE=`(()=>{const rows=[['a','#cbeedb','chick'],['b','#e3dafb','cat']].map(([id,color,pet],i)=>({id,rev:i+1,data:{name:'Person '+id,color,pet,order:i}}));
const S={user:{id:'u1',email:'a@x.test'}},ans={family_info:{owner:true,logins:[]},my_morning:'07:00',read_feedback:[]};
const q=()=>{let col;const o=new Proxy({},{get:(_,k)=>k=='then'?(f,r)=>Promise.resolve({data:col=='members'?rows:[],error:null}).then(f,r):(...a)=>{if(k=='eq'&&a[0]=='col')col=a[1];if(k=='maybeSingle')return Promise.resolve({data:null,error:null});return o}});return o};
const ch={on:()=>ch,subscribe:()=>ch};window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:S}}),onAuthStateChange(){},signOut:async()=>({})},rpc:async n=>({data:ans[n]??null,error:null}),from:q,channel:()=>ch})}})()`;
const TYPES={html:'text/html',js:'text/javascript',css:'text/css',woff2:'font/woff2',png:'image/png',webmanifest:'application/json'};
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)},pics=[];
await Promise.all([[390,844,'de'],[320,568,'de'],[1180,820,'en']].map(async([w,H,l])=>{const c=await b.newContext({viewport:{width:w,height:H},isMobile:w<700,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{bad++;console.log('ERR',w,e.message)});
await p.route('**/*',r=>{const f=new URL(r.request().url()).pathname.slice(1)||'index.html';if(f=='supabase.js')return r.fulfill({contentType:TYPES.js,body:FAKE});if(!fs.existsSync('docs/'+f))return r.abort();r.fulfill({contentType:TYPES[f.split('.').pop()],body:fs.readFileSync('docs/'+f)})});
await p.addInitScript(l=>{for(const[k,v]of Object.entries({lang:l,in:'u1',asked:true,push:false,homeseen:true,shared:true}))localStorage.setItem('fc-'+k,JSON.stringify(v))},l);await p.goto('http://localhost/');await p.waitForTimeout(900);
const inView=()=>p.evaluate(()=>{const x=document.querySelector('#a-ok');if(!x)return false;const r=x.getBoundingClientRect();return r.height>=44&&x.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}),shot=async()=>{await p.waitForTimeout(250);pics.push([w,await p.screenshot()])};
const open=async()=>{await p.click('#share');await p.waitForSelector('#a-out')};
await open();ok(w+' OK in view',await inView());await shot();
await p.evaluate(()=>{document.querySelector('#af').scrollTop=1e5});ok(w+' sign out stands free above OK',await p.evaluate(()=>{const o=document.querySelector('#a-out'),r=o.getBoundingClientRect();return r.bottom<=document.querySelector('#a-ok').getBoundingClientRect().top&&o.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));await shot();
await p.click('#a-ok');ok(w+' OK closes',await p.isHidden('#acct'));
for(const s of['#a-info','#a-fbs']){await open();await p.click(s);ok(`${w} ${s} OK in view`,await inView());await shot();await p.click('#a-ok');ok(`${w} ${s} closes`,await p.isHidden('#acct'))}
await open();await p.click('#a-fb');await shot();ok(w+' feedback keeps its one button',await p.locator('#af .main').count()==1);await p.click('#af .x')}));
for(const w of[390,320,1180]){const l=pics.filter(x=>x[0]==w),s=await b.newPage({viewport:{width:w==1180?1800:w*5+60,height:w==1180?860:870}});await s.setContent('<body style="display:flex;flex-wrap:wrap;align-items:start;gap:8px;margin:8px;background:#bbb">'+l.map(x=>`<img width="${w==1180?580:w}" src="data:image/png;base64,${x[1].toString('base64')}">`).join(''));await s.waitForTimeout(200);await s.screenshot({path:`/tmp/acok-${w}.png`})}
await b.close();console.log(bad?bad+' FAILED':'all passed');process.exit(bad?1:0);
