/** Имя гостя из ссылки вида /i/<имя>/<id>: без управляющих символов и лишних пробелов, не длиннее 200 знаков (имя и должность сотрудника идут одной строкой). */
export function cleanGuestName(raw: string | undefined | null): string {
  if (!raw) return "";
  let value = raw;
  try { value = decodeURIComponent(raw); } catch { /* уже декодировано */ }
  // В читаемой ссылке пробел — «_», а разделитель имени и должности — «~» (см. guestPathSegment).
  return value.replace(/_/g, " ").replace(/\s*~\s*/g, " | ").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "").replace(/\s+/g, " ").trim().slice(0, 200);
}

/** Имя для адреса ссылки без %-кодов: кириллица как есть, пробел — «_», «имя | должность» — «имя~должность». */
export function guestPathSegment(name: string): string {
  return name.replace(/\s*\|\s*/g, "~").replace(/\s+/g, "_").replace(/[%/?#\\]/g, c => encodeURIComponent(c));
}

// Обращение «вы» → «ты» в тексте приглашения. Слова заменяются целиком; регистр первой буквы сохраняется.
const RU_FORMS: Record<string, string> = {
  ваш: "твой", ваша: "твоя", ваше: "твоё", ваши: "твои", вашу: "твою", вашего: "твоего", вашей: "твоей", вашим: "твоим",
  вас: "тебя", вам: "тебе", вами: "тобой", вы: "ты",
};
const KY_FORMS: Record<string, string> = {
  силерди: "сени", силерге: "сага", силердин: "сенин", силер: "сен", силерден: "сенден",
  сиздерди: "сизди", сиздерге: "сизге", сиздердин: "сиздин", сиздер: "сиз", сиздерден: "сизден",
};

function swapWords(text: string, forms: Record<string, string>): string {
  return text.replace(/[\p{L}]+/gu, word => {
    const to = forms[word.toLowerCase()];
    if (!to) return word;
    return word[0] === word[0].toUpperCase() && word[0] !== word[0].toLowerCase() ? to[0].toUpperCase() + to.slice(1) : to;
  });
}

const GREETING_PARTS = new Set(["intro-title", "intro-heading", "hero-greeting"]);

/** Текст приглашения для конкретного гостя: имя в приветствии, обращение в единственном числе. */
export function personalizeText(partId: string, value: string, guestName: string, locale: string): string {
  if (!guestName) return value;
  const ru = locale === "ru";
  // Именное поздравление: в ссылке «Имя | должность» — имя и должность сотрудника.
  if (partId === "to-name") return guestName.split("|")[0].trim() || value;
  if (partId === "to-role") return guestName.split("|")[1]?.trim() || value;
  // Приветствие у разных шаблонов лежит в разных блоках: intro-title, intro-heading (эталонные свадьбы), hero-greeting (коллекции).
  if (GREETING_PARTS.has(partId)) {
    const first = guestName.split("|")[0].trim() || guestName;
    return ru ? `Дорогой(ая) ${first}!` : `Урматтуу ${first}!`;
  }
  if (partId === "message") return swapWords(value, ru ? RU_FORMS : KY_FORMS);
  return value;
}
