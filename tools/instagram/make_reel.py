#!/usr/bin/env python3
"""Рилс-слайдшоу 1080×1920 из рендеров: плавный наезд, смена кадра, подписи шрифтами журнала.

python3 make_reel.py reels/ws-trailer.json --src DIR --out file.mp4
JSON: {"hook": "...", "outro": "...", "series": "Ваби-саби",
       "scenes": [{"src": "hall_1.jpg", "room": "Прихожая", "num": "01", "focus": [0.5, 0.5]}, ...],
       "sec": 1.9, "fade": 0.35}
"""
import argparse, io, json, subprocess, tempfile
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
from make_slides import fit_cover, font_css, BASE_CSS, RED, PAPER

W, H, FPS = 1080, 1920, 30


def overlay_png_h(pg, inner, tmpdir, name, h):
    css = BASE_CSS.replace('width:1080px;height:1350px', f'width:{W}px;height:{h}px').replace(f'background:{PAPER}', 'background:transparent')
    doc = f"<!doctype html><html><head><meta charset='utf-8'><style>{font_css()}{css}</style></head><body style='background:transparent'>{inner}</body></html>"
    f = Path(tmpdir) / f'{name}.html'
    f.write_text(doc, encoding='utf-8')
    pg.goto(f.as_uri()); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(120)
    png = pg.screenshot(type='png', omit_background=True)
    im = np.array(Image.open(io.BytesIO(png)).convert('RGBA'))
    bgr = cv2.cvtColor(im[:, :, :3], cv2.COLOR_RGB2BGR)
    a = im[:, :, 3:4].astype(np.float32) / 255.0
    return bgr, a


def overlay_png(pg, inner, tmpdir, name):
    css = BASE_CSS.replace('width:1080px;height:1350px', f'width:{W}px;height:{H}px').replace(f'background:{PAPER}', 'background:transparent')
    doc = f"<!doctype html><html><head><meta charset='utf-8'><style>{font_css()}{css}</style></head><body style='background:transparent'>{inner}</body></html>"
    f = Path(tmpdir) / f'{name}.html'
    f.write_text(doc, encoding='utf-8')
    pg.goto(f.as_uri()); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(120)
    png = pg.screenshot(type='png', omit_background=True)
    im = np.array(Image.open(io.BytesIO(png)).convert('RGBA'))
    bgr = cv2.cvtColor(im[:, :, :3], cv2.COLOR_RGB2BGR)
    a = im[:, :, 3:4].astype(np.float32) / 255.0
    return bgr, a


def label_html(num, room, series):
    return (f"<div style='position:absolute;left:0;right:0;bottom:0;height:720px;background:linear-gradient(to top,rgba(18,14,10,.66),rgba(18,14,10,0))'></div>"
            f"<div class='mono' style='position:absolute;left:72px;bottom:430px;font-size:26px;color:rgba(255,255,255,.92)'>{series} · {num}</div>"
            f"<div class='light' style='position:absolute;left:66px;bottom:300px;font-size:118px;color:#fff'>{room}</div>"
            f"<div style='position:absolute;left:72px;width:936px;bottom:266px;height:1.5px;background:rgba(255,255,255,.85)'></div>"
            f"<div style='position:absolute;left:72px;bottom:254px;width:1.5px;height:24px;background:#fff'></div>"
            f"<div style='position:absolute;left:1006px;bottom:254px;width:1.5px;height:24px;background:#fff'></div>")


def text_html(top, big, small=''):
    return (f"<div style='position:absolute;left:0;right:0;top:0;height:980px;background:linear-gradient(to bottom,rgba(18,14,10,.62),rgba(18,14,10,0))'></div>"
            f"<div style='position:absolute;left:72px;top:150px;font:600 32px/1 Plex,sans-serif;color:#fff'>DGC<span style='font-weight:400'>.Architects</span></div>"
            f"<div class='mono' style='position:absolute;left:72px;top:270px;font-size:28px;color:rgba(255,255,255,.92)'>{top}</div>"
            f"<div class='light' style='position:absolute;left:66px;right:72px;top:320px;font-size:104px;line-height:1.0;color:#fff'>{big}</div>"
            + (f"<div style='position:absolute;left:72px;right:90px;top:560px;font-size:40px;line-height:1.3;font-weight:300;color:rgba(255,255,255,.95)'>{small}</div>" if small else ''))


def edge_html(word):
    col = ' '.join([word] * 8)
    return (f"<div style='position:absolute;right:-34px;top:0;writing-mode:vertical-rl;white-space:nowrap;font-family:Dela,sans-serif;font-size:250px;line-height:1;"
            f"color:transparent;-webkit-text-stroke:1.6px rgba(255,255,255,.40)'>{col}</div>")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('spec'); ap.add_argument('--src', required=True); ap.add_argument('--out', required=True)
    ap.add_argument('--chrome', default='/usr/bin/google-chrome')
    a = ap.parse_args()
    spec = json.load(open(a.spec, encoding='utf-8'))
    sec, fade = spec.get('sec', 1.9), spec.get('fade', 0.35)
    src = Path(a.src)
    # кадры с запасом 8 % под наезд
    bases = []
    for sc in spec['scenes']:
        im = fit_cover(Image.open(src / sc['src']).convert('RGB'), int(W * 1.08), int(H * 1.08), tuple(sc.get('focus', (0.5, 0.5))))
        bases.append(cv2.cvtColor(np.array(im), cv2.COLOR_RGB2BGR))
    from playwright.sync_api import sync_playwright
    with tempfile.TemporaryDirectory() as td, sync_playwright() as p:
        br = p.chromium.launch(executable_path=a.chrome, args=['--allow-file-access-from-files'])
        pg = br.new_page(viewport={'width': W, 'height': H})
        labels = [overlay_png(pg, label_html(sc['num'], sc['room'], spec['series']), td, f'l{i}') for i, sc in enumerate(spec['scenes'])]
        hook = overlay_png(pg, text_html(spec['hook_top'], spec['hook'], spec.get('hook_small', '')), td, 'hook')
        outro = overlay_png(pg, text_html(spec['outro_top'], spec['outro'], spec.get('outro_small', '')), td, 'outro')
        pg.set_viewport_size({'width': W, 'height': H * 2})
        edge_full = overlay_png_h(pg, edge_html(spec['series'].upper()), td, 'edge', H * 2)
        br.close()
        n = len(bases)
        total = int(round((n * sec) * FPS))
        per = sec * FPS
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                               '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', a.out], stdin=subprocess.PIPE)

        def frame_of(i, t):  # t — 0..1 внутри сцены, плавный наезд 1.0 → 1.07
            base = bases[i]
            s = 1.0 / 1.08 * (1.0 + 0.07 * t)
            M = np.float32([[s * 1.0, 0, 0], [0, s * 1.0, 0]])
            bh, bw = base.shape[:2]
            cx, cy = bw / 2, bh / 2
            M[0, 2] = W / 2 - cx * s; M[1, 2] = H / 2 - cy * s
            return cv2.warpAffine(base, M, (W, H), flags=cv2.INTER_LINEAR)

        def comp(img, ov, alpha_mul=1.0):
            bgr, al = ov
            al = al * alpha_mul
            return (img.astype(np.float32) * (1 - al) + bgr.astype(np.float32) * al).astype(np.uint8)

        for f in range(total):
            i = min(int(f // per), n - 1)
            t = (f - i * per) / per
            img = frame_of(i, t)
            lab_a = min(1.0, t / 0.18) if i > 0 else (0.0 if f < 1.6 * FPS else min(1.0, (f - 1.6 * FPS) / 6))
            off = int(f * 2.2) % H  # бегущие слова: медленно вверх
            eb, ea = edge_full
            img = comp(img, (eb[off:off + H], ea[off:off + H]))
            img = comp(img, labels[i], lab_a)
            fade_f = fade * FPS
            if i < n - 1 and (i + 1) * per - f < fade_f:
                k = 1 - ((i + 1) * per - f) / fade_f
                nxt = frame_of(i + 1, 0.0)
                img = cv2.addWeighted(img, 1 - k, nxt, k, 0)
            if f < 1.8 * FPS:  # крючок в первые 1,8 с
                img = comp(img, hook, 1.0 if f < 1.5 * FPS else 1 - (f - 1.5 * FPS) / (0.3 * FPS))
            if f > total - 1.6 * FPS:
                img = comp(img, outro, min(1.0, (f - (total - 1.6 * FPS)) / 8))
            ff.stdin.write(img.tobytes())
        ff.stdin.close(); ff.wait()
    print(a.out)


if __name__ == '__main__':
    main()
