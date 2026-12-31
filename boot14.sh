#!/bin/bash
# boot14.sh : empty server -> scene of the rooms s11 with its textures, then (street) x39 -> x45 in the background. Key comes in key_enc.hex, encrypted for this server only
mkdir -p /workspace/pine/work/vzr && cd /workspace/pine
L=/workspace/pine/st.txt; say(){ echo "$* $(date +%T)" >> $L; }
[ -f pod_key.pem ] || { openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out pod_key.pem 2>/dev/null; chmod 600 pod_key.pem; openssl pkey -in pod_key.pem -pubout -outform DER | od -An -v -tx1 | tr -d ' \n' > pod_pub.hex; }
say KEYPAIR
(apt-get update -qq; apt-get install -y -qq zstd libxi6 libxxf86vm1 libxfixes3 libxrender1 libgl1 libxkbcommon0 libsm6 libice6 libegl1 libgomp1 > apt.log 2>&1; say APT $?) &
(mkdir -p /opt/blender; curl -sL https://download.blender.org/release/Blender5.3/blender-5.3.0-linux-x64.tar.xz | tar xJ -C /opt/blender --strip-components=1; say BLENDER $? $(ls /opt/blender | wc -l)
 PY=$(ls /opt/blender/5.3/python/bin/python3* | head -1); $PY -m pip install -q --target /workspace/pine/pylib shapely opencv-python-headless scipy OpenEXR pillow mapbox_earcut > pip.log 2>&1; say PIP $?) &
wait
until [ -s key_enc.hex ]; do sleep 2; done
python3 -c "open('key.enc','wb').write(bytes.fromhex(open('key_enc.hex').read().strip()))" && openssl pkeyutl -decrypt -inkey pod_key.pem -pkeyopt rsa_padding_mode:oaep -in key.enc -out secret.key && chmod 600 secret.key; say SECRET $(wc -c < secret.key)
B=https://d2ol7oe51mr4n9.cloudfront.net/user_3GmIsmBP3Awya8tdHMJEi5TrONt; i=0; mkdir -p /tmp/p
IDS="69dfc1cb-a4bd-4e85-8530-ada492ab289b 4393ca83-4fb0-49d0-b5c4-f737a9ccd443 27f47fb4-e0d6-4c50-afb5-02b9f5ec9c30 48e6c7fc-8a10-4047-ac88-e02d20e11f00 54cb66d4-34d1-4a49-af05-d414c63748fd a7a68a91-aac9-4cd4-b312-aee092572c28 762db44b-1c21-4aa3-a969-125a7d3c4d04 57764234-e245-49da-a62f-71ebb707788e 13c31955-33ac-4f3b-b886-5fb5817ab6f0 7579280d-3174-4fdb-ab40-21184da59d70 fee8febf-3f13-4c64-a323-4b0b5295540d d0e85bc9-4b9e-493e-bb5b-70c406f99e41 8b0db0ee-a63b-4c9a-a0fd-70f0fb1cac8b 7b9f29b1-9679-4632-87ce-e837524e7334 a8225f88-6735-4e33-b11d-31273f184e5e 9a628005-e26e-49ff-a6e0-db7782194085"
until [ -s nparts ]; do sleep 2; done; N=$(cat nparts)
for f in $IDS; do [ $i -lt $N ] || break; n=$(printf %02d $i); curl -sf --retry 8 --retry-all-errors -o /tmp/p/r_$n $B/$f.zip & i=$((i+1)); [ $((i%4)) = 0 ] && wait; done; wait; say PARTS $(ls /tmp/p | wc -l) $(du -sm /tmp/p | cut -f1)
cat /tmp/p/r_* | openssl enc -d -aes-256-cbc -pbkdf2 -pass file:secret.key | zstd -d -q | tar xf - ; say S11 $? $(stat -c %s work/vzr/s11.blend)
rm -rf /tmp/p; ln -sfn ../ctex work/vzr/ctex; mkdir -p out; say READY14
