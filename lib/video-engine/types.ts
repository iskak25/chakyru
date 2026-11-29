/** Формат видео-шаблона: данные, не код. Координаты — в системе `base` (1080×1920), рендерер масштабирует кадр. */

/** Число или безопасное выражение: `W/2`, `pw*0.8`, `self.size*1.1` (переменные W H pw ph self.size self.w self.h). */
export type Expr = number | string;
export type Lang = "ky" | "ru" | "both";
export type Blend = "normal" | "add" | "screen" | "multiply";
export type Align = "left" | "center" | "right";

export type Ease = "linear" | "backOut" | `${"sine" | "quad" | "cubic" | "expo"}${"In" | "Out" | "InOut"}`;

/** Показывать узел только для нужного вида тоя и/или при заполненном поле заказа. */
export type Condition = { kind?: string[]; field?: string; notEmpty?: boolean; empty?: boolean };

/**
 * Свойства анимации. `x`/`y` — сдвиг в пикселях base, `opacity`/`scale` — множители, `rotate` — градусы (добавляются к базовым),
 * `wipe` — раскрытие маской слева направо 0..1 (нет анимации — узел показан целиком), `blur` — радиус размытия в px base,
 * `glow` — сила свечения 0..1.
 */
export type AnimProp = "x" | "y" | "opacity" | "scale" | "rotate" | "wipe" | "blur" | "glow";
/** Время `startMs` отсчитывается от начала сцены. До старта держится `from`, после конца — `to`. */
export type Keyframe = { prop: AnimProp; from: number; to: number; startMs: number; durMs: number; ease?: Ease };

export type Effects = {
  shadow?: { color: string; blur: number; dx?: number; dy?: number };
  /** Свечение: blend «add» с размытием; сила умножается на анимацию `glow`. */
  glow?: { color: string; blur: number };
  /** Ken Burns для фото/видео: масштаб плавно меняется от `from` к `to` за время сцены. */
  kenBurns?: { from: number; to: number };
  /** Мягкость края маски `wipe`, доля ширины (по умолчанию 0.2). */
  wipeSoft?: number;
};

export type Common = {
  id: string;
  x?: Expr; y?: Expr; w?: Expr; h?: Expr;
  opacity?: number; scale?: number; rotate?: number;
  /** Опорная точка узла в долях его рамки; по умолчанию [0.5, 0.5]. У текста положение задаёт `align`. Поворот группы детей не затрагивает. */
  anchor?: [number, number];
  blend?: Blend;
  if?: Condition;
  fx?: Effects;
  anim?: Keyframe[];
};

export type LocalizedText = { ky: string; ru: string };

export type TextNode = Common & {
  type: "text";
  /** Подстановки `{groom}`, `{bride}`, `{name}`, `{age}`, `{hosts}`, `{date}`, `{time}`, `{venue}`, `{address}`, `{greeting}`, `{body}`. */
  text: string | LocalizedText;
  family: string; size: number; weight?: number; style?: "normal" | "italic";
  /** `#rrggbb` или `$ключ` из `palette`. */
  color: string;
  align?: Align;
  /** Межстрочный интервал в px base (выражение, можно `self.size*1.2`). */
  lineHeight?: Expr;
  /** Перенос по словам. */
  maxWidth?: Expr;
  /** Общий масштаб шрифта для группы текстов, чтобы длинные и короткие имена выглядели одинаково аккуратно. */
  fit?: { group: string; maxW: number; minSize: number };
};
export type GroupNode = Common & { type: "group"; children: Node[] };
export type ImageNode = Common & { type: "image"; src: string; fitMode: "cover" | "contain" };
export type VideoNode = Common & { type: "video"; src: string; loop?: boolean; startOffsetMs?: number; fitMode?: "cover" | "contain" };
export type ShapeNode = Common & { type: "shape"; shape: "rect" | "circle"; fill: string };
export type Node = TextNode | GroupNode | ImageNode | VideoNode | ShapeNode;

export type Transition = { type: "fade"; durMs: number };
export type Scene = { id: string; startMs: number; endMs: number; layers: Node[]; transitionIn?: Transition };

export type FontRef = { family: string; weight?: number; style?: "normal" | "italic"; url?: string };
export type PhotoSlot = { key: string; title: LocalizedText; aspect: string; showAtMs: number };
export type TextFieldDef = { nodeId: string; label: LocalizedText; maxLength: number };

export type VideoTemplate = {
  id: string;
  /** Растёт при каждом изменении, входит в хэш заказа. */
  version: number;
  name: LocalizedText;
  kinds: string[];
  siteTemplateId?: string;
  durationMs: number;
  fps: 30;
  base: { w: number; h: number };
  palette: Record<string, string>;
  /** Ключ палитры или цвет фона кадра. */
  background?: string;
  fonts: FontRef[];
  /** Ключ → URL ролика/картинки; ключи слотов фото — `photo:<slot>`. */
  assets: Record<string, string>;
  photoSlots: PhotoSlot[];
  textFields: TextFieldDef[];
  music: { defaultTrackId: string; fadeInMs: number; fadeOutMs: number };
  scenes: Scene[];
};

/** Данные заказа для подстановок и условий. */
export type OrderData = {
  kind: string;
  lang: Lang;
  groom?: string; bride?: string; name?: string; age?: string; hosts?: string;
  date?: string; time?: string; venue?: string; address?: string;
  greeting?: string; body?: string;
};

/** Сдвиг текста, который клиент выставил в превью (px base), ограничивается safe-area. */
export type Offsets = Record<string, { dx: number; dy: number }>;
