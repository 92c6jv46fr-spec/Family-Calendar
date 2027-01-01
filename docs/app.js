// Login, data, notifications. The calendar page itself stays as it is and gets its data through window.claude.use(...).
(()=>{
const C=window.FC||{},root=document.currentScript.src.replace(/app\.js.*/,''),iOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1);
const alone=matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
const get=k=>{try{return JSON.parse(localStorage.getItem('fc-'+k))}catch{return null}},put=(k,v)=>{try{v===undefined?localStorage.removeItem('fc-'+k):localStorage.setItem('fc-'+k,JSON.stringify(v))}catch{}};
if(!get('lang'))put('lang',/^de/i.test(navigator.language)?'de':'en');
const W={de:{hi:'Schön, dass du da bist',mail:'E-Mail',pw:'Passwort',newpw:'Passwort wählen (mindestens 8 Zeichen)',code:'Einladungscode',go:'Anmelden',join:'Mitmachen',tojoin:'Ich habe einen Code',tologin:'Ich habe schon ein Konto',
bad:'E-Mail oder Passwort stimmt nicht.',net:'Keine Verbindung. Bitte versuche es noch einmal.',e:{short:'Das Passwort braucht mindestens 8 Zeichen.',code:'Dieser Code gilt nicht oder wurde schon benutzt.',exists:'Mit dieser E-Mail gibt es schon ein Konto. Melde dich damit an.',weak:'Bitte wähle ein anderes Passwort.',email:'Diese E-Mail passt nicht.',nofam:'Dieses Konto gehört noch zu keiner Familie.'},
acct:'Konto',me:'Angemeldet als',push:'Mitteilungen',pushtip:'Bei Nachrichten, neuen Einträgen und Erinnerungen, auch wenn der Kalender geschlossen ist',pno:'Mitteilungen sind für diese App ausgeschaltet. Du kannst sie in den Einstellungen deines Geräts wieder erlauben.',phome:'Mitteilungen kommen auf iPhone und iPad erst an, wenn der Kalender auf dem Home-Bildschirm liegt.',pfail:'Das hat nicht geklappt. Bitte versuche es noch einmal.',
daily:'Überblick am Morgen',dailytip:'Sagt dir, was heute ansteht',at:'Uhrzeit',badge:'Die Zahl am App-Symbol zeigt deine ungelesenen Nachrichten.',
wid:'Widget einrichten',wid0:'Das Widget zeigt das heutige Datum und eure nächsten Einträge. Es braucht die kostenlose App Scriptable.',wid1:'Lade <a href="https://apps.apple.com/app/id1405459188" target="_blank" rel="noopener">Scriptable</a> aus dem App Store',wid2:'Tippe unten auf „Text kopieren“',wid3:'Öffne Scriptable, tippe auf das Plus und füge den Text ein. Tippe dann auf „Fertig“',wid4:'Halte den Home-Bildschirm gedrückt, tippe auf „Bearbeiten“ und „Widget hinzufügen“ und wähle Scriptable',wid5:'Halte das neue Widget gedrückt, tippe auf „Widget bearbeiten“ und wähle bei „Script“ den Kalender',widgo:'Text kopieren',widok:'Kopiert. Weiter in Scriptable',widsafe:'Der Text enthält deinen persönlichen Schlüssel, mit dem man eure Einträge lesen kann. Gib ihn nicht weiter.',
invite:'Zum Kalender einladen',forgot:'Neues Passwort für',out:'Abmelden',link:'Dieser Link gilt 7 Tage und für eine Person.',rlink:'Dieser Link gilt 24 Stunden. Damit wählt die Person ein neues Passwort.',share:'Link teilen',copied:'Link kopiert',close:'Schließen',
home:'Als App nutzen',home1:'Tippe unten auf „Teilen“',home2:'Wähle „Zum Home-Bildschirm“',home3:'Öffne den Kalender dort und melde dich einmal an',homego:'Später',itext:'Komm in unseren Familienkalender:',
guide:'So geht’s',fb:'Rückmeldung geben',fbtip:'Was gefällt dir, was stört dich, was fehlt?',fbph:'Schreib einfach drauflos',fbwho:'Wer die App betreibt, sieht deine Nachricht, deinen Namen und deine E-Mail.',fbgo:'Senden',fbok:'Danke für deine Rückmeldung!',fbread:'Rückmeldungen lesen',fbnone:'Noch keine Rückmeldungen.',
about:"Über die App",info:'Über die App und eure Daten',data:'Was passiert mit unseren Daten?',info1:[
['Schön, dass ihr dabei seid','Dieser Kalender ist ein privates Projekt von Christina Hua und wird gerade getestet. Er ist frei von Werbung, und eure Daten werden nicht verkauft.\n\nIhr habt eine Frage oder eine Idee? Schreibt an <a href="mailto:Christina.Hua@hotmail.com">Christina.Hua@hotmail.com</a> oder tippt im Konto (Symbol mit der Person) auf „Rückmeldung geben“.'],
['Was gespeichert wird','Alles, was ihr in den Kalender eintragt: Namen, Termine, Notizen, Listen, Nachrichten, Sprachaufnahmen und Rückmeldungen. Dazu kommen eure <nobr>E-Mail-Adresse</nobr> und euer Passwort, das niemand lesen kann. Wenn ihr Mitteilungen einschaltet, wird auch die Zustelladresse eures Geräts gespeichert.'],
['Wo eure Daten liegen','Euer Kalender liegt in einer Datenbank von Supabase in Frankfurt. Einmal pro Woche wird eine Sicherung in einem privaten Projekt bei Claude (Anthropic) abgelegt.\n\nDie App selbst wird von GitHub geladen, das dabei wie jede Webseite eure Internetadresse sieht. Mitteilungen kommen verschlüsselt über Apple, Google, Mozilla oder Microsoft zu euch.'],
['Wer was sehen kann','Euren Kalender sieht nur eure Familie, andere Familien sehen ihn nicht. Private Nachrichten sehen in der App nur die Personen, die miteinander schreiben.\n\nWer die App betreibt, kann mit Claude als Werkzeug technisch auf alle Daten zugreifen, auch auf private Nachrichten. Das geschieht nur, wenn es für den Betrieb oder zur Hilfe bei einem Problem nötig ist.'],
['Kinder','Ob ein Kind unter 14 Jahren ein eigenes Konto bekommt, entscheiden die Eltern. Im Kalender genügt für Kinder auch ein Spitzname.'],
['Löschen, ändern, nachfragen','Einträge und Nachrichten könnt ihr jederzeit selbst löschen. Möchtet ihr ein Konto oder die ganze Familie löschen, etwas berichtigen oder wissen, was gespeichert ist? Dann schreibt über „Rückmeldung geben“.\n\nIn älteren Sicherungen kann Gelöschtes noch stehen, bis auch sie gelöscht werden. Beschweren könnt ihr euch bei der <a href="https://www.dsb.gv.at" target="_blank" rel="noopener">Datenschutzbehörde</a>.'],
['Während der Testzeit','Es kann vorkommen, dass etwas nicht funktioniert. Notiert wichtige Termine deshalb bitte auch an einem anderen Ort.']],stand:'Stand: 1. Jänner 2027'},
en:{hi:'Good to see you',mail:'Email',pw:'Password',newpw:'Choose a password (at least 8 characters)',code:'Invitation code',go:'Sign in',join:'Join',tojoin:'I have a code',tologin:'I already have an account',
bad:'Email or password is not right.',net:'No connection. Please try again.',e:{short:'The password needs at least 8 characters.',code:'This code is not valid or has been used.',exists:'There is already an account with this email. Please sign in.',weak:'Please choose a different password.',email:'This email does not fit.',nofam:'This account does not belong to a family yet.'},
acct:'Account',me:'Signed in as',push:'Notifications',pushtip:'For messages, new entries and reminders, even when the calendar is closed',pno:'Notifications are turned off for this app. You can allow them again in your device settings.',phome:'On iPhone and iPad, notifications work once the calendar is on the Home Screen.',pfail:'That did not work. Please try again.',
daily:'Morning overview',dailytip:'Tells you what is on today',at:'Time',badge:'The number on the app icon shows your unread messages.',
wid:'Set up the widget',wid0:'The widget shows today’s date and your next entries. It needs the free app Scriptable.',wid1:'Get <a href="https://apps.apple.com/app/id1405459188" target="_blank" rel="noopener">Scriptable</a> from the App Store',wid2:'Tap “Copy text” below',wid3:'Open Scriptable, tap the plus and paste the text. Then tap “Done”',wid4:'Touch and hold the Home Screen, tap “Edit” and “Add Widget”, and choose Scriptable',wid5:'Touch and hold the new widget, tap “Edit Widget” and choose the calendar under “Script”',widgo:'Copy text',widok:'Copied. Continue in Scriptable',widsafe:'The text holds your personal key, which lets anyone read your entries. Do not pass it on.',
invite:'Invite to this calendar',forgot:'New password for',out:'Sign out',link:'This link is valid for 7 days and for one person.',rlink:'This link is valid for 24 hours. It lets the person choose a new password.',share:'Share link',copied:'Link copied',close:'Close',
home:'Use as an app',home1:'Tap “Share” below',home2:'Choose “Add to Home Screen”',home3:'Open the calendar there and sign in once',homego:'Later',itext:'Join our family calendar:',
guide:'How it works',fb:'Give feedback',fbtip:'What do you like, what bothers you, what is missing?',fbph:'Just write what comes to mind',fbwho:'The person who runs the app sees your message, your name and your email.',fbgo:'Send',fbok:'Thank you for your feedback!',fbread:'Read feedback',fbnone:'No feedback yet.',
about:"About the app",info:'About the app and your data',data:'What happens to our data?',info1:[
['Lovely to have you here','This calendar is a private project by Christina Hua and is being tested at the moment. It is free of ads, and your data is not sold.\n\nDo you have a question or an idea? Write to <a href="mailto:Christina.Hua@hotmail.com">Christina.Hua@hotmail.com</a> or tap “Give feedback” in the account window (person symbol).'],
['What is stored','Everything you add to the calendar: names, entries, notes, lists, messages, voice recordings and feedback. Your email address and your password are stored too, the password in a form nobody can read. If you turn on notifications, the delivery address of your device is also stored.'],
['Where your data is kept','Your calendar is kept in a Supabase database in Frankfurt. Once a week a backup is saved in a private project with Claude (Anthropic).\n\nThe app itself is loaded from GitHub, which sees your internet address like any website does. Notifications reach you encrypted through Apple, Google, Mozilla or Microsoft.'],
['Who can see what','Only your family sees your calendar, other families do not. In the app, private messages are only visible to the people writing to each other.\n\nThe person who runs the app, with Claude as a tool, is technically able to access all data, private messages included. That only happens when it is needed to run the app or to help with a problem.'],
['Children','Parents decide whether a child under 14 gets an account. In the calendar, a nickname is enough for children, too.'],
['Deleting, changing, asking','You can delete entries and messages yourself at any time. Would you like to delete an account or the whole family, correct something or find out what is stored? Then write through “Give feedback”.\n\nOlder backups may still contain deleted items until they are deleted as well. You can complain to the <a href="https://www.dsb.gv.at" target="_blank" rel="noopener">Austrian data protection authority</a>.'],
['During the test','Something may not work now and then. Please note important dates in another place, too.']],stand:'As of 1 January 2027'}};
const w=k=>(W[get('lang')]||W.de)[k],esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),$=i=>document.getElementById(i);
const sb=supabase.createClient(C.url,C.key,{auth:{storageKey:'fc-login',detectSessionInUrl:false}});
const server=async b=>{const r=await fetch(C.url+'/functions/v1/family',{method:'POST',headers:{'Content-Type':'application/json',apikey:C.key},body:JSON.stringify(b)});return r.json()};

// ---- copy of the data on this device, so the calendar opens at once and can be read without a connection ----
let uid=null,idb=null;
const box=()=>idb??=new Promise((ok,no)=>{const r=indexedDB.open('fc',1);r.onupgradeneeded=()=>r.result.createObjectStore('c');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const cache=async(mode,f)=>{try{const s=(await box()).transaction('c',mode).objectStore('c');return await new Promise((ok,no)=>{const r=f(s);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}catch{return null}};

// ---- one folder of documents: asks only for what changed since last time ----
const cols={};
const fail=e=>{throw{code:'unavailable',message:e?.message||''}};
function folder(name){return cols[name]??=(()=>{
  const c={name,rows:new Map,rev:0,fresh:false,subs:new Set,again:false,busy:null};
  const snap=cached=>{const docs=[...c.rows].sort((a,b)=>a[0]<b[0]?-1:1).map(([id,data])=>({id,exists:true,data:()=>data,metadata:{fromCache:cached,hasPendingWrites:false}}));return{docs,size:docs.length,empty:!docs.length,metadata:{fromCache:cached,hasPendingWrites:false}}};
  c.tell=()=>{for(const f of c.subs)f(snap(!c.fresh))};
  c.apply=l=>{for(const d of l){d.data?c.rows.set(d.id,d.data):c.rows.delete(d.id)}};
  c.save=()=>cache('readwrite',s=>s.put({rows:[...c.rows],rev:c.rev},uid+'/'+name));
  c.load=(async()=>{const x=await cache('readonly',s=>s.get(uid+'/'+name));if(x&&!c.fresh){c.rows=new Map(x.rows);c.rev=x.rev;if(c.rows.size)c.tell()}})();
  c.pull=()=>{if(c.busy){c.again=true;return c.busy}return c.busy=(async()=>{await c.load;let news=!c.fresh;
    do{c.again=false;for(;;){const{data,error}=await sb.from('docs').select('id,data,rev').eq('col',name).gt('rev',c.rev).order('rev').limit(500);if(error)throw error;
      if(data.length){c.apply(data);c.rev=data.at(-1).rev;news=true}if(data.length<500)break}}while(c.again);
    c.fresh=true;if(news){c.tell();c.save()}})().catch(e=>{console.warn('pull',name,e?.message)}).finally(()=>{c.busy=null})};
  return c})()}
const watched=()=>Object.values(cols).filter(c=>c.subs.size);
// compares the numbers of all folders and fetches those that moved on
let syncing=null;
const sync=()=>syncing??=(async()=>{const{data}=await sb.from('pulse').select('col,rev');if(!data)return;const r=Object.fromEntries(data.map(x=>[x.col,x.rev]));await Promise.all(watched().filter(c=>!c.fresh||(r[c.name]||0)>c.rev).map(c=>c.pull()))})().catch(()=>{}).finally(()=>{syncing=null});
const split=p=>{const i=p.lastIndexOf('/');return[p.slice(0,i),p.slice(i+1)]};
async function write(p,data){const[col,id]=split(p),{error}=await sb.from('docs').upsert({col,id,data},{onConflict:'family,col,id'});if(error)fail(error);
  const c=cols[col];if(c?.subs.size)c.pull()}
const db={
  doc:p=>({set:d=>write(p,d),delete:()=>write(p,null),
    get:async()=>{const[col,id]=split(p),{data,error}=await sb.from('docs').select('data').eq('col',col).eq('id',id).maybeSingle();if(error)fail(error);return{id,exists:!!data?.data,data:()=>data?.data??undefined}}}),
  collection:p=>({onSnapshot(f){const c=folder(p);c.subs.add(f);if(c.fresh||c.rows.size)queueMicrotask(()=>c.subs.has(f)&&c.tell());c.pull();return()=>c.subs.delete(f)}})};
function live(){
  sb.channel('family').on('postgres_changes',{event:'*',schema:'public',table:'pulse'},x=>{const c=cols[x.new?.col];if(c?.subs.size&&x.new.rev>c.rev)c.pull()}).subscribe(s=>{if(s=='SUBSCRIBED')sync()});
  const back=()=>{if(document.visibilityState=='visible'){sync();renew()}};
  document.addEventListener('visibilitychange',back);addEventListener('online',back);addEventListener('pageshow',back);setInterval(back,45e3)}

// ---- a new version of the calendar is taken over as soon as nobody is in the middle of something ----
let reg=null,looked=Date.now();
const calm=()=>!document.querySelector('dialog[open]')&&!document.activeElement?.matches?.('input,textarea');
const renew=()=>{if(reg&&Date.now()-looked>9e5){looked=Date.now();reg.update().catch(()=>{})}};
if('serviceWorker'in navigator){const had=!!navigator.serviceWorker.controller;reg=null;
  navigator.serviceWorker.register(root+'sw.js',{updateViaCache:'none'}).then(r=>{reg=r}).catch(()=>{});
  let due=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)due=true;go()});const go=()=>{if(due&&calm()){due=false;location.reload()}};setInterval(go,5e3)}

// ---- notifications ----
const canPush=()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const sub=async()=>canPush()?(await(await navigator.serviceWorker.ready).pushManager.getSubscription()):null;
let told='';
async function savePush(s){const j=s.toJSON(),a={endpoint:s.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,lang:get('lang'),shared:!!get('shared')},k=JSON.stringify(a);if(k==told)return;const{error}=await sb.rpc('save_push',a);if(error)throw error;told=k}
async function pushOn(){
  if(await Notification.requestPermission()!='granted')return'pno';
  try{const{key}=await server({do:'key'}),m=(await navigator.serviceWorker.ready).pushManager;let s=await m.getSubscription();
    if(s&&s.options?.applicationServerKey&&btoa(String.fromCharCode(...new Uint8Array(s.options.applicationServerKey)))!=btoa(String.fromCharCode(...bytes(key)))){await s.unsubscribe();s=null}
    s??=await m.subscribe({userVisibleOnly:true,applicationServerKey:bytes(key)});await savePush(s);put('push',true);return''}catch(e){console.warn('push',e);return'pfail'}}
async function pushOff(){const s=await sub().catch(()=>null);put('push',false);told='';if(s){await sb.rpc('drop_push',{endpoint:s.endpoint});await s.unsubscribe().catch(()=>{})}}
// keeps language and "shared device" up to date, and renews a subscription the device has dropped
const pushKeep=async()=>{if(!uid||!get('push')||!canPush()||Notification.permission!='granted')return;try{const s=await sub();s?await savePush(s):await pushOn()}catch{}};

// ---- login window ----
let entered;const inside=new Promise(ok=>entered=ok);
const LOGO=()=>`<img src="${root}icon-192.png" width="84" height="84" alt="">`;
const invited=()=>(/[#&]code=([0-9A-Fa-f-]+)/.exec(location.hash)||[])[1]||'';
function gate(mode,note){
  const g=$('gate'),join=mode=='join',keep=$('g-mail')?.value||'';
  g.innerHTML=`<form method="dialog" id="gf">${LOGO()}<h2>${w('hi')}</h2>
<label><span>${w('mail')}</span><input id="g-mail" type="email" autocomplete="username" autocapitalize="none" required value="${esc(keep)}"></label>
<label><span>${w(join?'newpw':'pw')}</span><input id="g-pw" type="password" autocomplete="${join?'new':'current'}-password" required${join?' minlength="8"':''}></label>
${join?`<label><span>${w('code')}</span><input id="g-code" autocomplete="off" autocapitalize="characters" required value="${esc(invited())}"></label>`:''}
<p class="err" id="g-err" role="alert"${note?'':' hidden'}>${esc(note||'')}</p>
<button class="main" id="g-go">${w(join?'join':'go')}</button><button type="button" class="plain" id="g-alt">${w(join?'tologin':'tojoin')}</button><button type="button" class="plain small" id="g-info">${w('data')}</button></form>`;
  $('g-info').onclick=()=>info();
  $('g-alt').onclick=()=>gate(join?'login':'join');
  $('gf').onsubmit=async e=>{e.preventDefault();const say=x=>{$('g-err').textContent=x;$('g-err').hidden=!x},b=$('g-go'),email=$('g-mail').value.trim(),password=$('g-pw').value;say('');b.disabled=true;
    try{if(join){const r=await server({do:'join',email,password,code:$('g-code').value});if(r.error){say(w('e')[r.error]||w('net'));return}history.replaceState(null,'',location.pathname)}
      const{error}=await sb.auth.signInWithPassword({email,password});if(error){say(w(error.status==400?'bad':'net'));return}
      await enter()}catch{say(w('net'))}finally{if(b.isConnected)b.disabled=false}};
  if(!g.open)g.showModal();if(matchMedia('(hover:hover)').matches)$('g-mail').focus()}
async function enter(){
  const{data:{session}}=await sb.auth.getSession();if(!session)return gate(invited()?'join':'login');
  if(!get('in')){const{data,error}=await sb.rpc('family_info');if(error)return gate('login',w('net'));if(!data){await sb.auth.signOut({scope:'local'});return gate('login',w('e').nofam)}put('in',session.user.id)}
  uid=session.user.id;if($('gate').open)$('gate').close();
  sb.auth.onAuthStateChange((ev,s)=>{if(ev=='SIGNED_OUT'||(s&&s.user.id!=uid)){put('in');location.reload()}});
  live();entered(true);welcome();askLogins()}
async function leave(){await pushOff().catch(()=>{});await cache('readwrite',s=>s.clear());navigator.clearAppBadge?.().catch(()=>{});for(const k of['in','push','asked'])put(k);await sb.auth.signOut({scope:'local'});location.reload()}

// ---- the first visit: who are you, home screen, notifications ----
async function welcome(){
  for(let i=0;i<40&&!(window.fc?.ready()&&cols.people?.fresh&&cols.members?.fresh);i++)await new Promise(r=>setTimeout(r,500));
  pushKeep();if(!window.fc||get('shared'))return;
  if(!fc.me()&&cols.members?.rows.size&&calm())await fc.ask();
  if(iOS&&!alone&&!get('homeseen')){put('homeseen',true);return homeTip()}
  if(canPush()&&get('push')==null&&!get('asked')&&Notification.permission=='default'&&(alone||!iOS)){put('asked',true);await openAcct();
    // the first time, the guide follows once this window is closed
    if($('acct').open)$('acct').addEventListener('close',()=>setTimeout(()=>{if(calm())fc.guide()},300),{once:true})}}
const X='<button class="x" aria-label="'+'%'+'"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/></svg></button>',top=h=>`<h2 tabindex="-1" autofocus>${h}${X.replace('%',w('close'))}</h2>`;
// submits the form of the window, which closes it
const OK='<div class="acts"><button class="main" id="a-ok">OK</button></div>';
const sheet=h=>{const d=$('acct');$('af').innerHTML=h;if(!d.open&&!document.querySelector('dialog[open]'))d.showModal()};
const SHARE='<svg class="sh" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 12.500V3M6.700 6L10 2.800 13.300 6M4 10.500v4.300q0 1.900 1.900 1.900h8.200q1.900 0 1.900-1.900v-4.300" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const homeTip=()=>sheet(`${top(w('home'))}<ol class="steps"><li>${w('home1')} ${SHARE}</li><li>${w('home2')}</li><li>${w('home3')}</li></ol><div class="acts"><button class="main">${w('homego')}</button></div>`);
// ---- number on the app icon: today's entries and unread messages ----
let last=[0,0],shownN=null;
const count=()=>{if(!navigator.setAppBadge)return;const n=last[1];(n?navigator.setAppBadge(n):navigator.clearAppBadge()).catch(()=>{});shownN=n};
window.fcBadge=(ready,today,unread)=>{if(!ready||!uid)return;const u=last[1]!=unread;last=[today,unread];if(u||shownN===null)cache('readwrite',s=>s.put(unread,'unread'));if(shownN!==unread)count()};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible'&&shownN!==null)count()});

// ---- widget: a short text for the app Scriptable, with a key of its own that can only read the next entries ----
async function widget(){
  sheet(`${top(w('wid'))}<p class="hint">${w('wid0')}</p><ol class="steps">${[1,2,3,4,5].map(i=>`<li>${w('wid'+i)}</li>`).join('')}</ol><div class="acts"><button type="button" class="main" id="a-copy" disabled>${w('widgo')}</button></div><p class="hint">${w('widsafe')}</p>`);
  const b=$('a-copy'),{data:key,error}=await sb.rpc('make_widget');if(!b.isConnected)return;if(error){b.textContent=w('net');return}
  const text=`// ${get('lang')=='en'?'Family calendar':'Familienkalender'}\nconst FC=${JSON.stringify({url:C.url+'/functions/v1/family',key,page:root,lang:get('lang')||'de'})};\nconst fm=FileManager.local(),f=fm.joinPath(fm.libraryDirectory(),'familienkalender.js');let code='';\ntry{const r=new Request(FC.page+'widget.js?'+Date.now());r.timeoutInterval=8;code=await r.loadString();if(!code.startsWith('// widget'))throw 0;fm.writeString(f,code)}catch(e){code=fm.fileExists(f)?fm.readString(f):''}\nconst Run=Object.getPrototypeOf(async function(){}).constructor;\nawait new Run('FC',code)(FC);\nScript.complete();\n`;
  b.disabled=false;b.onclick=async()=>{try{await navigator.clipboard.writeText(text);b.textContent=w('widok')}catch{b.textContent=w('pfail')}}}
// ---- what happens to the data, also before signing in; and a word to the person who runs the app ----
const page=h=>{const d=$('acct');$('af').innerHTML=h;if(!d.open)d.showModal();$('af').scrollTop=0;$('af').querySelector('h2')?.focus()};
const info=()=>page(`${top(w("about"))}<div class="about">${w('info1').map(([h,t])=>`<section><h3>${h}</h3>${t.split('\n\n').map(x=>`<p>${x}</p>`).join('')}</section>`).join('')}<p class="hint">${w('stand')}</p></div>${OK}`);
function feedback(){
  page(`${top(w('fb'))}<label class="tell"><span>${w('fbtip')}</span><textarea id="a-say" rows="6" maxlength="4000" placeholder="${w('fbph')}"></textarea></label><p class="hint" id="a-fw">${w('fbwho')}</p><div class="acts"><button type="button" class="main" id="a-send" disabled>${w('fbgo')}</button></div>`);
  const t=$('a-say'),b=$('a-send');t.oninput=()=>{b.disabled=!t.value.trim()};
  b.onclick=async()=>{b.disabled=true;const{error}=await sb.rpc('send_feedback',{body:t.value}).then(x=>x,e=>({error:e}));if(!b.isConnected)return;
    if(error){$('a-fw').textContent=w('pfail');b.disabled=false;return}
    page(`${top(w('fb'))}<p class="thanks">${w('fbok')}</p><div class="acts"><button class="main">${w('close')}</button></div>`)}}
const readFeedback=l=>page(`${top(w('fbread'))}${l.length?`<div class="about">${l.map(x=>`<section><h3>${esc(x.name||x.email)}</h3><small>${esc(new Date(x.at).toLocaleString(get('lang')=='en'?'en-GB':'de-AT',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}))} · ${esc(x.email)}</small><p>${esc(x.body)}</p></section>`).join('')}</div>`:`<p class="hint">${w('fbnone')}</p>`}${OK}`);
async function openAcct(){
  const{data:{session}}=await sb.auth.getSession(),on=!!get('push')&&canPush()&&Notification.permission=='granted'&&!!await sub().catch(()=>null);
  sheet(`${top(w('acct'))}<div class="rows"><div class="row"><span>${w('me')}<small>${esc(session?.user.email)}</small></span></div>
<label class="row check"><span>${w('push')}<small id="a-tip">${w(!canPush()&&iOS&&!alone?'phome':'pushtip')}</small></span><input type="checkbox" id="a-push"${on?' checked':''}${canPush()?'':' disabled'}></label><label class="row check" id="a-dr" hidden><span>${w('daily')}<small>${w('dailytip')}</small></span><input type="checkbox" id="a-daily"></label><div class="row" id="a-tr" hidden><span>${w('at')}</span><span class="v"><i></i><input type="text" readonly inputmode="none" autocomplete="off" aria-haspopup="dialog" data-when="time" id="a-time" aria-label="${w('daily')}, ${w('at')}" value="07:00"></span></div>${iOS?`<button type="button" class="row" id="a-wid" hidden><span>${w('wid')}</span><span class="val">›</span></button>`:''}</div><p class="hint" id="a-bh"${on?'':' hidden'}>${w('badge')}</p>
<div class="rows" id="a-help"><button type="button" class="row" id="a-guide"><span>${w('guide')}</span><span class="val">›</span></button><button type="button" class="row" id="a-fb"><span>${w('fb')}</span><span class="val">›</span></button><button type="button" class="row" id="a-info"><span>${w('info')}</span><span class="val">›</span></button></div>
<div class="acts quiets"><button type="button" class="quiet" id="a-out">${w('out')}</button></div>${OK}`);
  $('a-push').onchange=async e=>{const b=e.target;b.disabled=true;let r='';if(b.checked){r=await pushOn();if(r)b.checked=false}else await pushOff();b.disabled=false;if($('a-bh')){$('a-bh').hidden=!b.checked;morn()}if(b.checked)count();if($('a-tip'))$('a-tip').textContent=w(r||'pushtip')};
  $('a-guide').onclick=()=>{$('acct').close();fc.guide()};$('a-fb').onclick=feedback;$('a-info').onclick=info;
  sb.rpc('read_feedback').then(({data})=>{const h=$('a-help');if(!data||!h||$('a-fbs'))return;h.insertAdjacentHTML('beforeend',`<button type="button" class="row" id="a-fbs"><span>${w('fbread')}</span><span class="val">${data.length} ›</span></button>`);$('a-fbs').onclick=()=>readFeedback(data)},()=>{});
  $('a-out').onclick=leave;if($('a-wid'))$('a-wid').onclick=widget;
  // the overview comes at any time of the day the person likes; the wheel on the iPhone reports every step, so wait until it rests
  const dd=$('a-daily'),tm=$('a-time');let known=false,saved='',rest;
  const morn=()=>{if(!dd.isConnected)return;$('a-dr').hidden=!$('a-push').checked||!known;$('a-tr').hidden=$('a-dr').hidden||!dd.checked;tm.previousElementSibling.textContent=tm.value};
  const keep=async()=>{const{data,error}=await sb.rpc('my_morning',{t:dd.checked?tm.value:''});if(!dd.isConnected)return;if(error){dd.checked=!!saved;if(saved)tm.value=saved}else saved=data||'';morn()};
  sb.rpc('my_morning',{}).then(({data,error})=>{if(error||!dd.isConnected)return;known=true;saved=data||'';dd.checked=!!saved;if(saved)tm.value=saved;morn();if($('a-wid'))$('a-wid').hidden=false});
  dd.onchange=()=>{morn();keep()};tm.onchange=()=>{morn();clearTimeout(rest);rest=setTimeout(keep,300)};}

// ---- whoever set up the family lets others in or gives them a new password: two rows in the settings, next to the people of the family ----
let logins=null;
const link=async(who,title)=>{page(`${top(title)}<div id="a-link"></div>`);const{data:c,error}=await sb.rpc('make_code',who?{who}:{}).then(x=>x,e=>({error:e}));if(!$('a-link'))return;if(error){$('a-link').innerHTML=`<p class="hint">${w('net')}</p>`;return}
  const url=location.origin+location.pathname+'#code='+c.replace(/(.{4})(?=.)/g,'$1-');
  $('a-link').innerHTML=`<p class="link">${esc(url)}</p><p class="hint">${w(who?'rlink':'link')}</p><div class="acts"><button type="button" class="main" id="a-go">${w('share')}</button></div>`;
  $('a-go').onclick=async()=>{if(navigator.share)try{await navigator.share({text:who?'':w('itext'),url});return}catch(e){if(e.name=='AbortError')return}try{await navigator.clipboard.writeText(url);$('a-go').textContent=w('copied')}catch{}}};
const drawLogins=box=>{if(!logins?.owner){box.innerHTML='';return}
  box.innerHTML=`<div class="rows"><button type="button" class="row" id="a-inv"><span>${w('invite')}</span><span class="val">${SHARE}</span></button><label class="row"><span>${w('forgot')}</span><select id="a-re" aria-label="${w('forgot')}"><option value=""></option>${logins.logins.map(x=>`<option value="${esc(x.id)}">${esc(x.email)}</option>`).join('')}</select></label></div>`;
  $('a-inv').onclick=()=>link('',w('invite'));$('a-re').onchange=e=>{const v=e.target.value;if(v){const n=e.target.selectedOptions[0].text;e.target.value='';link(v,`${w('forgot')}<small>${esc(n)}</small>`)}}};
const askLogins=async()=>{const{data}=await sb.rpc('family_info').then(x=>x,()=>({}));const news=data&&JSON.stringify(data)!=JSON.stringify(logins);if(data)logins=data;return news};
// what is known shows at once, so nothing jumps; it is redrawn only if something changed
window.fcLogins=async box=>{drawLogins(box);if(uid&&await askLogins()&&box.isConnected&&!box.contains(document.activeElement))drawLogins(box)};

window.claude={use:async n=>{await inside;return n=='db'?db:n=='user'?{id:async()=>uid}:null}};
document.addEventListener('DOMContentLoaded',()=>{
  document.body.insertAdjacentHTML('beforeend','<dialog id="gate"></dialog><dialog id="acct"><form id="af" method="dialog"></form></dialog>');
  $('gate').oncancel=e=>e.preventDefault();$('gate').addEventListener('close',()=>{if(!uid)gate('login')});$('share').onclick=openAcct;
  // "shared device" and language are set in the calendar's own settings
  document.addEventListener('change',e=>{if(e.target.id=='sharedev'||e.target.id=='lang')setTimeout(pushKeep,300)});
  $('acct').addEventListener('close',()=>{$('af').innerHTML=''});
  enter().catch(()=>gate('login',w('net')))});
})();
