import numpy as np, cv2, sys
def cls(f):
    im=cv2.imread(f); b,g,r=[im[...,i].astype(np.int16) for i in range(3)]
    mx=np.maximum(np.maximum(r,g),b); mn=np.minimum(np.minimum(r,g),b); sat=mx-mn
    return im,((sat<40)&(mx<90)).astype(np.uint8),((sat<25)&(mx>=120)&(mx<252)).astype(np.uint8)
def align(fa,fb,rng=700):
    _,a,ga=cls(fa); _,b,gb=cls(fb); H,W=a.shape
    # use wall hatch (grey) + black, downsample x4
    A=cv2.resize(((a|ga)*255).astype(np.uint8),(W//4,H//4),interpolation=cv2.INTER_AREA).astype(np.float32)
    B=cv2.resize(((b|gb)*255).astype(np.uint8),(b.shape[1]//4,b.shape[0]//4),interpolation=cv2.INTER_AREA).astype(np.float32)
    # template = central part of B
    h,w=B.shape; t=B[h//6:h*5//6, w//6:w*5//6]
    res=cv2.matchTemplate(A,t,cv2.TM_CCORR_NORMED)
    _,mv,_,ml=cv2.minMaxLoc(res)
    dx=(ml[0]-w//6)*4; dy=(ml[1]-h//6)*4
    ad=cv2.dilate(a,np.ones((3,3),np.uint8))
    def score(dx,dy):
        bw=cv2.warpAffine(b,np.float32([[1,0,dx],[0,1,dy]]),(W,H),flags=cv2.INTER_NEAREST)
        return (ad&bw).sum()/max(bw.sum(),1)
    best=(score(dx,dy),dx,dy)
    for ddx in np.arange(dx-6,dx+6.1,0.5):
        for ddy in np.arange(dy-6,dy+6.1,0.5):
            v=score(ddx,ddy)
            if v>best[0]: best=(v,ddx,ddy)
    return best, mv
if __name__=='__main__':
    print(align(sys.argv[1],sys.argv[2]))
