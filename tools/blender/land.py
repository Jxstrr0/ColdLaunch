"""The pictures the ground is painted with. python -I land.py <folder of Poly Haven textures>     needs numpy, scipy, numba, pillow
land.webp and land-big.webp: four kinds of ground, one above the other: turf, mossy crag, bare stone, gravel. How high each dot stands is
in the see-through part. They are mixed from CC0 textures from polyhaven.com (1k jpg): <folder>/<name>/diff.jpg and disp.jpg.
worn.webp: hills worn by rain, as one picture that repeats: how the ground leans (red, green) and how deep a gully is (blue)."""
import numpy as np, os, sys
from numba import njit
from PIL import Image
from scipy.ndimage import gaussian_filter
OUT=os.path.dirname(os.path.abspath(__file__))+'/../../assets/models/'
def save(im,name,q): im.save(OUT+name+'.webp',quality=q,method=6,exact=True,alpha_quality=60); print(name,os.path.getsize(OUT+name+'.webp')//1024,'KB')

# worn.webp: drops of rain run down made-up hills, taking soil with them and leaving it lower down
from numba import njit
N=512; rng=np.random.default_rng(4)
def cloud(beta):
    f=np.fft.fftfreq(N)*N; r=np.hypot(*np.meshgrid(f,f)); r[0,0]=1; a=np.fft.ifft2(np.fft.fft2(rng.standard_normal((N,N)))*(r+1.5)**-beta).real; return (a-a.mean())/a.std()
@njit
def rain(h,wet,n,seed):
    N=h.shape[0]; np.random.seed(seed)
    for _ in range(n):
        x=np.random.random()*N; y=np.random.random()*N; vx=vy=0.; w=1.; s=0.; v=1.
        for _ in range(90):
            i=int(x)%N; j=int(y)%N; u=x-np.floor(x); t=y-np.floor(y); i1=(i+1)%N; j1=(j+1)%N
            a=h[j,i]; b=h[j,i1]; c=h[j1,i]; d=h[j1,i1]
            gx=(b-a)*(1-t)+(d-c)*t; gy=(c-a)*(1-u)+(d-b)*u; h0=a*(1-u)*(1-t)+b*u*(1-t)+c*(1-u)*t+d*u*t
            vx=vx*.12-gx*.88; vy=vy*.12-gy*.88; l=np.sqrt(vx*vx+vy*vy)
            if l<1e-7: break
            vx/=l; vy/=l; nx=x+vx; ny=y+vy
            i2=int(np.floor(nx))%N; j2=int(np.floor(ny))%N; i3=(i2+1)%N; j3=(j2+1)%N; p=nx-np.floor(nx); q=ny-np.floor(ny)
            h1=h[j2,i2]*(1-p)*(1-q)+h[j2,i3]*p*(1-q)+h[j3,i2]*(1-p)*q+h[j3,i3]*p*q
            dh=h1-h0; cap=max(-dh,.004)*v*w*6
            if s>cap or dh>0:
                m=min(dh,s) if dh>0 else (s-cap)*.25; s-=m; e=m
            else:
                m=min((cap-s)*.28,-dh); s+=m; e=-m
            h[j,i]+=e*(1-u)*(1-t); h[j,i1]+=e*u*(1-t); h[j1,i]+=e*(1-u)*t; h[j1,i1]+=e*u*t
            wet[j,i]+=w; v=np.sqrt(max(0.,v*v-dh*3)); w*=.985; x=nx; y=ny
h=cloud(2.1)*26; wet=np.zeros((N,N))
for k in range(5): rain(h,wet,120000,k); h=gaussian_filter(h,.45,mode='wrap')
w=np.log1p(gaussian_filter(wet,.9,mode='wrap')); lo,hi=np.percentile(w,[1,99.5]); w=np.clip((w-lo)/(hi-lo),0,1)
fine=-gaussian_filter(w,1.1,mode='wrap')*14; fine-=gaussian_filter(fine,30,mode='wrap')*.6
gx=(np.roll(fine,-1,1)-np.roll(fine,1,1))/2; gy=(np.roll(fine,-1,0)-np.roll(fine,1,0))/2; k=np.percentile(np.hypot(gx,gy),99); print('lean',k)
im=np.dstack([gx/k*.5+.5,gy/k*.5+.5,w]); save(Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)),'worn',80)

# land.webp
S=sys.argv[1]+'/'; B=1024
def pic(n,k='diff'): return np.asarray(Image.open(f'{S}{n}/{k}.jpg').convert('RGB').resize((B,B),Image.LANCZOS)).astype(float)/255
def high(n): h=pic(n,'disp').mean(2); a,b=np.percentile(h,[1,99]); return np.clip((h-a)/(b-a),0,1)
lum=lambda c:(c@[.3,.59,.11])[...,None]
def even(c,s=150,k=.7): m=np.dstack([gaussian_filter(c[...,i],s,mode='wrap') for i in range(3)]); return c*(1-k+k*c.mean((0,1))/m)
def tone(c,sat,tint,mean,con=1.):
    l=lum(c); c=(l+(c-l)*sat)*np.array(tint); m=c.mean((0,1)); c=m+(c-m)*con; return np.clip(c*mean/lum(c).mean(),0,1)
turf=tone(even(pic('aerial_grass_rock'))*.55+even(pic('leafy_grass'))[:, ::-1]*.45,.62,(.98,1,.92),.36,1.45)
crag=tone(even(pic('aerial_rocks_02')),.72,(1,1,1.0),.37,1.1)
stone=tone(even(pic('marble_cliff_05'))*.6+even(pic('rock_face_04'))*.4,.9,(1.03,1,.95),.42,1.35)
beach=tone(even(pic('rocky_trail')),.8,(1,1,1),.50,1.1)
hs=[high('leafy_grass')[:, ::-1]*.5+high('aerial_grass_rock')*.5,high('aerial_rocks_02'),high('marble_cliff_05')*.6+high('rock_face_04')*.4,high('rocky_trail')]
out=np.vstack([np.dstack([c,.4+.6*h]) for c,h in zip((turf,crag,stone,beach),hs)])
im=Image.fromarray((np.clip(out,0,1)*255+.5).astype(np.uint8)); save(im,'land-big',58); save(im.resize((512,2048),Image.LANCZOS),'land',60)
