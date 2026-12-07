import { invitationText } from "../lib/inviteTranslations";
import { kyzAsset, kyzDirection } from "../lib/kyzRedesign";
import { getPinterestDesign, type PinterestDesign } from "../lib/pinterestTemplates";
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
  const themed = getPinterestDesign(inv);
  if (themed?.themed && inv.eventType !== "kyz") return themedPageContent(inv, themed);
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

const after = (time: string, minutes: number) => {
  const [h, m] = time.split(":").map(Number);
  const value = ((Number.isFinite(h) ? h : 18) * 60 + (Number.isFinite(m) ? m : 0) + minutes) % 1440;
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
};

/**
 * Блоки тематических страниц (`ThemedSiteInvite`: свадьба, никах, девичник и т. д.) в порядке сайта.
 * Тексты по умолчанию повторяют сайт; если правите их там, правьте и здесь.
 */
function themedPageContent(inv: Invitation, design: PinterestDesign): PageContent {
  const ru = inv.language === "ru";
  const locale = ru ? "ru" : "ky";
  const girls = design.eventType === "bachelorette", glam = design.key === "glam", newspaper = design.key === "newspaperSite", nikah = design.key === "nikahSite";
  const hidden = (id: string) => Boolean(inv.layout?.[id]?.hidden);
  const text = (id: string, fallback: string, field?: "names" | "hosts" | "message" | "venue" | "address" | "city") =>
    hidden(id) ? "" : invitationText(weddingValue(inv, { id, label: id, kind: "text", fallback, field }), locale).trim();
  const block = (id: string) => !hidden(`section-${id}`);

  const date = new Date(`${inv.date}T12:00:00`);
  const validDate = !Number.isNaN(date.getTime());
  const time = inv.time || "";
  const formatted = validDate ? date.toLocaleDateString(ru ? "ru-RU" : "ky-KG", { day: "numeric", month: "long", year: "numeric" }) : inv.date;

  const intro = girls
    ? glam ? "Один вечер. Самые близкие подруги. И повод сиять чуть ярче обычного.\n\nСобираемся на мой девичник: красивые наряды, любимая музыка, фотографии и разговоры до утра."
      : "Девочки, совсем скоро я скажу «да»!\n\nА пока хочу провести один особенный вечер с вами. Будем смеяться, делиться секретами, поднимать бокалы и создавать воспоминания."
    : nikah ? "С радостью приглашаем вас разделить с нами день нашего никаха.\n\nПусть начало нашей семейной истории будет согрето молитвами, добрыми пожеланиями и присутствием самых близких."
      : "В нашей истории начинается новая глава.\n\nПриглашаем вас разделить с нами день, когда мы станем семьёй. Будем рады видеть рядом самых дорогих людей.";
  const schedule: [number, string, string][] = girls
    ? [[0, "Собираемся", "Объятия и первый тост"], [30, "Ловим момент", "Фотографии с подругами"], [60, "Ужин и секреты", "Разговоры обо всём на свете"], [120, "Танцуем!", "Наш плейлист и наше настроение"]]
    : nikah ? [[0, "Встреча гостей", "Рады видеть каждого из вас"], [30, "Никах", "Начало нашей семейной истории"], [60, "Праздничный стол", "Тёплые слова и семейный обед"], [150, "Фотографии", "Память об этом светлом дне"]]
      : [[0, "Встреча гостей", "Welcome и первые объятия"], [30, "Церемония", "Наше самое важное «да»"], [60, "Праздничный ужин", "Поздравления и любимые люди"], [180, "Танцы под звёздами", "Пусть этот вечер запомнится"]];
  const swatches = glam ? ["#151115", "#e796b4", "#ddc0a1"] : girls ? ["#efd1d5", "#d79aa9", "#fff4ef"] : design.key === "silkSite" ? ["#ede6d5", "#b4b79a", "#a58446"] : nikah ? ["#f5f1e9", "#ddc8a1", "#a58244"] : ["#fff", "#a9a6a1", "#232323"];

  const sections: PageSection[] = [];
  const add = (id: string, section: PageSection | null) => { if (section && block(id)) sections.push(section); };
  add("intro", { type: "intro", title: text("intro-title", girls ? "Мои любимые девочки!" : newspaper ? "Главная новость этого года" : "Дорогие родные и друзья!"), message: text("message", intro, "message"), hosts: "" });
  add("calendar", validDate ? {
    type: "calendar",
    title: text("calendar-title", girls ? "Этот вечер — наш" : "Сохраните нашу дату"),
    month: `${(ru ? MONTHS_RU : MONTHS_KY)[date.getMonth()]} ${date.getFullYear()}`,
    weekdays: WEEKDAYS[locale],
    offset: (new Date(date.getFullYear(), date.getMonth(), 1).getDay() + 6) % 7,
    days: new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate(),
    today: date.getDate(),
    timeLabel: time ? `${ru ? "Начало в" : "Башталышы"} ${time}` : "",
  } : null);
  add("location", { type: "location", title: text("location-title", girls ? "Встречаемся здесь" : "Место проведения"), venue: text("venue", inv.venue || design.venue, "venue"), address: text("address", inv.address || design.address, "address") });
  add("program", {
    type: "programme",
    title: text("program-title", girls ? "Немного прекрасного безумия" : "Программа торжества"),
    rows: schedule.map(([offset, label, note], i) => ({ time: text(`program-time-${i}`, after(time, offset)), item: text(`program-title-${i}`, label), note: text(`program-description-${i}`, note) })),
  });
  add("dress", {
    type: "details",
    title: text("dress-title", girls ? (glam ? "Сияй. Ты великолепна." : "В оттенках розового") : "Красота в деталях"),
    note: text("dress-description", girls ? (glam ? "Чёрный, розовый, блеск и немного дерзости. Надевай то, в чём чувствуешь себя великолепно." : "Нежные розовые оттенки, лёгкие ткани и любимые украшения. А главное — твоё хорошее настроение.") : nikah ? "Будем рады видеть вас в сдержанных, элегантных нарядах светлых и тёплых оттенков." : "Мы будем рады, если вы поддержите цветовую палитру нашего праздника. Выбирайте наряд, в котором вам будет красиво и комфортно."),
    swatches,
  });
  if (girls) add("little-things", { type: "intro", title: text("little-things-title", "Что взять с собой"), message: text("little-things-copy", "Любимую помаду, заряженный телефон и пару историй, которые мы ещё не слышали.\n\nОстальное настроение создадим вместе."), hosts: "" });
  else add("wishes", { type: "intro", title: text("wishes-title", "Ваше присутствие — главное"), message: text("wishes-copy", "Самый ценный подарок для нас — этот день, проведённый рядом с вами.\n\nЕсли хотите поздравить нас дополнительно, будем благодарны за вклад в нашу семейную мечту."), hosts: "" });
  add("rsvp", { type: "rsvp", title: text("rsvp-title", girls ? "Ты с нами?" : "Будете на нашем празднике?"), note: text("rsvp-intro", girls ? "Дай знать, что придёшь — мы уже готовим место для тебя." : "Пожалуйста, подтвердите участие, чтобы мы могли позаботиться о каждом госте.") });
  add("footer", { type: "closing", heading: text("footer-heading", girls ? "До встречи, девочки!" : "С любовью к вам"), names: text("footer-names", design.names, "hosts"), date: formatted });

  const crop = design.photos.hero;
  const own = usable(inv.gallery?.hero);
  const whole = crop && crop.x === 0 && crop.y === 0 && crop.w === crop.width;
  return {
    kicker: text("hero-overline", girls ? "ТОЛЬКО ДЛЯ СВОИХ" : "SAVE THE DATE"),
    names: text("names", design.names, "names"),
    note: text("hero-heading", girls ? (glam ? "GIRLS NIGHT" : "Девичник") : newspaper ? "МЫ ЖЕНИМСЯ" : nikah ? "Наш никах" : "Наша свадьба"),
    dateLine: formatted,
    time,
    heroPhoto: hidden("photo-hero") ? undefined : own ?? crop?.source,
    cover: true,
    heroCrop: !own && crop && !whole ? { width: crop.width, height: crop.height, x: crop.x, y: crop.y, w: crop.w, h: crop.h } : undefined,
    sections,
  };
}
