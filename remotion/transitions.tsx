import { AbsoluteFill, Easing, interpolate } from "remotion";
import { linearTiming, type TransitionPresentation, type TransitionPresentationComponentProps } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { TRANSITION_FRAMES } from "./plan";

/**
 * «Подъём»: уходящая сцена плывёт вверх и растворяется с лёгким размытием, новая поднимается снизу
 * с чуть большим масштабом и «садится» на место. Прогресс у обеих сцен идёт 0 → 1.
 */
function RiseComponent({ children, presentationDirection, presentationProgress }: TransitionPresentationComponentProps<Record<string, never>>) {
  const entering = presentationDirection === "entering";
  const p = presentationProgress;
  const opacity = entering ? interpolate(p, [0, 0.75], [0, 1], { extrapolateRight: "clamp" }) : interpolate(p, [0.25, 1], [1, 0], { extrapolateLeft: "clamp" });
  const shift = entering ? (1 - p) * 140 : -p * 100;
  const scale = entering ? 1.05 - 0.05 * p : 1 + 0.02 * p;
  const blur = entering ? (1 - p) * 6 : p * 6;
  return <AbsoluteFill style={{ opacity, transform: `translateY(${shift}px) scale(${scale})`, filter: blur > 0.2 ? `blur(${blur}px)` : undefined }}>{children}</AbsoluteFill>;
}

const rise = (): TransitionPresentation<Record<string, never>> => ({ component: RiseComponent, props: {} });

/** Плавно и в начале, и в конце: переход виден на всей своей длине (пружина заканчивала его уже к середине). */
export const transitionTiming = () => linearTiming({ durationInFrames: TRANSITION_FRAMES, easing: Easing.inOut(Easing.cubic) });

/** Переход перед сценой `next`: между фото — сдвиг, в финал — растворение, иначе «подъём». */
export function presentationFor(previous: string, next: string, index: number): TransitionPresentation<Record<string, unknown>> {
  // У разных переходов разные свойства; `TransitionSeries` принимает любой, поэтому типы сводим к общему.
  const presentation = previous === "photo" && next === "photo" ? slide({ direction: index % 2 ? "from-right" : "from-left" }) : next === "final" || next === "rsvp" || next === "closing" ? fade() : rise();
  return presentation as unknown as TransitionPresentation<Record<string, unknown>>;
}
