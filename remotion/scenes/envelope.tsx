import { Easing, interpolate, useCurrentFrame } from "remotion";
import { EnvelopeIntro } from "../../components/EnvelopeIntro";
import type { EnvelopeColors, EnvelopeDesign, EnvelopeTexts, EnvelopeVariant } from "../../lib/envelopes";
import { SERIF } from "../fonts";
import type { SceneProps } from "./kit";

/**
 * Закрытый конверт — тот же компонент, что на странице приглашения (форма, цвета, печать с буквой, тексты владельца),
 * поэтому выглядит один в один. Раскрытие анимации сайта завязано на CSS-переходы, которые по кадрам не считаются:
 * вместо него конверт медленно наезжает, печать «дышит», в конце камера «входит» в конверт.
 */
export function EnvelopeScene({ props, design, frames }: SceneProps) {
  const frame = useCurrentFrame();
  const envelope = props.envelope;
  const { groom, bride, name } = props.names;
  const names = props.page?.names || (groom || bride ? [groom, bride].filter(Boolean).join(" & ") : name ?? "");
  const push = interpolate(frame, [0, frames], [1, 1.05], { extrapolateRight: "clamp" });
  const enter = interpolate(frame, [frames - 24, frames], [1, 1.35], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  // Страница рисуется в ширине телефона (430 px), как её видят гости, и целиком масштабируется до кадра 1080 px.
  const PHONE = 430, scale = 1080 / PHONE;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", transform: `scale(${push * enter})`, transformOrigin: "50% 46%" }}>
      <div
        style={{
          width: PHONE, height: 1920 / scale, transform: `scale(${scale})`, transformOrigin: "0 0",
          ["--font-cormorant" as string]: SERIF, ["--font-manrope" as string]: "'VideoManrope', sans-serif",
        }}
      >
        <EnvelopeIntro
          variant={(envelope?.variant ?? design.envelope) as EnvelopeVariant}
          design={(envelope?.design ?? "classic") as EnvelopeDesign}
          colors={(envelope?.colors ?? {}) as EnvelopeColors}
          texts={(envelope?.texts ?? {}) as EnvelopeTexts}
          names={names}
          date={props.date}
          locale={props.lang === "ru" ? "ru" : "ky"}
          embedded
        >
          {null}
        </EnvelopeIntro>
      </div>
    </div>
  );
}
