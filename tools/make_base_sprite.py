from PIL import Image
import numpy as np
new=Image.open('/mnt/user-data/uploads/bcb528d2-image.png').convert('RGBA')
a=np.array(new)
white=(a[:,:,:3].min(axis=2)>235)
op=(a[:,:,3]>=128)&~white
x0,y0,x1,y1=193,35,729,1504
TOP,H=3,137
s=(y1-y0+1)/H
W=round((x1-x0+1)/s); OX=16
pal_img=Image.fromarray(a[:,:,:3]).quantize(colors=72,method=Image.MEDIANCUT,dither=Image.NONE)
idx=np.array(pal_img); pal=np.array(pal_img.getpalette()[:216]).reshape(-1,3)
lum=pal.sum(1)
out=np.zeros((144,96,4),np.uint8)
for j in range(H):
  for i in range(W):
    sy0=int(y0+j*s); sy1=int(y0+(j+1)*s); sx0=int(x0+i*s); sx1=int(x0+(i+1)*s)
    bo=op[sy0:sy1,sx0:sx1]; cov=bo.mean()
    if cov<0.42: continue
    bi=idx[sy0:sy1,sx0:sx1][bo]
    cnt=np.bincount(bi,minlength=72).astype(float)
    # favour dark outline colours so the contour survives
    dark=lum<150; 
    if cnt[dark].sum()>0.30*cnt.sum(): cnt[~dark]=0
    k=cnt.argmax(); X=OX+i
    if 0<=X<96: out[TOP+j,X,:3]=pal[k]; out[TOP+j,X,3]=255
Image.fromarray(out).save('base_new.png')
# --- feature-preservation pass: keep small saturated details (hoop, lips, clip) that majority voting loses
src=a[:,:,:3].astype(int); R,G,B=src[...,0],src[...,1],src[...,2]
gold=(R>200)&(G>165)&(B<70)&(G>0.78*R)&op
pink=(R>200)&(G<150)&(B>110)&op
for j in range(H):
  for i in range(W):
    sy0=int(y0+j*s); sy1=int(y0+(j+1)*s); sx0=int(x0+i*s); sx1=int(x0+(i+1)*s); X=OX+i
    if not (0<=X<96): continue
    g=gold[sy0:sy1,sx0:sx1].mean(); p=pink[sy0:sy1,sx0:sx1].mean()
    Y=TOP+j
    if g>0.15 and 34<=X<=44 and 26<=Y<=37: out[Y,X]=(236,190,36,255)
    elif p>0.25 and ((28<=X<=46 and 10<=Y<=24) or (46<=X<=58 and 28<=Y<=35)): out[TOP+j,X]=(236,92,168,255)
# hair clip: plain pink pixel clip with a white heart (generic, no character)
ys,xs=np.nonzero((out[10:24,28:46,0]==236)&(out[10:24,28:46,1]==92))
if len(xs):
  cx0,cy0,cx1,cy1=28+xs.min(),10+ys.min(),28+xs.max(),10+ys.max()
  out[cy0:cy1+1,cx0:cx1+1]=(236,92,168,255)
  out[cy0,cx0:cx1+1]=out[cy1,cx0:cx1+1]=(150,40,100,255)
  out[cy0:cy1+1,cx0]=out[cy0:cy1+1,cx1]=(150,40,100,255)
  hx,hy=(cx0+cx1)//2-2,(cy0+cy1)//2-1
  heart=[".X.X.","XXXXX",".XXX.","..X.."]
  for dy,row in enumerate(heart):
    for dx,ch in enumerate(row):
      if ch=='X' and cy0<hy+dy<cy1 and cx0<hx+dx<cx1: out[hy+dy,hx+dx]=(255,255,255,255)
  print('clip',cx0,cy0,cx1,cy1)
Image.fromarray(out).save('base_new.png')
