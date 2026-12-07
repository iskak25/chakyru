import { envelopeVariants } from "../../lib/envelopes";
import { kyzDirection } from "../../lib/kyzRedesign";
import { pinterestDesigns, themedSiteDesigns } from "../../lib/pinterestTemplates";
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

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const luminance = (hex: string) => { const [r, g, b] = rgb(hex); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
const distance = (a: string, b: string) => rgb(a).reduce((sum, value, i) => sum + (value - rgb(b)[i]) ** 2, 0);

/** Тёмная бумага: картинка-декор у шаблонов светлая, на тёмном фоне она бы выглядела прямоугольником, поэтому там без неё. */
export const isDarkPaper = (paper: string) => luminance(paper) < 0.35;

/** Конверт, ближайший по цвету к бумаге шаблона. */
function nearestEnvelope(paper: string): VideoDesign["envelope"] {
  // Конверты «patrol» и «voltage» — энергетика для других шаблонов, для приглашений не подбираются.
  const names = (Object.keys(envelopeVariants) as VideoDesign["envelope"][]).filter(name => name !== "patrol" && name !== "voltage");
  return names.reduce((best, name) => (distance(envelopeVariants[name].paper, paper) < distance(envelopeVariants[best].paper, paper) ? name : best));
}

/**
 * Дизайн по умолчанию: палитра и декор берутся из художественного направления шаблона сайта (`lib/kyzRedesign.ts`),
 * поэтому видео есть у каждого шаблона сразу, а свой файл в `DESIGNS` — только когда нужна доработка (см. docs/video/ADD_DESIGN.md).
 */
function fallbackDesign(designId: string): VideoDesign {
  const direction = kyzDirection(designId) as { paper: string; ink: string; decor?: string } | undefined;
  const themed = [...pinterestDesigns, ...themedSiteDesigns].find(design => design.id === designId);
  const paper = direction?.paper ?? themed?.paper ?? "#f6f1e7";
  const ink = direction?.ink ?? themed?.ink ?? "#5a4a3a";
  return {
    ...lilyFrame,
    id: designId,
    paper, ink, accent: themed?.accent ?? ink,
    background: paper,
    frame: "plain",
    decor: direction?.decor && !isDarkPaper(paper) ? ASSET(direction.decor) : undefined,
    envelope: nearestEnvelope(paper),
  };
}

export function designFor(designId: string): VideoDesign {
  return DESIGNS[designId] ?? fallbackDesign(designId);
}
