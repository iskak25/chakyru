# Как добавить видео-дизайн

Видео у каждого шаблона есть сразу: если своего дизайна нет, `designFor()` (`remotion/designs/index.ts`) собирает его из направления шаблона в `lib/kyzRedesign.ts`: бумага, цвет текста, декор снизу, ближайший по цвету конверт. Свой файл нужен, когда этого мало: особая рамка, свой фон, порядок или длительность сцен.

## Что умеет дизайн по умолчанию

- `paper`, `ink` — из `kyzRedesign[slug]`; акцент равен цвету текста.
- Декор — картинка `decor` из `public/images/template-restored/`, только на светлой бумаге (`isDarkPaper`): на тёмной светлая картинка выглядела бы прямоугольником.
- Конверт — ближайший по цвету из `lib/envelopes.ts` (`patrol` и `voltage` не подбираются: это энергетика для других шаблонов).
- Рамка простая, порядок и длительности — `DEFAULT_ORDER`, `DEFAULT_DURATIONS`.

## Свой дизайн за 30–60 минут

1. Откройте `remotion/designs/index.ts` и скопируйте `lilyFrame`: это образец полного дизайна.
2. Задайте поля `VideoDesign` (`remotion/designs/types.ts`):
   - `id` — идентификатор шаблона, как в `invitation.templateId` (например `collection-kyz-rose-terrace`);
   - `paper`, `ink`, `accent`, `background` (любой CSS `background`);
   - `frame`: `"mirror"` (двойная овальная рамка с именами) или `"plain"`;
   - `decor` — путь из `public/`, например `/images/template-restored/rose-flowers.webp`;
   - `envelope` — ключ из `envelopeVariants`; цвет письма владелец может переопределить в редакторе (`props.envelope.color`);
   - `order` — порядок сцен из `envelope, hero, text, photo, calendar, venue, final`;
   - `durations` — секунды на сцену (фото добавляет `photo` секунд на каждое фото).
3. Добавьте дизайн в `DESIGNS` внизу блока: `const DESIGNS = { [lilyFrame.id]: lilyFrame, [myDesign.id]: myDesign }`.
4. Новые файлы (картинки, шрифты) кладите в `public/`, обращайтесь по пути от корня (`/images/...`). Шрифты грузятся через `remotion/fonts.ts`.
5. Посмотрите результат: `npm run video:studio` (Remotion Studio, выберите композицию `InvitationVideo`, в `designId` впишите свой id) или пробный рендер `npm run video:try`.
6. Добавьте проверку в `tests/remotion/video.test.ts` (по образцу `designFor`) и запустите `npx vitest run tests/remotion`.

## Правила

- Анимация только по кадру (`useCurrentFrame`, `interpolate`, `spring`): никаких CSS-анимаций и таймеров, иначе в MP4 она не совпадёт с превью.
- Картинки с белым фоном на тёмной бумаге не использовать.
- После изменения дизайна поднимите `VIDEO_RENDER_VERSION` в `remotion/hash.ts`, чтобы уже готовые файлы пересобрались с новым видом.
