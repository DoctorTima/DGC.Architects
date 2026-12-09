/* Отвес · движок — общий набор отделок для конфигуратора и конструктора дома (демо-палитра, бригада меняет на свою). */
(function () {
var PAL = {
  facade: [
    { id: 'ivory', label: 'Молочный', color: '#E8E3D8', material: 41, kind: 'plaster', tone: 'light' },
    { id: 'white', label: 'Белый', color: '#F1EEE7', material: 42, kind: 'plaster', tone: 'light' },
    { id: 'sand', label: 'Песочный', color: '#D4C4AF', material: 43, kind: 'plaster', tone: 'warm' },
    { id: 'taupe', label: 'Тауп', color: '#B8ADA0', material: 44, kind: 'plaster', tone: 'warm' },
    { id: 'grey', label: 'Серый', color: '#939592', material: 45, kind: 'plaster', tone: 'dark' },
    { id: 'dark', label: 'Графит', color: '#515553', material: 46, kind: 'plaster', tone: 'dark' },
    { id: 'clay', label: 'Глиняный', color: '#A5664C', tint: '#A5664C', base: 42, keepMap: true, kind: 'plaster', tone: 'red' },
    { id: 'bordeaux', label: 'Бордо', color: '#6E3A36', tint: '#6E3A36', base: 42, keepMap: true, kind: 'plaster', tone: 'red' },
    { id: 'olive', label: 'Оливковый', color: '#7C7B63', tint: '#7C7B63', base: 42, keepMap: true, kind: 'plaster', tone: 'dark' },
    { id: 'slate', label: 'Графитово-синий', color: '#4E5862', tint: '#4E5862', base: 42, keepMap: true, kind: 'plaster', tone: 'dark' },
    { id: 'b-napoli', label: 'ЛСР Неаполь · белый', color: '#E6E2DA', material: 42, kind: 'brick', tone: 'light' },
    { id: 'b-montblanc', label: 'Богандинский Монблан 02/1 · светло-бежевый', color: '#D8C7A8', material: 42, kind: 'brick', tone: 'warm' },
    { id: 'b-praga', label: 'ЛСР Прага · светло-коричневый флэш', color: '#A9785A', material: 42, kind: 'brick', tone: 'warm' },
    { id: 'b-munich', label: 'ЛСР Мюнхен · коричневый', color: '#6F4535', material: 42, kind: 'brick', tone: 'warm' },
    { id: 'b-porto', label: 'ЛСР Порту · тёмно-красный винтаж', color: '#7B3A2D', material: 42, kind: 'brick', tone: 'red' },
    { id: 'b-graphite', label: 'ЛСР · графитовый гладкий', color: '#4B4B4C', material: 42, kind: 'brick', tone: 'dark' },
    { id: 'b-reykjavik', label: 'ЛСР Рейкьявик · чёрный ангоб', color: '#2F2E2D', material: 42, kind: 'brick', tone: 'dark' },
    { id: 's-limestone', label: 'Известняк · светлый', color: '#D9D2C3', material: 42, kind: 'stone', tone: 'light' },
    { id: 's-sandstone', label: 'Песчаник · бежевый', color: '#C2A882', material: 42, kind: 'stone', tone: 'warm' },
    { id: 's-travertine', label: 'Травертин · тёплый', color: '#B89A78', material: 42, kind: 'stone', tone: 'warm' },
    { id: 's-slate', label: 'Сланец · серый', color: '#6E6D69', material: 42, kind: 'stone', tone: 'dark' },
    { id: 's-quartzite', label: 'Кварцит · графит', color: '#45443F', material: 42, kind: 'stone', tone: 'dark' }
  ],
  apronType: [
    { id: 'concrete', label: 'Бетон' }, { id: 'paver', label: 'Тротуарная плитка' }, { id: 'stone', label: 'Натуральный камень' }, { id: 'gravel', label: 'Гравий' }
  ],
  apronColor: [
    { id: 'grey', label: 'Серый', color: '#9A968E' }, { id: 'graphite', label: 'Графит', color: '#5A5853' }, { id: 'sand', label: 'Песочный', color: '#C4B49A' }, { id: 'brown', label: 'Коричневый', color: '#7D6350' }
  ],
  deck: [
    { id: 'larch', label: 'Лиственница', color: '#A87A4E', kind: 'boards' },
    { id: 'wpc-brown', label: 'ДПК · коричневый', color: '#6B4A35', kind: 'boards' },
    { id: 'wpc-grey', label: 'ДПК · серый', color: '#7A766E', kind: 'boards' },
    { id: 'thermo', label: 'Термоясень', color: '#6E4A30', kind: 'boards' },
    { id: 'wpc-graphite', label: 'ДПК · графит', color: '#46433F', kind: 'boards' },
    { id: 'wpc-black', label: 'ДПК · чёрный', color: '#2B2926', kind: 'boards' },
    { id: 'tile', label: 'Керамогранит · серый', color: '#9D978C', kind: 'tile' },
    { id: 'tile-sand', label: 'Керамогранит · бежевый', color: '#C6B69C', kind: 'tile' },
    { id: 'tile-light', label: 'Керамогранит · светлый камень', color: '#C9C5BC', kind: 'tile' },
    { id: 'tile-dark', label: 'Керамогранит · антрацит', color: '#4A4845', kind: 'tile' },
    { id: 'tile-black', label: 'Керамогранит · чёрный', color: '#2C2B2A', kind: 'tile' },
    { id: 'concrete', label: 'Бетон', color: '#A6A29A', kind: 'plain' }
  ],
  plinth: [
    { id: 'grey', label: 'Серый', color: '#8E8A83' }, { id: 'graphite', label: 'Графит', color: '#4D4B48' }, { id: 'sand', label: 'Песочный', color: '#B7AA94' }, { id: 'brown', label: 'Коричневый', color: '#6E5A4A' }
  ],
  lining: [
    { id: 'wood', label: 'Дерево', color: '#B08458', material: 39 },
    { id: 'white', label: 'Тёплый белый', color: '#E9E5DC', tint: '#E9E5DC', base: 39 },
    { id: 'roof', label: 'В цвет кровли', color: null, roofMatch: true, base: 39 },
    { id: 'graphite', label: 'Графит', color: '#3B3E41', tint: '#3B3E41', base: 39 }
  ],
  accent: [
    { id: 'light', label: 'Светлый дуб', color: '#CDB896', material: 47 },
    { id: 'natural', label: 'Натуральное дерево', color: '#AE7E4C', material: 1 },
    { id: 'smoked', label: 'Тёмный дуб', color: '#70523C', material: 48 },
    { id: 'match', label: 'В цвет фасада', color: null, material: null },
    { id: 'charcoal', label: 'Тёмная штукатурка', color: '#434744', material: 50 },
    { id: 'silver', label: 'Серое дерево', color: '#8B8982', material: 49 },
    { id: 'walnut', label: 'Орех', color: '#5E4330', tint: '#5E4330', base: 1, keepMap: true },
    { id: 'thermo', label: 'Термососна', color: '#8A5D3B', tint: '#8A5D3B', base: 1, keepMap: true },
    { id: 'pl-larch', label: 'Планкен · лиственница', color: '#B98A5A', material: 1, kind: 'boards', vertical: true },
    { id: 'pl-graphite', label: 'Планкен · графит', color: '#3E3D3B', material: 1, kind: 'boards', vertical: true },
    { id: 'br-white', label: 'Кирпич · ЛСР Неаполь белый', color: '#E6E2DA', material: 42, kind: 'brick' },
    { id: 'br-brown', label: 'Кирпич · ЛСР Мюнхен коричневый', color: '#6F4535', material: 42, kind: 'brick' },
    { id: 'br-black', label: 'Кирпич · ЛСР Рейкьявик чёрный', color: '#2F2E2D', material: 42, kind: 'brick' },
    { id: 'st-slate', label: 'Камень · сланец серый', color: '#6E6D69', material: 42, kind: 'stone' },
    { id: 'st-sand', label: 'Камень · песчаник бежевый', color: '#C2A882', material: 42, kind: 'stone' },
    { id: 'pt-white', label: 'Штукатурка · белая', color: '#F1EEE7', tint: '#F1EEE7', base: 42, keepMap: true },
    { id: 'pt-beige', label: 'Штукатурка · бежевая', color: '#D9CCB6', tint: '#D9CCB6', base: 42, keepMap: true },
    { id: 'pt-clay', label: 'Штукатурка · глиняная', color: '#A5664C', tint: '#A5664C', base: 42, keepMap: true }
  ],
  roof: [
    { id: 'graphite', label: 'Графит · RAL 7024', color: '#474A51', material: 51, cov: 'metal' },
    { id: 'anthracite', label: 'Антрацит · RAL 7016', color: '#383E42', material: 52, cov: 'metal' },
    { id: 'brown', label: 'Шоколад · RAL 8017', color: '#45322E', material: 53, cov: 'metal' },
    { id: 'black', label: 'Чёрный · RAL 9005', color: '#1F1F20', tint: '#1F1F20', base: 51, cov: 'metal' },
    { id: 'greybrown', label: 'Серо-коричневый · RAL 8019', color: '#403A3A', tint: '#403A3A', base: 51, cov: 'metal' },
    { id: 'copper', label: 'Медно-коричневый · RAL 8004', color: '#8F4E35', tint: '#8F4E35', base: 51, cov: 'metal' },
    { id: 'wine', label: 'Красное вино · RAL 3005', color: '#5E2129', tint: '#5E2129', base: 51, cov: 'metal' },
    { id: 'oxred', label: 'Оксидно-красный · RAL 3009', color: '#642424', tint: '#642424', base: 51, cov: 'metal' },
    { id: 'moss', label: 'Зелёный мох · RAL 6005', color: '#2F4538', tint: '#2F4538', base: 51, cov: 'metal' },
    { id: 'grey', label: 'Серый · RAL 7004', color: '#8E918B', tint: '#8E918B', base: 51, cov: 'metal' },
    { id: 'sh-platina', label: 'Кантри · платина антрацит', color: '#3B3C3F', tint: '#3B3C3F', base: 51, cov: 'shingle' },
    { id: 'sh-grey', label: 'Кантри · серый базальт', color: '#5E6062', tint: '#5E6062', base: 51, cov: 'shingle' },
    { id: 'sh-brown', label: 'Кантри · коричневый базальт', color: '#4D3A2F', tint: '#4D3A2F', base: 51, cov: 'shingle' },
    { id: 'sh-bronze', label: 'Кантри · бронза базальт', color: '#6A4A30', tint: '#6A4A30', base: 51, cov: 'shingle' },
    { id: 'sh-shungit', label: 'Самба · шунгит', color: '#2A2A2B', tint: '#2A2A2B', base: 51, cov: 'shingle' },
    { id: 'sh-red', label: 'Финская Соната · красный', color: '#7B3428', tint: '#7B3428', base: 51, cov: 'shingle' },
    { id: 'sh-green', label: 'Финская Соната · зелёный', color: '#3A5140', tint: '#3A5140', base: 51, cov: 'shingle' }
  ],
  frames: [
    { id: 'anthracite', label: 'Антрацит · RAL 7016', color: '#34383B', material: 54 },
    { id: 'white', label: 'Белый', color: '#E9E5DC', material: 55 },
    { id: 'bronze', label: 'Золотой дуб · Renolit 2178001', color: '#9C6A3C', tint: '#9C6A3C', base: 54 },
    { id: 'walnut', label: 'Орех · Renolit 2052090', color: '#5C3D29', tint: '#5C3D29', base: 54 },
    { id: 'moredub', label: 'Морёный дуб · Renolit 2052089', color: '#4A3527', tint: '#4A3527', base: 54 }
  ]
}
var ROOFC = [{ id: 'standing-seam', label: 'Фальц · Grand Line' }, { id: 'metal-tile', label: 'Металлочерепица · Grand Line' }, { id: 'shingle', label: 'Гибкая черепица · ТЕХНОНИКОЛЬ Shinglas' }];
  window.OTFinish = { PAL: PAL, ROOFC: ROOFC };
})();
