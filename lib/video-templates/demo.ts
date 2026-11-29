import type { Node, OrderData, VideoTemplate } from "../video-engine/types";

const SERIF = "Georgia, 'Times New Roman', serif";

/** Появление строки «лесенкой»: сдвиг снизу + проявление; `i` — номер строки. */
const rise = (i: number, start = 200, step = 260) => [
  { prop: "opacity" as const, from: 0, to: 1, startMs: start + i * step, durMs: 700, ease: "cubicOut" as const },
  { prop: "y" as const, from: 40, to: 0, startMs: start + i * step, durMs: 900, ease: "cubicOut" as const },
];

const line = (id: string, i: number, text: string, size: number, color = "$ivory", extra: Partial<Node> = {}): Node => ({
  id, type: "text", text, family: SERIF, size, color, x: "W/2", y: 760 + i * 150, maxWidth: "W*0.8", anim: rise(i), ...extra,
} as Node);

/** Демо из 4 сцен: заставка → имена (маска-вайп, fit) → дата и место (лесенка) → фото с Ken Burns и финал. Только для проверки движка. */
export const demoVideoTemplate: VideoTemplate = {
  id: "demo",
  version: 1,
  name: { ky: "Демо", ru: "Демо" },
  kinds: ["wedding", "kyz-uzatuu", "jubilee"],
  durationMs: 15000,
  fps: 30,
  base: { w: 1080, h: 1920 },
  palette: { bg: "#2b1a22", ivory: "#fff6e6", gold: "#d9b77e", wine: "#5a2230" },
  background: "$bg",
  fonts: [],
  assets: {},
  photoSlots: [{ key: "main", title: { ky: "Негизги сүрөт", ru: "Главное фото" }, aspect: "4:5", showAtMs: 11500 }],
  textFields: [{ nodeId: "greeting", label: { ky: "Чакыруу тексти", ru: "Текст приглашения" }, maxLength: 120 }],
  music: { defaultTrackId: "", fadeInMs: 800, fadeOutMs: 1500 },
  scenes: [
    {
      id: "intro", startMs: 0, endMs: 3600,
      layers: [
        { id: "glow", type: "shape", shape: "circle", fill: "$wine", x: "W/2", y: "H/2", w: 1000, h: 1000, fx: { glow: { color: "#d9b77e", blur: 90 } },
          anim: [{ prop: "scale", from: 0.6, to: 1.15, startMs: 0, durMs: 3600, ease: "sineInOut" }, { prop: "opacity", from: 0, to: 0.7, startMs: 0, durMs: 1400, ease: "sineOut" }] },
        { id: "intro-label", type: "text", text: { ky: "ТОЙГО ЧАКЫРУУ", ru: "ПРИГЛАШЕНИЕ" }, family: SERIF, size: 54, color: "$gold", x: "W/2", y: "H/2", fx: { shadow: { color: "#0008", blur: 18, dy: 4 } }, anim: [
          { prop: "opacity", from: 0, to: 1, startMs: 400, durMs: 1000, ease: "sineOut" }, { prop: "wipe", from: 0, to: 1, startMs: 400, durMs: 1400, ease: "cubicInOut" }] },
      ],
    },
    {
      id: "names", startMs: 3000, endMs: 8200, transitionIn: { type: "fade", durMs: 600 },
      layers: [
        { id: "frame", type: "shape", shape: "rect", fill: "$wine", x: "W/2", y: "H/2", w: "W-120", h: "H-320", opacity: 0.55 },
        { id: "wedding-names", type: "group", if: { kind: ["wedding", "kyz-uzatuu"] }, children: [
          { id: "groom", type: "text", if: { field: "groom", notEmpty: true }, text: "{groom}", family: SERIF, size: 150, color: "$ivory", x: "W/2", y: 760,
            fit: { group: "names", maxW: 860, minSize: 70 }, anim: [{ prop: "wipe", from: 0, to: 1, startMs: 300, durMs: 1400, ease: "cubicInOut" }] },
          { id: "amp", type: "text", if: { field: "bride", notEmpty: true }, text: "&", family: SERIF, size: 110, color: "$gold", x: "W/2", y: 940, anim: rise(1, 900) },
          { id: "bride", type: "text", if: { field: "bride", notEmpty: true }, text: "{bride}", family: SERIF, size: 150, color: "$ivory", x: "W/2", y: 1120,
            fit: { group: "names", maxW: 860, minSize: 70 }, anim: [{ prop: "wipe", from: 0, to: 1, startMs: 1500, durMs: 1400, ease: "cubicInOut" }] },
        ] },
        { id: "jubilee-names", type: "group", if: { kind: ["jubilee"] }, children: [
          { id: "name", type: "text", text: "{name}", family: SERIF, size: 150, color: "$ivory", x: "W/2", y: 820, fit: { group: "names", maxW: 860, minSize: 70 },
            anim: [{ prop: "wipe", from: 0, to: 1, startMs: 300, durMs: 1400, ease: "cubicInOut" }] },
          { id: "age", type: "text", if: { field: "age", notEmpty: true }, text: "{age}", family: SERIF, size: 260, color: "$gold", x: "W/2", y: 1140, anim: rise(1, 900) },
        ] },
      ],
    },
    {
      id: "details", startMs: 7600, endMs: 12400, transitionIn: { type: "fade", durMs: 600 },
      layers: [
        line("date", 0, "{date}", 96, "$gold"),
        line("time", 1, "{time}", 70),
        line("venue", 2, "{venue}", 64),
        line("address", 3, "{address}", 48, "$gold"),
      ],
    },
    {
      id: "finale", startMs: 11800, endMs: 15000, transitionIn: { type: "fade", durMs: 700 },
      layers: [
        { id: "photo-main", type: "image", src: "photo:main", fitMode: "cover", x: "W/2", y: 760, w: 840, h: 1050, fx: { kenBurns: { from: 1, to: 1.12 } }, anim: [{ prop: "opacity", from: 0, to: 1, startMs: 0, durMs: 800 }] },
        { id: "greeting", type: "text", text: { ky: "Сизди күтөбүз!", ru: "Ждём вас!" }, family: SERIF, size: 84, color: "$gold", x: "W/2", y: 1480, anim: rise(0, 500) },
        { id: "closing", type: "text", text: "{hosts}", family: SERIF, size: 54, color: "$ivory", x: "W/2", y: 1600, maxWidth: "W*0.8", anim: rise(1, 500) },
      ],
    },
  ],
};

export const demoOrder: OrderData = {
  kind: "wedding", lang: "both", groom: "Айбек", bride: "Айгерим", date: "12.06.2027", time: "18:00",
  venue: "«Ала-Тоо» рестораны", address: "Бишкек ш., Чүй проспекти, 1", hosts: "Асан жана Гүлнара",
};
