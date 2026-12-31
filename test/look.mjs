// appearance the same on all devices of one login: on, off, offline, shared device, other login; needs test/stack.sh; pictures in /tmp/look-*.png
import{createRequire}from'node:module';import{execFileSync}from'node:child_process';const{chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const sql=s=>execFileSync('docker',['exec','-i','-e','PGPASSWORD=pw','fk-db','psql','-h','localhost','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1','-qAt'],{input:s}).toString().trim();
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
const until=async(f,ms=8000)=>{const t=Date.now();for(;;){let v;try{v=await f()}catch{}if(v||Date.now()-t>ms)return v;await new Promise(r=>setTimeout(r,100))}};
sql(`delete from auth.users;delete from app.families;insert into app.families(name) values('A');insert into docs(family,col,id,data) select id,'members','p'||n,jsonb_build_object('name','P'||n,'color',case n when 1 then '#e3dafb' else '#cbe6fa' end,'order',n,'pet','chick') from app.families,generate_series(1,2) n`);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost']}),U='http://localhost:8080/kalender/',errs=[];
const code=()=>sql(`select app.new_code((select id from app.families),'invite',null,true)`);
const dev=async(w,H,lang,opts,mail,c)=>{const x=await b.newContext({viewport:{width:w,height:H},hasTouch:true,isMobile:w<700,deviceScaleFactor:w<700?2:1}),p=await x.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(([l,o])=>{if(!localStorage.getItem('fc-lang')){for(const[k,v]of Object.entries({lang:l,opts:o,asked:true,push:false,homeseen:true}))localStorage.setItem('fc-'+k,JSON.stringify(v))}},[lang,opts]);
  await p.goto(U+(c?'#code='+c:''));await p.fill('#g-mail',mail);await p.fill('#g-pw','geheim-1234');await p.click('#g-go');
  if(c)await p.click(`[data-iam="${mail[0]=='a'?'p1':'p2'}"]`);await p.waitForSelector('#gate',{state:'hidden'});await p.waitForTimeout(1200);return p};
const o=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('fc-opts'))||{}),theme=async(p,k)=>until(async()=>(await o(p)).theme==k),saved=()=>until(()=>P.evaluate(()=>!JSON.parse(localStorage.getItem('fc-lookdue'))));
const open=async(p,tab)=>{await p.click('#setup');await p.click(`[data-tab=${tab}]`)},shut=p=>p.click('#c-done');
const P=await dev(390,844,'en',{theme:'dino',fs:110,hols:false},'a@x.test',code());
const[T,X]=await Promise.all([dev(1180,820,'de',{theme:'cocoa',fs:100,whole:false},'a@x.test'),dev(320,640,'de',{theme:'honey'},'b@x.test',code())]);
await P.waitForTimeout(500);ok('nothing changes before it is turned on',(await o(P)).theme=='dino'&&(await o(T)).theme=='cocoa');
await Promise.all([[P,'phone'],[T,'tablet'],[X,'small']].map(async([p,n])=>{await open(p,'look');await p.waitForTimeout(300);ok(n+': switch there, off, fits',await p.evaluate(()=>{const s=document.querySelector('#sameall'),r=s?.closest('.row');return s&&!s.checked&&!s.disabled&&r.scrollWidth<=r.clientWidth&&r.firstElementChild.getBoundingClientRect().right+6<=s.getBoundingClientRect().left}));await p.evaluate(()=>document.querySelector('#sameall').scrollIntoView({block:'center'}));await p.screenshot({path:`/tmp/look-${n}.png`});if(p!=T)await shut(p)}));
await open(P,'look');await P.click('#sameall');ok('tablet takes over the look of the phone',await theme(T,'dino')&&(await o(T)).fs==110);
ok('open settings show it at once',await until(()=>T.isChecked('#sameall')));const t1=await o(T),p1=await o(P);ok('filter choices stay with each device',t1.whole===false&&t1.hols!==false&&p1.hols===false&&p1.whole!==false,JSON.stringify([t1,p1]));ok('language stays',await T.evaluate(()=>localStorage.getItem('fc-lang'))=='"de"');
ok('other login untouched',(await o(X)).theme=='honey');await shut(P);
await T.click('[data-tab=theme]');await T.click('[data-theme=pure]');ok('change on the tablet reaches the phone',await theme(P,'pure')&&(await o(P)).game===false);await T.click('[data-theme=sea]');ok('and what minimal had put to rest comes back',await theme(P,'sea')&&(await o(P)).game===true&&!('rest'in await o(P)));
// a slider moved in many steps ends the same on both
await open(P,'look');for(const v of[105,115,125])await P.locator('[data-o=fs]').fill(String(v));ok('slider arrives',await until(async()=>(await o(T)).fs==125));ok('slider stays put on the phone',await saved()&&(await P.inputValue('[data-o=fs]'))=='125');await shut(P);
// without a connection: kept, and sent afterwards; the page is even closed in between
await P.context().setOffline(true);await open(P,'theme');await P.click('[data-theme=wood],[data-theme=forest],[data-theme=heart]');const k=(await o(P)).theme;await shut(P);await P.waitForTimeout(1500);ok('offline change waits',k!='sea'&&(await o(T)).theme=='sea');await P.context().setOffline(false);await P.reload();ok('and arrives later',await theme(T,k)&&(await o(P)).theme==k,k);
await saved();await P.reload();await P.waitForTimeout(1500);ok('stays after opening again',(await o(P)).theme==k);
// shared device keeps its own look
await T.click('[data-tab=kin]');await T.click('#sharedev');await T.click('[data-tab=look]');ok('no switch on a shared device',!await T.$('#sameall'));await T.click('[data-tab=theme]');await T.click('[data-theme=dino]');await T.waitForTimeout(1500);ok('shared device keeps its look to itself',(await o(P)).theme==k&&(await o(T)).theme=='dino');
await T.click('[data-tab=kin]');await T.click('#sharedev');ok('no longer shared: joins in again',await theme(T,k));
// off: every device on its own again
await T.click('[data-tab=look]');await T.click('#sameall');await T.waitForTimeout(1200);await open(P,'look');ok('off arrives on the phone',await until(async()=>!await P.isChecked('#sameall'))&&(await o(P)).theme==k);await P.click('[data-tab=theme]');await P.click('[data-theme=cocoa]');await P.waitForTimeout(1500);ok('each device on its own again',(await o(T)).theme==k&&(await o(P)).theme=='cocoa');
ok('only one login has saved a look',sql(`select count(*) from docs where id='look' and col like 'data/users/%'`)=='1');
ok('no page errors',!errs.length,errs.join());await b.close();console.log(bad?bad+' FAILED':'all passed');process.exit(bad?1:0);
