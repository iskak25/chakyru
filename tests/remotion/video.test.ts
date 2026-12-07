import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { monthGrid } from "../../remotion/calendar";
import { designFor } from "../../remotion/designs";
import { fromInvitation } from "../../remotion/fromInvitation";
import { splitNames } from "../../remotion/names";
import { FPS, TRANSITION_FRAMES, planScenes } from "../../remotion/plan";
import { demoProps, videoPropsSchema } from "../../remotion/props";
import type { Invitation } from "../../lib/types";

describe("splitNames", () => {
  it.each([
    ["Айбек & Айгерим", "Айбек", "Айгерим"],
    ["Бекзат жана Эркайым", "Бекзат", "Эркайым"],
    ["Нурлан менен Аида", "Нурлан", "Аида"],
    ["Игорь и Анна", "Игорь", "Анна"],
    ["Өмүрбек + Үмүт", "Өмүрбек", "Үмүт"],
  ])("%s", (input, a, b) => expect(splitNames(input)).toEqual({ first: a, second: b }));
  it("одно имя", () => expect(splitNames("Анель")).toEqual({ first: "Анель", second: undefined }));
});

describe("planScenes", () => {
  const design = designFor(demoProps.designId);
  it("длительность = сумма сцен минус перекрытия, фото добавляют сцены", () => {
    const plan = planScenes(demoProps, design.order, design.durations);
    expect(plan.scenes.filter(s => s.key === "photo")).toHaveLength(3);
    const sum = plan.scenes.reduce((n, s) => n + s.frames, 0);
    expect(plan.totalFrames).toBe(sum - (plan.scenes.length - 1) * TRANSITION_FRAMES);
    expect(plan.totalFrames / FPS).toBeLessThanOrEqual(45);
  });
  it("без фото и места эти сцены пропускаются", () => {
    const plan = planScenes({ ...demoProps, photos: [], venue: undefined, address: undefined }, design.order, design.durations);
    expect(plan.scenes.map(s => s.key)).toEqual(["envelope", "hero", "text", "calendar", "final"]);
  });
  it("пять фото не выходят за 45 с", () => {
    const plan = planScenes({ ...demoProps, photos: Array(5).fill("/a.webp") }, design.order, design.durations);
    expect(plan.totalFrames / FPS).toBeLessThanOrEqual(45);
  });
});

describe("monthGrid", () => {
  it("июнь 2027: 1 июня — вторник", () => {
    const g = monthGrid("2027-06-12");
    expect(g.cells.indexOf(1)).toBe(1);
    expect(g.cells.filter(Boolean)).toHaveLength(30);
    expect(g.cells.length % 7).toBe(0);
  });
});

describe("fromInvitation", () => {
  const base = { id: "x", templateId: "collection-kyz-lily-frame", eventType: "wedding", names: "Айбек & Айгерим", date: "2027-06-12", time: "18:00", venue: "Зал", address: "ул. 1", city: "Бишкек", language: "ky", music: true, musicUrl: "https://www.youtube.com/watch?v=abcdefghijk", gallery: { hero: "/images/a.webp", c1: "data:image/png;base64,xx", c0: "https://x/y.jpg" } } as unknown as Invitation;
  it("делит имена, берёт фото по порядку, отбрасывает data: и YouTube", () => {
    const p = fromInvitation(base, { watermark: true });
    expect(p.names).toMatchObject({ groom: "Айбек", bride: "Айгерим" });
    expect(p.photos).toEqual(["/images/a.webp", "https://x/y.jpg"]);
    expect(p.music?.url ?? "").not.toContain("youtube");
    expect(p.address).toBe("ул. 1, Бишкек");
    expect(videoPropsSchema.safeParse(p).success).toBe(true);
  });
  it("кыз узатуу — одно имя", () => {
    const p = fromInvitation({ ...base, eventType: "kyz", names: "Анель" }, { watermark: false });
    expect(p.names.name).toBe("Анель");
    expect(p.kind).toBe("kyz-uzatuu");
    expect(p.watermark).toBe(false);
  });
});

describe("designFor", () => {
  it("для неизвестного шаблона — дизайн по умолчанию", () => expect(designFor("pin-whatever").frame).toBe("plain"));
  it("для lily-frame — своя рамка", () => expect(designFor("collection-kyz-lily-frame").frame).toBe("mirror"));
});

describe("fromInvitation: виды тоя", () => {
  const make = (over: Record<string, unknown>) => ({ id: "x", templateId: "t", eventType: "wedding", names: "Анель", date: "2027-06-12", language: "ru", gallery: {}, ...over }) as unknown as Invitation;
  it("свадьба с одним именем — без невесты и «&»", () => {
    const p = fromInvitation(make({ names: "Айбек" }), { watermark: true });
    expect(p.names).toEqual({ name: "Айбек" });
    expect(videoPropsSchema.safeParse(p).success).toBe(true);
  });
  it("юбилей: имя и возраст", () => {
    const p = fromInvitation(make({ eventType: "anniversary", copy: { "collection-age": "60" } }), { watermark: true });
    expect(p.kind).toBe("jubilee");
    expect(p.names).toMatchObject({ name: "Анель", age: 60 });
  });
  it("возраст вне диапазона отбрасывается", () => {
    expect(fromInvitation(make({ eventType: "anniversary", copy: { "collection-age": "900" } }), { watermark: true }).names.age).toBeUndefined();
  });
  it.each([["beshik", "beshik"], ["tushoo", "tushoo"], ["birthday", "birthday"], ["corporate", "other"]])("%s → %s", (type, kind) => {
    expect(fromInvitation(make({ eventType: type }), { watermark: true }).kind).toBe(kind);
  });
  it("приветствие и цвет конверта из copy; язык ru", () => {
    const p = fromInvitation(make({ copy: { "hero-greeting": " Привет! ", "envelope.design": "floral", "envelope.color.paper": "#112233" } }), { watermark: false });
    expect(p.greeting).toBe("Привет!");
    expect(p.envelope).toMatchObject({ design: "floral", colors: { paper: "#112233" } });
    expect(p.lang).toBe("ru");
  });
  it("музыка-файл с относительным путём получает origin", () => {
    const p = fromInvitation(make({ musicUrl: "/audio/x.mp3", music: true }), { watermark: true, origin: "https://toichakyru.com/" });
    expect(p.music?.url).toBe("https://toichakyru.com/audio/x.mp3");
  });
  it("music выключена — тишина", () => {
    expect(fromInvitation(make({ musicUrl: "https://a/b.mp3", music: false }), { watermark: true }).music).toBeNull();
  });
});

describe("hashVideoProps", () => {
  it("не зависит от параметров подписи ссылок и порядка ключей", async () => {
    const { hashVideoProps } = await import("../../remotion/hash");
    const a = { ...demoProps, photos: ["https://s/x.jpg?token=1"] };
    const b = { ...demoProps, photos: ["https://s/x.jpg?token=2"] };
    expect(hashVideoProps(a)).toBe(hashVideoProps(b));
  });
  it("меняется при смене данных и знака", async () => {
    const { hashVideoProps } = await import("../../remotion/hash");
    expect(hashVideoProps(demoProps)).not.toBe(hashVideoProps({ ...demoProps, venue: "Другое" }));
    expect(hashVideoProps(demoProps)).not.toBe(hashVideoProps({ ...demoProps, watermark: false }));
  });
});

describe("лимит чистых сборок", () => {
  it("считает чистые не сбойные сборки, ДЕМО и сбои не в счёт", async () => {
    const { cleanLimitReached } = await import("../../lib/server/videoRenders");
    const clean = { clean: true, status: "done" } as const;
    expect(cleanLimitReached([clean, clean, clean])).toBe(false);
    expect(cleanLimitReached([clean, clean, clean, clean])).toBe(true);
    expect(cleanLimitReached([clean, clean, clean, { clean: true, status: "failed" }])).toBe(false);
    expect(cleanLimitReached([clean, clean, clean, { clean: false, status: "done" }])).toBe(false);
  });
});

describe("дизайн по умолчанию из направления шаблона", () => {
  it("светлый шаблон получает декор и палитру сайта", () => {
    const design = designFor("collection-kyz-rose-terrace");
    expect(design.paper).toBe("#f4d2d0");
    expect(design.decor).toBe("/images/template-restored/rose-flowers.webp");
  });
  it("тёмный шаблон — без декора, конверт тёмный", () => {
    const design = designFor("collection-kyz-silk-fold");
    expect(design.decor).toBeUndefined();
    expect(design.envelope).toBe("midnight");
  });
  it("каждое направление сайта даёт дизайн с существующим цветом", async () => {
    const { kyzRedesign } = await import("../../lib/kyzRedesign");
    for (const slug of Object.keys(kyzRedesign)) expect(designFor(`collection-kyz-${slug}`).paper).toMatch(/^#[0-9a-f]{6}$/i);
  });
});

describe("снимок данных для Firestore", () => {
  it("fromInvitation может вернуть undefined-поля, а снимок их не содержит", () => {
    const props = fromInvitation({ id: "x", templateId: "collection-kyz-lily-frame", eventType: "kyz", names: "Анель", date: "2027-06-12", time: "18:00", venue: "Зал", address: "ул. 1", city: "Бишкек", language: "ky", gallery: {} } as unknown as Invitation, { watermark: false });
    const snapshot = JSON.parse(JSON.stringify(props));
    expect(Object.values(snapshot).every(value => value !== undefined)).toBe(true);
    expect(JSON.stringify(snapshot)).toBe(JSON.stringify(props));
  });
});

describe("страница кыз узатуу: блоки как на сайте", () => {
  const kyz = (extra: Record<string, unknown> = {}) => ({
    id: "k", templateId: "collection-kyz-rose-terrace", eventType: "kyz", names: "Каныкей", date: "2027-06-12", time: "17:00",
    venue: "Зал «Ала-Тоо»", address: "Чүй проспекти, 120", city: "", language: "ky", message: "Урматтуу жакындарыбыз!", gallery: {}, ...extra,
  }) as unknown as Invitation;

  it("порядок блоков по направлению шаблона, затем настроение и ответ", () => {
    const types = fromInvitation(kyz(), { watermark: false }).page!.sections.map(section => section.type);
    expect(types).toEqual(["intro", "calendar", "location", "programme", "details", "rsvp"]);
  });
  it("тексты владельца из copy заменяют тексты по умолчанию", () => {
    const page = fromInvitation(kyz({ copy: { "programme-item-2": "Свой пункт", "hero-note": "Своя подпись" } }), { watermark: false }).page!;
    expect(page.note).toBe("Своя подпись");
    const programme = page.sections.find(section => section.type === "programme");
    expect(programme?.type === "programme" && programme.rows[1].item).toBe("Свой пункт");
  });
  it("скрытый блок пропускается", () => {
    const page = fromInvitation(kyz({ layout: { "programme-time-1": { x: 0, y: 0, w: 1, h: 1, hidden: true }, "programme-item-1": { x: 0, y: 0, w: 1, h: 1, hidden: true } } }), { watermark: false }).page!;
    const programme = page.sections.find(section => section.type === "programme");
    expect(programme?.type === "programme" && programme.rows).toHaveLength(3);
  });
  it("фото места и второе фото берутся как на сайте, если свои не загружены", () => {
    const page = fromInvitation(kyz(), { watermark: false }).page!;
    const location = page.sections.find(section => section.type === "location");
    expect(location?.type === "location" && location.photo).toBe("/images/template-restored/mountains-venue.webp");
    expect(page.heroPhoto).toBe("/images/template-restored/kyz-unique-rose-terrace.webp");
  });
  it("не кыз узатуу — страницы нет, видео по общему сценарию", () => {
    expect(fromInvitation(kyz({ eventType: "wedding" }), { watermark: false }).page).toBeUndefined();
  });
});

describe("музыка в видео", () => {
  const withMusic = (musicUrl: string, music = true) => ({ id: "m", templateId: "collection-kyz-lily-frame", eventType: "kyz", names: "А", date: "2027-06-12", language: "ky", gallery: {}, musicUrl, music }) as unknown as Invitation;
  it("ссылка YouTube заменяется стандартной мелодией вида тоя, а не тишиной", () => {
    const music = fromInvitation(withMusic("https://www.youtube.com/watch?v=6C0Vehkp9v4"), { watermark: false, origin: "https://toichakyru.com" }).music;
    expect(music?.url).toMatch(/^https?:\/\//);
    expect(music?.url).not.toContain("youtube");
  });
  it("выключенная музыка остаётся выключенной", () => {
    expect(fromInvitation(withMusic("https://www.youtube.com/watch?v=6C0Vehkp9v4", false), { watermark: false }).music).toBeNull();
  });
  it("прямой файл сохраняется как есть", () => {
    expect(fromInvitation(withMusic("https://x.test/a.mp3"), { watermark: false }).music?.url).toBe("https://x.test/a.mp3");
  });
});

describe("библиотека музыки", () => {
  it("у треков уникальные id и прямые https-адреса или прокси сайта", async () => {
    const { ONLINE_TRACKS } = await import("../../lib/music");
    const ids = ONLINE_TRACKS.map(track => track.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const track of ONLINE_TRACKS) expect(track.url).toMatch(/^(https:\/\/|\/api\/music\/proxy\?id=)/);
    expect(ONLINE_TRACKS.length).toBeGreaterThanOrEqual(22);
  });
});

describe("тематические страницы сайта (никах, свадьба)", () => {
  const nikah = (extra: Record<string, unknown> = {}) => ({
    id: "n", templateId: "theme-wedding-nikah", eventType: "wedding", names: "Ринат & Лилия", date: "2027-04-24", time: "15:00",
    venue: "Зал", address: "ул. 1", city: "", language: "ru", gallery: {}, ...extra,
  }) as unknown as Invitation;

  it("блоки идут в порядке сайта, фото шапки берётся из дизайна", () => {
    const page = fromInvitation(nikah(), { watermark: false }).page!;
    expect(page.sections.map(section => section.type)).toEqual(["intro", "calendar", "location", "programme", "details", "intro", "rsvp", "closing"]);
    expect(page.cover).toBe(true);
    expect(page.note).toBe("Наш никах");
    expect(page.heroPhoto).toContain("hands-clean");
  });

  it("программа считается от времени начала, скрытые блоки пропускаются", () => {
    const page = fromInvitation(nikah({ layout: { "section-dress": { hidden: true } } }), { watermark: false }).page!;
    const programme = page.sections.find(section => section.type === "programme");
    expect(programme && programme.type === "programme" && programme.rows.map(row => row.time)).toEqual(["15:00", "15:30", "16:00", "17:30"]);
    expect(page.sections.some(section => section.type === "details")).toBe(false);
  });
});
