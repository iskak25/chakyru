import { ease } from "./easing";
import { evalExpr, type Scope } from "./expr";
import type { AnimProp, Align, Blend, Condition, Effects, Keyframe, LocalizedText, Node, Offsets, OrderData, TextNode, VideoTemplate } from "./types";

/** Измеряет ширину строки в px при шрифте `font` (CSS-строка). Подставляется Canvas'ом или заглушкой в тестах. */
export type Measure = (text: string, font: string) => number;

/** Поля безопасной зоны (px base): под верхней и нижней панелями WhatsApp/Instagram. Сдвиги текста не выводят его за эти границы. */
export const SAFE_AREA = { left: 48, right: 48, top: 160, bottom: 220 };

/** Плоский узел кадра: абсолютные координаты в px base, всё посчитано на момент t. Рисует его `drawFrame`. */
export type Item = {
  id: string;
  kind: "text" | "image" | "video" | "shape";
  x: number; y: number; w: number; h: number;
  anchor: [number, number];
  opacity: number; scale: number; rotate: number; blend: Blend;
  /** 0..1 — маска раскрытия; null — без маски. */
  wipe: number | null;
  blur: number; glow: number; zoom: number;
  fx: Effects;
  text?: { lines: string[]; font: string; size: number; color: string; align: Align; lineHeight: number };
  src?: string; fitMode?: "cover" | "contain"; offsetMs?: number; loop?: boolean;
  shape?: "rect" | "circle"; fill?: string;
};

const FIELD_KEYS = ["groom", "bride", "name", "age", "hosts", "date", "time", "venue", "address", "greeting", "body"] as const;

export function checkCondition(condition: Condition | undefined, order: OrderData): boolean {
  if (!condition) return true;
  if (condition.kind && !condition.kind.includes(order.kind)) return false;
  if (condition.field) {
    const filled = String((order as Record<string, unknown>)[condition.field] ?? "").trim() !== "";
    if (condition.notEmpty && !filled) return false;
    if (condition.empty && filled) return false;
  }
  return true;
}

/** Текст узла на языке заказа с подстановками полей. Для «обоих языков» строки идут двумя рядами. */
export function resolveText(text: string | LocalizedText, order: OrderData): string {
  const base = typeof text === "string" ? text : order.lang === "ru" ? text.ru : order.lang === "ky" ? text.ky : `${text.ky}\n${text.ru}`;
  const values = order as unknown as Record<string, string | undefined>;
  return base.replace(/\{(\w+)\}/g, (_, key: string) => (FIELD_KEYS as readonly string[]).includes(key) ? (values[key] ?? "").trim() : "").trim();
}

/** Значение анимируемого свойства в момент `sceneMs`; undefined — у узла нет анимаций этого свойства. */
export function animValue(anims: Keyframe[] | undefined, prop: AnimProp, sceneMs: number): number | undefined {
  const own = anims?.filter(a => a.prop === prop).sort((a, b) => a.startMs - b.startMs);
  if (!own?.length) return undefined;
  if (sceneMs < own[0].startMs) return own[0].from;
  let value = own[0].from;
  for (const a of own) {
    if (sceneMs < a.startMs) break;
    const p = a.durMs <= 0 ? 1 : (sceneMs - a.startMs) / a.durMs;
    value = a.from + (a.to - a.from) * ease(a.ease, p);
  }
  return value;
}

export function resolveColor(color: string, palette: Record<string, string>) {
  return color.startsWith("$") ? (palette[color.slice(1)] ?? "#000000") : color;
}

export function fontString(node: Pick<TextNode, "family" | "weight" | "style">, size: number) {
  return `${node.style ?? "normal"} ${node.weight ?? 400} ${size}px ${/\s/.test(node.family) && !/^["']/.test(node.family) ? `"${node.family}"` : node.family}`;
}

/** Перенос по словам внутри каждой строки (`\n` — жёсткий перенос). Слово длиннее строки остаётся целым. */
export function wrapLines(text: string, font: string, maxWidth: number | undefined, measure: Measure): string[] {
  const rows = text.split("\n");
  if (!maxWidth || maxWidth <= 0) return rows;
  return rows.flatMap(row => {
    const words = row.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (line && measure(next, font) > maxWidth) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
    return lines;
  });
}

/**
 * Масштаб `fit` для каждой группы: общий для всех видимых текстов группы, чтобы «Нурсултан & Айкөкүл» и «Азат & Ай»
 * выглядели одинаково аккуратно. Размер узла — `max(minSize, size × scale)`; если и так не помещается, текст переносится.
 */
export function fitScales(template: VideoTemplate, order: OrderData, measure: Measure): Map<string, number> {
  const scales = new Map<string, number>();
  const visit = (nodes: Node[]) => {
    for (const node of nodes) {
      if (!checkCondition(node.if, order)) continue;
      if (node.type === "group") visit(node.children);
      else if (node.type === "text" && node.fit) {
        const longest = Math.max(0, ...resolveText(node.text, order).split("\n").map(row => measure(row, fontString(node, node.size))));
        const scale = longest > 0 ? Math.min(1, node.fit.maxW / longest) : 1;
        scales.set(node.fit.group, Math.min(scales.get(node.fit.group) ?? 1, scale));
      }
    }
  };
  for (const scene of template.scenes) visit(scene.layers);
  return scales;
}

type Parent = { x: number; y: number; w: number; h: number; scale: number; opacity: number };

export type FrameInput = { template: VideoTemplate; order: OrderData; measure: Measure; fits: Map<string, number>; offsets?: Offsets; hasAsset?: (key: string) => boolean };

/** Чистая функция: список узлов кадра в момент `tMs`. Один и тот же вход всегда даёт один и тот же результат. */
export function buildFrame({ template, order, measure, fits, offsets, hasAsset }: FrameInput, tMs: number): Item[] {
  const W = template.base.w, H = template.base.h;
  const items: Item[] = [];
  for (const scene of template.scenes) {
    if (tMs < scene.startMs || tMs >= scene.endMs) continue;
    const sceneMs = tMs - scene.startMs;
    const sceneDur = Math.max(1, scene.endMs - scene.startMs);
    const fade = scene.transitionIn?.type === "fade" && scene.transitionIn.durMs > 0 ? Math.min(1, sceneMs / scene.transitionIn.durMs) : 1;
    const walk = (nodes: Node[], parent: Parent) => {
      for (const node of nodes) {
        if (!checkCondition(node.if, order)) continue;
        const scope: Scope = { W, H, pw: parent.w, ph: parent.h, "self.size": node.type === "text" ? node.size : 0, "self.w": 0, "self.h": 0 };
        const w = node.w !== undefined ? evalExpr(node.w, scope) : node.type === "group" ? parent.w : 0;
        const h = node.h !== undefined ? evalExpr(node.h, scope) : node.type === "group" ? parent.h : 0;
        scope["self.w"] = w; scope["self.h"] = h;
        const x = node.x !== undefined ? evalExpr(node.x, scope) : 0;
        const y = node.y !== undefined ? evalExpr(node.y, scope) : 0;
        const anim = (prop: AnimProp) => animValue(node.anim, prop, sceneMs);
        const opacity = parent.opacity * (node.opacity ?? 1) * (anim("opacity") ?? 1);
        const scale = parent.scale * (node.scale ?? 1) * (anim("scale") ?? 1);
        const ax = x * parent.scale + (anim("x") ?? 0) * parent.scale, ay = y * parent.scale + (anim("y") ?? 0) * parent.scale;
        const absX = parent.x + ax, absY = parent.y + ay;
        if (node.type === "group") {
          walk(node.children, { x: absX, y: absY, w, h, scale, opacity });
          continue;
        }
        const base = {
          id: node.id, anchor: node.anchor ?? [0.5, 0.5] as [number, number], opacity, scale, rotate: (node.rotate ?? 0) + (anim("rotate") ?? 0),
          blend: node.blend ?? "normal", wipe: anim("wipe") ?? null, blur: (anim("blur") ?? 0) * parent.scale, glow: anim("glow") ?? 1,
          fx: node.fx ?? {}, zoom: 1,
        };
        if (node.type === "text") {
          const raw = resolveText(node.text, order);
          if (!raw) continue;
          const fit = node.fit ? fits.get(node.fit.group) ?? 1 : 1;
          const size = node.fit ? Math.max(node.fit.minSize, node.size * fit) : node.size;
          const font = fontString(node, size);
          const sized = { ...scope, "self.size": size };
          const lineHeight = node.lineHeight !== undefined ? evalExpr(node.lineHeight, sized) : size * 1.25;
          const wrap = node.maxWidth !== undefined ? evalExpr(node.maxWidth, sized) : node.fit?.maxW;
          const lines = wrapLines(raw, font, wrap, measure);
          const width = Math.max(0, ...lines.map(line => measure(line, font)));
          const { dx, dy } = clampOffset(offsets?.[node.id], absX, absY, W, H);
          items.push({ ...base, kind: "text", x: absX + dx, y: absY + dy, w: width, h: lines.length * lineHeight,
            text: { lines, font, size, color: resolveColor(node.color, template.palette), align: node.align ?? "center", lineHeight } });
        } else if (node.type === "shape") {
          items.push({ ...base, kind: "shape", x: absX, y: absY, w, h, shape: node.shape, fill: resolveColor(node.fill, template.palette) });
        } else {
          // Нет файла (например, не загружено фото в слот) — узел просто не рисуется.
          if (hasAsset && !hasAsset(node.src)) continue;
          const kb = node.fx?.kenBurns;
          items.push({ ...base, kind: node.type, x: absX, y: absY, w, h, src: node.src, fitMode: node.type === "image" ? node.fitMode : node.fitMode ?? "cover",
            zoom: kb ? kb.from + (kb.to - kb.from) * Math.min(1, sceneMs / sceneDur) : 1,
            ...(node.type === "video" ? { offsetMs: (node.startOffsetMs ?? 0) + sceneMs, loop: node.loop } : {}) });
        }
      }
    };
    walk(scene.layers, { x: 0, y: 0, w: W, h: H, scale: 1, opacity: fade });
  }
  return items;
}

/** Сдвиг клиента ограничен так, чтобы точка текста не выходила за safe-area кадра. */
export function clampOffset(offset: { dx: number; dy: number } | undefined, x: number, y: number, W: number, H: number) {
  if (!offset) return { dx: 0, dy: 0 };
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  const nx = clamp(x + offset.dx, SAFE_AREA.left, W - SAFE_AREA.right);
  const ny = clamp(y + offset.dy, SAFE_AREA.top, H - SAFE_AREA.bottom);
  return { dx: nx - x, dy: ny - y };
}
