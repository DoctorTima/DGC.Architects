import json,sys
rows=json.load(open(sys.argv[1])); by={r['name']:r for r in rows}
ch={}
for r in rows: ch.setdefault(r['parent'],[]).append(r['name'])
def sub(n):
    out=[n]
    for c in ch.get(n,[]): out+=sub(c)
    return out
res=[]
for r in rows:
    if r['parent']: continue
    ms=[by[n] for n in sub(r['name']) if by[n]['type']=='MESH' and 'lo' in by[n] and by[n]['polys']]
    if not ms: print('--',r['name'],r['type']); continue
    lo=[min(m['lo'][i] for m in ms) for i in range(3)]; hi=[max(m['hi'][i] for m in ms) for i in range(3)]
    mats=sorted({x for m in ms for x in m['mats']}); p=sum(m['polys'] for m in ms)
    res.append((lo,hi,r['name'],p,mats))
for lo,hi,n,p,m in sorted(res,key=lambda t:(round(t[0][0]),t[0][1])): print(f"{n[:34]:34s} x {lo[0]:7.2f} {hi[0]:7.2f} y {lo[1]:7.2f} {hi[1]:7.2f} z {lo[2]:6.2f} {hi[2]:6.2f} p{p:6d} {','.join(m)[:70]}")
