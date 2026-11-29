import { drawFrame, type Assets, type MakeCanvas } from "./draw";
import { buildFrame, fitScales, resolveColor, type Item, type Measure } from "./frame";
import type { Offsets, OrderData, VideoTemplate } from "./types";

export type FilmOptions = {
  width: number; height: number;
  /** Диагональный знак «ДЕМО» — последним слоем внутри `renderFrame`. */
  watermark?: boolean;
  offsets?: Offsets;
  /** Измерение текста; по умолчанию — Canvas 2D. Шрифты к этому моменту должны быть загружены (`loadFilmFonts`). */
  measure?: Measure;
  makeCanvas?: MakeCanvas;
};

export type Film = {
  durationMs: number;
  /** Узлы кадра в момент t (без рисования) — для тестов и подсветки слотов. */
  frame(tMs: number): Item[];
  /** Кадр в момент t всегда одинаков: ни `Math.random()`, ни реального времени. */
  renderFrame(tMs: number, ctx: CanvasRenderingContext2D): void;
  dispose(): void;
};

export function defaultMakeCanvas(): MakeCanvas {
  return (width, height) => {
    const canvas = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(width, height) : Object.assign(document.createElement("canvas"), { width, height });
    return { canvas, ctx: canvas.getContext("2d") as CanvasRenderingContext2D };
  };
}

/** Одна и та же функция работает и для превью (720×1280), и для экспорта (1080×1920): размеры шаблона заданы в `base`. */
export function createFilm(template: VideoTemplate, order: OrderData, assets: Assets, options: FilmOptions): Film {
  const makeCanvas = options.makeCanvas ?? defaultMakeCanvas();
  let measuring: CanvasRenderingContext2D | null = null;
  const measure: Measure = options.measure ?? ((text, font) => {
    measuring ??= makeCanvas(1, 1).ctx;
    measuring.font = font;
    return measuring.measureText(text).width;
  });
  const fits = fitScales(template, order, measure);
  const input = { template, order, measure, fits, offsets: options.offsets, hasAsset: (key: string) => Boolean(assets[key]) };
  const scale = options.width / template.base.w;
  const background = resolveColor(template.background ?? "#000000", template.palette);
  const watermark = options.watermark ?? false;
  return {
    durationMs: template.durationMs,
    frame: tMs => buildFrame(input, tMs),
    renderFrame(tMs, ctx) {
      drawFrame(ctx, buildFrame(input, tMs), { assets, scale, tMs, background, watermark, base: template.base, makeCanvas });
    },
    dispose() { measuring = null; },
  };
}
