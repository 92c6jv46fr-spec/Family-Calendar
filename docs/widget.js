// widget for the app Scriptable; the text people paste there loads this file, so it can be improved without pasting again
const de=FC.lang!='en',C=(h,a)=>new Color(h,a==null?1:a),INK=C('#454b60'),SOFT=C('#666d82'),R=(s,w)=>w=='bold'?Font.boldRoundedSystemFont(s):w=='light'?Font.lightRoundedSystemFont(s):w=='semi'?Font.semiboldRoundedSystemFont(s):Font.mediumRoundedSystemFont(s);
const fm=FileManager.local(),file=fm.joinPath(fm.libraryDirectory(),'familienkalender.json');
let data=null,gone=false;
try{const r=new Request(FC.url);r.method='POST';r.headers={'Content-Type':'application/json'};r.body=JSON.stringify({do:'widget',key:FC.key});r.timeoutInterval=10;const x=await r.loadJSON();if(x&&x.days){data=x;fm.writeString(file,JSON.stringify(x))}else if(x&&x.error=='key')gone=true}catch(e){}
if(!data&&!gone&&fm.fileExists(file))try{data=JSON.parse(fm.readString(file))}catch(e){}
const now=new Date(),iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),day=iso(now),loc=de?'de-AT':'en-GB';
const say=(d,o)=>d.toLocaleDateString(loc,o),at=s=>{const p=s.split('-');return new Date(+p[0],p[1]-1,+p[2],12)};
const days=(data?data.days:[]).filter(x=>x.d>=day),today=(days.find(x=>x.d==day)||{list:[]}).list,hm=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
// what is still to come today, then the first entries of the days after
const open=today.filter(e=>!e.start||(e.end||e.start)>hm),later=days.filter(x=>x.d>day).flatMap(x=>x.list.filter(e=>!e.long).map(e=>({...e,d:x.d})));
const none=gone?(de?'Bitte neu einrichten':'Please set up again'):!data?(de?'Keine Verbindung':'No connection'):(de?'Heute frei':'Free today'),many=today.length+' '+(today.length==1?(de?'Eintrag':'entry'):(de?'Einträge':'entries'));
const w=new ListWidget(),fam=config.widgetFamily||'medium';w.url=FC.page;
// shortly after midnight at the latest, so the date is right
const night=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,0,1);w.refreshAfterDate=new Date(Math.min(night.getTime(),now.getTime()+20*6e4));
// only the large widget has room for the end as well
const hours=e=>e.start&&fam=='large'&&e.end?e.start+'–'+e.end:e.start;
const row=(box,e,size)=>{const s=box.addStack();s.centerAlignContent();s.spacing=6;const bars=s.addStack();bars.spacing=1;
  for(const c of(e.who.length?e.who:['#ffe08a']).slice(0,4)){const b=bars.addStack();b.size=new Size(e.who.length>1?3:4,size+3);b.backgroundColor=C(/^#[0-9a-f]{6}$/i.test(c)?c:'#cbe6fa');b.cornerRadius=1.5}
  const lead=e.d?say(at(e.d),{weekday:'short'}).replace('.','')+(e.start?' '+hours(e):''):hours(e);if(lead){const t=s.addText(lead);t.font=R(size-2);t.textColor=SOFT;t.lineLimit=1}
  const t=s.addText(e.title||'');t.font=R(size,'semi');t.textColor=INK;t.lineLimit=1;s.addSpacer()};
const tile=(box,big)=>{const mid=f=>{const s=box.addStack();s.addSpacer();f(s);s.addSpacer()};
  mid(s=>{const p=s.addStack();p.backgroundColor=C('#ffe7de');p.cornerRadius=11;p.setPadding(3,12,3,12);const t=p.addText(say(now,{weekday:'long'}));t.font=R(12);t.textColor=C('#a9512f');t.lineLimit=1;t.minimumScaleFactor=.7});
  mid(s=>{const t=s.addText(String(now.getDate()));t.font=R(big,'light');t.textColor=INK});
  mid(s=>{const t=s.addText(say(now,{month:'long'}));t.font=R(14,'semi');t.textColor=INK});
  // how many entries today has: the app icon itself can only carry the number of unread messages
  if(fam!='small'&&today.length&&data){box.addSpacer(3);mid(s=>{const t=s.addText(many);t.font=R(11);t.textColor=SOFT;t.lineLimit=1})}};
if(fam.startsWith('accessory')){
  const next=open.find(e=>e.start)||open[0]||later[0];
  if(fam=='accessoryCircular'){w.addAccessoryWidgetBackground=true;const a=w.addText(String(now.getDate()));a.font=R(22,'bold');a.centerAlignText();const b=w.addText(today.length?'● '+today.length:say(now,{weekday:'short'}).replace('.',''));b.font=R(10);b.centerAlignText()}
  else if(fam=='accessoryInline')w.addText(next?((next.d?say(at(next.d),{weekday:'short'})+' ':'')+(next.start?next.start+' ':'')+next.title):none);
  else{const h=w.addText(say(now,{weekday:'short',day:'numeric',month:'short'})+(today.length?' · '+many:''));h.font=R(12);h.lineLimit=1;for(const e of[...open,...later].slice(0,2)){const t=w.addText((e.d?say(at(e.d),{weekday:'short'})+' ':'')+(e.start?e.start+' ':'')+e.title);t.font=R(14,'semi');t.lineLimit=1}if(!open.length&&!later.length)w.addText(none).font=R(14,'semi')}
}else{
  const g=new LinearGradient();g.colors=[C('#e3f1fc'),C('#ffffff')];g.locations=[0,1];w.backgroundGradient=g;
  if(fam=='small'){w.setPadding(12,12,12,12);w.addSpacer();tile(w,50);w.addSpacer(6);const s=w.addStack();s.addSpacer();const t=s.addText(today.length&&data?many:none);t.font=R(12);t.textColor=SOFT;t.lineLimit=1;t.minimumScaleFactor=.7;s.addSpacer();w.addSpacer()}
  else{const large=fam!='medium';w.setPadding(14,14,14,16);const all=w.addStack();all.spacing=16;if(large)all.layoutVertically();else all.centerAlignContent();
    const l=all.addStack();l.layoutVertically();l.backgroundColor=C('#ffffff');l.cornerRadius=18;l.setPadding(10,8,10,8);if(!large)l.size=new Size(116,0);tile(l,large?46:44);
    const r=all.addStack();r.layoutVertically();r.spacing=large?8:6;const max=large?6:4,now1=open.slice(0,max);
    const head=x=>{const t=r.addText(x);t.font=R(12);t.textColor=SOFT};
    if(now1.length)for(const e of now1)row(r,e,large?15:14);else head(none);
    const rest=later.slice(0,Math.max(0,max-Math.max(now1.length,1)-1));if(rest.length&&data){head(de?'Demnächst':'Coming up');for(const e of rest)row(r,e,large?15:14)}
    w.addSpacer()}}
if(config.runsInWidget)Script.setWidget(w);else await w.presentMedium();
