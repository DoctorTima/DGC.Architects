"""«Рыжий кот» · расписание специалистов и заявки с сайта.
Yandex Cloud Functions (Python 3.12) + YDB serverless (таблица kv).
GET ?a=slots — свободное время для сайта; POST (JSON в text/plain) — запись клиента и кабинет специалистов;
POST application/x-www-form-urlencoded — вебхук формы Тильды.
Перенесено с Google Apps Script 1:1 по API. DGC Interactive, 2026.
"""
import base64
import hashlib
import json
import os
import secrets
import smtplib
import threading
import time
import traceback
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from email.mime.text import MIMEText
from email.header import Header

MSK = timezone(timedelta(hours=3))
ST_NEW, ST_OK, ST_CANCEL = 'Новая', 'Подтверждена', 'Отменена'
ACTIVE = (ST_NEW, ST_OK)
FORMATS = ('both', 'offline', 'online')
SEED = [
    ('korchagina', 'Мария Корчагина', 60),
    ('khokhryakova', 'Юлия Хохрякова', 50),
    ('tuvaykina', 'Ольга Тувайкина', 60),
    ('zyatchenkov', 'Александр Зятченков', 50),
    ('molchanova', 'Елена Молчанова', 50),
    ('novikova', 'Мария Новикова', 60),
    ('rogover', 'Юлия Роговер', 60),
]
CACHE_SECONDS = 300
HI = '\uffff'


class ApiError(Exception):
    def __init__(self, code):
        super().__init__(code)
        self.code = code


# ───────────── Хранилище ─────────────

class YdbStore:
    """Таблица kv(ns, k, v): ns — раздел (spec/slot/book/bid/prop/rate), k — ключ, v — JSON."""

    def __init__(self):
        import ydb
        import ydb.iam
        self.ydb = ydb
        self.driver = ydb.Driver(endpoint=os.environ['YDB_ENDPOINT'], database=os.environ['YDB_DATABASE'],
                                 credentials=ydb.iam.MetadataUrlCredentials())
        self.driver.wait(timeout=10, fail_fast=True)
        self.pool = ydb.QuerySessionPool(self.driver)
        t = ydb.StructType()
        for c in ('ns', 'k', 'v'):
            t.add_member(c, ydb.PrimitiveType.Utf8)
        self.rows_t = ydb.ListType(t)

    def ensure(self):
        self.pool.execute_with_retries(
            'CREATE TABLE IF NOT EXISTS kv (ns Utf8 NOT NULL, k Utf8 NOT NULL, v Utf8, PRIMARY KEY (ns, k));')

    def run(self, fn, write=True):
        ydb = self.ydb
        mode = ydb.QuerySerializableReadWrite() if write else ydb.QuerySnapshotReadOnly()
        return self.pool.retry_tx_sync(lambda tx: fn(YdbOps(self, tx)), tx_mode=mode)


class YdbOps:
    def __init__(self, store, tx):
        self.s, self.tx = store, tx

    def _q(self, q, p):
        out = []
        with self.tx.execute(q, p) as it:
            for rs in it:
                out.extend(rs.rows)
        return out

    def scan(self, ns, lo='', hi=HI):
        res, after = [], None
        while True:
            if after is None:
                rows = self._q('DECLARE $ns AS Utf8; DECLARE $lo AS Utf8; DECLARE $hi AS Utf8; '
                               'SELECT k, v FROM kv WHERE ns = $ns AND k >= $lo AND k < $hi ORDER BY k LIMIT 1000;',
                               {'$ns': ns, '$lo': lo, '$hi': hi})
            else:
                rows = self._q('DECLARE $ns AS Utf8; DECLARE $lo AS Utf8; DECLARE $hi AS Utf8; '
                               'SELECT k, v FROM kv WHERE ns = $ns AND k > $lo AND k < $hi ORDER BY k LIMIT 1000;',
                               {'$ns': ns, '$lo': after, '$hi': hi})
            res.extend((r['k'], json.loads(r['v'])) for r in rows)
            if len(rows) < 1000:
                return res
            after = rows[-1]['k']

    def get(self, ns, k):
        rows = self._q('DECLARE $ns AS Utf8; DECLARE $k AS Utf8; SELECT v FROM kv WHERE ns = $ns AND k = $k;',
                       {'$ns': ns, '$k': k})
        return json.loads(rows[0]['v']) if rows else None

    def put(self, rows):
        rows = [{'ns': ns, 'k': k, 'v': json.dumps(v, ensure_ascii=False)} for ns, k, v in rows]
        for i in range(0, len(rows), 500):
            self._q('DECLARE $rows AS List<Struct<ns: Utf8, k: Utf8, v: Utf8>>; '
                    'UPSERT INTO kv SELECT * FROM AS_TABLE($rows);', {'$rows': (rows[i:i + 500], self.s.rows_t)})

    def delete(self, ns, k):
        self._q('DECLARE $ns AS Utf8; DECLARE $k AS Utf8; DELETE FROM kv WHERE ns = $ns AND k = $k;',
                {'$ns': ns, '$k': k})

    def del_range(self, ns, lo, hi):
        self._q('DECLARE $ns AS Utf8; DECLARE $lo AS Utf8; DECLARE $hi AS Utf8; '
                'DELETE FROM kv WHERE ns = $ns AND k >= $lo AND k < $hi;', {'$ns': ns, '$lo': lo, '$hi': hi})


_store = None
_store_lock = threading.Lock()


def store():
    global _store
    with _store_lock:
        if _store is None:
            _store = YdbStore()
        return _store


# ───────────── Мелочи ─────────────

def msk_now():
    d = datetime.now(MSK)
    return {'date': d.strftime('%Y-%m-%d'), 'min': d.hour * 60 + d.minute}


def stamp():
    return datetime.now(MSK).strftime('%Y-%m-%d %H:%M')


def add_days(s, n):
    return (datetime.strptime(s, '%Y-%m-%d') + timedelta(days=n)).strftime('%Y-%m-%d')


def monday(s):
    d = datetime.strptime(s, '%Y-%m-%d')
    return add_days(s, -d.weekday())


def to_min(t):
    p = str(t).split(':')
    return int(p[0]) * 60 + (int(p[1]) if len(p) > 1 else 0)


def overlaps(a, a_dur, b, b_dur):
    return a < b + b_dur and b < a + a_dur


def human_date(s):
    wd = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс']
    mo = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября',
          'ноября', 'декабря']
    d = datetime.strptime(s, '%Y-%m-%d')
    return '%s, %d %s' % (wd[d.weekday()], d.day, mo[d.month - 1])


def clean(v, mx):
    s = '' if v is None else str(v)
    s = ''.join(ch for ch in s if ch in '\t\n\r' or ord(ch) >= 32)
    return s.strip()[:mx]


def esc(s):
    return str(s or '').replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def sha(s):
    return hashlib.sha256(s.encode('utf-8')).hexdigest()


def is_date(s):
    try:
        return len(s) == 10 and datetime.strptime(s, '%Y-%m-%d') is not None
    except ValueError:
        return False


def is_time(s):
    return len(s) == 5 and s[2] == ':' and s[:2].isdigit() and s[3:].isdigit() and int(s[:2]) < 24 and int(s[3:]) < 60


def to_int(v, default=None):
    try:
        return int(str(v).strip())
    except (TypeError, ValueError):
        return default


def site_url(ops):
    return ops.get('prop', 'SITE_URL') or os.environ.get('SITE_URL') or 'https://doctortima.github.io/DGC.Architects/ryzhiy-kot/'


# ───────────── Данные ─────────────

def settings(ops):
    return {'horizon': to_int(ops.get('prop', 'HORIZON_DAYS'), 28) or 28,
            'lead': to_int(ops.get('prop', 'MIN_LEAD_MIN'), 180)}


def specs(ops):
    out = []
    for k, v in ops.scan('spec'):
        out.append({'id': k, 'name': v.get('name', k), 'active': bool(v.get('active', True)), 'dur': int(v.get('dur') or 60),
                    'hash': v.get('hash', ''), 'issued': v.get('issued', ''), 'ord': v.get('ord', 99)})
    out.sort(key=lambda s: (s['ord'], s['id']))
    return out


def slot_rows(ops, sid=None, lo=None, hi=None):
    if sid:
        a = sid + '|' + (lo or '')
        b = sid + '|' + (hi + '|' + HI if hi else HI)
    else:
        a, b = '', HI
    out = []
    for k, v in ops.scan('slot', a, b):
        s_id, d, t = k.split('|')
        out.append({'sid': s_id, 'd': d, 't': t, 'f': v.get('f') if v.get('f') in FORMATS else 'both', 'stamp': v.get('s', '')})
    return out


def book_rows(ops, lo='', hi=HI):
    return [v for _, v in ops.scan('book', lo, hi)]


def book_key(b):
    return (b['d'] or '0000-00-00') + '|' + b['id']


def public_book(r):
    return {x: r.get(x, '') for x in ('id', 'created', 'status', 'sid', 'd', 't', 'dur', 'service', 'format', 'price',
                                      'name', 'phone', 'comment', 'source')}


# ───────────── Свободное время ─────────────

_cache = {'t': 0, 'data': None}


def free_for(ops, sp, now, st, books):
    until = add_days(now['date'], st['horizon'] - 1)
    out = []
    for s in slot_rows(ops, sp['id'], now['date'], until):
        if s['d'] < now['date'] or s['d'] > until:
            continue
        m = to_min(s['t'])
        if s['d'] == now['date'] and m < now['min'] + st['lead']:
            continue
        if any(b['sid'] == sp['id'] and b['d'] == s['d'] and overlaps(m, sp['dur'], to_min(b['t']), int(b['dur']))
               for b in books):
            continue
        out.append({'d': s['d'], 't': s['t'], 'f': s['f']})
    out.sort(key=lambda x: x['d'] + x['t'])
    return out


def bump(ops):
    """Любое изменение расписания или заявок меняет версию — кэш свободного времени сбрасывается во всех экземплярах."""
    ops.put([('prop', 'VER', secrets.token_hex(6))])


def public_slots(fresh=False):
    if not fresh and _cache['data'] and time.time() - _cache['t'] < CACHE_SECONDS:
        ver = store().run(lambda ops: ops.get('prop', 'VER'), write=False)
        if ver == _cache.get('ver'):
            return _cache['data']

    def fn(ops):
        now = msk_now()
        st = settings(ops)
        books = [b for b in book_rows(ops, now['date']) if b['status'] in ACTIVE and b['d']]
        out = {}
        for sp in specs(ops):
            if sp['active']:
                out[sp['id']] = free_for(ops, sp, now, st, books)
        return {'ok': True, 'v': 1, 'now': now, 'horizonDays': st['horizon'], 'minLeadMinutes': st['lead'],
                'specialists': out, 'generatedAt': datetime.now(timezone.utc).isoformat()}, ops.get('prop', 'VER')

    res, ver = store().run(fn, write=False)
    _cache.update(t=time.time(), data=res, ver=ver)
    return res


def drop_cache():
    _cache.update(t=0, data=None)


# ───────────── Запись клиента ─────────────

def format_ok(slot_f, fmt):
    if slot_f == 'both' or not fmt:
        return True
    return (slot_f == 'offline' and fmt == 'Очно') or (slot_f == 'online' and fmt == 'Онлайн')


def book(b, source):
    if b.get('website'):
        return {'ok': True, 'id': 'RK-0'}  # ловушка для ботов
    sid = str(b.get('sid') or '')
    d = str(b.get('d') or '')
    t = str(b.get('t') or '')
    name = clean(b.get('name'), 80)
    phone = clean(b.get('phone'), 32)
    comment = clean(b.get('comment'), 1000)
    digits = ''.join(ch for ch in phone if ch.isdigit())
    if len(name) < 2 or len(digits) < 10 or len(digits) > 15:
        return {'ok': False, 'error': 'invalid'}
    if not b.get('consent'):
        return {'ok': False, 'error': 'consent'}
    fmt = 'Онлайн' if b.get('format') == 'Онлайн' else 'Очно' if b.get('format') == 'Очно' else ''
    service = clean(b.get('service'), 80)
    price = to_int(b.get('price'))
    price = str(price) if price else ''
    no_time = not d and not t
    if not no_time and (not is_date(d) or not is_time(t)):
        return {'ok': False, 'error': 'invalid'}

    def fn(ops):
        sp = next((s for s in specs(ops) if s['active'] and s['id'] == sid), None)
        if not sp:
            return {'ok': False, 'error': 'invalid'}, None, None
        dur = max(30, min(180, to_int(b.get('dur'), sp['dur']) or sp['dur']))
        rate = ops.get('rate', digits) or {}
        n = rate.get('n', 0) if rate.get('exp', 0) > time.time() else 0
        if n >= 4:
            return {'ok': False, 'error': 'rate'}, None, None
        now = msk_now()
        st = settings(ops)
        books = [x for x in book_rows(ops, now['date']) if x['status'] in ACTIVE and x['d'] and x['sid'] == sid]
        free = free_for(ops, sp, now, st, books)
        note = ''
        if no_time:
            if free and source == 'Сайт':
                return {'ok': False, 'error': 'need_time'}, None, None
        else:
            slot = next((x for x in free if x['d'] == d and x['t'] == t), None)
            if not slot:
                if source == 'Сайт':
                    return {'ok': False, 'error': 'taken'}, None, None
                note = '⚠ Это время уже было занято или закрыто. '
            elif fmt and not format_ok(slot['f'], fmt):
                if source == 'Сайт':
                    return {'ok': False, 'error': 'format'}, None, None
        bid = 'RK-' + datetime.now(MSK).strftime('%y%m%d') + '-' + secrets.token_hex(2).upper()
        ts = stamp()
        bk = {'id': bid, 'created': ts, 'status': ST_NEW, 'sid': sid, 'd': d, 't': t, 'dur': dur, 'service': service,
              'format': fmt, 'price': price, 'name': name, 'phone': phone, 'comment': note + comment, 'source': source,
              'changed': ts, 'by': 'клиент'}
        key = book_key(bk)
        bump(ops)
        ops.put([('book', key, bk), ('bid', bid, {'k': key}),
                 ('rate', digits, {'n': n + 1, 'exp': rate.get('exp') if n else time.time() + 3600})])
        return {'ok': True, 'id': bid}, bk, sp

    res, bk, sp = store().run(fn)
    if bk:
        drop_cache()
        try:
            notify(bk, sp)
        except Exception as e:  # уведомление не должно ронять заявку
            print('notify', repr(e))
    return res


def tilda(p):
    if p.get('test'):
        return 'ok'

    def pick(*names):
        for n in names:
            if p.get(n):
                return str(p[n])
        return ''
    b = {'sid': pick('specialist_id'), 'd': pick('requested_date'), 't': pick('requested_time'),
         'format': pick('format', 'Format'), 'service': pick('service_name'), 'dur': pick('duration_min'),
         'price': pick('price_rub'), 'name': pick('name', 'Name'), 'phone': pick('phone', 'Phone'),
         'comment': pick('comment', 'Comment', 'Textarea'), 'consent': True}
    if not b['sid'] or not b['phone']:
        return 'ok'
    book(b, 'Тильда')
    return 'ok'


# ───────────── Кабинет ─────────────

def auth(ops, token):
    token = str(token or '')
    if len(token) < 20:
        raise ApiError('auth')
    h = sha(token)
    if h == ops.get('prop', 'ADMIN_HASH'):
        return {'role': 'admin', 'sid': None, 'label': 'администратор'}
    sp = next((s for s in specs(ops) if s['hash'] and s['hash'] == h), None)
    if not sp or not sp['active']:
        raise ApiError('auth')
    return {'role': 'staff', 'sid': sp['id'], 'label': sp['name']}


def target_sid(ops, me, sid):
    if me['role'] == 'admin':
        if not any(s['id'] == sid for s in specs(ops)):
            raise ApiError('invalid')
        return sid
    return me['sid']


def me_info(ops, me):
    sp = specs(ops)
    own = next((s for s in sp if s['id'] == me['sid']), None)
    return {'ok': True, 'role': me['role'], 'me': {'id': own['id'], 'name': own['name']} if own else None,
            'specialists': [{'id': s['id'], 'name': s['name'], 'dur': s['dur'], 'active': s['active']}
                            for s in sp if s['active'] or me['role'] == 'admin'],
            'now': msk_now(), 'horizonDays': settings(ops)['horizon']}


def week(ops, me, b):
    sid = target_sid(ops, me, str(b.get('sid') or me['sid'] or ''))
    frm = str(b.get('from') or '')
    if not is_date(frm):
        raise ApiError('invalid')
    to = add_days(frm, 6)
    days = {}
    for s in slot_rows(ops, sid, frm, to):
        day = days.setdefault(s['d'], {'f': s['f'], 'times': []})
        day['times'].append(s['t'])
        if s['f'] != day['f']:
            day['f'] = 'both'
    for v in days.values():
        v['times'].sort()
    books = [public_book(r) for r in book_rows(ops, frm, to + '|' + HI) if r['sid'] == sid and r['status'] in ACTIVE]
    return {'ok': True, 'sid': sid, 'from': frm, 'days': days, 'bookings': books, 'now': msk_now()}


def save_week(ops, me, b):
    sid = target_sid(ops, me, str(b.get('sid') or me['sid'] or ''))
    frm = str(b.get('from') or '')
    if not is_date(frm):
        raise ApiError('invalid')
    to = add_days(frm, 6)
    inp = b.get('days') or {}
    add = []
    ts = stamp()
    for d, day in (inp.items() if isinstance(inp, dict) else []):
        if not is_date(d) or d < frm or d > to:
            continue
        day = day or {}
        f = day.get('f') if day.get('f') in FORMATS else 'both'
        seen = set()
        for t in day.get('times') or []:
            t = str(t)
            if not is_time(t) or t in seen:
                continue
            seen.add(t)
            add.append(('slot', '%s|%s|%s' % (sid, d, t), {'f': f, 's': ts}))
    if len(add) > 7 * 30:
        raise ApiError('invalid')
    keep_from = add_days(msk_now()['date'], -14)
    ops.del_range('slot', sid + '|', sid + '|' + keep_from)
    ops.del_range('slot', sid + '|' + frm, sid + '|' + to + '|' + HI)
    if add:
        ops.put(add)
    bump(ops)
    return week(ops, me, {'sid': sid, 'from': frm})


def bookings_list(ops, me):
    now = msk_now()
    since = add_days(now['date'], -14)
    names = {s['id']: s['name'] for s in specs(ops)}
    rows = book_rows(ops, '0000-00-00|', '0000-00-00|' + HI) + book_rows(ops, since)
    out = []
    for r in rows:
        if me['role'] != 'admin' and r['sid'] != me['sid']:
            continue
        x = public_book(r)
        x['specialist'] = names.get(r['sid'], r['sid'])
        out.append(x)
    out.sort(key=lambda x: (x['d'] or '9') + x['t'])
    return {'ok': True, 'now': now, 'bookings': out[:300]}


def set_status(ops, me, b):
    bid = str(b.get('id') or '')
    status = str(b.get('status') or '')
    if status not in (ST_NEW, ST_OK, ST_CANCEL):
        raise ApiError('invalid')
    ref = ops.get('bid', bid)
    bk = ops.get('book', ref['k']) if ref else None
    if not bk:
        raise ApiError('not_found')
    if me['role'] != 'admin' and bk['sid'] != me['sid']:
        raise ApiError('forbidden')
    bk.update(status=status, changed=stamp(), by=me['label'])
    ops.put([('book', ref['k'], bk)])
    bump(ops)
    return {'ok': True, 'id': bid, 'status': status}


def team(ops):
    now = msk_now()
    ws = monday(now['date'])
    nx = add_days(ws, 7)
    after = add_days(nx, 7)
    slots = slot_rows(ops)
    books = [r for r in book_rows(ops, now['date']) if r['status'] in ACTIVE]
    return {'ok': True, 'weekStart': ws, 'team': [{
        'id': s['id'], 'name': s['name'], 'active': s['active'], 'dur': s['dur'], 'hasLink': bool(s['hash']),
        'linkIssued': s['issued'],
        'thisWeek': sum(1 for x in slots if x['sid'] == s['id'] and ws <= x['d'] < nx),
        'nextWeek': sum(1 for x in slots if x['sid'] == s['id'] and nx <= x['d'] < after),
        'upcoming': sum(1 for x in books if x['sid'] == s['id'])} for s in specs(ops)]}


def spec_raw(ops, sid):
    v = ops.get('spec', sid)
    if v is None:
        raise ApiError('not_found')
    return v


def new_link(ops, b):
    sid = str(b.get('sid') or '')
    v = spec_raw(ops, sid)
    tok = secrets.token_hex(32)
    v.update(hash=sha(tok), issued=stamp())
    ops.put([('spec', sid, v)])
    return {'ok': True, 'sid': sid, 'link': site_url(ops) + 'kabinet.html#k=' + tok}


def set_active(ops, b):
    sid = str(b.get('sid') or '')
    v = spec_raw(ops, sid)
    v['active'] = bool(b.get('active'))
    ops.put([('spec', sid, v)])
    bump(ops)
    return {'ok': True}


def settings_info(ops):
    st = settings(ops)
    chats = ops.get('prop', 'TG_CHATS') or []
    return {'ok': True, 'notifyEmail': ops.get('prop', 'NOTIFY_EMAIL') or '', 'horizonDays': st['horizon'],
            'minLeadMinutes': st['lead'], 'tgBot': ops.get('prop', 'TG_BOT') or '',
            'hasTgToken': bool(ops.get('prop', 'TG_TOKEN')), 'tgChats': [c['name'] for c in chats],
            'emailEnabled': bool(os.environ.get('SMTP_USER') and os.environ.get('SMTP_PASSWORD')), 'sheetUrl': ''}


def save_settings(ops, b):
    put = []
    if isinstance(b.get('notifyEmail'), str):
        lst = [x for x in b['notifyEmail'].replace(';', ',').replace(' ', ',').split(',') if x]
        for x in lst:
            if x.count('@') != 1 or '.' not in x.split('@')[1] or len(x) > 120:
                raise ApiError('email')
        put.append(('prop', 'NOTIFY_EMAIL', ','.join(lst)))
    if b.get('horizonDays'):
        put.append(('prop', 'HORIZON_DAYS', max(7, min(90, to_int(b['horizonDays'], 28) or 28))))
    if b.get('minLeadMinutes') not in (None, ''):
        put.append(('prop', 'MIN_LEAD_MIN', max(0, min(2880, to_int(b['minLeadMinutes'], 0) or 0))))
    if isinstance(b.get('tgToken'), str) and b['tgToken'].strip():
        tok = b['tgToken'].strip()
        if ':' not in tok or not tok.split(':')[0].isdigit() or len(tok.split(':', 1)[1]) < 30:
            raise ApiError('tg_token')
        r = tg('getMe', {}, tok)
        if not r or not r.get('ok'):
            raise ApiError('tg_token')
        put += [('prop', 'TG_TOKEN', tok), ('prop', 'TG_BOT', r['result']['username'])]
        try:
            tg('deleteWebhook', {}, tok)
        except Exception:
            pass
    if put:
        ops.put(put)
        bump(ops)
    return settings_info(ops)


def tg_connect(ops):
    if not ops.get('prop', 'TG_TOKEN'):
        raise ApiError('tg_token')
    code = secrets.token_hex(5)
    ops.put([('prop', 'TG_CODE', code)])
    return {'ok': True, 'link': 'https://t.me/' + ops.get('prop', 'TG_BOT') + '?start=' + code}


def tg_check(ops):
    tok = ops.get('prop', 'TG_TOKEN')
    code = ops.get('prop', 'TG_CODE')
    chats = ops.get('prop', 'TG_CHATS') or []
    offset = to_int(ops.get('prop', 'TG_OFFSET'), 0) or 0
    r = tg('getUpdates', {'offset': offset, 'timeout': 0}, tok)
    added = 0
    if r and r.get('ok'):
        for u in r['result']:
            offset = u['update_id'] + 1
            m = u.get('message') or {}
            text = (m.get('text') or '').strip()
            if not code or text != '/start ' + code:
                continue
            chat = m.get('chat') or {}
            if any(c['id'] == chat.get('id') for c in chats):
                continue
            who = ' '.join(x for x in (chat.get('first_name'), chat.get('last_name')) if x) or chat.get('title') or \
                ('@' + str(chat.get('username') or chat.get('id')))
            chats.append({'id': chat['id'], 'name': who})
            added += 1
            tg('sendMessage', {'chat_id': chat['id'], 'text': 'Готово! Сюда будут приходить заявки с сайта «Рыжий кот». 🐾'}, tok)
    ops.put([('prop', 'TG_OFFSET', offset), ('prop', 'TG_CHATS', chats)])
    return {'ok': True, 'added': added, 'tgChats': [c['name'] for c in chats]}


def tg_forget(ops):
    ops.put([('prop', 'TG_CHATS', [])])
    return settings_info(ops)


# ───────────── Уведомления ─────────────

def tg(method, body, token):
    if not token:
        return None
    req = urllib.request.Request('https://api.telegram.org/bot' + token + '/' + method,
                                 data=json.dumps(body or {}).encode('utf-8'), headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            return json.loads(r.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        try:
            return json.loads(e.read().decode('utf-8'))
        except Exception:
            return None
    except Exception:
        return None


def send_tg(text, markup=None):
    tok, chats = store().run(lambda ops: (ops.get('prop', 'TG_TOKEN'), ops.get('prop', 'TG_CHATS') or []), write=False)
    if not tok:
        return 0
    sent = 0
    for c in chats:
        body = {'chat_id': c['id'], 'text': text, 'parse_mode': 'HTML', 'disable_web_page_preview': True}
        if markup:
            body['reply_markup'] = markup
        r = tg('sendMessage', body, tok)
        if r and r.get('ok'):
            sent += 1
    return sent


def send_mail(to, subject, html):
    user, pwd = os.environ.get('SMTP_USER'), os.environ.get('SMTP_PASSWORD')
    if not (user and pwd and to):
        return False
    msg = MIMEText(html, 'html', 'utf-8')
    msg['Subject'] = Header(subject, 'utf-8')
    msg['From'] = '%s <%s>' % (Header('Рыжий кот · сайт', 'utf-8').encode(), user)
    msg['To'] = to
    with smtplib.SMTP_SSL(os.environ.get('SMTP_HOST', 'smtp.yandex.ru'), int(os.environ.get('SMTP_PORT', '465')), timeout=10) as s:
        s.login(user, pwd)
        s.sendmail(user, [x for x in to.split(',') if x], msg.as_string())
    return True


def notify(bk, sp):
    when = human_date(bk['d']) + ', ' + bk['t'] if bk['d'] else 'время не выбрано'
    lines = [
        '🐾 <b>Новая заявка</b> · ' + esc(bk['id']),
        '<b>Специалист:</b> ' + esc(sp['name']),
        '<b>Когда:</b> ' + esc(when) + (' (%s мин, по Москве)' % bk['dur'] if bk['d'] else ''),
        '<b>Формат:</b> ' + esc(bk['format']) if bk['format'] else '',
        ('<b>Услуга:</b> ' + esc(bk['service']) + (', ' + bk['price'] + ' ₽' if bk['price'] else '')) if bk['service'] else '',
        '<b>Клиент:</b> ' + esc(bk['name']),
        '<b>Телефон:</b> ' + esc(bk['phone']),
        '<b>Комментарий:</b> ' + esc(bk['comment']) if bk['comment'] else '',
        '<i>Источник: ' + esc(bk['source']) + '. Подтвердите или отмените в кабинете.</i>',
    ]
    lines = [x for x in lines if x]
    site, to = store().run(lambda ops: (site_url(ops), ops.get('prop', 'NOTIFY_EMAIL') or ''), write=False)
    send_tg('\n'.join(lines), {'inline_keyboard': [[{'text': 'Открыть кабинет', 'url': site + 'kabinet.html'}]]})
    if to:
        html = '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1F3A2A">' + \
            ''.join('<p style="margin:0 0 6px">%s</p>' % x for x in lines) + \
            '<p style="margin:16px 0 0"><a href="%skabinet.html" style="color:#1F3A2A">Открыть кабинет</a></p></div>' % site
        try:
            send_mail(to, 'Заявка: %s, %s' % (sp['name'], when), html)
        except Exception as e:
            print('mail', repr(e))


# ───────────── Установка ─────────────

def setup(b):
    key = os.environ.get('SETUP_KEY', '')
    if not key or str(b.get('key') or '') != key:
        raise ApiError('forbidden')
    store().ensure()

    def fn(ops):
        put = []
        have = {k for k, _ in ops.scan('spec')}
        for i, (sid, name, dur) in enumerate(SEED):
            if sid not in have:
                put.append(('spec', sid, {'name': name, 'active': True, 'dur': dur, 'hash': '', 'issued': '', 'ord': i}))
        if ops.get('prop', 'HORIZON_DAYS') is None:
            put.append(('prop', 'HORIZON_DAYS', 28))
        if ops.get('prop', 'MIN_LEAD_MIN') is None:
            put.append(('prop', 'MIN_LEAD_MIN', 180))
        if b.get('siteUrl'):
            put.append(('prop', 'SITE_URL', str(b['siteUrl'])))
        tok = None
        if not ops.get('prop', 'ADMIN_HASH') or b.get('newAdmin'):
            tok = secrets.token_hex(32)
            put.append(('prop', 'ADMIN_HASH', sha(tok)))
        if put:
            ops.put(put)
        bump(ops)
        return {'ok': True, 'specialists': len(have) + sum(1 for p in put if p[0] == 'spec'),
                'adminLink': (site_url(ops) if not b.get('siteUrl') else str(b['siteUrl'])) + 'kabinet.html#k=' + tok if tok else None}
    drop_cache()
    return store().run(fn)


def cleanup(b):
    """Служебное: удалить заявки по номерам (после проверок). Нужен ключ установки."""
    key = os.environ.get('SETUP_KEY', '')
    if not key or str(b.get('key') or '') != key:
        raise ApiError('forbidden')
    ids = [str(x) for x in (b.get('ids') or [])][:500]
    digits = [str(x) for x in (b.get('rateDigits') or [])][:500]

    def fn(ops):
        n = 0
        for bid in ids:
            ref = ops.get('bid', bid)
            if ref:
                ops.delete('book', ref['k'])
                ops.delete('bid', bid)
                n += 1
        for d in digits:
            ops.delete('rate', d)
        bump(ops)
        return {'ok': True, 'deleted': n}
    res = store().run(fn)
    drop_cache()
    return res


# ───────────── HTTP ─────────────

CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400'}


def reply(obj, status=200):
    h = dict(CORS)
    if isinstance(obj, str):
        h['Content-Type'] = 'text/plain; charset=utf-8'
        body = obj
    else:
        h['Content-Type'] = 'application/json; charset=utf-8'
        h['Cache-Control'] = 'no-store'
        body = json.dumps(obj, ensure_ascii=False)
    return {'statusCode': status, 'headers': h, 'body': body, 'isBase64Encoded': False}


def route(b):
    a = str(b.get('a') or '')
    if a == 'book':
        return book(b, 'Сайт')
    if a == 'setup':
        return setup(b)
    if a == 'cleanup':
        return cleanup(b)
    if a == 'slots':
        return public_slots()

    def fn(ops):
        me = auth(ops, b.get('token'))
        if a == 'me':
            return me_info(ops, me)
        if a == 'week':
            return week(ops, me, b)
        if a == 'saveWeek':
            return save_week(ops, me, b)
        if a == 'bookings':
            return bookings_list(ops, me)
        if a == 'setStatus':
            return set_status(ops, me, b)
        if me['role'] != 'admin':
            raise ApiError('forbidden')
        if a == 'team':
            return team(ops)
        if a == 'newLink':
            return new_link(ops, b)
        if a == 'setActive':
            return set_active(ops, b)
        if a == 'settings':
            return settings_info(ops)
        if a == 'saveSettings':
            return save_settings(ops, b)
        if a == 'tgConnect':
            return tg_connect(ops)
        if a == 'tgCheck':
            return tg_check(ops)
        if a == 'tgForget':
            return tg_forget(ops)
        raise ApiError('unknown')

    if a == 'tgTest':
        if store().run(lambda ops: auth(ops, b.get('token'))['role'], write=False) != 'admin':
            raise ApiError('forbidden')
        return {'ok': True, 'sent': send_tg('Проверка: уведомления о заявках с сайта «Рыжий кот» работают. 🐾')}
    res = store().run(fn)
    if a in ('saveWeek', 'setStatus', 'setActive', 'saveSettings'):
        drop_cache()
    return res


def handler(event, context=None):
    method = (event.get('httpMethod') or 'GET').upper()
    if method == 'OPTIONS':
        return {'statusCode': 204, 'headers': CORS, 'body': ''}
    headers = {str(k).lower(): str(v) for k, v in (event.get('headers') or {}).items()}
    qs = event.get('queryStringParameters') or {}
    body = event.get('body') or ''
    if event.get('isBase64Encoded') and body:
        body = base64.b64decode(body).decode('utf-8', 'replace')
    try:
        if method == 'GET':
            a = qs.get('a') or 'slots'
            if a == 'slots':
                return reply(public_slots())
            if a == 'ping':
                return reply({'ok': True, 't': datetime.now(timezone.utc).isoformat()})
            return reply({'ok': False, 'error': 'unknown'})
        ctype = headers.get('content-type', '')
        if ctype.startswith('application/x-www-form-urlencoded'):
            p = {k: v[0] for k, v in urllib.parse.parse_qs(body, keep_blank_values=True).items()}
            try:
                return reply(tilda(p))
            except Exception as e:
                print('tilda', repr(e))
                return reply('ok')
        try:
            b = json.loads(body or '{}')
            if not isinstance(b, dict):
                raise ValueError
        except ValueError:
            return reply({'ok': False, 'error': 'bad_json'})
        return reply(route(b))
    except ApiError as e:
        return reply({'ok': False, 'error': e.code})
    except Exception as e:
        print('server error', repr(e))
        out = {'ok': False, 'error': 'server'}
        try:  # подробности — только тому, кто знает ключ установки
            key = os.environ.get('SETUP_KEY')
            if key and key in (body or ''):
                out['detail'] = traceback.format_exc()[-1500:]
        except Exception:
            pass
        return reply(out)
