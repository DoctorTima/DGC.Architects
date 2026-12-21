#!/usr/bin/env python3
"""Склейки рилса в такт музыке и подкладка звука.

1) Границы сцен по ударам трека:
   python3 beat_cuts.py cuts TRACK.mp3 --beats 4,2,2,2,2,4 [--start-beat 0] [--spec reels/ws-trailer.json]
   --beats — сколько ударов длится каждая сцена (первая длиннее под крючок, последняя — под финальную надпись).
   Печатает cuts и, если дан --spec, вписывает в него cuts, hook_full, hook_until, outro_from, xfade.
   Видео начинается в 0 с; трек обрезается так, что удар --start-beat приходится на 0 с.

2) Подложить звук под готовое немое видео:
   python3 beat_cuts.py mux VIDEO.mp4 TRACK.mp3 OUT.mp4 --offset SEC
   Громкость −14 LUFS, мягкое затухание в последнюю секунду, AAC 192 кбит/с.
"""
import argparse, json, subprocess
import numpy as np


def beats_of(track):
    import librosa
    y, sr = librosa.load(track, sr=22050, mono=True)
    tempo, bt = librosa.beat.beat_track(y=y, sr=sr, units='time')
    return float(np.atleast_1d(tempo)[0]), np.asarray(bt, dtype=float)


def grid(bt, first, count):
    """Ровная сетка ударов на нужном куске трека: прямая через найденные удары (убирает дрожание детектора)."""
    w = bt[first:first + count + 3]
    k = np.arange(len(w))
    step, b0 = np.polyfit(k, w, 1)
    return float(step), float(b0)


PRE = 0.03  # звук начинается чуть раньше первого удара, чтобы не срезать атаку


def cmd_cuts(o):
    tempo, bt = beats_of(o.track)
    beats = [int(x) for x in o.beats.split(',')]
    step, b0 = grid(bt, o.start_beat, sum(beats))
    offset = max(0.0, b0 - PRE)  # секунда трека, которая станет 0 с видео
    lead = b0 - offset
    acc = np.concatenate([[0], np.cumsum(beats)])
    cuts = [0.0] + [round(float(lead + x * step), 3) for x in acc[1:]]
    res = {'tempo': round(tempo, 2), 'beat_sec': round(step, 4), 'offset': round(offset, 3), 'cuts': cuts}
    print(json.dumps(res, ensure_ascii=False))
    if o.spec:
        spec = json.load(open(o.spec, encoding='utf-8'))
        spec['cuts'] = cuts
        spec['hook_until'] = round(lead + 2 * step, 3) if beats[0] >= 3 else round(cuts[1] - 0.25, 3)
        spec['hook_full'] = round(spec['hook_until'] - 0.3, 3)
        spec['outro_from'] = round(cuts[-1] - min(2, beats[-1]) * step, 3)  # финальная надпись — за 2 удара до конца
        spec['xfade'] = [0.22, 0.06]
        spec['audio'] = {'track': o.track.split('/')[-1], 'offset': round(offset, 3), 'tempo': round(tempo, 2)}
        json.dump(spec, open(o.spec, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


def cmd_mux(o):
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', o.video]).decode())
    fo = max(0.0, dur - 1.0)
    af = f'atrim=start={o.offset}:duration={dur},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st={fo:.3f}:d=1.0,loudnorm=I=-14:TP=-1.5:LRA=11'
    subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', o.video, '-i', o.track, '-filter_complex', f'[1:a]{af}[a]',
                           '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest',
                           '-movflags', '+faststart', o.out])
    print(o.out)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest='cmd', required=True)
    c = sp.add_parser('cuts'); c.add_argument('track'); c.add_argument('--beats', required=True)
    c.add_argument('--start-beat', type=int, default=0); c.add_argument('--spec')
    m = sp.add_parser('mux'); m.add_argument('video'); m.add_argument('track'); m.add_argument('out'); m.add_argument('--offset', type=float, default=0.0)
    o = ap.parse_args()
    cmd_cuts(o) if o.cmd == 'cuts' else cmd_mux(o)
