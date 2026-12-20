# Instagram @dgc.architects — слайды, рилсы и неделя на утверждение

Инструменты для еженедельной сборки постов. Стиль — журнал DGC.Architects (REC):
бумага #EFEEEA, тушь #1B1B19, винный акцент #8C2D3E, заголовки IBM Plex Sans 300,
подписи IBM Plex Mono, Dela Gothic One — только контурные «бегущие слова» по краю.
Тонкая чёрная размерная линия с засечками, текущая часть серии — винным.
Жирный Dela в заголовках не использовать («яично»).

## Слайды

    python3 make_slides.py posts/<id>.json --src <папка с рендерами> [--out DIR]

По умолчанию кладёт JPEG в `assets/img/instagram/<id>/`: `01.jpg…` — карусель 1080×1350,
`story01.jpg` — сторис 1080×1920. Рендеры первого этажа Мальцева — `maltsevo-floor1/img/`.

Типы слайдов — в начале `make_slides.py`. Порядок поста комнаты:
обложка (чистый рендер, мелкая подпись серии) → другие ракурсы → фрагменты → «Из чего собрана» → «Где это в доме».

## Рилс

    python3 make_reel.py reels/<id>.json --src <папка> --out file.mp4

1080×1920, 30 к/с, H.264, без звука: музыку ставит Buffer (`search_instagram_audio` → `metadata.instagram.audio`).

## Публикация

Картинки уходят в Buffer по открытой ссылке GitHub Pages:
`https://doctortima.github.io/DGC.Architects/assets/img/instagram/<id>/<файл>`.
Ничего не публикуется без «ок» Тимофея в чате. Подробности — `claude/Instagram_strategy_status.md` в проекте DGC.Architects.
