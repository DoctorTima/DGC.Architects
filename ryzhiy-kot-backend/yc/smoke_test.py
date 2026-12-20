"""Проверка живого API «Рыжий кот» на настоящей базе (запускать в Cloud Shell после deploy.sh).
Берёт адрес из ~/.rk_api_url, ключ из ~/.rk_setup_key, ссылку администратора из ~/rk_setup.json.
Работает на неделе через 2–3 недели у специалиста novikova и в конце всё за собой удаляет."""
import json, os, sys, threading, urllib.request, urllib.parse, datetime

H = os.path.expanduser('~')
URL = open(H + '/.rk_api_url').read().strip()
KEY = open(H + '/.rk_setup_key').read().strip()
ADMIN = json.load(open(H + '/rk_setup.json'))['adminLink'].split('#k=')[1]
SID = 'novikova'
res = {'pass': 0, 'fail': []}
made, phones = [], []


def call(o=None, get=None, form=None):
    if get is not None:
        req = urllib.request.Request(URL + '?a=' + get)
    elif form is not None:
        req = urllib.request.Request(URL, data=urllib.parse.urlencode(form).encode(),
                                     headers={'Content-Type': 'application/x-www-form-urlencoded'})
    else:
        req = urllib.request.Request(URL, data=json.dumps(o).encode(), headers={'Content-Type': 'text/plain;charset=utf-8'})
    with urllib.request.urlopen(req, timeout=30) as r:
        t = r.read().decode()
    try:
        return json.loads(t)
    except ValueError:
        return t


def ok(cond, msg):
    if cond:
        res['pass'] += 1
    else:
        res['fail'].append(msg)
    print(('PASS ' if cond else 'FAIL ') + msg, flush=True)


def book(**kw):
    b = dict(a='book', sid=SID, format='Очно', dur=60, service='Проверка', price=3000, name='Тест Проверка',
             comment='автотест, удалится', consent=True)
    b.update(kw)
    phones.append(''.join(ch for ch in b['phone'] if ch.isdigit()))
    r = call(b)
    if r.get('ok') and r.get('id', 'RK-0') != 'RK-0':
        made.append(r['id'])
    return r


me = call({'a': 'me', 'token': ADMIN})
ok(me.get('role') == 'admin' and len(me.get('specialists', [])) == 7, 'admin link works, 7 specialists')
today = datetime.date.fromisoformat(me['now']['date'])
mon = today + datetime.timedelta(days=14 + (7 - today.weekday()) % 7)
D = lambda n: (mon + datetime.timedelta(days=n)).isoformat()
w = call({'a': 'saveWeek', 'token': ADMIN, 'sid': SID, 'from': D(0),
          'days': {D(0): {'f': 'both', 'times': ['10:00', '11:00', '12:00']}, D(2): {'f': 'online', 'times': ['18:00']}}})
ok(w.get('ok') and w['days'][D(0)]['times'] == ['10:00', '11:00', '12:00'], 'saveWeek round-trip')
s = call(get='slots')
mine = [x for x in s['specialists'][SID] if x['d'] in (D(0), D(2))]
ok(len(mine) == 4, 'site sees 4 slots (%d)' % len(mine))
r = book(d=D(0), t='10:00', phone='+7 999 000-11-01')
ok(r.get('ok'), 'booking accepted ' + str(r))
ok(book(d=D(0), t='10:00', phone='+7 999 000-11-02').get('error') == 'taken', 'same slot twice -> taken')
ok(book(d=D(2), t='18:00', phone='+7 999 000-11-03').get('error') == 'format', 'online-only slot rejects Очно')
# одновременно 6 человек на 11:00 — должна пройти ровно одна заявка
out = []
def race(i):
    try:
        out.append(book(d=D(0), t='11:00', phone='+7 999 000-12-%02d' % i))
    except Exception as e:
        out.append({'ok': False, 'error': repr(e)})
th = [threading.Thread(target=race, args=(i,)) for i in range(6)]
[t.start() for t in th]; [t.join() for t in th]
wins = [x for x in out if x.get('ok')]
ok(len(wins) == 1 and all(x.get('error') == 'taken' for x in out if not x.get('ok')), 'race: exactly one of 6 wins (%s)' % [x.get('error', 'ok') for x in out])
s = call(get='slots')
ok([x['t'] for x in s['specialists'][SID] if x['d'] == D(0)] == ['12:00'], 'booked slots hidden on site')
bl = call({'a': 'bookings', 'token': ADMIN})
ok(all(i in [x['id'] for x in bl['bookings']] for i in made), 'admin sees test bookings')
c = call({'a': 'setStatus', 'token': ADMIN, 'id': made[0], 'status': 'Отменена'})
ok(c.get('ok'), 'cancel works')
s = call(get='slots')
ok('10:00' in [x['t'] for x in s['specialists'][SID] if x['d'] == D(0)], 'cancel frees 10:00')
ok(call(form={'test': 'test'}) == 'ok', 'tilda webhook test ping')
t = call(form={'Name': 'Тест Тильда', 'Phone': '+79990001399', 'specialist_id': SID, 'requested_date': D(0),
               'requested_time': '12:00', 'format': 'Очно'})
phones.append('79990001399')
bl = call({'a': 'bookings', 'token': ADMIN})
tl = [x for x in bl['bookings'] if x['name'] == 'Тест Тильда']
made.extend(x['id'] for x in tl)
ok(t == 'ok' and len(tl) == 1 and tl[0]['source'] == 'Тильда', 'tilda lead stored')
# уборка
call({'a': 'saveWeek', 'token': ADMIN, 'sid': SID, 'from': D(0), 'days': {}})
cl = call({'a': 'cleanup', 'key': KEY, 'ids': made, 'rateDigits': sorted(set(phones))})
ok(cl.get('deleted') == len(made), 'cleanup removed %s of %d' % (cl.get('deleted'), len(made)))
bl = call({'a': 'bookings', 'token': ADMIN})
ok(not any(x['id'] in made for x in bl['bookings']), 'no test bookings left')
s = call(get='slots')
ok(s['specialists'][SID] == [], 'no test slots left')
print('RESULT %d passed, %d failed' % (res['pass'], len(res['fail'])))
for f in res['fail']:
    print('  FAIL', f)
