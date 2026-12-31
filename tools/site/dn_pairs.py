import glob,numpy as np,cv2
from PIL import Image,ImageDraw
T='/mnt/user-data/uploads/Telegram Desktop/'; P='/mnt/user-data/uploads/Проекты/'; g=lambda p:sorted(glob.glob(p))[0]; R='/home/claude/dgc.architects/posad/img/'
PR=dict(kolos=(T+'Kolos_01_vhod_den (2).jpg',T+'Kolos_01_vhod_vecher.jpg'),pestovo=(P+'2025/PESTOVO/Визуализации/Кадры/Пестово 11 терраса прямо день.jpg',P+'2025/PESTOVO/Визуализации/Кадры/Пестово 10 терраса прямо вечер.jpg'),posad=(R+'01.webp',P+'2025/POSAD/Визуализации/Кадры/POSAD_02_терраса_сумерки.jpg'),brick=(P+'2024/BrickHouse/Визуализации/Кадры/BrickHouse 07 Въезд прямо.jpg',P+'2024/BrickHouse/Визуализации/Кадры/BrickHouse 19 Въезд прямо вечер.jpg'),cube=(g(P+'2023/Cube/Визуализации/Старые версии/*/Cube_26*'),g(P+'2023/Cube/Визуализации/Старые версии/*/Cube_37*')),pine=(T+'PineHouse 66 Лестничное окно днём.jpg',T+'PineHouse 04 Лестничное окно вечером.jpg'),slavic=(T+'SLAVIC_Type_F_street_front (3).jpg',T+'SLAVIC_Instagram_type_F_front_evening (2).jpg'),slavF=(T+'SLAVIC_Type_F_street (3).jpg',T+'SLAVIC_Type_F_street_evening (4).jpg'),scandi=(T+'SCANDI 01 Гостиная днём.jpg',T+'SCANDI 04 Гостиная ночью.jpg'),scandi2=(T+'SCANDI 12 Кухня стол v2.jpg',T+'SCANDI 13 Кухня стол вечером v2.jpg'))
if __name__=='__main__':
    S=Image.new('RGB',(5*400,4*320),(255,0,255)); d=ImageDraw.Draw(S)
    for i,(k,(a,b)) in enumerate(PR.items()):
        A=Image.open(a).convert('RGB'); B=Image.open(b).convert('RGB'); w=900; x=[np.asarray(m.convert('L').resize((w,round(m.height*w/m.width)))) for m in (A,B)]; h=min(x[0].shape[0],x[1].shape[0]); e=[cv2.Canny(cv2.equalizeHist(q[:h]),80,180).astype(np.float32) for q in x]; (dx,dy),r=cv2.phaseCorrelate(e[0],e[1],cv2.createHanningWindow((w,h),cv2.CV_32F)); print(k,A.size,B.size,'сдвиг',round(dx,2),round(dy,2),'совпадение',round(r,3))
        for j,m in enumerate((A,B)): t=m.copy(); t.thumbnail((396,310)); S.paste(t,((i%5)*400,(i//5)*640+j*320)); 
        d.text(((i%5)*400+6,(i//5)*640+6),k,fill=(255,0,0))
    S.save('x.jpg',quality=85)
