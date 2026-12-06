import { z } from "zod";

/** Виды тоя в видео. Приглашения сайта (`EventType`) приводятся к ним в `fromInvitation.ts`. */
export const TOI_KINDS = ["wedding", "kyz-uzatuu", "beshik", "tushoo", "jubilee", "birthday", "other"] as const;
export type ToiKind = (typeof TOI_KINDS)[number];

export const ENVELOPE_DESIGNS = ["classic", "floral", "wave"] as const;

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
  envelope: z.object({ design: z.enum(ENVELOPE_DESIGNS), color: z.string().regex(/^#[0-9a-f]{6}$/i) }).optional(),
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
