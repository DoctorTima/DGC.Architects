#!/bin/bash
# boot9.sh : new server for the street scene x39. Everything secret comes later in key_enc.hex, encrypted for this server only
mkdir -p /workspace/pine/work/vzr /workspace/pine/work/tex2 /workspace/pine/work/ph && cd /workspace/pine
L=/workspace/pine/st.txt; say(){ echo "$* $(date +%T)" >> $L; }
[ -f pod_key.pem ] || { openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out pod_key.pem 2>/dev/null; chmod 600 pod_key.pem; openssl pkey -in pod_key.pem -pubout -outform DER | od -An -v -tx1 | tr -d ' \n' > pod_pub.hex; }
say KEYPAIR
(apt-get update -qq; apt-get install -y -qq zstd libxi6 libxxf86vm1 libxfixes3 libxrender1 libgl1 libxkbcommon0 libsm6 libice6 libegl1 libgomp1 > apt.log 2>&1; say APT $?) &
(mkdir -p /opt/blender; curl -sL https://download.blender.org/release/Blender5.3/blender-5.3.0-linux-x64.tar.xz | tar xJ -C /opt/blender --strip-components=1; say BLENDER $? $(ls /opt/blender | wc -l)
 PY=$(ls /opt/blender/5.3/python/bin/python3* | head -1); $PY -m pip install -q --target /workspace/pine/pylib shapely opencv-python-headless scipy OpenEXR pillow mapbox_earcut > pip.log 2>&1; say PIP $?) &
B=https://d2ol7oe51mr4n9.cloudfront.net/user_3GmIsmBP3Awya8tdHMJEi5TrONt; i=0
for f in 9632a733-bb1b-4336-90cf-46df265c85de a538f176-ea06-40ed-8840-742068febe28 6b898bef-3266-47ed-91d5-c996965b5d5b b79382a5-3ded-45fa-9111-cad254e02a9a; do curl -sf --retry 5 -o sc$i $B/$f.zip & i=$((i+1)); done
git clone -q --depth 1 -b xfer-pine https://github.com/DoctorTima/DGC.Architects.git xf > clone.log 2>&1; say CLONE $? $(ls xf | wc -l)
wait; cat sc0 sc1 sc2 sc3 > x39.enc; say PARTS $(md5sum x39.enc | cut -c1-32); rm -f sc0 sc1 sc2 sc3
until [ -s key_enc.hex ]; do sleep 2; done
python3 -c "open('key.enc','wb').write(bytes.fromhex(open('key_enc.hex').read().strip()))" && openssl pkeyutl -decrypt -inkey pod_key.pem -pkeyopt rsa_padding_mode:oaep -in key.enc -out secret.key && chmod 600 secret.key; say SECRET $(wc -c < secret.key)
D="openssl enc -d -aes-256-cbc -pbkdf2 -pass file:secret.key"
$D -in x39.enc | zstd -d -q -o work/vzr/x39.blend -f; say SCENE $? $(stat -c %s work/vzr/x39.blend); rm -f x39.enc
cat xf/p_* | $D | tar xf - ; say P $?
cat xf/q_* | $D | tar xf - -C work; say Q $?
cat xf/r_* | $D | tar xf - -C work; say R $?
cat xf/s_* | $D | tar xf - -C work; say S $?
$D -in xf/x7.enc | tar xf - ; say X7 $?
$D -in xf/n9.enc | tar xf - -C /workspace; say CODE $? $(ls scripts | wc -l)
say READY
