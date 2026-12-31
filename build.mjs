// Builds the web app in docs/ from the calendar page (src/calendar.html, taken over unchanged) and the parts around it.
import fs from'node:fs';import crypto from'node:crypto';
const rd=f=>fs.readFileSync(f,'utf8');let h=rd('src/calendar.html');
const swap=(a,b)=>{const n=typeof a=='string'?h.split(a).length-1:(h.match(new RegExp(a.source,a.flags.includes('g')?a.flags:a.flags+'g'))||[]).length;if(n!=1)throw Error(`found ${n} times instead of once: ${a}`);h=h.replace(a,typeof b=='function'?b:()=>b)};
swap(/<meta name="claude:search"[^>]*>\n/,'');
swap('<meta name="viewport" content="width=device-width,initial-scale=1">',`<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex"><meta name="theme-color" content="#ffffff"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Kalender"><meta name="format-detection" content="telephone=no">
<link rel="manifest" href="app.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png">`);
swap(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/,'');
swap('</head>','<link rel="stylesheet" href="shell.css"><script src="config.js"></script><script src="holidays.js"></script><script src="supabase.js"></script><script src="app.js"></script>\n</head>');
swap('<claude-share hidden>','<claude-share>');
swap(/(<button id="share">)<svg.*?<\/svg>/,(_,a)=>a+'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.200" r="3.700"/><path d="M4.800 19.500q.8-5.600 7.200-5.600t7.200 5.600"/></svg>');
swap(/share:'[^']*'(?=[\s\S]*\nde:\{)/,"share:'Account and notifications'");swap(/(\nde:\{[\s\S]*?[,{])share:'[^']*'/,(_,a)=>a+"share:'Konto und Mitteilungen'");
swap("nomic:'The microphone is not available here. Open the calendar in a web browser and allow the microphone.'","nomic:'The microphone is not available. Please allow it for the calendar in your device settings.'");
swap("nomic:'Das Mikrofon ist hier nicht verfügbar. Öffne den Kalender im Browser und erlaube das Mikrofon.'","nomic:'Das Mikrofon ist nicht verfügbar. Bitte erlaube es dem Kalender in den Einstellungen deines Geräts.'");
// recipients and time of a private message go to the database for the notification only; it removes them before saving
swap(".set({at:x.at,c})",".set({at:x.at,c,_push:{to,due:x.due}})");
swap("const hot=window.claude?.hot;","window.fc={guide:openGuide,ask:askMe,me:meId,ready:()=>asked&&privReady};\nconst hot=window.claude?.hot;");
// no names or example entries, neither in the source nor in the published page
swap(/const SAMPLE=(?:null|\{[\s\S]*?\n?\]\});\n/,'const SAMPLE=null;\n');
// the account window looks like the settings window: the same rules, for #af
const like=h.slice(h.indexOf('<style>')+7,h.indexOf('</style>')).split('\n').filter(l=>!l.startsWith('@')).flatMap(l=>l.match(/[^{}]*#cf[^{}]*\{[^{}]*\}/g)||[]).map(r=>r.replaceAll('#cf','#af')).join('\n');
const out={'index.html':h,'app.js':rd('src/shell.js'),'widget.js':rd('src/widget.js'),'holidays.js':rd('src/holidays.js'),'shell.css':like+'\n'+rd('src/shell.css'),'supabase.js':rd('node_modules/@supabase/supabase-js/dist/umd/supabase.js'),
'app.webmanifest':JSON.stringify({name:'Familienkalender',short_name:'Kalender',id:'./',start_url:'./',scope:'./',display:'standalone',background_color:'#e8f5fd',theme_color:'#ffffff',icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]})};
const N='node_modules/@fontsource-variable/nunito/files/nunito-latin',X='node_modules/@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin';
for(const[a,b]of[[N+'-wght-normal.woff2','nunito.woff2'],[N+'-ext-wght-normal.woff2','nunito-ext.woff2'],[X+'-wght-normal.woff2','plex.woff2'],[X+'-ext-wght-normal.woff2','plex-ext.woff2'],...['icon-180.png','icon-192.png','icon-512.png','badge.png'].map(f=>['src/icons/'+f,f])])out[b]=fs.readFileSync(a);
fs.mkdirSync('docs',{recursive:true});
if(!fs.existsSync('docs/config.js'))fs.writeFileSync('docs/config.js',"window.FC={url:'',key:''}\n");
fs.writeFileSync('docs/.nojekyll','');
const s=crypto.createHash('sha256');for(const f in out){s.update(out[f]);fs.writeFileSync('docs/'+f,out[f])}s.update(rd('docs/config.js'));
const v='fk-'+s.digest('hex').slice(0,12);
fs.writeFileSync('docs/sw.js',rd('src/sw.js').replace('%V%',v).replace('%FILES%',JSON.stringify(['./','config.js',...Object.keys(out).filter(f=>!['index.html','widget.js'].includes(f))])));
console.log(v);
