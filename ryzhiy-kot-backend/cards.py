# Карточки для ссылок в мессенджерах: специалисты и статьи, тот же стиль, что og-main
from playwright.sync_api import sync_playwright
A='/home/claude/dgc.architects/ryzhiy-kot/assets/'
C=[('korchagina','Мария Корчагина','Гештальт-терапевт, руководитель центра','spec-korchagina','50% 30%'),
('khokhryakova','Юлия Хохрякова','Психолог','spec-khokhryakova','50% 30%'),
('tuvaykina','Ольга Тувайкина','Психолог, гештальт-терапевт','spec-tuvaykina','50% 30%'),
('zyatchenkov','Александр Зятченков','Психолог, гештальт-терапевт, супервизор','spec-zyatchenkov','50% 30%'),
('molchanova','Елена Молчанова','Интегративный психолог','spec-molchanova','50% 30%'),
('novikova','Мария Новикова','Психолог, гештальт-терапевт','spec-novikova','50% 30%'),
('rogover','Юлия Роговер','Гештальт-терапевт','spec-rogover','50% 30%'),
('stati','Статьи психологов','О чувствах, отношениях и&nbsp;терапии','center-lamp','50% 50%')]
src=open('og.html',encoding='utf-8').read()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files']); pg=b.new_page(viewport={'width':1200,'height':630})
    for n,t,r,ph,pos in C:
        h=src.replace('Психолог в&nbsp;Раменском','<br>'.join(t.split(' ')))
        h=h.replace('Специалисты, цены и&nbsp;запись<br>на&nbsp;консультацию',r).replace('photos/hero-warm.jpg','photos/%s.jpg'%ph).replace('62% 50%',pos).replace('.r{padding','.l p{max-width:420px}.r{padding')
        assert t.split()[0] in h and ph in h
        open('card.html','w',encoding='utf-8').write(h)
        pg.goto('file:///home/claude/og/card.html'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(400)
        assert pg.evaluate("[...document.images].every(i=>i.naturalWidth)")
        pg.screenshot(path=A+'brand/og-%s.jpg'%n,type='jpeg',quality=88)
    b.close()
