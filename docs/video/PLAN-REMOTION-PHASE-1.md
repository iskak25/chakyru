# План фазы 1 (Remotion): композиция для одного дизайна

Ветка: `feature/video-remotion-1`, от чистого `main`. Код пока не пишется, ждём вашего «ок».

## Какой дизайн первым

Рекомендация: **`collection-kyz-lily-frame` («Ак лилия»)**. Данные дизайна готовы (`kyzRedesign['lily-frame']`: бумага `#f6f5ee`, чернила `#6f7351`, декор `silk-bottom`, фото `kyz-unique-lily-frame`), кыргызская тема, именно на нём вы проверяли конверт и музыку. Альтернатива: `pin-kyz-ethno` (бордо, национальный орнамент).

## Что ставим

`remotion`, `@remotion/player`, `@remotion/renderer`, `@remotion/bundler`, `@remotion/cli`, `@remotion/transitions`, `@remotion/layout-utils`, `zod` — **все пакеты Remotion одной точной версией 4.0.548**. `zod` для схемы props. Устанавливать только после ответа по лицензии (R5) и при чистом `package.json`.

## Файлы

| Файл | Что |
| --- | --- |
| `remotion/Root.tsx`, `remotion.config.ts` | `registerRoot`, композиция `InvitationVideo` 1080×1920, 30 к/с, `calculateMetadata` (длительность по числу фото), настройки H.264 `crf 19`, `yuv420p` |
| `remotion/props.ts` | тип `VideoProps` + zod-схема (по таблице из `AUDIT-remotion.md`, раздел 4) |
| `remotion/InvitationVideo.tsx` | `<TransitionSeries>` сцен, `<Audio>` с громкостью по кадрам (вход 1 с, выход 2 с), последним слоем знак «ДЕМО» по `watermark` |
| `remotion/scenes/` | `Envelope`, `Hero`, `Text`, `Photos`, `Calendar`, `Venue`, `Final`; анимации только через `useCurrentFrame`/`interpolate`/`spring` |
| `remotion/designs/default.ts`, `lily-frame.ts` | палитра, шрифты, декор, порядок и длительность сцен; общий дизайн по умолчанию в цветах шаблона |
| `remotion/fonts.ts` | `@font-face` для шрифтов из `app/fonts/` через `staticFile()` + `delayRender`; проверка **ө ү ң Ө Ү Ң** |
| `remotion/fit.ts` | подбор размера имён по ширине (`@remotion/layout-utils`), запасной перенос на 2 строки |
| `remotion/fromInvitation.ts` | `Invitation` → `VideoProps` (разбор `names` на жених/невеста, юбилей, фото из `gallery`) — чистая функция с тестами; полностью подключается в фазе 2 |
| `package.json` | скрипты `video:studio`, `video:render` |
| `tests/remotion/*.test.ts` | разбор имён, длительность, схема props |
| `docs/video/QA.md` | чек-лист по приёмке фазы 1 |

## Приёмка (из ТЗ)

- `npx remotion studio` открывает композицию, все сцены видны.
- `npx remotion render` даёт MP4 1080×1920 без рывков, ө ү ң на месте.
- Дизайн видео узнаваемо совпадает с сайтом-приглашением.

## Что нужно от вас до старта

1. Подтвердить лицензию Remotion (R5).
2. Выбрать первый дизайн (по умолчанию — `lily-frame`).
3. Разрешить скачать Chromium для рендера (≈ сотни МБ) и добавить зависимости в `package.json`. Перед этим нужен чистый `main` (сейчас в `package.json` и `package-lock.json` чужие незакоммиченные правки).
