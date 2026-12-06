import type { EnvelopeVariant } from "../../lib/envelopes";
import type { SceneDurations, SceneKey } from "../plan";

/** Видео-дизайн: палитра, шрифты, декор, конверт, порядок и длительность сцен. Данные, не код. */
export type VideoDesign = {
  id: string;
  paper: string;
  ink: string;
  /** Акцент: рамки, линии, выделенный день. */
  accent: string;
  /** Фон сцен (любой CSS `background`). */
  background: string;
  /** Рамка с именами: двойная овальная («зеркало») или простая линия. */
  frame: "mirror" | "plain";
  /** Декор снизу — путь из `public/`. */
  decor?: string;
  /** Цвет конверта берётся из палитр сайта (`lib/envelopes.ts`), может быть переопределён `props.envelope.color`. */
  envelope: EnvelopeVariant;
  order: SceneKey[];
  durations: SceneDurations;
};

export const DEFAULT_ORDER: SceneKey[] = ["envelope", "hero", "text", "photo", "calendar", "venue", "final"];
/** Сумма без фото = 32 с − перекрытия: ролик получается ≈ 30 с, каждое фото добавляет ≈ 3 с (до 45 с с пятью). */
export const DEFAULT_DURATIONS: SceneDurations = { envelope: 4, hero: 6, text: 7, photo: 3, calendar: 5, venue: 5, final: 5 };
