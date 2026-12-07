import { invitationText } from "../lib/inviteTranslations";
import { kyzAsset, kyzDirection } from "../lib/kyzRedesign";
import { weddingValue } from "../lib/weddingEditor";
import type { Invitation } from "../lib/types";
import type { PageContent, PageSection } from "./props";

const MONTHS_KY = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];
const MONTHS_RU = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];
const WEEKDAYS = { ky: ["ДҮЙ", "ШЕЙ", "ШАР", "БЕЙ", "ЖУМ", "ИШЕ", "ЖЕК"], ru: ["ПН", "ВТ", "СР", "ЧТ", "ПТ", "СБ", "ВС"] };

const usable = (src?: string) => (src && (/^https?:\/\//.test(src) || (src.startsWith("/") && !src.startsWith("//"))) ? src : undefined);

/**
 * Блоки страницы кыз узатуу так, как их показывает сайт (`CollectionInvite` + `KyzCollectionHero`): те же тексты
 * (правки владельца в `copy`, поля приглашения, иначе тексты по умолчанию), тот же порядок, скрытые блоки пропущены.
 * Возвращает `undefined`, если у шаблона нет такой страницы: тогда видео собирается по общему сценарию.
 */
export function pageContent(inv: Invitation): PageContent | undefined {
  const direction = inv.eventType === "kyz" ? kyzDirection(inv.templateId) : undefined;
  if (!direction) return undefined;
  const ru = inv.language === "ru";
  const locale = ru ? "ru" : "ky";
  const tr = (ky: string, russian: string) => (ru ? russian : ky);
  const hidden = (id: string) => Boolean(inv.layout?.[id]?.hidden);
  const text = (id: string, fallback: string, field?: "names" | "hosts" | "message" | "venue" | "address" | "city") =>
    hidden(id) ? "" : invitationText(weddingValue(inv, { id, label: id, kind: "text", fallback, field }), locale).trim();
  const photo = (id: string, slot: string, fallback: string) => (hidden(id) ? undefined : usable(inv.gallery?.[slot]) ?? fallback);

  const date = new Date(`${inv.date}T12:00:00`);
  const validDate = !Number.isNaN(date.getTime());
  const time = inv.time || "";

  const sections: Record<string, PageSection | null> = {
    intro: { type: "intro", title: text("intro-title", tr("Кадырлуу коногубуз болуңуз!", "Будьте нашим дорогим гостем!")), message: text("message", "", "message"), hosts: text("hosts", tr("Жылуу тилек менен, той ээлери", "С теплом, хозяева праздника"), "hosts") },
    calendar: validDate ? {
      type: "calendar",
      title: text("calendar-title", tr("Күндү белгилеп коюңуз", "Сохраните дату")),
      month: `${(ru ? MONTHS_RU : MONTHS_KY)[date.getMonth()]} ${date.getFullYear()}`,
      weekdays: WEEKDAYS[locale],
      offset: (new Date(date.getFullYear(), date.getMonth(), 1).getDay() + 6) % 7,
      days: new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate(),
      today: date.getDate(),
      timeLabel: hidden("event-time") || !time ? "" : `${tr("Башталышы", "Начало")} · ${time}`,
    } : null,
    location: {
      type: "location",
      title: text("location-title", tr("Жолугушуучу жай", "Место встречи")),
      venue: text("venue", inv.venue, "venue"),
      address: [text("city", inv.city, "city"), text("address", inv.address, "address")].filter(Boolean).join("\n"),
      photo: photo("photo-venue", "venue", kyzAsset(["sapphire", "heritage"].includes(direction.theme) ? "burgundy-venue" : "mountains-venue")),
    },
    programme: {
      type: "programme",
      title: text("programme-title", tr("Кыз узатуу күнүнүн программасы", "Программа кыз узатуу")),
      rows: [
        ["16:00", tr("Конокторду жылуу тосуп алуу", "Тёплая встреча гостей")],
        ["17:00", tr("Ак тилек жана бата", "Добрые пожелания и бата")],
        ["18:00", tr("Кыз узатуу салтанаты", "Торжественная часть")],
        ["19:00", tr("Майрамдык дасторкон", "Праздничный дастархан")],
      ].map(([defaultTime, defaultItem], index) => ({ time: text(`programme-time-${index + 1}`, defaultTime), item: text(`programme-item-${index + 1}`, defaultItem) })).filter(row => row.time || row.item),
    },
  };
  const order = direction.order.split(",").map(key => sections[key]).filter((item): item is PageSection => Boolean(item));
  order.push({
    type: "details",
    title: text("details-title", tr("Кеченин маанайы", "Настроение вечера")),
    note: text("details-note", tr("Жылуу маанай жана ак тилек менен келиңиздер. Сиздердин катышууңуздар — биз үчүн эң баалуу белек.", "Приходите с добрыми пожеланиями и хорошим настроением. Ваше присутствие — самый дорогой подарок.")),
    photo: photo("photo-memory", "memory", kyzAsset(direction.photo)),
  }, {
    type: "rsvp",
    title: text("rsvp-title", tr("Келериңизди билдирип коюңуз", "Подтвердите участие")),
    note: text("rsvp-note", tr("Сизге орун даярдоо үчүн жообуңузду күтөбүз.", "Ждём вашего ответа, чтобы подготовить для вас место.")),
  });

  return {
    kicker: text("hero-kicker", "Кыз узатуу"),
    names: text("names", "", "names"),
    note: text("hero-note", tr("Ак бата менен жаңы жолго", "С любовью к родному дому")),
    dateLine: validDate ? inv.date.split("-").reverse().join(" · ") : inv.date,
    time,
    heroPhoto: photo("photo-hero", "hero", kyzAsset(direction.photo)),
    sections: order,
  };
}
