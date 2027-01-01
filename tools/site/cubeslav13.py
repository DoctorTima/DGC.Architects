# Кадры страниц CUBE. и SLAVIC: последние версии (Cube. 26.12, SLAVIC 26 и 29.12). python3 cubeslav13.py
import json
from PIL import Image
J='/home/claude/dgc.architects/tools/site/'; G='/home/claude/dgc.architects/site/gal/'; C='/home/claude/site/cube/'; T='/mnt/user-data/uploads/Telegram Desktop/SLAVIC_'; B='/mnt/user-data/uploads/Проекты/2025/SLAVIC/OUT/Behance/2026-12-29/SLAVIC_behance_'
g=json.load(open(J+'gal.json')); c=json.load(open(J+'gallery.json'))
def put(n,f,top=False):
    m=Image.open(f).convert('RGB')
    if top: m=m.crop((0,0,2800,1572))
    w,h=m.size; k=min(1,1900/max(w,h)); q=m.resize((round(w*k),round(h*k)),Image.LANCZOS); q.save(G+n+'.webp',quality=82,method=6); s=1000/max(w,h); b=(round(w*s),round(h*s)); m.resize(b,Image.LANCZOS).save(G+n+'_s.webp',quality=78,method=6); g[n]=[*q.size,*b]
CU=[(C+'n_side.png','Боковой фасад','Side facade'),(C+'src_most.jpg','Переход в соседний корпус','Bridge to the next building'),('/mnt/user-data/uploads/Проекты/2023/Cube/Визуализации/Старые версии/Чистовые 26 декабря/Cube_35_ночь_угол_целиком.jpg','Угол ночью','The corner at night'),
(C+'src_bar.jpg','Кафе','Cafe'),(C+'n_wsa.png','Мастерская','Workshop'),(C+'n_wsb.png','Мастерская у окна','Workshop by the window'),(C+'n_bar2.png','Кафе вечером','Cafe in the evening'),(C+'n_sign.png','Буквы ночью','The letters at night')]
SL=[(T+'General_view_entrance_concrete (4).jpg','Посёлок от въезда','The settlement from the entrance'),(T+'02_entrance_sign_evening (3).jpg','Въезд вечером','The entrance in the evening'),(T+'Pavilion_aerial_concrete (2).jpg','Павильон и площадь','Pavilion and square'),(T+'Lighthouse_evening (3).jpg','Маяк','The lighthouse'),(T+'Street_type_D_evening (2).jpg','Улица вечером','The street in the evening'),
(B+'05_house_A.jpg','Терраса','Terrace'),(B+'06_house_B.jpg','Из сада','From the garden'),(B+'07_house_C.jpg','Из сада','From the garden'),(T+'Type_C_street_evening_concrete (3).jpg','Вечером с улицы','From the street in the evening'),
(T+'Type_D_garden (5).jpg','Из сада','From the garden'),(T+'Instagram_type_D_roof_evening (2).jpg','Терраса на крыше','Roof terrace'),(T+'Instagram_type_D_fire_evening (2).jpg','У костра','By the fire pit'),
(T+'Type_E_garden (5).jpg','Из сада','From the garden'),(T+'Type_E_garden_evening (5).jpg','Вечером','In the evening'),(T+'Type_E_garden_front (2).jpg','Сад и терраса','Garden and terrace'),
(B+'10_house_F.jpg','Из сада','From the garden'),(T+'Type_F_street_front (3).jpg','С улицы','From the street'),(B+'11_house_G.jpg','Дом и бассейн','House and pool'),(T+'Type_G_pool_evening (4).jpg','Бассейн вечером','The pool in the evening')]
c['cube']=c['cube'][:7]; c['slavic']=c['slavic'][:8]
for i,(f,ru,en) in enumerate(CU): put(f'cube{i+8}',f); c['cube'].append([ru,en])
for i,(f,ru,en) in enumerate(SL): put(f'slavic{i+9}',f,f.startswith(B)); c['slavic'].append([ru,en])
# подписи прежних кадров домов внутри вкладок
for i,ru,en in((4,'С улицы','From the street'),(6,'Со двора','From the yard'),(7,'Сверху','From above'),(2,'С улицы','From the street')): c['slavic'][i-1]=[ru,en]
json.dump(g,open(J+'gal.json','w')); json.dump(c,open(J+'gallery.json','w'),ensure_ascii=False,indent=0); print(len(c['cube']),len(c['slavic']))
