import { getPinterestDesign } from "../lib/pinterestTemplates";
import { envelopeForTemplate, invitationEnvelopeColors, invitationEnvelopeDesign, invitationEnvelopeTexts } from "../lib/envelopes";
import { getTemplate } from "../lib/templates";
import { pageContent } from "./pageContent";
import { defaultMusicForEvent, effectiveMusicUrl, youtubeId } from "../lib/music";
import type { EventType, Invitation } from "../lib/types";
import type { ToiKind, VideoProps } from "./props";
import { splitNames } from "./names";

const KIND: Record<EventType, ToiKind> = {
  toi: "other", wedding: "wedding", kyz: "kyz-uzatuu", beshik: "beshik", anniversary: "jubilee", iftar: "other",
  birthday: "birthday", bachelorette: "other", jentek: "other", tushoo: "tushoo", corporate: "other",
};

/** Фото слотов сайта в порядке показа: главное, затем `c0, c1, …`. Загруженные локально `data:`-картинки в видео не берём. */
/** Целые картинки дизайна (без вырезок из общего файла), главная первой. */
function designPhotos(invitation: Invitation): string[] {
  const crops = Object.entries(getPinterestDesign(invitation)?.photos ?? {});
  return crops.filter(([, crop]) => crop.x === 0 && crop.y === 0 && crop.w === crop.width).sort(([a]) => (a === "hero" ? -1 : 1)).map(([, crop]) => crop.source);
}

function photosOf(invitation: Invitation): string[] {
  const gallery = invitation.gallery ?? {};
  const rest = Object.keys(gallery).filter(key => key !== "hero").sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const all = [gallery.hero || invitation.coverImage, ...rest.map(key => gallery[key])];
  const own = [...all];
  // Шаблоны с картинкой в самом дизайне (например, «Никах»): без своих фото показываем её, как сайт.
  if (!own.some(Boolean)) own.push(...designPhotos(invitation));
  const usable = own.filter((src): src is string => Boolean(src) && (/^https?:\/\//.test(src) || (src.startsWith("/") && !src.startsWith("//"))));
  return [...new Set(usable)].slice(0, 5);
}

/**
 * Приглашение сайта → данные видео. Чистая функция: ничего не читает из сети и Firestore, поэтому её же можно
 * вызывать и в браузере (превью), и на сервере (рендер). `origin` превращает относительные адреса (музыка через прокси) в абсолютные.
 */
export function fromInvitation(invitation: Invitation, options: { watermark: boolean; origin?: string }): VideoProps {
  const kind = KIND[invitation.eventType] ?? "other";
  const copy = invitation.copy ?? {};
  const { first, second } = splitNames(invitation.names || "");
  // Свадьба с двумя именами — жених и невеста; одно имя (кыз узатуу, бешик, тушоо, юбилей) — просто `name`.
  const names: VideoProps["names"] = kind === "wedding" && second
    ? { groom: first, bride: second }
    : { name: (invitation.names || "").trim() };
  if (kind === "jubilee") {
    const age = Number.parseInt(copy["collection-age"] ?? "", 10);
    if (Number.isFinite(age) && age > 0 && age <= 130) names.age = age;
  }
  if (invitation.hosts?.trim()) names.hosts = invitation.hosts.trim();

  const locale = invitation.language === "ru" ? "ru" : "ky";
  const envelopeConfig = envelopeForTemplate(getTemplate(invitation.templateId));
  const chosen = effectiveMusicUrl(invitation.musicUrl, invitation.music, invitation.eventType);
  // Звук из YouTube в файл не взять: вместо него играет стандартная мелодия сайта для этого вида тоя (если музыка не выключена).
  const music = chosen && youtubeId(chosen) ? (invitation.music === false ? "" : defaultMusicForEvent(invitation.eventType)) : chosen;
  const musicUrl = music && !youtubeId(music) ? (music.startsWith("/") && options.origin ? `${options.origin.replace(/\/$/, "")}${music}` : music) : "";

  return {
    invitationId: invitation.id,
    designId: invitation.templateId,
    kind,
    lang: invitation.language === "ru" ? "ru" : "ky",
    names,
    date: (invitation.date || "").slice(0, 10),
    time: invitation.time || undefined,
    venue: invitation.venue?.trim() || undefined,
    address: [invitation.address?.trim(), invitation.city?.trim()].filter(Boolean).join(", ") || undefined,
    body: invitation.message?.trim() || undefined,
    photos: photosOf(invitation),
    greeting: copy["hero-greeting"]?.trim() || undefined,
    envelope: envelopeConfig.enabled ? { variant: envelopeConfig.variant, design: invitationEnvelopeDesign(copy), colors: invitationEnvelopeColors(copy) as Record<string, string>, texts: invitationEnvelopeTexts(copy, locale) as Record<string, string> } : undefined,
    page: pageContent(invitation),
    music: musicUrl ? { url: musicUrl, startSec: invitation.musicStart || undefined } : null,
    watermark: options.watermark,
  };
}
