// a reminder is heard, also after the device has taken the sound away in the background (as the iPhone does)
import{createRequire}from'node:module';const{chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');import fs from'node:fs';
const h=fs.readFileSync('src/calendar.html','utf8').replace(/<link rel="stylesheet" href="https[^>]*>/,'').replace('const told=new Set();','const told=new Set();window.setEvents=l=>{events=l};');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}),p=await b.newPage({viewport:{width:390,height:700}});let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};const errs=[];p.on('pageerror',e=>errs.push(e.message));
// a stand-in for the iPhone: sound may start only within a tap
await p.addInitScript(()=>{window.heard=0;let tap=false;for(const k of['pointerup','keyup'])addEventListener(k,()=>{tap=true;setTimeout(()=>tap=false,0)},true);
const param=()=>({setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
window.AudioContext=class{constructor(){this.state=tap?'running':'suspended';window.ctx=this}get currentTime(){return 0}resume(){if(tap){this.state='running';return Promise.resolve()}return this.state=='running'?Promise.resolve():Promise.reject(Error('no tap'))}suspend(){this.state='suspended';return Promise.resolve()}
createOscillator(){const c=this;return{frequency:param(),connect:x=>x,start(){if(c.state=='running')heard++},stop(){}}}createGain(){return{gain:param(),connect:x=>x}}}});
await p.route('http://t/',r=>r.fulfill({contentType:'text/html',body:h}));await p.goto('http://t/');await p.waitForTimeout(400);
const set=id=>p.evaluate(id=>{const d=new Date(),z=n=>String(n).padStart(2,'0');setEvents([{id,title:'T',date:d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate()),start:z(d.getHours())+':'+z(d.getMinutes()),end:'23:59',all:false,rem:0,repeat:'none',who:[],snd:'bird'}])},id);
const tap=()=>p.mouse.click(200,690),heard=async()=>{for(let i=0;i<34;i++){const n=await p.evaluate(()=>heard);if(n)return n;await p.waitForTimeout(500)}return 0};
await set('a');await tap();ok('heard after a tap',await heard());
await p.evaluate(()=>{heard=0;ctx.state='interrupted'});await set('b');await tap();ok('heard again after the background and a tap',await heard(),await p.evaluate(()=>ctx.state));
ok('no page errors',!errs.length,errs.join());console.log(bad?bad+' FAILED':'all passed');await b.close();process.exit(bad?1:0);
