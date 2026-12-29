cd /home/claude/f2; for f in floor2.glb floor2_m.glb l1.webp l1_s.webp l2.webp l2_s.webp l3.webp l3_s.webp light.json outside.webp walk.png; do cp -L web/out/$f site/models/$f; done
(cd node && node build.mjs prod); python3 tools/page.py ${1:-t}; du -sh site
