#!/bin/bash
# go9.sh : textures back, then the slabs and roof edges, then test frames
cd /workspace/pine; P=/opt/blender/5.3/python/bin/python3.13; export PYTHONPATH=/workspace/pine/pylib SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt LC_ALL=C.UTF-8
openssl enc -d -aes-256-cbc -pbkdf2 -pass file:secret.key -in xf/a9.enc | tar xf - -C /workspace; echo "ADD $? $(date +%T)" >> st.txt
ln -sfn ../ctex work/vzr/ctex
$P n7/fetch9.py > fetch9.log 2>&1; echo "FETCH $? $(grep -c 'NO\|FAIL\|SKIP' fetch9.log) $(date +%T)" >> st.txt
/opt/blender/blender -b -noaudio work/vzr/full.blend -P n7/unp9.py 2>&1 | grep "UNP\|rror" >> st.txt
$P recolor.py >> fetch9.log 2>&1; $P n7/tx18.py >> fetch9.log 2>&1; echo "TEX $? $(date +%T)" >> st.txt
$P -c "
import json,os
D=json.load(open('miss.json'));L=[k+'/'+f for k,v in D.items() for f in set(v) if not os.path.exists(k+'/'+f)];print('STILL MISSING',len(L));[print(' ',x.replace('/workspace/pine/work/','')) for x in L[:30]]" >> st.txt
