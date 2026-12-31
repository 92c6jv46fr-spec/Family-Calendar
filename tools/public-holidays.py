# Writes src/holidays.js: statutory public holidays 2026-2036, from the Python package "holidays" (MIT licence), names in German and English.
# Run once a year, because laws change:  pip install -U holidays && python tools/public-holidays.py
# Switzerland comes from the federal list of the cantons (Bundesamt für Justiz, kant-feiertage.pdf): statutory days and days treated as such.
import holidays,json,re,sys,warnings
from datetime import date,timedelta as td
warnings.filterwarnings('ignore')
YEARS=range(2026,2037)
C='AT DE CH LI LU IT FR ES PT NL BE GB IE DK SE NO FI IS PL CZ SK HU SI HR RO BG GR CY MT EE LV LT RS TR US CA AU NZ'.split()
NATIVE={'AT','DE','CH','LI','LU','BE','PL'}   # the package has these in German
REG={'DE':'BW BY BE BB HB HH HE MV NI NW RP SL SN ST SH TH'.split(),'GB':'ENG SCT WLS NIR'.split(),'CA':'AB BC MB NB NL NS NT NU ON PE QC SK YT'.split(),'AU':'ACT NSW NT QLD SA TAS VIC WA'.split()}
DE={"New Year's Day":'Neujahr','Epiphany':'Heilige Drei Könige','Good Friday':'Karfreitag','Easter Saturday':'Ostersamstag','Holy Saturday':'Karsamstag','Easter Sunday':'Ostersonntag','Easter':'Ostern','Easter Monday':'Ostermontag','Labour Day':'Tag der Arbeit','Labor Day':'Tag der Arbeit','May Day':'Tag der Arbeit','Early May Bank Holiday':'Bankfeiertag im Mai','Ascension Day':'Christi Himmelfahrt','Pentecost':'Pfingsten','Pentecost Monday':'Pfingstmontag','Corpus Christi':'Fronleichnam','Assumption Day':'Mariä Himmelfahrt',"All Saints' Day":'Allerheiligen',"All Souls' Day":'Allerseelen','Immaculate Conception':'Mariä Empfängnis','Christmas Eve':'Heiligabend','Christmas Day':'Weihnachten','Second Day of Christmas':'Zweiter Weihnachtstag',"Saint Stephen's Day":'Stephanstag','Boxing Day':'Zweiter Weihnachtstag',"New Year's Eve":'Silvester','Maundy Thursday':'Gründonnerstag','National Day':'Nationalfeiertag','Republic Day':'Tag der Republik','Independence Day':'Unabhängigkeitstag','Constitution Day':'Tag der Verfassung','Liberation Day':'Tag der Befreiung','Freedom Day':'Tag der Freiheit','Victory Day':'Tag des Sieges','Armistice Day':'Tag des Waffenstillstands','Statehood Day':'Tag der Staatlichkeit','Reformation Day':'Reformationstag',"Women's Day":'Frauentag',"Mother's Day":'Muttertag',"Father's Day":'Vatertag',"Children's Day":'Kindertag','Midsummer Eve':'Mittsommerabend','Midsummer Day':'Mittsommertag','Remembrance Day':'Gedenktag',
"Saint Francis of Assisi":'Heiliger Franz von Assisi','Day of Portugal':'Portugal-Tag','Restoration of Independence Day':'Tag der Wiederherstellung der Unabhängigkeit',"King's Day":'Königstag','Spring Bank Holiday':'Bankfeiertag im Frühling','Late Summer Bank Holiday':'Bankfeiertag im August','Summer Bank Holiday':'Bankfeiertag im August','World Cup bank holiday':'Bankfeiertag zur Fußball-WM','Battle of the Boyne':'Jahrestag der Schlacht am Boyne','New Year Holiday':'Neujahrsfeiertag',"Saint Andrew's Day":'Andreastag',"Saint Patrick's Day":'St. Patrick’s Day',"Saint Brigid's Day":'Brigidtag','May Bank Holiday':'Bankfeiertag im Mai','June Bank Holiday':'Bankfeiertag im Juni','August Bank Holiday':'Bankfeiertag im August','October Bank Holiday':'Bankfeiertag im Oktober',
'First Day of Summer':'Erster Sommertag','Commerce Day':'Tag des Handels','Czech State Restoration Day':'Tag der Erneuerung des tschechischen Staates','Saints Cyril and Methodius Day':'Tag der Heiligen Kyrill und Method','Jan Hus Day':'Jan-Hus-Tag','Czech Statehood Day':'Tag der tschechischen Staatlichkeit','Czechoslovak State Day':'Tag der Entstehung der Tschechoslowakei','Struggle for Freedom and Democracy Day':'Tag des Kampfes für Freiheit und Demokratie','Slovak Republic Day':'Tag der Entstehung der Slowakischen Republik','Day of Victory over Fascism':'Tag des Sieges über den Faschismus','Slovak National Uprising Anniversary':'Jahrestag des Slowakischen Nationalaufstands','Day of Our Lady of the Seven Sorrows':'Fest der Sieben Schmerzen Mariens','State Foundation Day':'Tag der Staatsgründung',
"Prešeren Day":'Prešeren-Tag','Day of Uprising Against Occupation':'Tag des Widerstands gegen die Besatzung','Day of Remembrance for the Dead':'Allerheiligen','Independence and Unity Day':'Tag der Unabhängigkeit und Einheit','Anti-Fascist Struggle Day':'Tag des antifaschistischen Kampfes','Victory and Homeland Thanksgiving Day':'Tag des Sieges und der heimatlichen Dankbarkeit',
'Saint John the Baptist':'Johannes der Täufer','Unification of the Romanian Principalities Day':'Tag der Vereinigung der rumänischen Fürstentümer','Dormition of the Mother of God':'Mariä Entschlafung',"Saint George's Day":'Georgstag','Day of Slavonic Alphabet and Bulgarian Culture':'Tag des kyrillischen Alphabets und der bulgarischen Kultur','Unification Day':'Tag der Vereinigung','Green Monday':'Reiner Montag','Ohi Day':'Ochi-Tag','Glorifying Mother of God':'Zweiter Weihnachtstag','Greek Independence Day':'Griechischer Unabhängigkeitstag','Cyprus National Day':'Zyprischer Nationalfeiertag','Cyprus Independence Day':'Zyprischer Unabhängigkeitstag','Day After Christmas':'Zweiter Weihnachtstag',
"Feast of Saint Paul's Shipwreck":'Schiffbruch des Heiligen Paulus',"Saint Joseph's Day":'Josefstag','Sette Giugno':'Sette Giugno','Saints Peter and Paul':'Peter und Paul','Independence Restoration Day':'Tag der Wiederherstellung der Unabhängigkeit','Constitutional Assembly Day':'Tag der Verfassunggebenden Versammlung','Proclamation of the Republic of Latvia':'Tag der Ausrufung der Republik Lettland','Restoration of the State of Lithuania':'Tag der Wiederherstellung des Staates Litauen','Restoration of Independence of Lithuania':'Tag der Wiederherstellung der Unabhängigkeit Litauens',"Saint John's Day":'Johannistag','Orthodox Christmas Day':'Orthodoxes Weihnachten',
'Eid al-Fitr':'Ramadanfest','Eid al-Adha':'Opferfest',"National Sovereignty and Children's Day":'Tag der Nationalen Souveränität und des Kindes','Commemoration of Atatürk, Youth and Sports Day':'Gedenken an Atatürk, Tag der Jugend und des Sports','Democracy and National Unity Day':'Tag der Demokratie und der nationalen Einheit',
'Martin Luther King Jr. Day':'Martin-Luther-King-Tag',"Washington's Birthday":'Washingtons Geburtstag','Memorial Day':'Memorial Day','Juneteenth':'Juneteenth','Columbus Day':'Kolumbus-Tag','Veterans Day':'Tag der Veteranen','Thanksgiving Day':'Thanksgiving',
'Canada Day':'Kanada-Tag','Family Day':'Familientag','Victoria Day':'Victoria-Tag','British Columbia Day':'British-Columbia-Tag','National Day for Truth and Reconciliation':'Tag der Wahrheit und Versöhnung','Louis Riel Day':'Louis-Riel-Tag','New Brunswick Day':'New-Brunswick-Tag','Heritage Day':'Tag des Erbes','National Indigenous Peoples Day':'Tag der indigenen Völker','Civic Holiday':'Civic Holiday','Nunavut Day':'Nunavut-Tag','Islander Day':'Islander Day',"National Patriots' Day":'Tag der Patrioten','Saint John the Baptist Day':'Johannistag','Saskatchewan Day':'Saskatchewan-Tag','Discovery Day':'Discovery Day',
'Australia Day':'Australien-Tag','ANZAC Day':'ANZAC-Tag','Canberra Day':'Canberra-Tag','Reconciliation Day':'Tag der Versöhnung',"King's Birthday":'Geburtstag des Königs','Picnic Day':'Picknicktag','Adelaide Cup Day':'Adelaide-Cup-Tag','Proclamation Day':'Proklamationstag','Eight Hours Day':'Tag des Achtstundentags','Friday before the AFL Grand Final':'Freitag vor dem AFL-Finale','Melbourne Cup Day':'Melbourne-Cup-Tag','Western Australia Day':'Westaustralien-Tag',"Day after New Year's Day":'Tag nach Neujahr','Waitangi Day':'Waitangi-Tag','Matariki':'Matariki'}
SAME={'Assumption Of Mary Day':'Assumption Day','Feast of the Assumption':'Assumption Day','Feast of the Immaculate Conception':'Immaculate Conception','Feast of Saint Joseph':"Saint Joseph's Day",'Feast of Saint Peter and Saint Paul':'Saints Peter and Paul',"Worker's Day":'Labour Day',"International Workers' Day":'Labour Day',"Labour Day and International Workers' Solidarity Day":'Labour Day','Labour and Solidarity Day':'Labour Day','Saint Francis of Assisi, Patron Saint of Italy':'Saint Francis of Assisi','Day of Portugal, Camões, and the Portuguese Communities':'Day of Portugal',"Scotland's participation in the FIFA World Cup final":'World Cup bank holiday','Independent Czech State Restoration Day':'Czech State Restoration Day','Independent Czechoslovak State Day':'Czechoslovak State Day',"Struggle for Freedom and Democracy Day and International Students' Day":'Struggle for Freedom and Democracy Day','Day of the Establishment of the Slovak Republic':'Slovak Republic Day',"Epiphany (Three Kings' Day and Orthodox Christmas)":'Epiphany',"Prešeren's Day, the Slovenian Cultural Holiday":'Prešeren Day','Victory and Homeland Thanksgiving Day and Croatian Veterans Day':'Victory and Homeland Thanksgiving Day',"Saint George's Day, Day of the Bulgarian Army":"Saint George's Day",'Day of Slavonic Alphabet, Bulgarian Enlightenment and Culture':'Day of Slavonic Alphabet and Bulgarian Culture','Constitutional Assembly Convocation Day':'Constitutional Assembly Day','Republic of Latvia Proclamation Day':'Proclamation of the Republic of Latvia','Day of Restoration of the State of Lithuania':'Restoration of the State of Lithuania','Day of Restoration of Independence of Lithuania':'Restoration of Independence of Lithuania','Day of Dew and Saint John':"Saint John's Day",'Juneteenth National Independence Day':'Juneteenth','National Aboriginal Day':'National Indigenous Peoples Day'}
OWN={('CZ','Statehood Day'):'Czech Statehood Day',('GB','May Day'):'Early May Bank Holiday',('GR','Glorifying Mother of God'):'Second Day of Christmas'}
OWN_DE={('IT','Republic Day'):'Tag der Republik',('AT',"Saint Stephen's Day"):'Stefanitag',('CA','Remembrance Day'):'Gedenktag für die Gefallenen',('DE','Second Day of Christmas'):'2. Weihnachtstag',('DE','Christmas Day'):'1. Weihnachtstag',('DE','Labour Day'):'Tag der Arbeit',('PL','National Day of the Third of May'):'Nationalfeiertag am 3. Mai'}
# not days off by law: Italy's 4 November lies on a Sunday anyway; the Finnish eves are custom; working days moved in single years
DROP=lambda c,n:n.startswith(('Day off (','Non-working day'))or(c,n)in{('IT','National Unity Day'),('FI','Midsummer Eve'),('FI','Christmas Eve')}
def easter(y):
  a=y%19;b,c=divmod(y,100);d,e=divmod(b,4);g=(8*b+13)//25;h=(19*a+b-d-g+15)%30;i,k=divmod(c,4);l=(32+2*e+2*i-h-k)%7;m=(a+11*h+22*l)//451;n=h+l-7*m+114;return date(y,n//31,n%31+1)
rows={}   # country -> (German, English, estimated) -> region -> dates
def add(c,r,d,de,en,est=0): rows.setdefault(c,{}).setdefault((de,en,est),{}).setdefault(r,set()).add(d)
missing=set()
def fill(c,r,sub):
  k=getattr(holidays,c);cat=('public','catholic')if sub=='BYK'else('public',);a=dict(years=YEARS,categories=cat,**({'subdiv':'BY'if sub=='BYK'else sub}if sub else{}))
  en=k(language='en_US',**a);de=k(language='de',**a)if c in NATIVE else None
  for d in en:
    e,g=[x.strip()for x in en[d].split(';')],[x.strip()for x in de[d].split(';')]if de else None
    if g and len(g)!=len(e):sys.exit(f'names differ {c} {d} {e} {g}')
    for i,n in enumerate(e):
      if DROP(c,n):continue
      est='estimated'in n;obs='observed'in n;n=re.sub(r' \((observed|estimated|observed, estimated)\)$','',n)
      if c!='US':n=n.replace('Labor','Labour')
      n=OWN.get((c,n),SAME.get(n,n));x=OWN_DE.get((c,n))or(re.sub(r' \(.*\)$','',g[i])if g else DE.get(n))
      if not x:missing.add((c,n));continue
      add(c,r,d,x+(' (Ersatztag)'if obs else''),n+(' (substitute day)'if obs else''),int(est))
for c in C:
  if c=='CH':continue
  fill(c,'*',None)
  for r in REG.get(c,[]):fill(c,r,r)
  if c=='DE':fill(c,'BYK','BYK');fill(c,'AUX','Augsburg')
# Switzerland, canton by canton
E={'ny2':('Berchtoldstag',"Saint Berchtold's Day"),'epi':('Heilige Drei Könige','Epiphany'),'jos':('Josefstag',"Saint Joseph's Day"),'gf':('Karfreitag','Good Friday'),'em':('Ostermontag','Easter Monday'),'lab':('Tag der Arbeit','Labour Day'),'wm':('Pfingstmontag','Whit Monday'),'cc':('Fronleichnam','Corpus Christi'),'ass':('Mariä Himmelfahrt','Assumption Day'),'as':('Allerheiligen',"All Saints' Day"),'ic':('Mariä Empfängnis','Immaculate Conception'),'st':('Stephanstag',"Saint Stephen's Day"),
'ny':('Neujahr',"New Year's Day"),'asc':('Auffahrt','Ascension Day'),'nat':('Bundesfeier','Swiss National Day'),'x':('Weihnachten','Christmas Day'),'bk':('Bruder Klaus','Saint Nicholas of Flüe'),'nf':('Näfelser Fahrt','Battle of Näfels Day'),'pp':('Peter und Paul','Saints Peter and Paul'),'bm':('Bettagsmontag','Monday after the Federal Day of Prayer'),'rep':('Tag der Republik','Republic Day'),'gb':('Genfer Bettag','Geneva Fast'),'rr':('Wiederherstellung der Republik','Restoration of the Republic'),'ju':('Fest der Unabhängigkeit','Independence Day of Jura')}
K='cc ass as ic';M='gf em wm st'
CH={'AG':f'ny2 lab {K} {M}','AI':f'{K} {M}','AR':M,'BE':f'ny2 {M}','BL':f'lab {M}','BS':f'lab {M}','FR':f'ny2 {K} {M}','GE':'gf em wm gb rr','GL':f'ny2 nf as {M}','GR':M,'JU':'ny2 gf em lab wm cc ju ass as','LU':f'ny2 {K} {M}','NE':'rep gf lab ny2 st','NW':f'ny2 jos {K} {M}','OW':f'ny2 bk {K} {M}','SG':f'ny2 as {M}','SH':f'ny2 lab {M}','SO':f'ny2 lab cc ass as {M}','SZ':f'epi jos {K} {M}','TG':f'ny2 lab {M}','TI':f'epi jos em lab wm cc pp ass as ic st','UR':f'epi jos {K} {M}','VD':'ny2 gf em wm bm','VS':f'ny2 jos {K} em wm st','ZG':f'ny2 {K} {M}','ZH':f'ny2 lab {M}'}
nfd={d.year:d for d,n in holidays.CH(years=YEARS,subdiv='GL',language='de').items()if'Näfelser'in n}
for y in YEARS:
  e=easter(y);s=date(y,9,1);s+=td((6-s.weekday())%7);X={'ny':date(y,1,1),'ny2':date(y,1,2),'epi':date(y,1,6),'jos':date(y,3,19),'gf':e-td(2),'em':e+td(1),'lab':date(y,5,1),'asc':e+td(39),'wm':e+td(50),'cc':e+td(60),'nat':date(y,8,1),'ass':date(y,8,15),'as':date(y,11,1),'ic':date(y,12,8),'x':date(y,12,25),'st':date(y,12,26),'bk':date(y,9,25),'nf':nfd[y],'pp':date(y,6,29),'bm':s+td(15),'rep':date(y,3,1),'gb':s+td(4),'rr':date(y,12,31),'ju':date(y,6,23)}
  for r in['*',*CH]:
    for k in['ny','asc','nat','x',*(CH[r].split()if r!='*'else[])]:
      if k=='st'and r in('AI','AR','UR')and X['x'].weekday()in(0,4):continue
      if r=='NE'and(k=='st'and X['x'].weekday()!=6 or k=='ny2'and X['ny'].weekday()!=6):continue
      add('CH',r,X[k],*E[k])
if missing:sys.exit('no German name: '+str(sorted(missing)))
# dates: "0106" the same day every year, "e39" days after Easter, otherwise a list of yymmdd
def pack(ds):
  ds=sorted(ds)
  if [d.year for d in ds]==list(YEARS):
    if len({(d.month,d.day)for d in ds})==1:return ds[0].strftime('%m%d')
    o={(d-easter(d.year)).days for d in ds}
    if len(o)==1:return f'e{o.pop()}'
  return ''.join(d.strftime('%y%m%d')for d in ds)
out={}
for c in C:
  regs=['*',*(CH if c=='CH'else[*REG.get(c,[]),*(['BYK','AUX']if c=='DE'else[])])];l=[]
  for(de,en,est),by in rows[c].items():
    sets={}
    for r,ds in by.items():
      for d in ds:sets.setdefault(d,[]).append(r)
    g={}
    for d,rs in sets.items():g.setdefault(tuple(sorted(rs)),set()).add(d)
    for rs,ds in g.items():
      x=[de,en,pack(ds)];w=''if len(rs)==len(regs)else' '.join(rs)
      if w or est:x.append(w)
      if est:x.append(1)
      l.append(x)
  l.sort(key=lambda x:x[2]);out[c]={'r':regs[1:],'d':l}if len(regs)>1 else{'d':l}
open('src/holidays.js','w').write(f'// made by tools/public-holidays.py with holidays {holidays.__version__} (MIT, github.com/vacanza/holidays); do not edit by hand\nwindow.HOLS='+json.dumps({'from':YEARS[0],'to':YEARS[-1],'c':out},ensure_ascii=False,separators=(',',':'))+';\n')
