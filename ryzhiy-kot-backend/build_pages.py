# -*- coding: utf-8 -*-
"""Собирает «Статьи» и «Статья» из шаблонов и данных.
python3 build_pages.py <out_dir> <home> <list> <article>
"""
import json, math, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from articles_data import ARTICLES

TOPIC_ID = {'O terapii': 'terapiya', 'Chuvstva': 'chuvstva', 'Otnosheniya': 'otnosheniya', 'O sebe': 'o-sebe'}
TOPIC_LIST = [
    {'id': 'all', 'name': 'Все'},
    {'id': 'terapiya', 'name': 'О терапии'},
    {'id': 'chuvstva', 'name': 'Чувства'},
    {'id': 'otnosheniya', 'name': 'Отношения'},
    {'id': 'o-sebe', 'name': 'О себе'},
]
TOPIC_NAMES = {t['id']: t['name'] for t in TOPIC_LIST if t['id'] != 'all'}


def words(a):
    parts = [a['title'], a['sub'], a['lead']]
    for b in a['blocks']:
        if 'x' in b:
            parts.append(b['x'])
        for it in b.get('items', []):
            parts.append(it if isinstance(it, str) else it['b'] + ' ' + it['x'])
    return len(re.findall(r'\w+', ' '.join(parts)))


def prep():
    out = []
    for a in ARTICLES:
        b = dict(a)
        b['topic'] = TOPIC_ID[a['topic']]
        b['minutes'] = max(2, math.ceil(words(a) / 180))
        out.append(b)
    return out


def js(v):
    s = json.dumps(v, ensure_ascii=False)
    return s.replace('</', '<\\/')


def build(out_dir, home, lst, art):
    here = os.path.dirname(os.path.abspath(__file__))
    data = prep()
    listing = [{k: a[k] for k in ('slug', 'title', 'card', 'topic', 'cat', 'bg', 'minutes')} for a in data]
    for tpl, name, repl in (
        ('tpl_statya.html', art, {'__ARTICLES_JSON__': js(data), '__TOPICS_JSON__': js(TOPIC_NAMES)}),
        ('tpl_stati.html', lst, {'__LIST_JSON__': js(listing), '__TOPIC_LIST_JSON__': js(TOPIC_LIST)}),
    ):
        s = open(os.path.join(here, tpl), encoding='utf-8').read()
        is_list = tpl == 'tpl_stati.html'
        s = s.replace('__HEADER__', open(os.path.join(here, 'snip_header.html'), encoding='utf-8').read().rstrip('\n'))
        s = s.replace('__CUR__', ' aria-current="page"' if is_list else '').replace('__CUR_DECO__', 'underline' if is_list else 'none')
        s = s.replace('__HEAD_CSS__', open(os.path.join(here, 'snip_head.css'), encoding='utf-8').read().rstrip('\n'))
        s = s.replace('__CREDIT__', open(os.path.join(here, 'snip_credit.html'), encoding='utf-8').read().rstrip('\n'))
        s = s.replace('__RK_JS__', open(os.path.join(here, 'snip_rk.js'), encoding='utf-8').read().rstrip('\n'))
        s = s.replace('__NAV_METHODS__', open(os.path.join(here, 'snip_nav.js'), encoding='utf-8').read().rstrip('\n'))
        for k, v in repl.items():
            s = s.replace(k, v)
        s = s.replace('__HOME__', home).replace('__LIST__', lst).replace('__ARTICLE__', art)
        assert '__' not in re.sub(r'__(dc|om|resources)\w*', '', s.split('<script type="text/x-dc"')[0]), name
        open(os.path.join(out_dir, name), 'w', encoding='utf-8').write(s)
    return data


if __name__ == '__main__':
    out, home, lst, art = sys.argv[1:5]
    d = build(out, home, lst, art)
    for a in d:
        print(a['slug'], a['topic'], a['minutes'], 'мин')
