#!/bin/bash
# Полная сборка сайта: build_all.sh (из /home/claude). Дальше — проверки и push.
set -e
cd /home/claude
export RK_API=https://functions.yandexcloud.net/d4eljb5b6fas6130outp
python3 kot/export_static.py rk2/project pub_x >/dev/null
cp -n dgc.architects/ryzhiy-kot/assets/cats/*.webp pub_x/assets/cats/ 2>/dev/null || true
python3 kot/seo_extract.py pub_x seo.json
RK_VER=${RK_VER:-1231} RK_SEO=seo.json RK_SITE=https://ram.redcat.pro RK_PUBDATE=2026-12-31 python3 kot/build_tilda.py pub_x tilda_out | tail -3
mkdir -p pub_x/tilda && cp tilda_out/*.txt pub_x/tilda/
cp kot/rk.js pub_x/tilda/rk.js
RK_SEO=/home/claude/seo.json python3 kot/build_short.py /home/claude/tilda_out /home/claude/tilda_short_new
for f in tilda_short/*.txt; do cmp -s $f tilda_short_new/$(basename $f) || echo "ИЗМЕНИЛСЯ КОРОТКИЙ КОД: $(basename $f)"; done; echo "короткие коды сверены"
