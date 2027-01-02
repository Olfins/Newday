import math
I=dict(
jour='<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
semaine='<path d="M5 6.500h14M5 12h14M5 17.500h9"/>',
cal='<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/><path d="M12 3.5V9M12 15v5.500M3.500 12H9M15 12h5.500"/>',
chat='<path d="M5 20V5l4 3.500h6L19 5v15z"/><path d="M9.500 13v.5M14.500 13v.5M11 16.500h2"/>',
bout='<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
inv='<path d="M4 9h16v10H4zM4 9l2-4h12l2 4M10 13h4"/>',
amis='<circle cx="9" cy="9" r="3"/><path d="M3.500 19c0-3 2.500-5 5.500-5s5.500 2 5.500 5M15 6.300a3 3 0 0 1 0 5.400M17 14.500c2 .6 3.500 2.300 3.500 4.500"/>',
pomo='<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M10 3h4"/>',
plus='<path d="M12 5v14M5 12h14"/>',ok='<path d="m6 12.500 4 4 8-9"/>',
g='<path d="m14 6-6 6 6 6"/>',d='<path d="m10 6 6 6-6 6"/>',x='<path d="M6 6l12 12M18 6 6 18"/>',
grid='<path d="M4 5h16v15H4zM4 10h16M9.300 10v10M14.700 10v10"/>')
def ic(n,s=22,w=1.6):return f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round">{I[n]}</svg>'
def tabs(a):return '<nav>'+''.join(f'<div class="{"on" if k==a else ""}">{ic(k,24)}<span>{t}</span></div>' for k,t in [('jour','Jour'),('semaine','Semaine'),('cal','Calendrier'),('chat','Chat')])+'</nav>'
def coins():return '<div class="coins"><i></i>8 025</div>'
def fly(x,y,s,on=1):return f'<b class="fly{"" if on else " off"}" style="left:{x}px;top:{y}px;--s:{s}px"></b>'
# ---------- Jour
GL=dict(etude='<path d="m3 10 9-4.500 9 4.500-9 4.500zM7 12.300V16c1.500 1.300 3 1.900 5 1.900s3.500-.6 5-1.900v-3.700M21 10v5"/>',
lecture='<path d="M12 7.500C10 6 7 5.500 4 6v12c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V6c-3-.5-6 0-8 1.500zM12 7.500v12"/>',
vit='<path d="M8.300 20a4.600 4.600 0 0 1-3.300-7.800L12.200 5a4.600 4.600 0 0 1 6.600 6.600l-7.200 7.200A4.600 4.600 0 0 1 8.300 20zM8.600 8.600l6.600 6.600"/>',
salle='<path d="M3 12h18M6 7.500v9M18 7.500v9M8.800 9.500v5M15.200 9.500v5"/>',
meal='<path d="M4 11.500h16c0 4-3 7-6 7.500h-4c-3-.5-6-3.500-6-7.500zM9 8c0-1.500 1-1.500 1-3M14 8c0-1.500 1-1.500 1-3"/>')
def pt(r,a):return f'{r*math.cos(a):.2f} {r*math.sin(a):.2f}'
def medal(k,on):
  P='M0 -40 C15 -32 27 -18 27 2 C27 21 16 34 0 34 C-16 34 -27 21 -27 2 C-27 -18 -15 -32 0 -40Z'
  c=['#f3c05b','#dd9a3c','#c9822d'] if on else ['#3d5541','#33483a','#212e24']
  pan=f'<path d="M0 -40V-20M-27 2H-19M27 2H19M-16 27L-11 19M16 27L11 19" stroke="#0c0a08" stroke-width="2"/>'
  ic=f'<g transform="translate(-13 -11)scale(1.083)" fill="none" stroke="{"#3a210b" if on else "#d9bf98"}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">{GL[k]}</g>'
  cl='c'+k+str(on)
  return f'<svg class="med {"on" if on else ""}" width="62" height="82" viewBox="-30 -43 60 80"><clipPath id="{cl}"><path d="{P}"/></clipPath><g clip-path="url(#{cl})"><path d="M0 -42L-30 -42V2H0Z" fill="{c[0]}"/><path d="M0 -42H30V2H0Z" fill="{c[1]}"/><path d="M-30 2H0V36H-30Z" fill="{c[1]}"/><path d="M30 2H0V36H30Z" fill="{c[0]}"/><path d="M0 -40V36" stroke="#0c0a08" stroke-width="2"/></g><circle cy="2" r="19" fill="{"url(#mo)" if on else "#1d1613"}" stroke="#0c0a08" stroke-width="2"/><path d="{P}" fill="none" stroke="#0c0a08" stroke-width="3"/>{ic}</svg>'
def hab(n,k,on):return f'<div class="h {"on" if on else ""}">{medal(k,on)}<span>{n}</span></div>'
ME=dict(nuit='4°, ciel clair',soleil='9°, grand soleil',nuages='11°, nuageux',pluie='9°, pluie',orage='12°, orage',neige='-1°, neige',brouillard='6°, brouillard')
def jour(m='nuit'):return f"""<section class="ph jour {m}"><svg width="0" height="0" style="position:absolute"><defs><radialGradient id="mo"><stop offset="0" stop-color="#ffe9ae"/><stop offset="1" stop-color="#efb548"/></radialGradient></defs></svg>
<div class="sky" style="background-image:url(m-{m}.png)"></div><div class="voile"></div>
<div class="head"><h1>Samedi<br>2 janvier</h1><p>{ME[m]}</p></div>
<div class="body"><h2>Habitudes</h2><div class="hs">{hab('Étude','etude',1)}{hab('Lecture','lecture',1)}{hab('Vitamines','vit',1)}{hab('Salle','salle',0)}{hab('Meal prep','meal',0)}</div>
<h2>Programme</h2><div class="row"><time>15:00</time><span>Café avec Léa</span></div><div class="row"><time>19:30</time><span>Cinéma</span></div>
<h2 class="e">À faire</h2><div class="row"><u></u><span>Réviser le néerlandais</span></div><div class="row"><u></u><span>Faire les courses</span></div><div class="row"><u></u><span>Ranger le bureau</span></div></div>
<button class="plus">{ic('plus',26,1.8)}</button>{tabs('jour')}</section>"""
# ---------- Semaine
def rose(k,fut=0):
  s=''
  for i in range(5):
    a=-math.pi/2+i*2*math.pi/5;h=math.pi/5
    c='url(#mo)' if i<k else '#34493a'
    s+=f'<path d="M{pt(8,a-h+.16)} L{pt(21,a-h+.07)} Q{pt(31,a-.34)} {pt(30,a)} Q{pt(31,a+.34)} {pt(21,a+h-.07)} L{pt(8,a+h-.16)} Q{pt(6.500,a)} {pt(8,a-h+.16)}Z" fill="{"none" if fut else c}" {'stroke="#8a6a4c" stroke-width="1.400"' if fut else ''}/>'
  return f'<svg class="rs k{k}" width="62" height="62" viewBox="-32 -32 64 64"><circle r="31.500" fill="#0c0a08"/>{s}<circle r="5" fill="{"#fff0c4" if k==5 else "#1d2a20"}"/></svg>'
W=[('Lundi',28,4,'Cours de néerlandais'),('Mardi',29,5,'Dentiste, 10:30'),('Mercredi',30,3,'Rien de prévu'),('Jeudi',31,5,'Réveillon chez Inès, 20:00'),('Vendredi',1,2,'Nouvel An'),('Samedi',2,3,'Café avec Léa, 15:00<br>Cinéma, 19:30'),('Dimanche',3,0,'Brunch en famille, 11:00')]
sem='<section class="ph sem"><div class="top"><h1>Du 28 décembre<br>au 3 janvier</h1><div class="arr">'+ic('g')+ic('d')+'</div></div><div class="moons">'
for j,n,k,e in W:
  sem+=f'<div class="mo {"auj" if n==2 else ""}">{rose(k,n==3)}<div class="t"><h3>{j} {n}</h3><p>{e}</p></div><div class="n">{"" if n==3 else f"{k} sur 5"}</div></div>'
sem+=f'</div>{tabs("semaine")}</section>'
# ---------- Calendrier : rosace
import random
random.seed(4)
P=[4,5,3,2,5,5,4,1,3,4,5,5,2,0,3,4,4,5,5,3,1,4,5,3,2,5,5,4,5,3,5]
G=['#1b1715','#642a20','#87331f','#bb5d26','#e29a3a','#fbdd88']
def pt(r,a):return f'{r*math.cos(a):.2f} {r*math.sin(a):.2f}'
R=''
n=31;st=2*math.pi/n;a0=-math.pi/2
for i,k in enumerate(P):
  a=a0+(i)*st-st/2;b=a+st;m=(a+b)/2;g=.022
  R+=f'<path d="M{pt(112,a+g)} L{pt(160,a+g*.8)} Q{pt(184,a+st*.12)} {pt(186,m)} Q{pt(184,b-st*.12)} {pt(160,b-g*.8)} L{pt(112,b-g)} Q{pt(100,m)} {pt(112,a+g)}Z" fill="{"none" if k==0 else f"url(#g{k})"}" class="v{" z" if k==0 else ""}"/>'
  R+=f'<text x="{167*math.cos(m):.1f}" y="{167*math.sin(m)+4.2:.1f}" fill="{"#241608" if k>=4 else "#fdebcb"}">{i+1}</text>'
RI=''
for i in range(31):
  a=a0+i*st-st/2;b=a+st;m=(a+b)/2;we=(i+1)%7 in(5,6)
  RI+=f'<path d="M{pt(85,a+.014)} L{pt(105,a+.014)} A105 105 0 0 1 {pt(105,b-.014)} L{pt(85,b-.014)} A85 85 0 0 0 {pt(85,a+.014)}Z" fill="{"#5b1a22" if we else "#22352a"}"/><text x="{95*math.cos(m):.1f}" y="{95*math.sin(m)+4:.1f}" style="font-size:12px" fill="#f5dfb8">{"MMJVSDL"[i%7]}</text>'
  if i+1 in(12,19,28,29,31):RI+=f'<circle cx="{121*math.cos(m):.1f}" cy="{121*math.sin(m):.1f}" r="3.200" fill="#fff6de" stroke="#241608" stroke-width="1.500"/>'
import itertools
for i in range(12):
  a=a0+i*math.pi/6+math.pi/12;b=a+math.pi/6
  R+=f'<path d="M0 30 L{pt(82,a)} A82 82 0 0 1 {pt(82,b)}Z" fill="{["#c98436","#dba04a","#b87430"][i%3]}" class="v"/>'
from PIL import Image as _I
_d=_I.open('c-dos.png').size;DH=_d[1]/_d[0]
a=a0+30*st-st/2;b=a+st;m=(a+b)/2
SELP=f'<path d="M{pt(112,a+.012)} L{pt(160,a+.01)} Q{pt(184,a+st*.12)} {pt(186,m)} Q{pt(184,b-st*.12)} {pt(160,b-.01)} L{pt(112,b-.012)} Q{pt(100,m)} {pt(112,a+.012)}Z" fill="none" stroke="#fff6de" stroke-width="3.500" style="filter:drop-shadow(0 0 5px #ffd873)"/>'
defs=''.join(f'<radialGradient id="g{i}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="190"><stop offset="0" stop-color="{c}" stop-opacity="1"/><stop offset="1" stop-color="{c}" stop-opacity="1"/></radialGradient>' for i,c in enumerate(G))
ros=f'<svg class="ros" viewBox="-194 -194 388 388"><defs>{defs}<filter id="verre" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035 .06" numOctaves="3" seed="6" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .22  0 0 0 0 .08  0 0 0 0 .02  -.9 0 0 0 .50" result="h"/><feComposite in="h" in2="SourceAlpha" operator="in" result="hh"/><feBlend in="hh" in2="SourceGraphic" mode="normal"/></filter></defs><circle r="192" fill="#0c0a08"/><g filter="url(#verre)">{R}</g>{RI}<clipPath id="ce"><circle r="82"/></clipPath><g clip-path="url(#ce)"><rect x="-90" y="55" width="180" height="40" fill="#1a120e"/><rect x="-90" y="54" width="180" height="2" fill="#a8692d"/><image href="c-dos.png" x="-54" y="-42" width="98" height="{98*DH:.1f}"/></g><circle r="83" fill="none" stroke="#0c0a08" stroke-width="4"/>{SELP}<circle r="191" fill="none" stroke="#4a3324" stroke-width="5"/><circle r="188" fill="none" stroke="#0c0a08" stroke-width="2"/></svg>'
leg=''.join(f'<i style="background:{c}"></i>' for c in G)
cal=f'''<section class="ph cal"><div class="top"><h1>Décembre 2026</h1><div class="arr">{ic('g')}{ic('d')}</div></div>
<div class="halo"></div>{ros}
<div class="leg"><span>0</span>{leg}<span>5 habitudes</span><span style="margin-left:14px"><b class="pt"></b>événement</span></div><div class="act2"><button>{ic('grid',18)}Grille</button><button>Revenir à aujourd’hui</button></div>
<div class="jourd"><button class="aj">{ic('plus',18,1.8)}Ajouter</button><h3>Jeudi 31 décembre</h3><p>Les cinq habitudes sont faites</p><div class="row"><time>20:00</time><span>Réveillon chez Inès</span></div></div>{tabs('cal')}</section>'''
# ---------- Chat
chat=f'''<section class="ph chat"><div class="room"><i class="lum"></i><i class="lum"></i><i class="om"></i><img src="c-piece.png"></div><div class="top"><h1>Moka</h1>{coins()}</div>
<div class="bar">'''+''.join(f'<div>{ic(k,24)}<span>{t}</span></div>' for k,t in [('bout','Boutique'),('inv','Inventaire'),('amis','Amis'),('pomo','Pomodoro')])+f'</div><div class="pass"><div><b></b></div><span>Passeport</span></div>{tabs("chat")}</section>'
# ---------- Passeport
MOT=dict(Com='<path d="M-15 9H15M-12 6V-3M-4 6V-3M4 6V-3M12 6V-3M-16 -5L0 -14L16 -5Z"/>',Vét='<path d="M-4 -14H4V-7H11V1H4V8H-4V1H-11V-7H-4Z"/>')
def stamp(t,d,c,r):
  k=t[:3];return f'<svg class="st" style="transform:rotate({r}deg);color:{c}" width="104" height="104" viewBox="-52 -52 104 104"><defs><filter id="e{k}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="{len(t)}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.400" result="s"/><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="{len(t)+3}"/><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 4.400" result="m"/><feComposite in="s" in2="m" operator="in"/></filter><path id="p{k}" d="M-35 0A35 35 0 1 1 35 0"/></defs><g filter="url(#e{k})"><g fill="none" stroke="currentColor"><circle r="48" stroke-width="3.500"/><circle r="31" stroke-width="1.600"/></g><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" transform="translate(0 -5)scale(.85)">{MOT[k]}</g><text font-size="15" font-weight="700" fill="currentColor" text-anchor="middle"><textPath href="#p{k}" startOffset="50%">{t}</textPath></text><text y="19" font-size="12.500" font-weight="700" fill="currentColor" text-anchor="middle">{d}</text></g></svg>'
pas=f'''<section class="ph pas"><div class="x">{ic('x')}</div>
<div class="cadre"><div class="pap"><img src="c-veste.png"></div></div>
<div class="livret"><h1>Moka</h1><p class="s">Chez toi depuis le 9 février 2026</p>
<dl><div><dt>Étape</dt><dd>Mini-boss, 7 sur 7</dd></div><div><dt>Silhouette</dt><dd>Légère</dd></div><div><dt>Pelage</dt><dd>Brillant</dd></div><div><dt>Parole</dt><dd>De petites phrases</dd></div><div><dt>Énergie</dt><dd>Au maximum</dd></div></dl>
<div class="sts">{stamp('Commune','9.02.26','#e6c48c',-14)}{stamp('Vétérinaire','14.11.26','#b9c7a0',11)}</div>
<div class="act"><div><h3>À la commune</h3><p>Changer de nom</p><span class="pr"><i></i>50{ic('d',16,2)}</span></div><div><h3>Chez le vétérinaire</h3><p>Changer d’apparence</p><span class="pr"><i></i>100{ic('d',16,2)}</span></div></div></div></section>'''
css='''
@font-face{font-family:YS;src:url(ys.woff2)}@font-face{font-family:AS;src:url(as400.woff2);font-weight:400}@font-face{font-family:AS;src:url(as500.woff2);font-weight:500}@font-face{font-family:AS;src:url(as700.woff2);font-weight:700}
*{box-sizing:border-box;margin:0;padding:0}body{background:#15100e;display:flex;gap:40px;padding:40px;width:max-content;font:400 18px/1.3 AS;color:#f5d9ae;-webkit-font-smoothing:antialiased}
.ph{position:relative;width:412px;height:892px;overflow:hidden;background:linear-gradient(#0000,#0006),url(noyer.png) 0 0/824px;border-radius:0;flex:none}
h1{font:400 32px/1.12 YS;color:#fae6c4}h2{font:400 19px/1.2 YS;color:#fae6c4;margin-bottom:6px}h3{font:400 18px/1.25 YS;color:#fae6c4}p{color:#d9bf98}button{font:inherit;color:inherit;border:0;background:none}
nav{position:absolute;left:0;right:0;bottom:0;height:80px;padding:10px 12px 0;display:flex;background:linear-gradient(#241815,#1a110f);box-shadow:0 -1px 0 #f5d9ae1a}
nav div,.bar div{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:14.500px;color:#b79d7c}nav .on{color:#f6c768}
.row{display:flex;align-items:center;height:40px;gap:14px;font-size:19px;color:#f5d9ae}time{width:48px;color:#e0b25f;font-variant-numeric:lining-nums tabular-nums;font-weight:500}
.coins{display:flex;align-items:center;gap:7px;font-weight:700;font-variant-numeric:lining-nums;height:36px;padding:0 13px;border-radius:18px;background:#1a110fc9}.coins i,.pr i{width:15px;height:15px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe3a0,#d39a3b 70%);box-shadow:inset 0 0 0 1.5px #a06d22}
.hero{position:absolute;inset:0 0 auto;height:470px}.sky{position:absolute;inset:0;background:url(foret-lune.png) 0 -166px/412px;-webkit-mask:linear-gradient(#000 80%,#0000)}
.head{position:absolute;left:24px;top:44px}.head p{margin-top:8px;color:#f0dcb2}.cat{position:absolute;left:119px;top:244px;width:182px}
.fly{position:absolute;width:var(--s);height:var(--s);border-radius:50%;background:#fff3c4;box-shadow:0 0 8px 3px #ffd873,0 0 30px 12px #f2b23e88,0 0 70px 26px #f2b23e2e}.fly.off{background:#d9c58a55;box-shadow:none}
.body{position:absolute;left:24px;right:24px;top:450px}.hab{gap:16px;color:#d9bf98}.hab em{width:20px;height:20px;margin:0 6px;border-radius:50%;box-shadow:inset 0 0 0 1.6px #a88c66}.hab.on{color:#fae6c4}.hab.on em{width:12px;height:12px;margin:0 10px;background:#fff3c4;box-shadow:0 0 6px 2px #ffd873,0 0 20px 8px #f2b23e77}
.hs{display:grid;grid-template-columns:1fr 1fr}.row u{width:20px;height:20px;margin:0 6px;border-radius:6px;box-shadow:inset 0 0 0 1.6px #a88c66}.plus{position:absolute;right:24px;bottom:100px;width:60px;height:60px;border-radius:50%;display:grid;place-items:center;color:#fbe8c8;background:radial-gradient(circle at 40% 25%,#ffffff24,#0000 60%),url(cotele.png) 0 0/412px;box-shadow:0 8px 20px #0009,inset 0 0 0 1.5px #d8757a55}
.top{position:absolute;z-index:3;left:24px;right:24px;top:44px;display:flex;justify-content:space-between;align-items:flex-start}.arr{display:flex;gap:18px;padding-top:6px;color:#d9bf98}
.sem{background:radial-gradient(420px 380px at 80% 86%,#2f3d2b,#0000),linear-gradient(#0000 40%,#0006),url(noyer.png) 0 0/824px}.moons{position:absolute;left:24px;right:24px;top:138px}.mo{display:flex;align-items:center;height:92px;gap:16px}.lu{width:64px;height:64px;position:relative}.lu img{position:absolute;width:85px;left:-10px;top:-10px;filter:drop-shadow(0 0 calc(var(--k)*3px) #f2b23e70)}.mo .t{flex:1}.mo p{line-height:1.2;margin-top:2px;font-size:17px}.mo .n{font-size:16px;color:#e0b25f;font-variant-numeric:lining-nums;white-space:nowrap}.mo h3{font-variant-numeric:lining-nums}
.auj{position:relative}.auj:before{content:"";position:absolute;inset:0 -12px;border-radius:22px;background:linear-gradient(#0000,#0002),url(cotele.png) 0 0/412px;z-index:-1}.moons{z-index:1}.auj p,.auj .n{color:#f8dcb4}.dos{position:absolute;right:26px;bottom:74px;width:74px;z-index:2}
.cal{background:radial-gradient(330px 330px at 50% 322px,#6b4a22aa,#0000),linear-gradient(#0000,#0006),url(noyer.png) 0 0/824px}.cal .top{align-items:center}.arr.one{padding:0}.ros{position:absolute;left:12px;top:120px;width:388px;height:388px;filter:drop-shadow(0 12px 26px #000a)}.ros text{font:500 12.500px AS;text-anchor:middle;font-variant-numeric:lining-nums}.ros .v{stroke:#0c0a08;stroke-width:2}
.sil{position:absolute;left:147px;top:300px;width:118px;filter:brightness(.25) drop-shadow(0 0 1px #f0bd5c)}
.leg{position:absolute;left:24px;right:24px;top:540px;display:flex;align-items:center;gap:6px;color:#d9bf98;font-size:16px;font-variant-numeric:lining-nums}.leg i{width:18px;height:18px;border-radius:5px;box-shadow:inset 0 0 0 1px #f5d9ae26}.leg button{margin-left:auto;display:flex;gap:7px;align-items:center;color:#f5d9ae}
.jourd{position:absolute;left:24px;right:24px;top:606px;padding:24px 24px 20px;border-radius:24px;background:linear-gradient(#ffffff08,#0000),url(feutre.png) 0 0/412px;box-shadow:0 10px 24px #0006}.jourd p{margin:3px 0 8px;color:#cfd0ae}.jourd h3{font-size:21px}
.room{position:absolute;inset:0 0 156px;background:#26301f url(n-dusk.png) 50% -18px/432px no-repeat}.room:after{content:"";position:absolute;inset:0 0 auto;height:130px;background:linear-gradient(#140d0bd0,#0000)}.chat .top{align-items:center}
.bar{position:absolute;left:0;right:0;bottom:80px;height:76px;padding:12px 12px 0;display:flex;background:url(noyer.png) 0 0/824px}.bar div{color:#f5d9ae}
.pass{position:absolute;right:20px;bottom:174px;width:52px;height:66px;border-radius:6px 10px 10px 6px;background:linear-gradient(90deg,#0006 6px,#0000 8px),url(cotele.png) 0 0/300px;box-shadow:0 8px 18px #000a,3px 2px 0 -1px #e9d3ab;display:grid;place-items:center}.pass b{width:28px;height:28px;color:#eec983;background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 20c-3 0-5-1.500-5-3.500S9.500 12 12 12s5 2.500 5 4.500-2 3.500-5 3.500z'/%3E%3Cellipse cx='5.500' cy='11.500' rx='2' ry='2.600'/%3E%3Cellipse cx='9.500' cy='7' rx='2' ry='2.800'/%3E%3Cellipse cx='14.500' cy='7' rx='2' ry='2.800'/%3E%3Cellipse cx='18.500' cy='11.500' rx='2' ry='2.600'/%3E%3C/svg%3E")}
.pas{background:radial-gradient(360px 420px at 50% 200px,#0000,#0009),url(ecossais.png) 50% 0/412px}.x{position:absolute;z-index:3;right:20px;top:36px;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#1a110fd9}
.cadre{position:absolute;left:87px;top:36px;width:238px;height:292px;border-radius:50%;padding:22px;background:radial-gradient(closest-side,#0000 80%,#0005 83%,#ffdca828 89%,#0000 93%,#0007 100%),repeating-conic-gradient(#0000 0 3deg,#0002 3deg 4deg),linear-gradient(145deg,#8a5a38,#4a2c1d 50%,#6d4429);box-shadow:0 18px 34px #000b,0 2px 0 #b07c50 inset,0 -3px 6px #0008 inset}.pap{width:100%;height:100%;border-radius:50%;overflow:hidden;position:relative;background:radial-gradient(closest-side,#0000 55%,#0008),repeating-linear-gradient(90deg,#a8742f 0 9px,#8b5c24 9px 18px);box-shadow:0 0 0 3px #d3a257,inset 0 8px 18px #000a}.pap img{position:absolute;width:212px;left:-9px;top:38px}
.livret{position:absolute;left:16px;right:16px;top:350px;bottom:20px;padding:20px 24px;border-radius:12px 24px 24px 12px;background:linear-gradient(#2a0a0fb0,#2a0a0fc4),url(cotele.png) 0 0/412px;box-shadow:0 14px 30px #000a,inset 0 0 0 1px #e9a5a522}.livret h1{font-size:36px}.livret .s{margin:2px 0 12px;color:#efd2aa}
dl{width:246px;margin-top:18px}dl div{display:flex;height:36px;gap:12px}dt{width:82px;color:#d8ab98}dd{color:#fae6c4;font-weight:500;font-variant-numeric:lining-nums;white-space:nowrap}.livret .s{font-variant-numeric:lining-nums}
.sts{position:absolute;right:14px;top:22px;width:100px}.st{display:block;margin-bottom:10px;opacity:.9}.st text{font-family:AS;font-weight:700}
.act{position:absolute;left:24px;right:24px;bottom:18px}.act>div{position:relative;border-top:1px solid #f5d9ae2e;padding:13px 0}.act h3{font-size:19px}.pr{position:absolute;right:0;top:20px;display:flex;gap:7px;align-items:center;font-weight:700;font-variant-numeric:lining-nums;height:36px;padding:0 14px;border-radius:18px;background:#f5d9ae1f}
'''
css+='''
.sky{inset:0 0 auto;height:400px;background-position:0 -160px;background-size:412px;-webkit-mask:linear-gradient(#000 62%,#0000)}.voile{position:absolute;inset:0 0 auto;height:400px;background:radial-gradient(290px 210px at 16% 100px,#120d0ad8,#120d0a9c 40%,#120d0a40 72%,#0000)}
.nuit .voile,.orage .voile{opacity:.35}.head p{font-size:19px;font-variant-numeric:lining-nums}
.body{top:322px}.body h2{margin-bottom:8px}.hs{display:flex;justify-content:space-between;margin:0 -6px 20px}.h{width:74px;text-align:center;color:#d9bf98;font-size:16px}.h.on{color:#fae6c4}.med{display:block;margin:0 auto 5px}.med.on{filter:drop-shadow(0 0 9px #f2b23e80)}
.body .row{height:38px}.body h2.e{margin-top:16px}.row u{margin:0 14px 0 2px}
.rs{flex:none}.rs.k5{filter:drop-shadow(0 0 9px #f2b23e80)}.sem{background:linear-gradient(#0000 40%,#0006),url(noyer.png) 0 0/824px}
.room{inset:0 0 80px;background-size:462px;background-position:60% -18px}.room:after{height:190px;background:linear-gradient(#140d0be0,#140d0b70 60%,#0000)}
.bar{left:16px;right:16px;top:98px;bottom:auto;height:72px;padding:11px 4px 0;border-radius:22px;background:linear-gradient(#ffffff0d,#0002),url(cotele.png) 0 0/412px;box-shadow:0 10px 22px #0008,inset 0 0 0 1px #e9a5a530}.bar div{color:#fbe8c8;font-size:15px}
.pass{bottom:100px}
dl div{height:42px}dl{margin-top:14px}

.sky{height:380px;background-position:0 -166px}.body{top:300px}.body .row{height:40px}.row u{margin:0 26px 0 2px}.hs{margin-bottom:22px}.body h2.e{margin-top:20px}
.voile{background:radial-gradient(360px 260px at 8% 90px,var(--v) 0,color-mix(in srgb,var(--v) 62%,transparent) 42%,#0000 100%)}
.jour{--v:#0d1512a0}.soleil{--v:#2a2a16c8}.nuages{--v:#1f2621cc}.pluie{--v:#111c1db0}.orage{--v:#0b1016a0}.neige{--v:#1c2628d0}.brouillard{--v:#33362bd8}.nuit .voile,.orage .voile{opacity:.8}
.cal .top{align-items:flex-start}.ros{top:108px}.ros text{font-size:14px;font-weight:700}
.room{background:#26301f url(piece.png) 52% -40px/486px no-repeat}.room img{position:absolute;left:104px;top:392px;width:212px}.om{position:absolute;left:108px;top:588px;width:196px;height:42px;border-radius:50%;background:radial-gradient(closest-side,#1a0a06d0,#1a0a0690 50%,#0000)}
.bar{height:62px;padding-top:8px;top:96px;border-radius:20px;background:linear-gradient(#1d0a0c70,#1d0a0c98),url(cotele.png) 0 0/412px;box-shadow:0 8px 18px #0006,inset 0 0 0 1px #e9a5a524}.bar div{gap:1px}
.pass{width:auto;height:auto;background:none;box-shadow:none;right:18px;bottom:92px;display:block;text-align:center}.pass div{margin:0 auto 5px;width:50px;height:62px;border-radius:6px 10px 10px 6px;background:linear-gradient(90deg,#0006 6px,#0000 8px),url(cotele.png) 0 0/300px;box-shadow:0 8px 18px #000a,3px 2px 0 -1px #e9d3ab;display:grid;place-items:center}.pass span{font-size:15px;color:#fae6c4;text-shadow:0 1px 4px #000,0 0 10px #000}
.cadre{left:80px;top:34px;width:252px;height:316px}.pap img{width:246px;left:-3px;top:42px}
.livret{top:372px;bottom:16px;padding-top:18px}dl div{height:43px;align-items:center}dl{margin-top:8px}.act{bottom:10px}.act>div{padding:11px 0}.sts{width:104px;top:16px;right:14px}.st{margin-bottom:4px}
.pr{background:linear-gradient(#f3d08a,#d9a24c);color:#2c1608;box-shadow:0 3px 8px #0006}.pr i{box-shadow:inset 0 0 0 1.5px #8a5a1a}

.ros .v{stroke:none}.body{top:278px}.sky{height:360px}.head p{color:#fae6c4;font-weight:500}.row u{margin:0 2px 0 2px}.soleil{--v:#1f2012e8}.brouillard{--v:#25281fee}
.room{background:#211f14 url(piece.png) 50% 20px/440px no-repeat}.room img{left:66px;top:472px;width:226px}.om{left:74px;top:684px;width:212px;height:40px}.room:after{height:150px;background:linear-gradient(#16120c 20px,#16120cb0 60%,#0000)}
nav div{color:#cbb08c}.pr{padding:0 14px 0 11px}.pr i{background:radial-gradient(circle at 35% 30%,#c98a2c,#7d4a12 75%);box-shadow:none}.pap img{width:246px;left:-3px}

.leg i:first-of-type{border:0}.pt{box-shadow:0 0 0 1.5px #241608;display:inline-block;width:9px;height:9px;border-radius:50%;background:#fff6de;margin-right:6px;vertical-align:1px}.leg{gap:4px;font-size:15px;white-space:nowrap}.leg i{width:12px;height:18px;border-radius:4px}.leg span+span{margin-left:10px!important}
.aj{position:absolute;right:16px;top:18px;display:flex;align-items:center;gap:5px;height:36px;padding:0 14px 0 10px;border-radius:18px;background:#f5d9ae1c;color:#fae6c4;font-size:16px}
.sky{-webkit-mask:linear-gradient(#000 48%,#0008 74%,#0000)}
.om{background:radial-gradient(closest-side,#140703f0,#140703b0 55%,#0000)}.lum{position:absolute;left:174px;top:264px;width:220px;height:240px;background:radial-gradient(closest-side,#ffdf9a 0,#f7b95280 26%,#e89a3a30 58%,#0000);mix-blend-mode:soft-light}.lum+.lum{mix-blend-mode:screen;opacity:.34}
.pr{background:#1c0709b8;color:#fbe6c2;box-shadow:inset 0 0 0 1px #e9c58a66;padding:0 8px 0 12px;gap:6px}.pr i{background:radial-gradient(circle at 35% 30%,#ffe3a0,#d39a3b 70%);box-shadow:inset 0 0 0 1.5px #a06d22}
dl div{height:46px}.st+.st{margin-left:-10px}

.ph{font-variant-numeric:lining-nums}h3{font-variant-numeric:lining-nums}.ros .z{stroke:#8a6a4c;stroke-width:1.5;stroke-dasharray:3 3}
.leg{top:520px;gap:5px;font-size:16px}.leg i{width:17px}.leg i:first-of-type{background:#0c0a08!important;box-shadow:none;outline:1.3px dashed #8a6a4c;outline-offset:-1.3px}.leg span+span{margin-left:auto!important}
.act2{position:absolute;left:24px;right:24px;top:556px;display:flex;gap:10px}.act2 button{height:40px;padding:0 16px;border-radius:20px;display:flex;align-items:center;gap:7px;background:#f5d9ae14;box-shadow:inset 0 0 0 1px #f5d9ae24;color:#fae6c4;font-size:16px}
.jourd{top:616px}.st{opacity:.8}.st text:first-of-type{font-size:13.5px}
.cadre{background:radial-gradient(closest-side,#0000 80%,#1a0c0699 82%,#c98a5740 89%,#0000 94%,#1a0c0688 100%),linear-gradient(140deg,#94623f,#55301f 48%,#744a2f)}
.om{left:104px;top:686px;width:220px}.room img{left:100px;top:470px;width:236px}
.lum{left:134px;top:244px;width:290px;height:300px}.lum+.lum{opacity:.30}
.brouillard .sky,.neige .sky{-webkit-mask:linear-gradient(#000 40%,#0007 68%,#0000 94%)}
'''
S=[('jour',jour()),('semaine',sem),('calendrier',cal),('chat',chat),('passeport',pas)]
S+=[('jour-'+m,jour(m)) for m in ('soleil','nuages','pluie','orage','neige','brouillard')]
open('index.html','w').write(f'<!doctype html><html lang="fr"><meta charset="utf-8"><title>Univers</title><style>{css}</style><body>'+''.join(s.replace('class="ph','id="'+k+'" class="ph',1) for k,s in S))
