# общий вывод: usdz для iPhone и glb для Android. parts: {материал: [(P,N,UV,I)]}, mats: {материал: dict(col=(r,g,b) linear|None, tex='путь.jpg'|None, rough, op, em)}
import numpy as np,json,struct,os,shutil
from pxr import Usd,UsdGeom,UsdShade,Sdf,Gf,Vt,UsdUtils
def merge(L):
    o=0;P=[];N=[];U=[];I=[]
    for p,n,u,i in L: P.append(p);N.append(n);U.append(u if u is not None else np.zeros((len(p),2)));I.append(i+o);o+=len(p)
    P=np.concatenate(P).astype(np.float32);N=np.concatenate(N);U=np.concatenate(U).astype(np.float32);I=np.concatenate(I)
    N=(N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6)).astype(np.float32)
    # склейка одинаковых вершин
    k=np.concatenate([np.round(P*2000),np.round(N*60),np.round(U*4096)],1).astype(np.int32); _,f,v=np.unique(k,axis=0,return_index=True,return_inverse=True); v=v.reshape(-1); I=v[I]; g=(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2]); I=I[g]; r,v=np.unique(I,return_inverse=True); f=f[r]; return P[f],N[f],U[f],v.reshape(-1,3)
def usdz(path,name,parts,mats,scale):
    d=path+'_d'; shutil.rmtree(d,ignore_errors=True); os.makedirs(d+'/t'); st=Usd.Stage.CreateNew(f'{d}/{name}.usdc'); UsdGeom.SetStageUpAxis(st,'Y'); UsdGeom.SetStageMetersPerUnit(st,1); root=UsdGeom.Xform.Define(st,'/'+name); st.SetDefaultPrim(root.GetPrim()); Usd.ModelAPI(root).SetKind('component'); root.AddScaleOp().Set(Gf.Vec3f(scale)); 
    root.GetPrim().ApplyAPI('Preliminary_AnchoringAPI') if False else None
    root.GetPrim().CreateAttribute('preliminary:anchoring:type',Sdf.ValueTypeNames.Token,True).Set('plane'); root.GetPrim().CreateAttribute('preliminary:planeAnchoring:alignment',Sdf.ValueTypeNames.Token,True).Set('horizontal')
    for i,(m,(P,N,U,I)) in enumerate(parts.items()):
        q=mats[m]; ms=UsdGeom.Mesh.Define(st,f'/{name}/m{i}'); ms.CreatePointsAttr(Vt.Vec3fArray.FromNumpy(P)); ms.CreateFaceVertexCountsAttr(Vt.IntArray.FromNumpy(np.full(len(I),3,np.int32))); ms.CreateFaceVertexIndicesAttr(Vt.IntArray.FromNumpy(I.astype(np.int32).reshape(-1))); ms.CreateNormalsAttr(Vt.Vec3fArray.FromNumpy(N)); ms.SetNormalsInterpolation('vertex'); ms.CreateSubdivisionSchemeAttr('none'); ms.CreateDoubleSidedAttr(True); ms.CreateExtentAttr(Vt.Vec3fArray.FromNumpy(np.stack([P.min(0),P.max(0)]).astype(np.float32)))
        mt=UsdShade.Material.Define(st,f'/{name}/L/mat{i}'); s=UsdShade.Shader.Define(st,f'/{name}/L/mat{i}/s'); s.CreateIdAttr('UsdPreviewSurface'); s.CreateInput('roughness',Sdf.ValueTypeNames.Float).Set(q.get('rough',.8)); s.CreateInput('metallic',Sdf.ValueTypeNames.Float).Set(q.get('metal',0.)); s.CreateInput('opacity',Sdf.ValueTypeNames.Float).Set(q.get('op',1.))
        if q.get('tex'):
            f=os.path.basename(q['tex']); shutil.copy(q['tex'],f'{d}/t/{f}'); UsdGeom.PrimvarsAPI(ms).CreatePrimvar('st',Sdf.ValueTypeNames.TexCoord2fArray,'vertex').Set(Vt.Vec2fArray.FromNumpy(np.stack([U[:,0],1-U[:,1]],1).astype(np.float32)))
            r=UsdShade.Shader.Define(st,f'/{name}/L/mat{i}/r'); r.CreateIdAttr('UsdPrimvarReader_float2'); r.CreateInput('varname',Sdf.ValueTypeNames.String).Set('st'); t=UsdShade.Shader.Define(st,f'/{name}/L/mat{i}/t'); t.CreateIdAttr('UsdUVTexture'); t.CreateInput('file',Sdf.ValueTypeNames.Asset).Set('t/'+f); t.CreateInput('st',Sdf.ValueTypeNames.Float2).ConnectToSource(r.CreateOutput('result',Sdf.ValueTypeNames.Float2)); w='clamp' if q.get('clamp') else 'repeat'; t.CreateInput('wrapS',Sdf.ValueTypeNames.Token).Set(w); t.CreateInput('wrapT',Sdf.ValueTypeNames.Token).Set(w); t.CreateInput('sourceColorSpace',Sdf.ValueTypeNames.Token).Set('sRGB'); o=t.CreateOutput('rgb',Sdf.ValueTypeNames.Float3)
            if q.get('em'): s.CreateInput('emissiveColor',Sdf.ValueTypeNames.Color3f).ConnectToSource(o)
            s.CreateInput('diffuseColor',Sdf.ValueTypeNames.Color3f).ConnectToSource(o)
        else:
            c=Gf.Vec3f(*[float(x) for x in q['col']]); s.CreateInput('diffuseColor',Sdf.ValueTypeNames.Color3f).Set(c)
            if q.get('em'): s.CreateInput('emissiveColor',Sdf.ValueTypeNames.Color3f).Set(c*float(q['em']))
        mt.CreateSurfaceOutput().ConnectToSource(s.ConnectableAPI(),'surface'); UsdShade.MaterialBindingAPI.Apply(ms.GetPrim()).Bind(mt)
    st.GetRootLayer().Save(); 
    if os.path.exists(path): os.remove(path)
    z=Sdf.ZipFileWriter.CreateNew(path); z.AddFile(f'{d}/{name}.usdc',f'{name}.usdc'); [z.AddFile(f'{d}/t/{f}',f't/{f}') for f in sorted(os.listdir(d+'/t'))]; z.Save()
    print('usdz',round(os.path.getsize(path)/1e6,1),'МБ')
def glb(path,parts,mats,scale):
    B=bytearray(); V=[];A=[];M=[];T=[];IM=[];ME=[]; tx={}
    def bv(b,t=None):
        while len(B)%4: B.append(0)
        V.append(dict(buffer=0,byteOffset=len(B),byteLength=len(b),**({'target':t} if t else {}))); B.extend(b); return len(V)-1
    for m,(P,N,U,I) in parts.items():
        q=mats[m]; at={}
        A.append(dict(bufferView=bv(P.tobytes(),34962),componentType=5126,count=len(P),type='VEC3',min=P.min(0).tolist(),max=P.max(0).tolist())); at['POSITION']=len(A)-1
        A.append(dict(bufferView=bv(N.tobytes(),34962),componentType=5126,count=len(P),type='VEC3')); at['NORMAL']=len(A)-1
        pb=dict(roughnessFactor=q.get('rough',.8),metallicFactor=q.get('metal',0.))
        if q.get('tex'):
            A.append(dict(bufferView=bv(U.tobytes(),34962),componentType=5126,count=len(P),type='VEC2')); at['TEXCOORD_0']=len(A)-1
            if q['tex'] not in tx: IM.append(dict(bufferView=bv(open(q['tex'],'rb').read()),mimeType='image/jpeg')); T.append(dict(source=len(IM)-1,sampler=0)); tx[q['tex']]=len(T)-1
            pb['baseColorTexture']=dict(index=tx[q['tex']])
        else: pb['baseColorFactor']=[float(x) for x in q['col']]+[q.get('op',1.)]
        mm=dict(name=m,pbrMetallicRoughness=pb,doubleSided=True)
        if q.get('op',1)<1: mm['alphaMode']='BLEND'
        if q.get('em'): mm['emissiveFactor']=[1,1,1] if q.get('tex') else [min(1,float(x)*q['em']) for x in q['col']]; mm.update({'emissiveTexture':pb['baseColorTexture']} if q.get('tex') else {})
        M.append(mm); A.append(dict(bufferView=bv(I.astype(np.uint32).tobytes(),34963),componentType=5125,count=I.size,type='SCALAR')); ME.append(dict(attributes=at,indices=len(A)-1,material=len(M)-1))
    while len(B)%4: B.append(0)
    j=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0,scale=[scale]*3)],meshes=[dict(primitives=ME)],materials=M,accessors=A,bufferViews=V,buffers=[dict(byteLength=len(B))]); 
    if IM: j.update(images=IM,textures=T,samplers=[dict(wrapS=10497,wrapT=10497)])
    s=json.dumps(j,separators=(',',':')).encode(); s+=b' '*(-len(s)%4); open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(s)+len(B))+struct.pack('<II',len(s),0x4E4F534A)+s+struct.pack('<II',len(B),0x004E4942)+bytes(B)); print('glb',round(os.path.getsize(path)/1e6,1),'МБ')
