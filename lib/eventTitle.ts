import type { Invitation } from "./types";

/** Блоки, где владелец вписывает название торжества: поле «Название» мастера и заголовок на обложке шаблона. */
const TITLE_PARTS = ["eventTitle", "hero-kicker", "hero-heading"];

/** Название торжества, которое владелец вписал в приглашение; пусто, если он ничего не менял. */
export function ownerEventTitle(copy: Invitation["copy"]): string {
  for (const id of TITLE_PARTS) {
    const value = copy?.[id]?.replace(/\s+/g, " ").trim();
    if (value && value.length <= 60) return value;
  }
  return "";
}
