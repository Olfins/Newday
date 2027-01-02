import numpy as np,sys
from PIL import Image,ImageFilter,ImageDraw
W,H=824,1476
im=Image.open('…/newday-foret.png').convert('RGB').resize((W,H),Image.LANCZOS)
a=np.asarray(im).astype(float)/255;L=a.mean(2);y,x=np.mgrid[0:H,0:W].astype(float)
def bl(m,r):return np.asarray(Image.fromarray((m.clip(0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)))/255.
blue=a[...,2]-a[...,0]
far=bl(np.clip((L-.40)/.28,0,1)*np.clip((blue+.02)/.08,0,1),1.2)
sky=bl(far*np.clip((760-y)/200,0,1),2)
rng=np.random.default_rng(3)
def noise(r,c,s):return np.asarray(Image.fromarray((np.random.default_rng(s).random((r,c))*255).astype('uint8')).resize((W,H),Image.BICUBIC))/255.
def clouds(s):
  n=sum(noise(4*2**i,3*2**i,s+i)*.5**i for i in range(5));return (n-n.min())/(n.max()-n.min())
def ramp(t,cs):
  p=np.linspace(0,1,len(cs));return np.dstack([np.interp(t,p,[c[i]/255 for c in cs]) for i in range(3)])
def scene(cs,keep=.3,tint=(1,1,1),gain=1.):
  t=(L*1.02).clip(0,1);g=ramp(t,cs);return (g*(1-keep)+a*np.array(tint)*keep)*gain
def add(g,m,c):return 1-(1-g.clip(0,1))*(1-np.clip(m,0,1)[...,None]*np.array(c)/255)
def over(g,m,c):m=np.clip(m,0,1)[...,None];return g*(1-m)+np.array(c)/255*m
def lune(el=303.8,R=92,S=300):
  # el : écart lune-soleil en degrés ; >180 = décroissante, éclairée à gauche (Europe)
  yy,xx=np.mgrid[0:S,0:S]-S/2+.5;th=np.radians(-18);u=xx*np.cos(th)+yy*np.sin(th);v=-xx*np.sin(th)+yy*np.cos(th)
  d=np.hypot(u,v)/R;al=np.clip((1-d)*R/1.4,0,1)
  z=np.sqrt(np.clip(1-d**2,0,1));e=np.radians(el);light=(u/R)*np.sin(e)-z*np.cos(e)
  lit=np.clip(light*5+.15,0,1)**.8
  n=np.asarray(Image.fromarray((np.random.default_rng(5).random((9,9))*255).astype('uint8')).resize((S,S),Image.BICUBIC))/255.
  c=np.array([1,.90,.68])*(1-.22*np.clip((n-.5)*3,0,1)[...,None])
  return c,al,lit
def rain(n,ln,sl,al,s,w=1.3):
  q=Image.new('L',(W,H),0);d=ImageDraw.Draw(q);r=np.random.default_rng(s)
  for _ in range(n):
    X,Y,k=r.random()*W*1.2-60,r.random()*H,.5+r.random();d.line((X,Y,X-sl*k,Y+ln*k),fill=int(al*k*170),width=1 if k<1 else 2)
  return np.asarray(q.filter(ImageFilter.GaussianBlur(.7)))/255.
def flakes(s):
  m=np.zeros((H,W));r=np.random.default_rng(s)
  for n,R,b,al in((420,2,.6,.75),(150,4,1.2,.8),(34,8,3.2,.6)):
    q=Image.new('L',(W,H),0);d=ImageDraw.Draw(q)
    for _ in range(n):
      X,Y,k=r.random()*W,r.random()*H,R*(.6+.6*r.random());d.ellipse((X-k,Y-k,X+k,Y+k),fill=int(al*255))
    m=np.maximum(m,np.asarray(q.filter(ImageFilter.GaussianBlur(b)))/255.)
  return m
def nuit():
  g=scene([(6,11,11),(22,36,30),(52,78,64),(92,120,96)],.10,(.5,.6,.55))
  cx,cy=600,520;d=np.hypot(x-cx,y-cy)
  g=g*(.55+.75*np.exp(-d/330))[...,None]
  g=over(g,sky*.55*np.clip((700-y)/500,0,1),(20,36,38))
  st=np.zeros((H,W));r=np.random.default_rng(9);q=Image.new('L',(W,H),0);D=ImageDraw.Draw(q)
  for _ in range(90):
    X,Y,k=r.random()*W,300+r.random()*330,.8+1.3*r.random()**3;D.ellipse((X-k,Y-k,X+k,Y+k),fill=int(90+150*r.random()))
  g=add(g,np.asarray(q)/255.*np.clip((far-.80)/.12,0,1)*np.clip((560-y)/60,0,1)*np.clip((x-400)/50,0,1)*np.clip((d-130)/60,0,1),(255,236,200))
  sm=np.dstack([bl(g[...,k],26) for k in range(3)]);w=np.clip((far-.30)/.3,0,1)*np.exp(-(d/150)**4);g=g*(1-w[...,None])+sm*w[...,None]
  c,al,lit=lune();S=300;o=(slice(cy-150,cy+150),slice(cx-150,cx+150));front=np.clip((far-.34)/.3,0,1)
  A=np.zeros((H,W));A[o]=al*(1-lit)
  g=add(g,np.exp(-np.maximum(d-60,0)/120)*.40*(.25+.75*far)*(1-.12*A*front),(240,206,138))
  v=(al*lit*front[o])[...,None];g[o]=g[o]*(1-v)+c*v
  return g
def soleil():
  g=scene([(20,26,14),(74,88,40),(158,166,92),(240,238,200)],.55,(1.12,1.04,.74),1.06)
  t=np.clip((y-330)/560,0,1);ciel=np.array([92,150,178])/255*(1-t[...,None])+np.array([250,222,158])/255*t[...,None]
  m=(np.clip((far-.25)/.5,0,1)*(.86-.42*t))[...,None];g=g*(1-m)+ciel*m
  cx,cy=640,430;d=np.hypot(x-cx,y-cy);an=np.arctan2(y-cy,x-cx)
  ry=(.5+.5*np.sin(an*19+2*np.sin(an*5)))**3*np.exp(-d/520)
  g=add(g,np.exp(-d/120)*.95*(.25+.75*far),(255,214,118));g=add(g,bl(ry,4)*.42,(255,206,110));g=over(g,np.exp(-(d/52)**8)*np.clip(far*2.4,0,1),(255,244,200))
  lit=np.clip((bl(L,1)-np.roll(bl(L,1),-6,1)),0,1)*4*(1-far);g=add(g,lit*.38,(255,200,90))
  return np.clip((g-.5)*1.10+.5,0,1)
def nuages():
  g=scene([(16,20,17),(48,58,46),(104,116,98),(176,182,164)],.25,(.8,.82,.78),.92)
  c=np.clip((clouds(21)-.40)*3.2,0,1);hl=np.clip((c-np.roll(c,-14,0))*2.2,0,1);g=over(g,sky*.55,(92,108,104));g=over(g,sky*.8*c,(150,158,148));return over(g,sky*.7*hl,(214,212,192))
def pluie():
  g=scene([(9,15,15),(30,44,42),(72,92,88),(122,142,136)],.15,(.6,.7,.7),.86)
  g=over(g,sky*.55*clouds(33),(66,80,80));g=over(g,far*.25,(108,126,122))
  g=add(g,rain(520,74,13,.62,4),(206,220,214));return g
def orage():
  g=scene([(6,10,13),(22,31,35),(54,66,70),(98,108,110)],.1,(.5,.55,.6),.8)
  g=over(g,sky*.8*clouds(50),(28,34,42))
  r=np.random.default_rng(31);K=3;q=Image.new('L',(W*K,H*K),0);D=ImageDraw.Draw(q)
  def frac(p0,p1,amp,n):
    P=[p0,p1]
    for _ in range(n):
      Q=[P[0]]
      for u,v in zip(P,P[1:]):
        dx,dy=v[0]-u[0],v[1]-u[1];t=.35+.3*r.random();k=r.normal(0,amp);l=np.hypot(dx,dy)+1e-6;Q+=[(u[0]+dx*t-dy/l*k,u[1]+dy*t+dx/l*k),v]
      P=Q;amp*=.56
    return P
  def trace(P,w0,w1,al0,al1):
    for i,(u,v) in enumerate(zip(P,P[1:])):
      t=i/len(P);w=w0+(w1-w0)*t;D.line((u[0]*K,u[1]*K,v[0]*K,v[1]*K),fill=int(255*(al0+(al1-al0)*t)),width=max(1,round(w*K)))
  M=frac((590,250),(545,830),46,6);trace(M,4.2,1.6,1,.9)
  for i,dx,dy,w in((12,-120,150,1.6),(22,95,170,1.8),(33,-90,120,1.2),(27,40,70,.9),(44,70,110,1.1)):
    u=M[i];B2=frac(u,(u[0]+dx,u[1]+dy),22,5);trace(B2,w,.4,.75,.12)
  b=np.asarray(q.resize((W,H),Image.LANCZOS))/255.;f=np.clip((far-.5)/.25,0,1)
  g=add(g,bl(b,60)*3.4*(.3+.7*far),(190,190,226));g=add(g,bl(b,9)*1.5*f,(214,210,244));g=over(g,b*1.1*f,(252,248,250))
  return add(g,rain(420,96,26,.5,8),(190,204,210))
def neige():
  g=scene([(20,27,29),(62,76,76),(140,154,152),(222,226,218)],.15,(.85,.9,.95),.95)
  top=np.zeros((H,W))
  Lb=bl(L,1)
  for k in(4,7,10):
    top=np.maximum(top,np.clip((np.roll(Lb,k,0)-Lb-.045)/.10,0,1)*(1-far))
  top=bl(top,1.1)*np.clip((y-300)/60,0,1)
  g=over(g,top*.85,(232,234,226))
  sol=np.clip((y-1080)/130,0,1)*(.45+.55*clouds(61))*np.clip((L-.10)/.16,0,1)
  g=over(g,bl(sol,2)*.85,(214,220,216));g=over(g,far*.3,(206,212,206))
  return over(g,flakes(5),(250,248,240))
def brouillard():
  g=scene([(28,34,28),(66,76,64),(126,134,116),(186,188,166)],.12,(.9,.9,.85),.95)
  dep=np.clip(bl(far,16)*1.2+.25*np.clip((1000-y)/600,0,1),0,1);g=over(g,dep*.72,(178,180,158))
  n=noise(14,2,71)*.6+noise(30,4,72)*.4;band=np.exp(-((y-900)/190)**2)
  return over(g,band*(.35+.75*n),(188,188,166))
S=dict(nuit=nuit,soleil=soleil,nuages=nuages,pluie=pluie,orage=orage,neige=neige,brouillard=brouillard)
for k in (sys.argv[1:] or S):
  g=S[k]();g=g*np.clip(1.06-.34*((x-W/2)/(W*.6))**2,0,1)[...,None]+(rng.random((H,W,1))-.5)*.018
  Image.fromarray((g.clip(0,1)*255).astype('uint8')).save(f'm-{k}.png')
