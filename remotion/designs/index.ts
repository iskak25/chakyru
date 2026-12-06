import { kyzDirection } from "../../lib/kyzRedesign";
import { DEFAULT_DURATIONS, DEFAULT_ORDER, type VideoDesign } from "./types";

const ASSET = (name: string) => `/images/template-restored/${name}.webp`;

/** «Ак лилия»: белый шёлк, двойная овальная рамка с именами, цветы снизу (`kyzRedesign['lily-frame']`). */
const lilyFrame: VideoDesign = {
  id: "collection-kyz-lily-frame",
  paper: "#f6f5ee",
  ink: "#6f7351",
  accent: "#aaa88c",
  background: "repeating-linear-gradient(105deg,#faf9f2 0%,#e8e8df 9%,#fffef8 15%,#f5f4ec 24%)",
  frame: "mirror",
  decor: ASSET("silk-bottom"),
  envelope: "ivory",
  order: DEFAULT_ORDER,
  durations: DEFAULT_DURATIONS,
};

const DESIGNS: Record<string, VideoDesign> = { [lilyFrame.id]: lilyFrame };

/** Дизайн по умолчанию в цветах шаблона сайта: видео есть у каждого шаблона, качество растёт по мере доработки. */
function fallbackDesign(designId: string): VideoDesign {
  const direction = kyzDirection(designId) as { paper: string; ink: string } | undefined;
  const paper = direction?.paper ?? "#f6f1e7";
  const ink = direction?.ink ?? "#5a4a3a";
  return {
    ...lilyFrame,
    id: designId,
    paper, ink, accent: ink,
    background: paper,
    frame: "plain",
    decor: undefined,
    envelope: "cream",
  };
}

export function designFor(designId: string): VideoDesign {
  return DESIGNS[designId] ?? fallbackDesign(designId);
}
