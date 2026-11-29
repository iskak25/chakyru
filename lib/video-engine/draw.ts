import type { Item } from "./frame";
import type { Blend } from "./types";

/** Источник картинки или ролика: готовый элемент либо функция кадра (в экспорте — покадровое декодирование по времени). */
export type AssetSource = CanvasImageSource | ((tMs: number) => CanvasImageSource | null);
export type Assets = Record<string, AssetSource | undefined>;
export type MakeCanvas = (width: number, height: number) => { canvas: CanvasImageSource; ctx: CanvasRenderingContext2D };

export type DrawOptions = { assets: Assets; scale: number; tMs: number; background: string; watermark: boolean; base: { w: number; h: number }; makeCanvas: MakeCanvas };

const BLEND: Record<Blend, GlobalCompositeOperation> = { normal: "source-over", add: "lighter", screen: "screen", multiply: "multiply" };

function sourceSize(source: CanvasImageSource) {
  const s = source as { videoWidth?: number; videoHeight?: number; naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
  return { w: s.videoWidth || s.naturalWidth || (s.width as number) || 0, h: s.videoHeight || s.naturalHeight || (s.height as number) || 0 };
}

function resolveSource(assets: Assets, key: string, tMs: number): CanvasImageSource | null {
  const asset = assets[key];
  if (!asset) return null;
  return typeof asset === "function" ? asset(tMs) : asset;
}

/** Рисует содержимое узла в локальных координатах: начало — опорная точка узла. */
function drawContent(ctx: CanvasRenderingContext2D, item: Item, opts: DrawOptions, box: { x: number; y: number }) {
  if (item.kind === "text" && item.text) {
    const { lines, font, color, align, lineHeight } = item.text;
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
    lines.forEach((line, i) => ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * lineHeight));
  } else if (item.kind === "shape") {
    ctx.fillStyle = item.fill ?? "#000";
    if (item.shape === "circle") { ctx.beginPath(); ctx.ellipse(box.x + item.w / 2, box.y + item.h / 2, item.w / 2, item.h / 2, 0, 0, Math.PI * 2); ctx.fill(); }
    else ctx.fillRect(box.x, box.y, item.w, item.h);
  } else if (item.src) {
    const source = resolveSource(opts.assets, item.src, item.kind === "video" ? (item.offsetMs ?? 0) : opts.tMs);
    if (!source) return;
    const { w: sw, h: sh } = sourceSize(source);
    if (!sw || !sh) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(box.x, box.y, item.w, item.h); ctx.clip();
    const k = (item.fitMode === "contain" ? Math.min(item.w / sw, item.h / sh) : Math.max(item.w / sw, item.h / sh)) * item.zoom;
    ctx.drawImage(source, box.x + (item.w - sw * k) / 2, box.y + (item.h - sh * k) / 2, sw * k, sh * k);
    ctx.restore();
  }
}

/** Область узла в локальных координатах (для маски и обрезки). */
function localBox(item: Item) {
  if (item.kind === "text" && item.text) {
    const pad = item.text.size * 0.4;
    const left = item.text.align === "left" ? 0 : item.text.align === "right" ? -item.w : -item.w / 2;
    return { x: left - pad, y: -item.h / 2 - pad, w: item.w + pad * 2, h: item.h + pad * 2 };
  }
  return { x: -item.anchor[0] * item.w, y: -item.anchor[1] * item.h, w: item.w, h: item.h };
}

/** Маска-вайп с мягким краем: узел рисуется во временный холст и «стирается» градиентом по ширине. */
function drawWiped(ctx: CanvasRenderingContext2D, item: Item, opts: DrawOptions, k: number) {
  const box = localBox(item);
  const progress = item.wipe ?? 1;
  if (progress <= 0 || box.w <= 0 || box.h <= 0) return;
  const soft = Math.max(0.01, item.fx.wipeSoft ?? 0.2);
  const temp = opts.makeCanvas(Math.max(1, Math.ceil(box.w * k)), Math.max(1, Math.ceil(box.h * k)));
  temp.ctx.scale(k, k);
  temp.ctx.translate(-box.x, -box.y);
  drawContent(temp.ctx, item, opts, { x: box.x, y: box.y });
  temp.ctx.setTransform(1, 0, 0, 1, 0, 0);
  temp.ctx.globalCompositeOperation = "destination-in";
  const edge = progress * (1 + soft);
  const gradient = temp.ctx.createLinearGradient(0, 0, Math.ceil(box.w * k), 0);
  gradient.addColorStop(0, "rgba(0,0,0,1)");
  gradient.addColorStop(Math.min(1, Math.max(0, edge - soft)), "rgba(0,0,0,1)");
  gradient.addColorStop(Math.min(1, Math.max(0, edge)), "rgba(0,0,0,0)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  temp.ctx.fillStyle = gradient;
  temp.ctx.fillRect(0, 0, Math.ceil(box.w * k), Math.ceil(box.h * k));
  ctx.drawImage(temp.canvas, box.x, box.y, box.w, box.h);
}

function drawItem(ctx: CanvasRenderingContext2D, item: Item, opts: DrawOptions) {
  if (item.opacity <= 0) return;
  const s = opts.scale;
  const k = s * item.scale;
  ctx.save();
  ctx.globalAlpha = Math.min(1, item.opacity);
  ctx.globalCompositeOperation = BLEND[item.blend];
  ctx.translate(item.x * s, item.y * s);
  if (item.rotate) ctx.rotate(item.rotate * Math.PI / 180);
  ctx.scale(k, k);
  if (item.blur > 0 && "filter" in ctx) ctx.filter = `blur(${item.blur * s}px)`;
  const box = item.kind === "text" ? { x: 0, y: 0 } : localBox(item);
  const paint = () => (item.wipe !== null && item.wipe < 1 ? drawWiped(ctx, item, opts, k) : drawContent(ctx, item, opts, box));
  const glow = item.fx.glow;
  if (glow && item.glow > 0) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(1, item.opacity * item.glow);
    ctx.shadowColor = glow.color; ctx.shadowBlur = glow.blur * k;
    paint();
    ctx.restore();
  }
  const shadow = item.fx.shadow;
  if (shadow) {
    ctx.shadowColor = shadow.color; ctx.shadowBlur = shadow.blur * k;
    ctx.shadowOffsetX = (shadow.dx ?? 0) * k; ctx.shadowOffsetY = (shadow.dy ?? 0) * k;
  }
  paint();
  ctx.restore();
}

/** Диагональный знак «ДЕМО · toichakyru.com» в 3 ряда и маленький знак в углу; рисуется последним слоем. */
export function drawWatermark(ctx: CanvasRenderingContext2D, base: { w: number; h: number }, s: number) {
  const label = "ДЕМО · toichakyru.com";
  ctx.save();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `700 ${Math.round(base.w * 0.075) * s}px sans-serif`;
  ctx.lineWidth = 3 * s; ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.fillStyle = "rgba(255,255,255,0.32)";
  for (const row of [0.3, 0.5, 0.7]) {
    ctx.save();
    ctx.translate(base.w / 2 * s, base.h * row * s);
    ctx.rotate(-Math.PI / 6);
    ctx.strokeText(label, 0, 0); ctx.fillText(label, 0, 0);
    ctx.restore();
  }
  ctx.font = `600 ${Math.round(base.w * 0.03) * s}px sans-serif`;
  ctx.textAlign = "right";
  ctx.strokeText("toichakyru.com", (base.w - 36) * s, (base.h - 36) * s); ctx.fillText("toichakyru.com", (base.w - 36) * s, (base.h - 36) * s);
  ctx.restore();
}

export function drawFrame(ctx: CanvasRenderingContext2D, items: Item[], opts: DrawOptions) {
  const s = opts.scale;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = opts.background;
  ctx.fillRect(0, 0, opts.base.w * s, opts.base.h * s);
  for (const item of items) drawItem(ctx, item, opts);
  if (opts.watermark) drawWatermark(ctx, opts.base, s);
  ctx.restore();
}
