import json,struct,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
class G:
    def __init__(s,p):
        b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.b=b[28+n:]
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; t=CT[a['componentType']]; c=NC[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0); sz=np.dtype(t).itemsize*c
        if st and st!=sz: r=np.lib.stride_tricks.as_strided(np.frombuffer(s.b,np.uint8,offset=o)[:],(a['count'],sz),(st,1)).copy().view(t).reshape(-1,c)
        else: r=np.frombuffer(s.b,t,a['count']*c,o).reshape(-1,c)
        r=r.astype(np.float32) if t==np.float32 else r
        if a.get('normalized'): r=np.maximum(r.astype(np.float32)/np.iinfo(t).max,-1)
        return r
    def img(s,i):
        v=s.j['bufferViews'][s.j['images'][i]['bufferView']]; return s.b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
    def meshes(s):
        for n in s.j['nodes']:
            if 'mesh' not in n: continue
            M=np.eye(4)
            if 'matrix' in n: M=np.array(n['matrix']).reshape(4,4).T
            else:
                x,y,z,w=n.get('rotation',[0,0,0,1]); R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]); M[:3,:3]=R*np.array(n.get('scale',[1,1,1])); M[:3,3]=n.get('translation',[0,0,0])
            for p in s.j['meshes'][n['mesh']]['primitives']:
                A={k:s.acc(v) for k,v in p['attributes'].items()}; I=s.acc(p['indices']).astype(np.int64).reshape(-1,3) if 'indices' in p else np.arange(len(A['POSITION'])).reshape(-1,3)
                yield n.get('name',''),s.j['materials'][p['material']],M,A,I
