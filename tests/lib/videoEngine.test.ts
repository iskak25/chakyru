import { describe, expect, it, vi } from "vitest";
import { evalExpr } from "@/lib/video-engine/expr";
import { ease } from "@/lib/video-engine/easing";
import { animValue, buildFrame, checkCondition, clampOffset, fitScales, resolveText, SAFE_AREA, wrapLines, type Measure } from "@/lib/video-engine/frame";
import { createFilm } from "@/lib/video-engine/film";
import { mulberry32 } from "@/lib/video-engine";
import type { Ease, Keyframe, Node, OrderData, VideoTemplate } from "@/lib/video-engine/types";
import { demoOrder, demoVideoTemplate } from "@/lib/video-templates/demo";

/** Ширина строки = 10 px на символ размера 1: для `NNpx` шрифта — `length × size × 0.5`. */
const measure: Measure = (text, font) => text.length * Number(/(\d+(?:\.\d+)?)px/.exec(font)![1]) * 0.5;

function template(layers: Node[], extra: Partial<VideoTemplate> = {}): VideoTemplate {
  return { ...demoVideoTemplate, scenes: [{ id: "s", startMs: 0, endMs: 4000, layers }], durationMs: 4000, ...extra };
}
const order: OrderData = { kind: "wedding", lang: "ky", groom: "Азат", bride: "Ай" };
const input = (t: VideoTemplate, o: OrderData = order, offsets?: Record<string, { dx: number; dy: number }>) => ({ template: t, order: o, measure, fits: fitScales(t, o, measure), offsets });

describe("выражения", () => {
  const scope = { W: 1080, H: 1920, pw: 400, ph: 200, "self.size": 50, "self.w": 10, "self.h": 20 };
  it("считает арифметику с приоритетами, скобками и унарным минусом", () => {
    expect(evalExpr("1 + 2 * 3", scope)).toBe(7);
    expect(evalExpr("(1 + 2) * 3", scope)).toBe(9);
    expect(evalExpr("-W/2 + 10", scope)).toBe(-530);
    expect(evalExpr("10 - 4 - 3", scope)).toBe(3);
    expect(evalExpr(".5 * 4", scope)).toBe(2);
  });
  it("читает переменные, включая self.size", () => {
    expect(evalExpr("W/2", scope)).toBe(540);
    expect(evalExpr("pw/2", scope)).toBe(200);
    expect(evalExpr("self.size*1.1", scope)).toBeCloseTo(55);
    expect(evalExpr(42, scope)).toBe(42);
  });
  it("деление на ноль даёт 0, а не Infinity", () => {
    expect(evalExpr("W/0", scope)).toBe(0);
  });
  it("отвергает неизвестные переменные, чужие символы и мусор — без eval", () => {
    expect(() => evalExpr("foo + 1", scope)).toThrow(/Неизвестная/);
    expect(() => evalExpr("constructor", scope)).toThrow(/Неизвестная/);
    expect(() => evalExpr("W; alert(1)", scope)).toThrow();
    expect(() => evalExpr("process.exit()", scope)).toThrow();
    expect(() => evalExpr("(1 + 2", scope)).toThrow(/скобки/);
    expect(() => evalExpr("1 +", scope)).toThrow();
    expect(() => evalExpr("1 2", scope)).toThrow(/Лишнее/);
  });
});

describe("easing", () => {
  const names: Ease[] = ["linear", "sineIn", "sineOut", "sineInOut", "quadIn", "quadOut", "quadInOut", "cubicIn", "cubicOut", "cubicInOut", "expoIn", "expoOut", "expoInOut", "backOut"];
  it.each(names)("%s: 0→0, 1→1 и зажим вне отрезка", name => {
    expect(ease(name, 0)).toBe(0);
    expect(ease(name, 1)).toBe(1);
    expect(ease(name, -3)).toBe(0);
    expect(ease(name, 7)).toBe(1);
  });
  it("кривые «in» отстают, «out» опережают линейную", () => {
    expect(ease("quadIn", 0.5)).toBeLessThan(0.5);
    expect(ease("quadOut", 0.5)).toBeGreaterThan(0.5);
    expect(ease("cubicInOut", 0.5)).toBeCloseTo(0.5);
  });
  it("backOut проходит выше единицы (перелёт)", () => {
    expect(Math.max(...[0.6, 0.7, 0.8].map(x => ease("backOut", x)))).toBeGreaterThan(1);
  });
});

describe("условия и подстановки", () => {
  it("фильтрует по виду тоя и заполненности поля", () => {
    expect(checkCondition(undefined, order)).toBe(true);
    expect(checkCondition({ kind: ["wedding"] }, order)).toBe(true);
    expect(checkCondition({ kind: ["jubilee"] }, order)).toBe(false);
    expect(checkCondition({ field: "bride", notEmpty: true }, order)).toBe(true);
    expect(checkCondition({ field: "bride", notEmpty: true }, { ...order, bride: "  " })).toBe(false);
    expect(checkCondition({ field: "hosts", empty: true }, order)).toBe(true);
  });
  it("подставляет поля, выбирает язык и режет лишнее", () => {
    expect(resolveText("{groom} & {bride}", order)).toBe("Азат & Ай");
    expect(resolveText({ ky: "Той", ru: "Свадьба" }, order)).toBe("Той");
    expect(resolveText({ ky: "Той", ru: "Свадьба" }, { ...order, lang: "ru" })).toBe("Свадьба");
    expect(resolveText({ ky: "Той", ru: "Свадьба" }, { ...order, lang: "both" })).toBe("Той\nСвадьба");
    expect(resolveText("{hosts}", order)).toBe("");
    expect(resolveText("{constructor}", order)).toBe("");
  });
  it("нет невесты — не рисуем «&» и второе имя", () => {
    const t = template([
      { id: "groom", type: "text", text: "{groom}", family: "serif", size: 100, color: "#fff", x: 0, y: 0 },
      { id: "amp", type: "text", if: { field: "bride", notEmpty: true }, text: "&", family: "serif", size: 100, color: "#fff" },
      { id: "bride", type: "text", if: { field: "bride", notEmpty: true }, text: "{bride}", family: "serif", size: 100, color: "#fff" },
    ]);
    const solo = { ...order, bride: "" };
    expect(buildFrame(input(t, solo), 0).map(i => i.id)).toEqual(["groom"]);
    expect(buildFrame(input(t), 0).map(i => i.id)).toEqual(["groom", "amp", "bride"]);
  });
});

describe("fit", () => {
  const mk = (a: string, b: string, min = 40) => template([
    { id: "a", type: "text", text: a, family: "serif", size: 100, color: "#fff", fit: { group: "n", maxW: 400, minSize: min } },
    { id: "b", type: "text", text: b, family: "serif", size: 100, color: "#fff", fit: { group: "n", maxW: 400, minSize: min } },
  ]);
  it("короткие имена остаются крупными", () => {
    const sizes = buildFrame(input(mk("Азат", "Ай"), { ...order }), 0).map(i => i.text!.size);
    expect(sizes).toEqual([100, 100]);
  });
  it("один длинный текст уменьшает всю группу одинаково", () => {
    // «Нурсултан» = 9 × 100 × 0.5 = 450 > 400 → масштаб 400/450.
    const items = buildFrame(input(mk("Нурсултан", "Ай")), 0);
    expect(items[0].text!.size).toBeCloseTo(88.889, 2);
    expect(items[1].text!.size).toBeCloseTo(88.889, 2);
  });
  it("не уменьшает ниже minSize — дальше перенос на две строки", () => {
    const items = buildFrame(input(mk("Нурсултан Айкөкүл Жолдошбеков", "Ай", 70)), 0);
    expect(items[0].text!.size).toBe(70);
    expect(items[0].text!.lines.length).toBeGreaterThan(1);
    expect(Math.max(...items[0].text!.lines.map(l => measure(l, "70px")))).toBeLessThanOrEqual(400);
  });
});

describe("перенос слов", () => {
  it("переносит по словам, уважает \\n и не режет длинное слово", () => {
    expect(wrapLines("aa bb cc", "10px", 26, measure)).toEqual(["aa bb", "cc"]);
    expect(wrapLines("aa\nbb", "10px", 100, measure)).toEqual(["aa", "bb"]);
    expect(wrapLines("aaaaaaaaaaaa", "10px", 20, measure)).toEqual(["aaaaaaaaaaaa"]);
    expect(wrapLines("aa bb", "10px", undefined, measure)).toEqual(["aa bb"]);
  });
});

describe("состояние узла в момент t", () => {
  const anims: Keyframe[] = [{ prop: "opacity", from: 0, to: 1, startMs: 1000, durMs: 1000, ease: "linear" }];
  it("до старта держит from, внутри интерполирует, после — to", () => {
    expect(animValue(anims, "opacity", 0)).toBe(0);
    expect(animValue(anims, "opacity", 1500)).toBeCloseTo(0.5);
    expect(animValue(anims, "opacity", 5000)).toBe(1);
    expect(animValue(anims, "x", 1500)).toBeUndefined();
  });
  it("цепочка ключей одного свойства: следующий берёт эстафету", () => {
    const chain: Keyframe[] = [
      { prop: "scale", from: 1, to: 2, startMs: 0, durMs: 1000 },
      { prop: "scale", from: 2, to: 1, startMs: 2000, durMs: 1000 },
    ];
    expect(animValue(chain, "scale", 1500)).toBe(2);
    expect(animValue(chain, "scale", 2500)).toBeCloseTo(1.5);
  });
  it("сцены видны только в своём окне, время анимации — от начала сцены", () => {
    const t: VideoTemplate = { ...demoVideoTemplate, scenes: [
      { id: "a", startMs: 0, endMs: 1000, layers: [{ id: "n1", type: "shape", shape: "rect", fill: "#fff", w: 10, h: 10 }] },
      { id: "b", startMs: 1000, endMs: 3000, layers: [{ id: "n2", type: "shape", shape: "rect", fill: "#fff", w: 10, h: 10, anim: [{ prop: "opacity", from: 0, to: 1, startMs: 0, durMs: 1000 }] }] },
    ] };
    expect(buildFrame(input(t), 500).map(i => i.id)).toEqual(["n1"]);
    expect(buildFrame(input(t), 999).map(i => i.id)).toEqual(["n1"]);
    const at = buildFrame(input(t), 1500);
    expect(at.map(i => i.id)).toEqual(["n2"]);
    expect(at[0].opacity).toBeCloseTo(0.5);
    expect(buildFrame(input(t), 3000)).toEqual([]);
  });
  it("группа переносит позицию, масштаб и прозрачность на детей; fade сцены считается один раз", () => {
    const t: VideoTemplate = { ...demoVideoTemplate, scenes: [{ id: "a", startMs: 0, endMs: 2000, transitionIn: { type: "fade", durMs: 1000 }, layers: [
      { id: "g", type: "group", x: 100, y: 200, scale: 2, opacity: 0.5, children: [{ id: "c", type: "shape", shape: "rect", fill: "#fff", x: 10, y: 20, w: 30, h: 40 }] },
    ] }] };
    const [child] = buildFrame(input(t), 500);
    expect(child.x).toBe(100 + 10 * 2);
    expect(child.y).toBe(200 + 20 * 2);
    expect(child.scale).toBe(2);
    expect(child.opacity).toBeCloseTo(0.5 * 0.5);
  });
  it("выражения видят pw/ph родителя и self.size; x/y-анимации — сдвиг", () => {
    const t = template([{ id: "g", type: "group", w: 400, h: 300, children: [
      { id: "c", type: "shape", shape: "rect", fill: "#fff", x: "pw/2", y: "ph/2", w: "pw*0.5", h: "ph", anim: [{ prop: "y", from: 100, to: 0, startMs: 0, durMs: 1000, ease: "linear" }] },
    ] }]);
    const [c] = buildFrame(input(t), 0);
    expect(c.x).toBe(200); expect(c.w).toBe(200); expect(c.h).toBe(300);
    expect(c.y).toBe(150 + 100);
    expect(buildFrame(input(t), 1000)[0].y).toBe(150);
  });
  it("узел-картинка без файла не рисуется, при наличии файла — Ken Burns по времени сцены", () => {
    const t = template([{ id: "p", type: "image", src: "photo:main", fitMode: "cover", w: 100, h: 100, fx: { kenBurns: { from: 1, to: 1.2 } } }]);
    expect(buildFrame({ ...input(t), hasAsset: () => false }, 0)).toEqual([]);
    const items = buildFrame({ ...input(t), hasAsset: () => true }, 2000);
    expect(items[0].zoom).toBeCloseTo(1.1);
  });
  it("wipe: без анимации — null (показан целиком), с анимацией — прогресс", () => {
    const t = template([
      { id: "plain", type: "shape", shape: "rect", fill: "#fff", w: 1, h: 1 },
      { id: "wiped", type: "shape", shape: "rect", fill: "#fff", w: 1, h: 1, anim: [{ prop: "wipe", from: 0, to: 1, startMs: 0, durMs: 1000, ease: "linear" }] },
    ]);
    const [plain, wiped] = buildFrame(input(t), 250);
    expect(plain.wipe).toBeNull();
    expect(wiped.wipe).toBeCloseTo(0.25);
  });
});

describe("сдвиг текста клиентом", () => {
  it("зажимается в safe-area", () => {
    expect(clampOffset(undefined, 540, 900, 1080, 1920)).toEqual({ dx: 0, dy: 0 });
    expect(clampOffset({ dx: 5000, dy: -5000 }, 540, 900, 1080, 1920)).toEqual({ dx: 1080 - SAFE_AREA.right - 540, dy: SAFE_AREA.top - 900 });
    expect(clampOffset({ dx: 10, dy: 20 }, 540, 900, 1080, 1920)).toEqual({ dx: 10, dy: 20 });
  });
  it("применяется к тексту по id", () => {
    const t = template([{ id: "t", type: "text", text: "Привет", family: "serif", size: 50, color: "#fff", x: 540, y: 900 }]);
    expect(buildFrame(input(t, order, { t: { dx: 30, dy: -40 } }), 0)[0]).toMatchObject({ x: 570, y: 860 });
  });
});

describe("детерминизм", () => {
  /** Контекст-самописец: записывает все вызовы и записи свойств. */
  function recorder() {
    const log: string[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (target, key: string) => key in target ? target[key] : (...args: unknown[]) => { log.push(`${key}(${args.map(a => typeof a === "object" ? "obj" : String(a)).join(",")})`); return key === "measureText" ? { width: 10 } : key === "createLinearGradient" ? { addColorStop: (...a: unknown[]) => log.push(`stop(${a.join(",")})`) } : undefined; },
      set: (target, key: string, value) => { target[key] = value; log.push(`${key}=${typeof value === "object" ? "obj" : String(value)}`); return true; },
    });
    return { ctx: ctx as unknown as CanvasRenderingContext2D, log };
  }
  const makeCanvas = () => { const r = recorder(); return { canvas: {} as CanvasImageSource, ctx: r.ctx }; };
  const render = (t: number, watermark = false) => {
    const film = createFilm(demoVideoTemplate, demoOrder, {}, { width: 720, height: 1280, watermark, measure, makeCanvas });
    const { ctx, log } = recorder();
    film.renderFrame(t, ctx);
    return log;
  };
  it("кадр в момент t всегда одинаков, независимо от порядка вызовов", () => {
    const first = render(4200);
    render(100); render(9000);
    expect(render(4200)).toEqual(first);
    expect(first.length).toBeGreaterThan(10);
  });
  it("разные моменты дают разные кадры", () => {
    expect(render(500)).not.toEqual(render(9000));
  });
  it("знак «ДЕМО» рисуется последним и только при watermark", () => {
    const clean = render(9000), marked = render(9000, true);
    expect(clean.some(l => l.includes("ДЕМО"))).toBe(false);
    expect(marked.slice(0, clean.length - 1)).toEqual(clean.slice(0, clean.length - 1));
    expect(marked.filter(l => l.startsWith("strokeText(ДЕМО")).length).toBe(3);
    expect(marked.lastIndexOf(marked.find(l => l.startsWith("fillText(toichakyru.com"))!)).toBeGreaterThan(marked.findIndex(l => l.startsWith("fillText(Азат")));
  });
  it("не обращается к Math.random и Date.now", () => {
    const random = vi.spyOn(Math, "random"), now = vi.spyOn(Date, "now");
    render(4200, true);
    expect(random).not.toHaveBeenCalled();
    expect(now).not.toHaveBeenCalled();
    random.mockRestore(); now.mockRestore();
  });
  it("маска wipe рисует через временный холст", () => {
    const made: number[] = [];
    const film = createFilm(demoVideoTemplate, demoOrder, {}, { width: 720, height: 1280, measure, makeCanvas: (w, h) => { made.push(w * h); return makeCanvas(); } });
    film.renderFrame(4300, recorder().ctx); // имя «пишется»: wipe < 1
    expect(made.length).toBeGreaterThan(0);
  });
  it("seed-генератор повторяем", () => {
    const a = mulberry32(7), b = mulberry32(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe("демо-шаблон", () => {
  it("ссылки на сцены, свёрнутые ключи и тайминги согласованы", () => {
    const ids = new Set<string>();
    for (const scene of demoVideoTemplate.scenes) {
      expect(scene.endMs).toBeGreaterThan(scene.startMs);
      expect(scene.endMs).toBeLessThanOrEqual(demoVideoTemplate.durationMs);
      expect(ids.has(scene.id)).toBe(false); ids.add(scene.id);
    }
    expect(demoVideoTemplate.scenes.at(-1)!.endMs).toBe(demoVideoTemplate.durationMs);
  });
  it("в любой момент ролика есть что показать; юбилей и свадьба показывают разные имена", () => {
    for (let t = 0; t < demoVideoTemplate.durationMs; t += 250) expect(buildFrame(input(demoVideoTemplate, demoOrder), t).length).toBeGreaterThan(0);
    const wedding = buildFrame(input(demoVideoTemplate, demoOrder), 5000).map(i => i.id);
    const jubilee = buildFrame(input(demoVideoTemplate, { kind: "jubilee", lang: "ky", name: "Асан", age: "60" }), 5000).map(i => i.id);
    expect(wedding).toContain("groom"); expect(wedding).not.toContain("name");
    expect(jubilee).toContain("name"); expect(jubilee).not.toContain("groom");
  });
});
