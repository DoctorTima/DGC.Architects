# Правило студии 31.12.2026: в Telegram шапка не закреплена, остаётся в начале страницы. Запуск повторно ничего не ломает.
import re,os
H='/home/claude/'; DET="if(window.top===window.self&&(window.TelegramWebviewProxy||/Telegram/i.test(navigator.userAgent)))document.documentElement.classList.add('in-tg')"
NOTE='<!-- Правило студии: в Telegram шапка не закреплена, а остаётся в начале страницы (иначе текст вылезает над ней). В рамке на Тильде не действует. -->'
done=[]
def rd(p): return open(H+p,encoding='utf-8').read()
def wr(p,s): open(H+p,'w',encoding='utf-8').write(s); done.append(p)
def head(p,css):
    s=rd(p)
    if "classList.add('in-tg')" in s: return
    assert s.count('</head>')==1,p
    wr(p,s.replace('</head>',f"{NOTE}\n<script>{DET}</script>\n<style>{css}</style>\n</head>"))
def one(p,a,b):
    s=rd(p)
    if b in s: return
    assert s.count(a)==1,(p,s.count(a),a[:80]); wr(p,s.replace(a,b))
def tail(p,css):
    s=rd(p)
    if 'html.in-tg' in s: return
    wr(p,s.rstrip('\n')+'\n\n/* В Telegram шапка не закреплена, а остаётся в начале страницы (правило студии 31.12.2026). Метку in-tg ставит скрипт страницы. */\n'+css+'\n')
R='position:relative;top:auto'
D='dgc.architects/'
# журнал: от высоты шапки зависят закреплённые сцены, поэтому для страницы она 0, а у самой шапки прежняя
head(D+'index.html','html.in-tg{--head-h:0px}html.in-tg .site-head{'+R+';--head-h:56px}')
one(D+'js/journal.js',"top = (document.querySelector('.site-head')?.offsetHeight || 0);","top = document.documentElement.classList.contains('in-tg') ? 0 : (document.querySelector('.site-head')?.offsetHeight || 0);")
for p in('wabi-sabi','maltsevo-3d'): head(D+p+'/index.html','html.in-tg{scroll-padding-top:16px}html.in-tg .site-head{'+R+'}')
head(D+'maltsevo-floor1/index.html','html.in-tg{scroll-padding-top:12px}html.in-tg .top{'+R+'}')
for p in('maltsevo-floor2','posad'): head(D+p+'/index.html','html.in-tg{scroll-padding-top:12px}html.in-tg .bar{'+R+'}')
head(D+'brief/evgeny/index.html','html.in-tg{scroll-padding-top:16px}html.in-tg .head,html.in-tg .rail{'+R+'}html.in-tg .q{scroll-margin-top:16px}')
head(D+'otves-bento/src/head.html','html.in-tg .tb,html.in-tg .app-bar,html.in-tg .m-top{'+R+'}')
head('giorgadze/index.html','html.in-tg{scroll-padding-top:0}html.in-tg .mast{'+R+'}')
for p in('index','configurator','constructor'): head(f'bigdacha/{p}.html','html.in-tg{scroll-padding-top:16px}html.in-tg .bd-head{'+R+'}')
# Human House: гиды стоят и на humhouse.ru, поэтому метку ставит общий hh.js
one('human-house/gidy/hh.js',"(function(){\nvar KEY='hh-gifts-v1';","(function(){\n// Telegram: шапка не закреплена, остаётся в начале страницы (правило студии 31.12.2026), стили в hh.css\n"+DET+";\nvar KEY='hh-gifts-v1';")
tail('human-house/gidy/hh.css','html.in-tg{scroll-padding-top:16px}\nhtml.in-tg .top,html.in-tg .tocbar{'+R+'}\nhtml.in-tg .side{top:16px}')
head('human-house/granat/index.html','html.in-tg header.site{'+R+'}@media (max-width:899px){html.in-tg #tabs{'+R+'}}')
# Kolton Event: сайт на Тильде собирает app.js, поэтому и метка, и стиль внутри него
K="/* Telegram: шапка не закреплена, остаётся в начале страницы (правило студии 31.12.2026) */\n"+DET+";\n(function(){var s=document.createElement('style');s.textContent='html.in-tg #kolton-app header{position:absolute!important}html.in-tg #kolton-app section{scroll-margin-top:0!important}';document.head.appendChild(s)})();\n"
one('kolton-event/app.js',"/*! Kolton Event — сайт для Tilda (сборка 19). Подключение: <div id=\"kolton-app\"></div><script src=\".../app.js?v=2\"></script> */\n","/*! Kolton Event — сайт для Tilda (сборка 19). Подключение: <div id=\"kolton-app\"></div><script src=\".../app.js?v=2\"></script> */\n"+K)
s=rd('kolton-event/admin/build_site.py')
if 'in-tg' not in s:
    a="os.makedirs('site',exist_ok=True)\n"; assert s.count(a)==1
    wr('kolton-event/admin/build_site.py',s.replace(a,"# Telegram: шапка не закреплена, остаётся в начале страницы (правило студии 31.12.2026)\nTG="+repr(K)+"\nif 'in-tg' not in out: out=out.replace('*/\\n','*/\\n'+TG,1)\n"+a))
head('kolton-event/interactives/index.html','html.in-tg{scroll-padding-top:12px}html.in-tg header.top{'+R+'}')
head('kolton-event/interactives/chronicle.html','html.in-tg{scroll-padding-top:12px}html.in-tg .top{'+R+'}')
print('\n'.join(done))
