import json, os, subprocess, sys
S = '/home/claude/f2/'; out = S + 'web/out/'
for i in (1, 2, 3): print(subprocess.run([sys.executable, S + 'tools/light1.py', sys.argv[1], str(i)], capture_output=True, text=True).stdout.strip())
json.dump(dict(max=json.load(open(S + 'm/max.json')), vmax=4.0, outside=json.load(open(S + 'm/gain.json')).get('outside', .55), grid=json.load(open(S + 'm/grid.json')), bytes=os.path.getsize(out + 'floor2.glb'), bytes_m=os.path.getsize(out + 'floor2_m.glb')), open(out + 'light.json', 'w'))
