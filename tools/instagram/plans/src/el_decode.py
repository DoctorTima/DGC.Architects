import json,base64,re,sys
def decode(files,out):
    s=''
    for f in files:
        t=json.load(open(f))[0]['text']
        s+=re.match(r'\s*"([^"]*)"',t).group(1)
    open(out,'wb').write(base64.b64decode(s.split(',',1)[1] if s.startswith('data:') else s))
if __name__=='__main__':
    decode(sys.argv[2:],sys.argv[1])
