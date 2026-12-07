import type { CSSProperties, ReactNode } from "react";
import { Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { fitText } from "@remotion/layout-utils";
import type { VideoDesign } from "../designs/types";
import { SCRIPT, SERIF } from "../fonts";
import type { VideoProps } from "../props";

export type SceneProps = { props: VideoProps; design: VideoDesign; frames: number; index?: number };

const ease = Easing.out(Easing.cubic);

/** Появление: прозрачность и подъём за `dur` кадров, начиная с кадра `from`. */
export function reveal(frame: number, from: number, dur = 18, rise = 36): CSSProperties {
  const t = interpolate(frame, [from, from + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  return { opacity: t, transform: `translateY(${(1 - t) * rise}px)` };
}

/** Пути вида `/images/...` лежат в `public/`; внешние ссылки оставляем как есть. */
export const assetSrc = (src: string) => (src.startsWith("/") ? staticFile(src.slice(1)) : src);

/** Фон сцены. Содержимое медленно «дышит» (лёгкий наезд и дрейф) всё время сцены, чтобы кадр не замирал. */
export function Stage({ design, children }: { design: VideoDesign; children: ReactNode }) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = interpolate(frame, [0, durationInFrames], [0, 1], { extrapolateRight: "clamp", easing: Easing.inOut(Easing.sin) });
  return (
    <div style={{ position: "absolute", inset: 0, background: design.background, color: design.ink, fontFamily: SERIF, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${(0.5 - t) * 36}px) scale(${1 + 0.035 * t})` }}>{children}</div>
    </div>
  );
}

/** Подбирает размер шрифта так, чтобы строка влезла в `maxWidth`; не больше `maxSize`. */
export function fitSize(text: string, maxWidth: number, maxSize: number, fontFamily: string): number {
  return Math.min(maxSize, fitText({ text, withinWidth: maxWidth, fontFamily, fontWeight: "400" }).fontSize);
}

export function Names({ props, frame, design, maxWidth = 760, maxSize = 150 }: { props: VideoProps; frame: number; design: VideoDesign; maxWidth?: number; maxSize?: number }) {
  const { groom, bride, name } = props.names;
  const lines = groom || bride ? [groom, "&", bride].filter(Boolean) as string[] : [name ?? ""];
  const size = Math.min(...lines.filter(line => line !== "&").map(line => fitSize(line, maxWidth, maxSize, SCRIPT)));
  return (
    <div style={{ display: "grid", gap: 6, textAlign: "center", color: design.ink }}>
      {lines.map((line, i) => (
        <div key={i} style={{ fontFamily: SCRIPT, fontSize: line === "&" ? size * 0.6 : size, lineHeight: 1.15, ...reveal(frame, 8 + i * 8) }}>{line}</div>
      ))}
    </div>
  );
}

export function Lines({ lines, size, style, frame, from = 0 }: { lines: string[]; size: number; style?: CSSProperties; frame: number; from?: number }) {
  return <>{lines.map((line, i) => <div key={i} style={{ fontSize: size, lineHeight: 1.35, ...style, ...reveal(frame, from + i * 8) }}>{line}</div>)}</>;
}

export function Photo({ src, frames, frame, round }: { src: string; frames: number; frame: number; round?: boolean }) {
  const scale = interpolate(frame, [0, frames], [1.02, 1.14], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: round ? "50%" : 0 }}>
      <Img src={assetSrc(src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 30%", transform: `scale(${scale})` }} />
    </div>
  );
}
