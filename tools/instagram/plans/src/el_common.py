import numpy as np, cv2, sys
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from el_align import cls, align
def common(fa,fb,out):
    (v,dx,dy),_=align(fa,fb)
    ia,a,ga=cls(fa); ib,b,gb=cls(fb); H,W=a.shape
    M=np.float32([[1,0,dx],[0,1,dy]])
    bw=cv2.warpAffine(b,M,(W,H),flags=cv2.INTER_NEAREST); gbw=cv2.warpAffine(gb,M,(W,H),flags=cv2.INTER_NEAREST)
    valid=cv2.warpAffine(np.ones_like(b),M,(W,H),flags=cv2.INTER_NEAREST)
    k=np.ones((5,5),np.uint8)
    cb=a&cv2.dilate(bw,k); cg=ga&cv2.dilate(gbw,k)
    # partitions band 95-115 from a
    bb,gg,rr=[ia[...,i].astype(np.int16) for i in range(3)]
    mx=np.maximum(np.maximum(rr,gg),bb); mn=np.minimum(np.minimum(rr,gg),bb); sat=mx-mn
    part=((sat<25)&(mx>=90)&(mx<120)).astype(np.uint8)
    blue=((bb>150)&(rr<80)&(gg<80)).astype(np.uint8)
    np.savez_compressed(out,black=cb,grey=cg,part=part,blue=blue,valid=valid,shift=np.array([dx,dy]),bblack=bw)
    vis=np.full((H,W,3),255,np.uint8)
    vis[cg>0]=(150,150,150); vis[part>0]=(90,90,90); vis[cb>0]=(0,0,0); vis[blue>0]=(255,0,0)
    cv2.imwrite(out+'_vis.jpg',cv2.resize(vis,(W//2,H//2),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,88])
    print(out,dx,dy,v)
if __name__=='__main__':
    common(sys.argv[1],sys.argv[2],sys.argv[3])
