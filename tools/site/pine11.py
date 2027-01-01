# PINEHOUSE: интерьеры круга 14 на страницу проекта. Гостиная днём и вечером (сцена с продолжением) и кадры для галереи. python3 pine11.py
import sys; sys.argv=['x','pine11']; exec(open('/home/claude/dgc.architects/tools/site/scene10.py').read().split('\nfor k in MY')[0])
import json,shutil
I='/home/claude/site/pine/in/'; J0='/home/claude/dgc.architects/tools/site/'
for v in 'dn':
    B=rd(I+f'dn_pliv_{v}.webp'); save('dn_pine_'+v,tall(B,.012,'#23221d',.9,'#20221c',.9,hb=.015,sp=.55,flat=.9,fb=.95))
g=json.load(open(J0+'gal.json')); c=json.load(open(J0+'gallery.json'))
def put(n,f):
    m=Image.open(f).convert('RGB'); w,h=m.size; k=1900/max(w,h)
    if f.endswith('.webp'): shutil.copy(f,G+n+'.webp'); a=m.size
    else: q=m.resize((round(w*k),round(h*k)),Image.LANCZOS); q.save(G+n+'.webp',quality=82,method=6); a=q.size
    s=1000/max(w,h); b=(round(w*s),round(h*s)); m.resize(b,Image.LANCZOS).save(G+n+'_s.webp',quality=77,method=6); g[n]=[*a,*b]
E1=[('Фасад в сад','Garden front'),('Вход и навес','Entrance and carport'),('Вид с улицы','View from the street'),('Дорожка в лесу','Path in the forest'),('Ворота','The gate'),('Въезд','Driveway')]
N=[(T+'PineHouse 04 Лестничное окно вечером.jpg','Лестничное окно вечером','Staircase window in the evening'),
('sofa','Гостиная и столовая','Living and dining'),('din','Столовая','Dining area'),('win','Окно в лес','Window to the forest'),
('kit','Кухня','Kitchen'),('stair','Лестница','Staircase'),('hall','Прихожая','Hallway'),
('shelf','Стеллаж в спальне','Bedroom shelving'),('tub','Ванная','Bathroom'),('bed','Спальня','Bedroom'),
('desk','Детская','Children’s room'),('kid2','Полки с растениями','Plant shelves'),('guest','Гостевая','Guest room'),
('study2','Кабинет','Study'),('imac','Рабочий стол','Desk'),('shop','Мастерская','Studio')]
for i,(f,ru,en) in enumerate(N): put(f'pine{i+7}',f if '/' in f else I+f+'.webp')
c['pine']=[list(x) for x in E1]+[[a,b] for _,a,b in N]
json.dump(g,open(J0+'gal.json','w')); json.dump(c,open(J0+'gallery.json','w'),ensure_ascii=False,indent=0)
print({n:g[n][:2] for n in g if n.startswith('pine')})
