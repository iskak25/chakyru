import type { VideoTemplate } from "./types";

/** Кыргызские буквы, которых нет в базовых наборах: если шрифт их не содержит, браузер молча подставит другой. */
export const KYRGYZ_TEST = "ө ү ң Ө Ү Ң";

/** Загружает шрифты шаблона до первого кадра (иначе `measureText` вернёт ширину запасного шрифта). Только в браузере. */
export async function loadFilmFonts(template: VideoTemplate) {
  if (typeof document === "undefined" || !document.fonts) return;
  await Promise.all(template.fonts.map(async font => {
    const style = font.style ?? "normal", weight = font.weight ?? 400;
    if (font.url) {
      const face = new FontFace(font.family, `url(${font.url})`, { style, weight: String(weight) });
      document.fonts.add(await face.load());
    }
    await document.fonts.load(`${style} ${weight} 32px "${font.family}"`, KYRGYZ_TEST);
  }));
}
