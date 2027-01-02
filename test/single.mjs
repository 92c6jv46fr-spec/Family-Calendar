// one date of a series changed, deleted, noted on its own; the rest of the series stays. Pictures in /tmp/single-*.png
import{createRequire}from'node:module';const{chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');import fs from'node:fs';import{choose}from'./pick.mjs';
const S={events:[{id:'s1',title:'Turnen',who:['a'],kind:'',all:false,date:'2027-03-01',last:'',start:'15:00',end:'16:00',repeat:'weekly',days:[1],rem:10,snd:'bell',note:''}],members:[{id:'a',name:'Person 1',color:'#cbeedb',pet:'chick',order:0},{id:'b',name:'Person 2',color:'#e3dafb',pet:'cat',order:1}],notes:[{id:'n1',ev:'s1',from:'a',body:'Matte mitnehmen',at:1}]};
const h=fs.readFileSync('src/calendar.html','utf8').replace(/const SAMPLE=null;\n/,()=>'const SAMPLE='+JSON.stringify({events:S.events,members:S.members})+';\n').replace(/<link rel="stylesheet" href="https[^>]*>/,'').replace('const told=new Set();',()=>`const told=new Set();window.ev=()=>events;window.isOn=on;window.nt=()=>notes;window.seed=()=>{put('notes',{ev:'s1',from:'a',body:'Matte mitnehmen',at:1},'n1')};`).replace('</head>',`<style>@font-face{font-family:Nunito;font-weight:200 1000;src:url(data:font/woff2;base64,${fs.readFileSync('docs/nunito.woff2').toString('base64')})}${fs.readFileSync('src/shell.css','utf8').replace(/@font-face\{[^}]*\}/g,'')}</style></head>`);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
await Promise.all([[1180,820,'de'],[820,1180,'en'],[390,844,'de'],[390,844,'en'],[320,568,'de'],[320,568,'en']].map(async([w,H,l])=>{const T=n=>`${w} ${l} ${n}`,c=await b.newContext({viewport:{width:w,height:H},isMobile:w<700,hasTouch:true}),p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{bad++;console.log('ERR',T(e.message))});
await p.clock.setFixedTime(new Date('2027-03-08T08:00:00Z'));await p.route('http://t/',r=>r.fulfill({contentType:'text/html',body:h}));await p.addInitScript(l=>{localStorage.setItem('fc-lang',JSON.stringify(l));localStorage.setItem('fc-me','"a"')},l);await p.goto('http://t/');await p.waitForTimeout(400);await p.evaluate(()=>seed());
const A=()=>p.evaluate(()=>ev()),ser=async()=>(await A()).find(x=>x.id=='s1'),one=async()=>(await A()).find(x=>x.of=='s1'),on=(id,d)=>p.evaluate(([i,d])=>isOn(ev().find(x=>x.id==i),d),[id,d]);
const open=async(id='s1')=>{await p.click('#v-day');await p.click(`#view [data-ev="${id}"]`);await p.waitForTimeout(150)},save=async()=>{await p.click('#ef .acts .main');await p.waitForTimeout(200)},shot=n=>p.screenshot({path:`/tmp/single-${n}-${w}-${l}.png`}),undo=async()=>{await p.click('#toast button');await p.waitForTimeout(200)};
const was=JSON.stringify(await ser());
await open();ok(T('starts with this date only'),await p.getAttribute('[data-one="1"]','aria-pressed')=='true'&&await p.inputValue('#f-date')=='2027-03-08'&&!await p.isVisible('#f-repeat')&&!await p.isVisible('#l-until')&&!await p.isVisible('#l-days'));
const fit=await p.evaluate(()=>{const f=document.querySelector('#ef'),q=f.getBoundingClientRect();return{wide:f.scrollWidth-f.clientWidth,b:[...document.querySelectorAll('#f-scope button')].map(x=>{const r=document.createRange();r.selectNodeContents(x);const a=r.getBoundingClientRect(),z=x.getBoundingClientRect();return Math.round(Math.min(a.left-z.left,z.right-a.right))})}});ok(T('switch fits'),fit.wide<=0&&fit.b.every(x=>x>=6),JSON.stringify(fit));await shot('one');
await p.click('[data-one=""]');ok(T('all dates: first day and repeat'),await p.inputValue('#f-date')=='2027-03-01'&&await p.isVisible('#f-repeat')&&await p.isVisible('#l-until')&&await p.isVisible('#l-days'));await shot('all');await p.click('[data-one="1"]');
await save();ok(T('nothing changed, nothing written'),JSON.stringify(await ser())==was&&(await A()).length==1&&!await p.isVisible('#edit'));
await open();await choose(p,'#f-start','16:30');await choose(p,'#f-end','17:30');await save();let x=await one();
ok(T('this date has the new time'),x?.start=='16:30'&&x.end=='17:30'&&x.date=='2027-03-08'&&x.repeat=='none'&&x.rem==10&&!x.days,JSON.stringify(x));
const s=await ser();ok(T('series keeps its time, leaves the day out'),s.start=='15:00'&&!await on('s1','2027-03-08')&&await on('s1','2027-03-01')&&await on('s1','2027-03-15'));
ok(T('no note lost'),(await p.$eval(`#view [data-ev="${x.id}"]`,e=>!!e.querySelector('.cnt'))));
await undo();ok(T('undo'),(await A()).length==1&&JSON.stringify(await ser())==was,JSON.stringify(await A()));
// moved to another day
await open();await choose(p,'#f-date','2027-03-10');await save();x=await one();ok(T('moved to another day'),x.date=='2027-03-10'&&x.last=='2027-03-10'&&!await on('s1','2027-03-08'));
await open(x.id);ok(T('changed date opens without the switch'),!await p.$('#f-scope'));await p.fill('#f-title','Turnen im Park');await save();x=await one();ok(T('changed again'),x?.title=='Turnen im Park'&&(await A()).length==2);
// the whole series afterwards
await p.click('#v-list');await p.waitForTimeout(150);await p.click('#view [data-ev="s1"][data-d="2027-03-15"]');await p.click('[data-one=""]');await p.fill('#f-title','Ballett');await save();
ok(T('all changed, the single one stays'),(await ser()).title=='Ballett'&&(await one()).title=='Turnen im Park'&&!await on('s1','2027-03-08')&&(await ser()).date=='2027-03-01');
// deleting one
await p.click('#v-list');await p.click('#view [data-ev="s1"][data-d="2027-03-15"]');await p.click('#f-del');await p.waitForTimeout(200);ok(T('one deleted'),!await on('s1','2027-03-15')&&await on('s1','2027-03-22'));await undo();ok(T('and back'),await on('s1','2027-03-15'));
// a note for this date only, closed without saving
await p.click('#v-list');await p.click('#view [data-ev="s1"][data-d="2027-03-22"]');await p.waitForTimeout(200);ok(T('notes of the series cannot be deleted from one date'),await p.locator('#e-log .msg').count()==1&&!await p.$('#e-log [data-kill]'));
await p.fill('#e-txt','Heute mit Oma');await p.click('#e-comp .send');await p.waitForTimeout(400);if(await p.isVisible('#iam')){await p.click('#iam [data-iam]');await p.waitForTimeout(300)}
const n=await p.evaluate(()=>nt().find(x=>/Oma/.test(x.body)));ok(T('note belongs to this date'),n&&n.ev!='s1'&&!await on('s1','2027-03-22')&&await on(n.ev,'2027-03-22'),JSON.stringify(n));
await p.click('#f-cancel');ok(T('title and time as before'),(await A()).find(x=>x.id==n?.ev)?.title=='Ballett');
await p.click('#v-list');await p.click('#view [data-ev="s1"][data-d="2027-03-29"]');await p.click('[data-one=""]');await p.click('#f-del');await p.waitForTimeout(200);ok(T('all deleted'),!await ser());
await c.close()}));
console.log(bad?bad+' FAILED':'all passed');await b.close();process.exit(bad?1:0);
