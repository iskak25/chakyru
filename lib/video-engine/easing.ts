import type { Ease } from "./types";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const out = (easeIn: (x: number) => number) => (x: number) => 1 - easeIn(1 - x);
const inOut = (easeIn: (x: number) => number) => (x: number) => x < 0.5 ? easeIn(x * 2) / 2 : 1 - easeIn((1 - x) * 2) / 2;

const sineIn = (x: number) => 1 - Math.cos(x * Math.PI / 2);
const quadIn = (x: number) => x * x;
const cubicIn = (x: number) => x * x * x;
const expoIn = (x: number) => x === 0 ? 0 : 2 ** (10 * x - 10);
const C1 = 1.70158, C3 = C1 + 1;

const table: Record<Ease, (x: number) => number> = {
  linear: x => x,
  sineIn, sineOut: out(sineIn), sineInOut: inOut(sineIn),
  quadIn, quadOut: out(quadIn), quadInOut: inOut(quadIn),
  cubicIn, cubicOut: out(cubicIn), cubicInOut: inOut(cubicIn),
  expoIn, expoOut: out(expoIn), expoInOut: inOut(expoIn),
  backOut: x => 1 + C3 * (x - 1) ** 3 + C1 * (x - 1) ** 2,
};

/** Значение кривой на отрезке 0..1; вне отрезка зажимается. `expoIn(1)` ≈ 1, но не ровно 1, поэтому концы закреплены. */
export function ease(name: Ease | undefined, x: number) {
  const p = clamp01(x);
  if (p === 0) return 0;
  if (p === 1) return 1;
  return table[name ?? "linear"](p);
}
