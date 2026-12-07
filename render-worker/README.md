# Воркер рендера видео (Remotion)

Берёт задачи из Firestore (`videoRenders`), рендерит `InvitationVideo` в MP4 1080×1920 и кладёт в Storage `videos/{invitationId}/{hash}.mp4`. Сайт ставит задачи через `POST /api/video/render` и опрашивает `GET /api/video/render/{id}`; готовый файл — `GET /api/video/render/{id}/file` (временная ссылка, только владельцу).

Redis не нужен: очередь — коллекция Firestore, воркер сам опрашивает её раз в 5 с (`claimNext` в транзакции, `recoverStale` возвращает зависшие задачи).

## Установка на сервер (Linux)

1. Node.js 24 и репозиторий: `git clone …`, `npm ci`.
2. Библиотеки для Chromium (Debian/Ubuntu):
   `sudo apt install -y libnss3 libdbus-1-3 libatk1.0-0 libasound2 libxrandr2 libxkbcommon-dev libxfixes3 libxcomposite1 libxdamage1 libgbm-dev libatk-bridge2.0-0 libcups2`
3. Файл `.env.local` рядом с кодом: `FIREBASE_SERVICE_ACCOUNT`, `NEXT_PUBLIC_FIREBASE_*` (те же значения, что у сайта; ключ Firebase Admin нужен воркеру и для Firestore, и для Storage).
4. Проверка без Firestore: `npm run video:try -- out/try.mp4`. Если скачанный Chromium Remotion не запускается — `CHROME_PATH=/путь/к/chrome`.
5. Запуск: `npm run video:worker` или под PM2: `pm2 start render-worker/ecosystem.config.js && pm2 save`.

## Настройки

| Переменная | Смысл | По умолчанию |
| --- | --- | --- |
| `VIDEO_CONCURRENCY` | потоков на один рендер | 2 |
| `CHROME_PATH` | свой Chrome/Chromium | скачанный Remotion |

Рендер идёт по одной задаче за раз. На ноутбуке (7 ядер, concurrency 2, включая сборку) 38-секундный ролик собрался за ≈ 4 мин; на VPS время зависит от ядер, подберите `VIDEO_CONCURRENCY` под число ядер.

## Поведение

- Две попытки: при сбое задача возвращается в очередь, при второй — статус `failed`, `error: "render"`; подробности только в журнале воркера.
- Файл больше 25 МБ считается ошибкой.
- Одинаковые данные (`hash` = sha256 от `VideoProps` без параметров подписи ссылок) повторно не рендерятся: API отдаёт готовый файл.
- Задача без обновлений 15 минут считается зависшей и возвращается в очередь.
- Правила Firestore: `videoRenders` читает и пишет только сервер (Admin SDK); клиентского доступа нет (явный запрет в `firestore.rules`, правила нужно задеплоить).
- Чистое видео собирается только для оплаченного приглашения; лимит — `RENDER_CLEAN_LIMIT` (4 сборки: первая и 3 пересборки после правок).
