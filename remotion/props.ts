import { z } from "zod";

/** Виды тоя в видео. Приглашения сайта (`EventType`) приводятся к ним в `fromInvitation.ts`. */
export const TOI_KINDS = ["wedding", "kyz-uzatuu", "beshik", "tushoo", "jubilee", "birthday", "other"] as const;
export type ToiKind = (typeof TOI_KINDS)[number];

export const ENVELOPE_DESIGNS = ["classic", "floral", "wave"] as const;

/** Блоки страницы приглашения в том порядке, в каком их показывает сайт; тексты уже с правками владельца. */
const section = z.discriminatedUnion("type", [
  z.object({ type: z.literal("intro"), title: z.string(), message: z.string(), hosts: z.string() }),
  z.object({ type: z.literal("calendar"), title: z.string(), month: z.string(), weekdays: z.array(z.string()), offset: z.number(), days: z.number(), today: z.number(), timeLabel: z.string() }),
  z.object({ type: z.literal("location"), title: z.string(), venue: z.string(), address: z.string(), photo: z.string().optional() }),
  z.object({ type: z.literal("programme"), title: z.string(), rows: z.array(z.object({ time: z.string(), item: z.string(), note: z.string().optional() })) }),
  z.object({ type: z.literal("details"), title: z.string(), note: z.string(), photo: z.string().optional(), swatches: z.array(z.string()).optional() }),
  z.object({ type: z.literal("rsvp"), title: z.string(), note: z.string() }),
  z.object({ type: z.literal("closing"), heading: z.string(), names: z.string(), date: z.string() }),
]);
export type PageSection = z.infer<typeof section>;

export const pageSchema = z.object({
  kicker: z.string(),
  names: z.string(),
  note: z.string(),
  dateLine: z.string(),
  time: z.string(),
  heroPhoto: z.string().optional(),
  /** Шаблоны сайта с фото во весь экран: подпись поверх снимка, а не рядом (и вырезка из общего файла, если она есть). */
  cover: z.boolean().optional(),
  heroCrop: z.object({ width: z.number(), height: z.number(), x: z.number(), y: z.number(), w: z.number(), h: z.number() }).optional(),
  sections: z.array(section),
});
export type PageContent = z.infer<typeof pageSchema>;

/** Данные видеоприглашения. Этот же объект идёт в `<Player>` на сайте и в рендер на сервере. */
export const videoPropsSchema = z.object({
  invitationId: z.string(),
  /** id шаблона сайта; по нему выбирается видео-дизайн (нет своего файла — дизайн по умолчанию). */
  designId: z.string(),
  kind: z.enum(TOI_KINDS),
  lang: z.enum(["ky", "ru", "both"]),
  names: z.object({
    groom: z.string().optional(),
    bride: z.string().optional(),
    /** Один человек: невеста при кыз узатуу, ребёнок при бешик/тушоо той, юбиляр. */
    name: z.string().optional(),
    age: z.number().int().min(0).max(130).optional(),
    hosts: z.string().optional(),
  }),
  /** `YYYY-MM-DD`. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().optional(),
  venue: z.string().optional(),
  address: z.string().optional(),
  greeting: z.string().optional(),
  body: z.string().optional(),
  /** Прямые ссылки или пути из `public/` (`/images/...`); 0–5 штук. */
  photos: z.array(z.string()).max(5),
  /** Конверт как на сайте: вариант шаблона, форма, цвета и тексты, правленные владельцем. */
  envelope: z.object({
    variant: z.string(),
    design: z.enum(ENVELOPE_DESIGNS),
    colors: z.record(z.string(), z.string()),
    texts: z.record(z.string(), z.string()),
  }).optional(),
  /** Содержимое страницы приглашения: если есть, видео повторяет её блоки, а не общий сценарий. */
  page: pageSchema.optional(),
  /** Только прямой аудиофайл: YouTube в видео невозможен. */
  music: z.object({ url: z.string(), startSec: z.number().min(0).optional() }).nullable().optional(),
  /** Решение о знаке «ДЕМО» принимает сервер; клиент передать `false` не может (фаза 5). */
  watermark: z.boolean(),
});
export type VideoProps = z.infer<typeof videoPropsSchema>;

/** Демо-данные для Studio и контрольных кадров. */
export const demoProps: VideoProps = {
  invitationId: "demo",
  designId: "collection-kyz-lily-frame",
  kind: "kyz-uzatuu",
  lang: "both",
  names: { name: "Анель", hosts: "Асан жана Гүлнара" },
  date: "2027-06-12",
  time: "18:00",
  venue: "«Ала-Тоо» салтанат залы",
  address: "Бишкек ш., Чүй проспекти, 120",
  photos: [
    "/images/template-restored/kyz-unique-lily-frame.webp",
    "/images/template-restored/kyz-unique-fern-ribbon.webp",
    "/images/template-restored/kyz-unique-iris-garden.webp",
  ],
  watermark: true,
};
