import sys; from PIL import Image, ImageDraw
pre, ids, out = sys.argv[1], sys.argv[2].split(','), sys.argv[3]; n = int(sys.argv[4]) if len(sys.argv) > 4 else 2; ref = len(sys.argv) > 5; ims = []
for k in ids:
    a = Image.open(f'{pre}_{k}.png').convert('RGB'); 
    if ref:
        r = Image.open(f'/home/claude/f2/fin/{k}.png').convert('RGB'); r.thumbnail((a.width, a.height), Image.LANCZOS); c = Image.new('RGB', (a.width + r.width + 6, a.height), 'white'); c.paste(a, (0, 0)); c.paste(r, (a.width + 6, 0)); a = c
    ims.append(a)
w = max(i.width for i in ims); h = max(i.height for i in ims); W = Image.new('RGB', ((w + 8) * n, (h + 8) * -(-len(ims) // n)), 'white')
for i, a in enumerate(ims): W.paste(a, ((i % n) * (w + 8), (i // n) * (h + 8)))
W.thumbnail((2000, 2000)); W.save(out, quality=88)
