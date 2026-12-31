// two people, two phones, against the local Supabase of test/stack.sh
import{createRequire}from'node:module';const req=createRequire('/opt/node22/lib/node_modules/'),{chromium}=req('playwright');import{execFileSync}from'node:child_process';import http from'node:http';import crypto from'node:crypto';import{choose}from'./pick.mjs';import fs from'node:fs';
const ece=createRequire(import.meta.url)('http_ece');
import{jwt}from'./gate.mjs';
const sql=s=>execFileSync('docker',['exec','-i','-e','PGPASSWORD=pw','fk-db','psql','-h','localhost','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-qAt'],{input:s}).toString().trim();
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
const until=async(f,ms=8000)=>{const t=Date.now();for(;;){let v;try{v=await f()}catch{}if(v)return v;if(Date.now()-t>ms)return v;await new Promise(r=>setTimeout(r,150))}};
const S='/tmp/shots/';fs.mkdirSync(S,{recursive:true});
sql(`delete from auth.users;delete from app.families;insert into app.families(name) values('A'),('B');`);
const fam=n=>sql(`select id from app.families where name='${n}'`),A=fam('A'),B=fam('B');
sql(`insert into docs(family,col,id,data) values('${A}','members','p1','{"name":"P1","color":"#e3dafb","order":1,"pet":"chick"}'),('${A}','members','p2','{"name":"P2","color":"#cbe6fa","order":2,"pet":"mouse"}'),('${A}','members','p3','{"name":"P3","color":"#ffecae","order":3,"pet":"bunny"}')`);
const code=f=>sql(`select app.new_code('${f}','invite',null,true)`);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost']});
const U='http://localhost:8080/kalender/',phone={viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'de-AT'};
const errs=[];const dev=async(o=phone)=>{const c=await b.newContext(o),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()=='error'&&errs.push(m.text()));return p};
const join=async(p,mail,url)=>{await p.goto(url);await p.fill('#g-mail',mail);await p.fill('#g-pw','geheim-1234');await p.click('#g-go')};
const pick=async(p,id)=>{await p.click(`[data-iam="${id}"]`,{timeout:15000});await p.waitForSelector('#iam[open]',{state:'hidden'})};
const a=await dev();await a.goto(U);await a.waitForSelector('#g-mail');await a.waitForTimeout(400);await a.screenshot({path:S+'login.png'});
const c1=code(A);await a.goto('about:blank');await join(a,'a@x.test',U+'#code=ffff-ffff-ffff');ok('wrong code refused',await until(async()=>/Code/.test(await a.textContent('#g-err'))));
await a.fill('#g-code',c1.toLowerCase());await a.screenshot({path:S+'join.png'});await a.click('#g-go');await pick(a,'p1');ok('owner joined',true);
ok('used code refused',(await(await fetch('http://localhost:8000/functions/v1/family',{method:'POST',body:JSON.stringify({do:'join',email:'z@x.test',password:'12345678',code:c1})})).json()).error=='code');
ok('no leftover user',sql('select count(*) from auth.users')=='1');
// the guide follows once, after the first account window
const guided=async q=>await until(()=>q.isVisible('#guide'),2000)&&(await q.click('[data-g=x]'),true);
// account window and invitation
await until(()=>a.evaluate(()=>!document.querySelector('dialog[open]')));if(!await a.isVisible('#acct'))await a.click('#share');await a.waitForTimeout(500);await a.screenshot({path:S+'account.png'});ok('no invitation in the account window',!await a.$('#acct #a-inv'));await a.click('#af .x');ok('guide opens after the first account window',await guided(a));
const uid1=sql(`select id from auth.users where email='a@x.test'`);await a.click('#setup');await a.waitForSelector('#logins #a-re');await a.screenshot({path:S+'family.png'});await a.selectOption('#a-re',uid1);ok('new password link by choice',await until(async()=>/#code=/.test(await a.textContent('.link'))));await a.screenshot({path:S+'newpw.png'});await a.click('#af .x');ok('back in the settings',!await a.isVisible('#acct')&&await a.isVisible('#conf')&&!await a.inputValue('#a-re'));
await a.click('#a-inv');const link=await(await a.waitForSelector('.link')).textContent();await a.waitForTimeout(300);await a.screenshot({path:S+'invite.png'});await a.click('#af .x');
await a.setViewportSize({width:320,height:700});await a.waitForTimeout(200);ok('family rows fit on a small phone',await a.evaluate(()=>{const f=document.querySelector('#cf');return f.scrollWidth<=f.clientWidth&&[...document.querySelectorAll('#logins .row')].every(x=>x.scrollWidth<=x.clientWidth&&x.firstElementChild.getBoundingClientRect().right+6<=x.lastElementChild.getBoundingClientRect().left)}));await a.evaluate(()=>document.querySelector('#logins').scrollIntoView({block:'center'}));await a.screenshot({path:S+'family-320.png'});await a.setViewportSize({width:390,height:844});await a.click('#c-done');
await a.click('#share');await a.click('#a-guide');ok('guide opens from the account window',await guided(a)&&!await a.isVisible('#acct'));await a.reload();await a.waitForTimeout(2500);ok('guide does not come again',!await a.isVisible('#guide'));
const p=await dev();await join(p,'b@x.test',link);await pick(p,'p2');ok('second person joined by link',true);
await p.waitForTimeout(500);if(await p.isVisible('#acct')){await p.click('#af .x');await guided(p)}await p.click('#setup');await p.waitForTimeout(900);ok('only the owner can invite',!await p.$('#a-inv')&&await p.isVisible('#guideb'));await p.click('#c-done');
// an entry arrives on the other phone
const day=await a.evaluate(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
await a.click('#add');await a.fill('#f-title','Zahnarzt');await a.click('#ef .picks label:nth-child(1)');await a.click('#ef .acts .main');
const t0=Date.now();ok('entry arrives live',await until(()=>p.evaluate(()=>document.querySelector('#view').textContent.includes('Zahnarzt'))));console.log('     after',Date.now()-t0,'ms');
await a.waitForTimeout(500);await a.screenshot({path:S+'week.png'});
// a to-do arrives on the other phone, and its tick comes back
await a.click('#todo');await a.fill('[data-k=new] [data-tt]','Brot holen');await a.click('[data-tgo]');ok('to-do arrives live',await until(()=>p.evaluate(()=>document.querySelector('#todo b')?.textContent=='1')));
await p.click('#todo');await p.click('#t-list [data-tick]');ok('tick arrives live',await until(()=>a.evaluate(()=>document.querySelector('#t-list details')?.textContent.includes('Brot holen')&&!document.querySelector('#todo b'))));await a.click('#t-shut');await p.click('#t-shut');
// private message
await a.click('[data-msg=p2]');await a.fill('#m-txt','Bringst du Brot mit?');await a.click('#m-comp [data-tool=send]');
ok('private message pops up',await until(async()=>(await p.textContent('#pf')).includes('Brot')));await p.waitForTimeout(500);await p.screenshot({path:S+'message.png'});
await until(()=>a.evaluate(()=>document.querySelector('#m-log')?.textContent.includes('Brot')));
ok('message is unreadable in the database',!sql(`select data::text from docs where col like 'mail/%/box'`).match(/Brot|_push/));
ok('notification queued for the recipient only',sql(`select count(*)||kind||(data->>'from') from app.outbox where kind='msg' group by kind,data`)=='1msgP1',sql('select * from app.outbox'));
// timed message, then deleted before it is due
const uA=sql(`select id from auth.users where email='a@x.test'`),uB=sql(`select id from auth.users where email='b@x.test'`);
const as=async(who,path,o={})=>{const r=await fetch('http://localhost:8000/rest/v1/'+path,{...o,headers:{apikey:jwt('anon'),authorization:'Bearer '+who,'content-type':'application/json',prefer:'return=representation,resolution=merge-duplicates',...o.headers}});return{s:r.status,b:await r.json().catch(()=>null)}};
const login=async m=>(await(await fetch('http://localhost:8000/auth/v1/token?grant_type=password',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:m,password:'geheim-1234'})})).json()).access_token;
const tA=await login('a@x.test'),tB=await login('b@x.test');
const up=(who,d)=>as(who,'docs?on_conflict=family,col,id',{method:'POST',body:JSON.stringify(d)});
let r=await up(tA,{col:`mail/${uA}/box`,id:'late',data:{at:1,c:[],_push:{to:[uB],due:Date.now()+36e5}}});ok('timed message saved',r.s<300,JSON.stringify(r));
ok('timed notification waits',sql(`select count(*) from app.outbox where ref='msg:late' and sent is null and due>now()+interval '50 minutes'`)=='1');
await up(tA,{col:`mail/${uA}/box`,id:'late',data:null});ok('and is cancelled with the message',sql(`select count(*) from app.outbox where ref='msg:late'`)=='0');
// who may do what
await join(await dev(),'c@x.test',U+'#code='+code(B));await until(()=>sql(`select count(*) from app.logins`)=='3');const tC=await login('c@x.test');
ok('other family sees nothing',(await as(tC,'docs?select=id')).b.length==0&&(await as(tC,'pulse?select=col')).b.filter(x=>x.col=='events').length==0);
r=await up(tC,{family:A,col:'events',id:'x',data:{title:'hack'}});ok('other family cannot write',r.s>=400,r.s);
ok('private key of others hidden',(await as(tB,`docs?col=eq.data/users/${uA}`)).b.length==0&&(await as(tA,`docs?col=eq.data/users/${uA}`)).b.length>0);
for(const[n,d]of[['mail in someone else\'s name',{col:`mail/${uA}/box`,id:'f',data:{}}],['someone else\'s person link',{col:'people',id:uA,data:{member:'x'}}],['someone else\'s private folder',{col:`data/users/${uA}`,id:'key',data:{}}],['unknown folder',{col:'foo',id:'a',data:{}}]]){r=await up(tB,d);ok('refused: '+n,r.s>=400,r.s)}
ok('without login nothing',(await as(jwt('anon'),'docs?select=id')).s>=400);
for(const f of['srv_push','srv_vapid','srv_code','srv_take','srv_gone'])ok('server-only: '+f,(await as(tA,'rpc/'+f,{method:'POST',body:f=='srv_vapid'?'{}':f=='srv_push'?'{"secret":"x"}':f=='srv_take'?`{"c":"x","u":"${uA}"}`:f=='srv_gone'?'{"endpoint":"x"}':'{"c":"x"}'})).s>=400);
ok('only the owner invites',(await as(tB,'rpc/make_code',{method:'POST',body:'{}'})).s>=400);
ok('app schema not reachable',(await as(tA,'logins?select=*',{headers:{'accept-profile':'app'}})).s>=400);
ok('push address must be a real push service',(await as(tA,'rpc/save_push',{method:'POST',body:JSON.stringify({endpoint:'https://evil.test/',p256dh:'a',auth:'b',lang:'de',shared:false})})).s>=400);
ok('Apple push address accepted',(await as(tA,'rpc/save_push',{method:'POST',body:JSON.stringify({endpoint:'https://web.push.apple.com/abc',p256dh:'a',auth:'b',lang:'de',shared:false})})).s<300);
sql(`delete from app.subs`);
// a pretend push service that decrypts like a phone does
const ec=crypto.createECDH('prime256v1'),pub=ec.generateKeys(),au=crypto.randomBytes(16),got=[];
const ps=http.createServer((q,s)=>{const l=[];q.on('data',x=>l.push(x));q.on('end',()=>{try{const[,t,k]=/t=(.+), k=(.+)/.exec(q.headers.authorization),[h,y,g]=t.split('.'),kb=Buffer.from(k,'base64url');
  const key=crypto.createPublicKey({key:{kty:'EC',crv:'P-256',x:kb.subarray(1,33).toString('base64url'),y:kb.subarray(33).toString('base64url')},format:'jwk'});
  got.push({...JSON.parse(ece.decrypt(Buffer.concat(l),{version:'aes128gcm',privateKey:ec,authSecret:au.toString('base64url')})),signed:crypto.verify('sha256',Buffer.from(h+'.'+y),{key,dsaEncoding:'ieee-p1363'},Buffer.from(g,'base64url')),aud:JSON.parse(Buffer.from(y,'base64url')).aud})}catch(e){got.push({e:e.message})}s.writeHead(q.url=='/gone'?410:201).end()})}).listen(8099);
const phoneSub=(u,path)=>sql(`insert into app.subs values('http://localhost:8099/${path}','${u}','${pub.toString('base64url')}','${au.toString('base64url')}','de',false)`);
phoneSub(uB,'b');phoneSub(uA,'gone');
await up(tA,{col:`mail/${uA}/box`,id:'m2',data:{at:1,c:[],_push:{to:[uB]}}});
await until(()=>got.length);ok('notification reaches the phone, signed and encrypted',got[0]?.title=='P1'&&got[0].signed&&got[0].aud=='http://localhost:8099',JSON.stringify(got));console.log('    ',got[0]?.title,'·',got[0]?.body);
got.length=0;await up(tA,{col:'notes',id:'n1',data:{from:'p1',ev:sql(`select id from docs where col='events' limit 1`),m:['p2'],body:'@P2',at:1}});await until(()=>got.length);ok('mention in a note notifies',got[0]?.title=='Zahnarzt',JSON.stringify(got));
// a new entry
{const D=n=>sql(`select to_char(now()+interval '${n} days','YYYY-MM-DD')`),w=ms=>new Promise(r=>setTimeout(r,ms));got.length=0;
await up(tA,{col:'events',id:'nw1',data:{title:'Schwimmen',date:D(3),last:D(3),start:'15:00',end:'16:00',all:false,repeat:'none',who:['p1']}});await until(()=>got.length);
ok('new entry tells the others in the family',got.length==1&&got[0].title=='Neuer Eintrag von P1'&&/^Schwimmen · .+, 15:00$/.test(got[0].body),JSON.stringify(got));console.log('    ',got[0]?.title,'·',got[0]?.body);
ok('nobody hears of their own entry',sql(`select count(*) from app.outbox where kind='new' and ref='new:nw1' and user_id='${uA}'`)=='0');
got.length=0;await up(tA,{col:'events',id:'nw1',data:{title:'Schwimmkurs',date:D(3),last:D(3),all:true,repeat:'none',who:['p1']}});await up(tA,{col:'events',id:'nw2',data:{title:'Vorbei',date:D(-3),last:D(-3),all:true,repeat:'none',who:['p1']}});await w(1500);
ok('changes and past entries stay quiet',got.length==0,JSON.stringify(got));sql(`delete from docs where id in('nw1','nw2')`)}
// reminders
const hm=m=>sql(`select to_char(now() at time zone 'Europe/Vienna'+interval '${m} minutes','YYYY-MM-DD HH24:MI')`).split(' ');
const[d1,h1]=hm(30),ev=(id,x)=>sql(`insert into docs(family,col,id,data) values('${A}','events','${id}','${JSON.stringify({repeat:'none',all:false,end:'23:59',date:d1,start:h1,rem:30,...x})}')`);
got.length=0;ev('r1',{title:'Fußball',who:['p2']});ev('r2',{title:'Bad',who:['p2'],date:'2026-99-99'});ev('r3',{title:'Skip',who:['p2'],repeat:'daily',skip:[d1]});ev('r4',{title:'Nur P1',who:['p1']});ev('r5',{title:'P3 turnen',who:['p3']});ev('r6',{title:'Später',who:['p2'],rem:10});
sql('select app.tick()');sql('select app.tick()');await until(()=>got.filter(x=>x.title=='Fußball').length&&got.filter(x=>x.title=='P3 turnen').length>1);await new Promise(r=>setTimeout(r,1500));
ok('reminder once, for the right people',/^Fußball,Nur P1(,P3 turnen){1,2}$/.test(got.map(x=>x.title).sort().join()),JSON.stringify(got.map(x=>x.title)));console.log('    ',got[0]?.title,'·',got[0]?.body);
ok('phone that is gone is forgotten',await until(()=>sql(`select count(*) from app.subs where endpoint like '%gone'`)=='0'));
ok('minute timer is running',await until(()=>+sql(`select count(*) from cron.job_run_details where status='succeeded'`)>0,65000));
// chosen weekdays, number for the icon, morning overview, widget
const st=(d,x='')=>sql(`select app.starts('{"date":"2026-12-28","repeat":"weekly"${x}}','${d}')`);
ok('weekly on chosen weekdays',st('2026-12-30',',"days":[1,3]')=='t'&&st('2026-12-28',',"days":[1,3]')=='t'&&st('2026-12-29',',"days":[1,3]')=='f'&&st('2027-01-04')=='t'&&st('2026-12-30')=='f');
ok('a series ends after its last day',st('2027-01-04',',"until":"2027-01-04"')=='t'&&st('2027-01-11',',"until":"2027-01-04"')=='f'&&st('2027-01-11',',"until":""')=='t');
ok('entries over several days count on each day',sql(`select app.on_day('{"date":"2026-12-28","last":"2027-01-02","repeat":"none"}','2026-12-31'),app.on_day('{"date":"2026-12-28","last":"2027-01-02","repeat":"none"}','2027-01-03')`)=='t|f');
ok('push carries the number of today',got.every(x=>x.n===+sql(`select app.today_count('${A}')`))&&got[0].n>0,JSON.stringify(got.map(x=>x.n)));
r=await as(tB,'rpc/my_morning',{method:'POST',body:'{"t":"06:45"}'});ok('morning overview at any minute, kept per login',r.b==='06:45'&&(await as(tA,'rpc/my_morning',{method:'POST',body:'{}'})).b===null,JSON.stringify(r));
ok('nonsense as a time changes nothing',(await as(tB,'rpc/my_morning',{method:'POST',body:'{"t":"25:99"}'})).b==='06:45');ok('open pages of the version before still work',(await as(tB,'rpc/my_daily',{method:'POST',body:'{}'})).b===6);
ok('overview can be turned off',(await as(tB,'rpc/my_morning',{method:'POST',body:'{"t":""}'})).b===null);
got.length=0;await as(tB,'rpc/my_morning',{method:'POST',body:JSON.stringify({t:hm(0)[1]})});
sql('select app.tick()');
await until(()=>got.length);ok('morning overview arrives',/^Heute \d+ Eintr/.test(got[0]?.title)&&got[0].body.includes('Fußball'),JSON.stringify(got));console.log('    ',got[0]?.title,'·',got[0]?.body);
r=await as(tB,'rpc/make_widget',{method:'POST',body:'{}'});const wg=k=>fetch('http://localhost:8000/functions/v1/family',{method:'POST',body:JSON.stringify({do:'widget',key:k})}).then(async x=>({s:x.status,b:await x.json()})),w1=await wg(r.b),w2=await wg('0'.repeat(64)),w3=await wg(null);
ok('widget reads the next days with its key',w1.s==200&&w1.b.days.length==8&&w1.b.days[0].list.length>0,JSON.stringify(w1).slice(0,300));ok('widget needs the right key',w2.s==403&&w3.s==403);ok('widget key opens nothing else',(await as(r.b,'docs')).s==401);
ok('widget function is closed to logins',(await as(tB,'rpc/srv_widget',{method:'POST',body:JSON.stringify({k:r.b})})).s>=400);
ps.close();
// new password by code
r=await as(tA,'rpc/make_code',{method:'POST',body:JSON.stringify({who:uB})});const q=await(await fetch('http://localhost:8000/functions/v1/family',{method:'POST',body:JSON.stringify({do:'join',email:'b@x.test',password:'neues-pass-1',code:r.b})})).json();
ok('new password by code',q.ok&&!await login('b@x.test'));
// reopen without a connection
await until(()=>a.evaluate(()=>navigator.serviceWorker.controller||navigator.serviceWorker.ready));await a.waitForTimeout(800);await a.reload();await a.waitForTimeout(1500);await a.context().setOffline(true);await a.reload();
ok('opens and shows entries offline',await until(()=>a.evaluate(()=>document.querySelector('#view').textContent.includes('Zahnarzt')&&!document.querySelector('#gate[open]'))));await a.context().setOffline(false);
await until(()=>a.evaluate(()=>window.fcBadge));ok('number on the icon is entries plus messages',await a.evaluate(async()=>{const l=[];navigator.setAppBadge=async n=>{l.push(n)};navigator.clearAppBadge=async()=>{l.push(0)};fcBadge(true,33,2);fcBadge(true,33,0);fcBadge(true,0,0);return l.join()}).then(x=>/2,0$/.test(x)||(console.log('     ',x),false)));
// account window: time of the overview, distances (headless Chrome has no push service, so its switch is set by hand)
for(const[l,w]of[['de',390],['en',390],['en',320],['en',1000]]){await a.setViewportSize({width:w,height:844});await a.evaluate(l=>localStorage.setItem('fc-lang',JSON.stringify(l)),l);await a.reload();await a.waitForTimeout(700);await a.click('#share');await a.waitForSelector('#a-out');await a.waitForTimeout(600);
await a.evaluate(()=>{const p=document.querySelector('#a-push');p.checked=true;const d=document.querySelector('#a-daily');if(!d.checked)d.click();else d.dispatchEvent(new Event('change'))});if(l=='en'&&w==390)ok('overview time chosen',await choose(a,'#a-time','06:20'));await a.waitForTimeout(1200);
const m=await a.evaluate(()=>{const R=x=>x.getBoundingClientRect(),c=document.querySelector('#af .rows'),rows=[...c.children].filter(x=>x.offsetHeight),t=rows.map(r=>{const s=R(r.querySelector('span')),b=R(r);return Math.min(s.top-b.top,b.bottom-s.bottom)});return{edge:Math.round(Math.min(...t)),rows:rows.length,time:document.querySelector('#a-tr i').textContent,wide:c.scrollWidth-c.clientWidth}});
ok('account '+l+' '+w+': free space above and below each row',m.edge>=13&&m.rows==4&&m.wide<=0,JSON.stringify(m));await a.screenshot({path:S+`account-${l}-${w}.png`});await a.click('#af .x')}
ok('own time is kept',sql(`select morning from app.logins where user_id='${uA}'`)=='06:20:00',sql(`select morning from app.logins`));
await a.setViewportSize({width:390,height:844});await a.click('#share');await a.waitForSelector('#a-out');await a.waitForTimeout(500);if(await a.isVisible('#a-wid'))await a.click('#a-wid');else console.log('     (widget button shows on iPhone only)');await a.click('#af .x');
const ip=await dev({...phone,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',permissions:['clipboard-read','clipboard-write']});await ip.goto(U);await ip.fill('#g-mail','a@x.test');await ip.fill('#g-pw','geheim-1234');await ip.click('#g-go');await until(()=>ip.isVisible('#acct'),12000);await ip.waitForTimeout(600);if(await ip.isVisible('#af .x'))await ip.click('#af .x');await ip.click('#share');await ip.click('#a-wid');await until(()=>ip.isEnabled('#a-copy'));await ip.click('#a-copy');const clip=await ip.evaluate(()=>navigator.clipboard.readText());fs.writeFileSync('/tmp/widget-text.js',clip);ok('widget text is copied',/key":"[0-9a-f]{64}"/.test(clip)&&/Kopiert/.test(await ip.textContent('#a-copy')));await ip.screenshot({path:S+'widget.png'});
// tablet
const w=await dev({viewport:{width:1180,height:820},locale:'de-AT'});await w.goto(U);await w.fill('#g-mail','a@x.test');await w.fill('#g-pw','geheim-1234');await w.click('#g-go');ok('second device signs in',await until(()=>w.evaluate(()=>document.querySelector('#view').textContent.includes('Zahnarzt'))));await w.waitForTimeout(2500);if(await w.isVisible('#acct')){await w.click('#af .x');await guided(w)}await w.waitForTimeout(400);await w.screenshot({path:S+'tablet.png'});
await w.click('#share');await w.waitForSelector('#a-out');await w.click('#a-out');ok('sign out returns to login',await until(()=>w.isVisible('#g-mail')));
console.log('page errors:',[...new Set(errs)].slice(0,8));console.log(bad?bad+' FAILED':'all passed');await b.close();process.exit(bad?1:0);
