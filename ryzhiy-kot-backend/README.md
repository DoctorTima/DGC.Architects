# «Рыжий кот» — бэкенд расписания и заявок

Google Apps Script (веб-приложение) + Google-таблица «Рыжий кот — расписание и заявки».

- `GET ?a=slots` — свободное время специалистов для сайта.
- `POST` (JSON в `text/plain`) — запись клиента (`a: book`) и кабинет специалистов (`me`, `week`, `saveWeek`, `bookings`, `setStatus`; администратор — `team`, `newLink`, `setActive`, `settings`, `saveSettings`, `tg*`).
- `POST application/x-www-form-urlencoded` — вебхук формы Тильды.

Секреты (токен Telegram-бота, хэш ссылки администратора) хранятся в свойствах скрипта, не в коде.
Первый запуск — функция `setup` из редактора: создаёт таблицу и печатает ссылку администратора.

## Yandex Cloud (рабочая версия с 20.12.2026)
Google отпал (аккаунт из России не создаётся), бэкенд перенесён в Yandex Cloud: каталог `ryzhiy-kot`, YDB serverless `rk-db` (таблица `kv`), функция `rk-api` (Python 3.12, публичная), сервисный аккаунт `rk-func` (ydb.editor).
- Код: `yc/index.py` — тот же API, что у `Code.gs` (GET `?a=slots`, POST JSON `a: book | me | week | saveWeek | bookings | setStatus | team | newLink | setActive | settings | saveSettings | tg*`, вебхук Тильды form-urlencoded) плюс `a: setup` (создать таблицу, специалистов, ссылку администратора; нужен ключ из переменной `SETUP_KEY`).
- Развернуть или обновить: в Cloud Shell консоли `curl -sfL https://raw.githubusercontent.com/DoctorTima/DGC.Architects/main/ryzhiy-kot-backend/yc/deploy.sh | bash`.
- Почта уведомлений включается переменными функции `SMTP_USER`, `SMTP_PASSWORD` (пароль приложения Яндекс Почты), иначе только Telegram.
