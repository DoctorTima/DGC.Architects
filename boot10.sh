#!/bin/bash
# boot10.sh : one command from an empty server to the scene x42 : boot9 (Blender, scene, code), textures, slabs, roof edges, glass panel
cd /workspace; R=https://raw.githubusercontent.com/DoctorTima/DGC.Architects/${1:-xfer-pine}
curl -sfLO $R/boot9.sh; curl -sfLO $R/miss.py; curl -sfLO $R/go9.sh; bash boot9.sh > boot.log 2>&1
cd /workspace/pine; say(){ echo "$* $(date +%T)" >> st.txt; }
curl -sfL $R/n7.enc | openssl enc -d -aes-256-cbc -pbkdf2 -pass file:secret.key | tar xf -; say CODE10 $?
mkdir -p work/ext out; cp n7/trees.json work/ext/
/opt/blender/blender -b -noaudio -P ../miss.py > miss.log 2>&1; say MISS $?
cp ../go9.sh .; bash go9.sh > go9.log 2>&1
curl -sfL $R/n7.enc | openssl enc -d -aes-256-cbc -pbkdf2 -pass file:secret.key | tar xf -      # go9 brings older code back: take the new one again
/opt/blender/5.3/python/bin/python3.13 n7/unp9b.py > unp9b.log 2>&1; say TEXTURES $(tail -1 unp9b.log | cut -c1-20)
bash n7/fx7.sh x39.blend x40.blend fix23.py; bash n7/fx7.sh x40.blend x41.blend fix24.py; rm -f work/vzr/x40.blend; bash n7/fx7.sh x41.blend x42.blend fix25.py; rm -f work/vzr/x41.blend
for c in c13 c14 c15 c16; do /opt/blender/5.3/python/bin/python3.13 n7/$c.py >> st.txt; done
echo 'curl -sfL https://raw.githubusercontent.com/DoctorTima/DGC.Architects/$1/n7.enc | openssl enc -d -aes-256-cbc -pbkdf2 -pass file:/workspace/pine/secret.key | tar xf - -C /workspace/pine && echo CODE $1 ok' > nk.sh
say BOOT10
