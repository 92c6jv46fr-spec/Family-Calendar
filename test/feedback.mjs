// info page and feedback, in both languages and at several sizes; needs test/stack.sh
import{createRequire}from'node:module';const{chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');import{execFileSync}from'node:child_process';import fs from'node:fs';
const sql=s=>execFileSync('docker',['exec','-i','-e','PGPASSWORD=pw','fk-db','psql','-h','localhost','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-qAt'],{input:s}).toString().trim();
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};const S='/tmp/shots/';fs.mkdirSync(S,{recursive:true});
const until=async(f,ms=8000)=>{const t=Date.now();for(;;){let v;try{v=await f()}catch{}if(v||Date.now()-t>ms)return v;await new Promise(r=>setTimeout(r,150))}};
sql(`delete from auth.users;delete from app.families;delete from app.config where key='operator';insert into app.families(name) values('A'),('B')`);
const fam=n=>sql(`select id from app.families where name='${n}'`),code=n=>sql(`select app.new_code('${fam(n)}','invite',null,true)`),U='http://localhost:8080/kalender/';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}),errs=[];
const dev=async(w,h,l)=>{const p=await(await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:w<700,locale:l})).newPage();p.on('pageerror',e=>errs.push(e.message));return p};
const join=async(p,m,f)=>{await p.goto(U+'#code='+code(f));await p.fill('#g-mail',m);await p.fill('#g-pw','geheim-1234');await p.click('#g-go');await until(()=>p.evaluate(()=>!document.querySelector('#gate').open));await p.waitForTimeout(1500);if(await p.isVisible('#af .x'))await p.click('#af .x');await p.waitForTimeout(500);if(await p.isVisible('#guide'))await p.click('[data-g=x]')};
// before signing in
const a=await dev(390,844,'de-AT');await a.goto(U);await a.click('#g-info');ok('info page before signing in',/Frankfurt/.test(await a.textContent('#af')));ok('contact can be tapped',/^mailto:.+@.+/.test(await a.getAttribute('#af .about a','href')));await a.waitForTimeout(400);await a.screenshot({path:S+'info-gate.png'});await a.click('#af .x');ok('back at the login',await a.isVisible('#g-mail'));await a.screenshot({path:S+'gate.png'});
await a.goto('about:blank');await join(a,'op@x.test','A');const p=await dev(390,844,'de-AT');await join(p,'fam@x.test','B');
sql(`insert into app.config values('operator',(select id::text from auth.users where email='op@x.test'))`);
const open=async q=>{await q.click('#share');await q.waitForSelector('#a-fb');await q.waitForTimeout(700)};
await open(p);ok('others do not see the list',!await p.isVisible('#a-fbs'));await p.click('#a-fb');ok('empty cannot be sent',await p.isDisabled('#a-send'));await p.fill('#a-say','Schön!\n<b>Mehr</b> Tiere, bitte.');await p.waitForTimeout(300);await p.screenshot({path:S+'feedback.png'});
await p.click('#a-send');ok('thanks appear',await until(async()=>/Danke/.test(await p.textContent('#af'))));await p.screenshot({path:S+'thanks.png'});await p.click('#af .main');ok('window closes',await until(async()=>!await p.isVisible('#acct')));
ok('kept once',sql(`select count(*) from app.feedback`)=='1');ok('operator is notified',sql(`select count(*) from app.outbox o join auth.users u on u.id=o.user_id where o.kind='fb' and u.email='op@x.test'`)=='1');
await open(a);ok('operator sees the list',await until(()=>a.isVisible('#a-fbs')));await a.screenshot({path:S+'account-op.png'});await a.click('#a-fbs');const t=await a.innerText('#af');ok('text as written, no markup',t.includes('<b>Mehr</b> Tiere')&&t.includes('fam@x.test'),t);await a.screenshot({path:S+'list.png'});await a.click('#af .x');
// who may do what
const rpc=(q,f,x)=>q.evaluate(async([f,x])=>{const c=window.FC,k=JSON.parse(localStorage.getItem('fc-login')||'null'),r=await fetch(c.url+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:c.key,authorization:'Bearer '+(k?.access_token||c.key),'content-type':'application/json'},body:JSON.stringify(x)});return{s:r.status,b:await r.json().catch(()=>null)}},[f,x]);
const other=await rpc(p,'read_feedback',{});ok('list is empty for others',other.s==200&&other.b===null,JSON.stringify(other));
const n=await dev(390,844,'de-AT');await n.goto(U);ok('without login nothing',(await rpc(n,'send_feedback',{body:'x'})).s>=400&&(await rpc(n,'read_feedback',{})).s>=400);
ok('blank and too long refused',(await rpc(p,'send_feedback',{body:' \n '})).s>=400&&(await rpc(p,'send_feedback',{body:'x'.repeat(4001)})).s>=400);
let last;for(let i=0;i<20;i++)last=await rpc(p,'send_feedback',{body:'n'+i});ok('at most 20 a day',last.s>=400&&sql(`select count(*) from app.feedback`)=='20');
// sizes and languages
for(const[l,w,h]of[['de',390,844],['en',390,844],['en',320,568],['de',390,430],['en',1180,820]]){const q=await dev(w,h,l=='de'?'de-AT':'en-GB');await q.goto(U);await q.fill('#g-mail','fam@x.test');await q.fill('#g-pw','geheim-1234');await q.click('#g-go');await until(()=>q.evaluate(()=>!document.querySelector('#gate').open));await q.waitForTimeout(1500);if(await q.isVisible('#af .x'))await q.click('#af .x');await q.waitForTimeout(500);if(await q.isVisible('#guide'))await q.click('[data-g=x]');
for(const[id,name]of[['#a-info','info'],['#a-fb','feedback']]){await open(q);if(name=='info')await q.screenshot({path:S+`acct-${l}-${w}-${h}.png`});await q.click(id);await q.waitForTimeout(300);
const m=await q.evaluate(()=>{const f=document.querySelector('#af'),d=document.querySelector('#acct').getBoundingClientRect();return{wide:f.scrollWidth-f.clientWidth,l:d.left,r:innerWidth-d.right,t:d.top,b:innerHeight-d.bottom,say:document.querySelector('#a-say')?.clientWidth??999,x:document.querySelector('#af .x').getBoundingClientRect().top>=d.top}});
ok(`${name} ${l} ${w}x${h}: fits, free edges`,m.wide<=0&&Math.min(m.l,m.r)>=12&&Math.min(m.t,m.b)>=8&&m.x&&m.say>220,JSON.stringify(m));await q.screenshot({path:S+`${name}-${l}-${w}-${h}.png`});await q.click('#af .x');await q.waitForTimeout(200)}await q.context().close()}
ok('no page errors',!errs.length,errs.join());console.log(bad?bad+' FAILED':'all passed');await b.close();process.exit(bad?1:0);
