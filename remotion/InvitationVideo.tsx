import { AbsoluteFill, Audio, interpolate, staticFile, useVideoConfig } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { designFor } from "./designs";
import { loadVideoFonts } from "./fonts";
import { TRANSITION_FRAMES, planScenes } from "./plan";
import type { VideoProps } from "./props";
import { SCENES } from "./scenes";

const FADE_IN = 30, FADE_OUT = 60;

/** Знак «ДЕМО» поверх всех сцен: показывается, пока заказ не оплачен вместе с видео. */
function Watermark() {
  return (
    <AbsoluteFill style={{ pointerEvents: "none", justifyContent: "flex-end", alignItems: "center", paddingBottom: 90 }}>
      <div style={{ padding: "14px 34px", borderRadius: 100, background: "#000a", color: "#fff", fontFamily: "sans-serif", fontSize: 38, letterSpacing: "0.12em" }}>ДЕМО · toichakyru.com</div>
    </AbsoluteFill>
  );
}

/** Единая композиция: её играет `<Player>` на сайте и рендерит `renderMedia` на сервере. */
export function InvitationVideo(props: VideoProps) {
  const { durationInFrames } = useVideoConfig();
  const design = designFor(props.designId);
  const plan = planScenes(props, design.order, design.durations);
  void loadVideoFonts();

  return (
    <AbsoluteFill style={{ background: design.paper }}>
      <TransitionSeries>
        {plan.scenes.flatMap((scene, i) => {
          const Scene = SCENES[scene.key];
          const item = (
            <TransitionSeries.Sequence key={`s${i}`} durationInFrames={scene.frames}>
              <Scene props={props} design={design} frames={scene.frames} index={scene.index} />
            </TransitionSeries.Sequence>
          );
          return i === 0 ? [item] : [
            <TransitionSeries.Transition key={`t${i}`} presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })} />,
            item,
          ];
        })}
      </TransitionSeries>
      {props.music?.url ? (
        <Audio
          src={props.music.url.startsWith("/") ? staticFile(props.music.url.slice(1)) : props.music.url}
          startFrom={Math.round((props.music.startSec ?? 0) * 30)}
          volume={frame => interpolate(frame, [0, FADE_IN, durationInFrames - FADE_OUT, durationInFrames], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        />
      ) : null}
      {props.watermark ? <Watermark /> : null}
    </AbsoluteFill>
  );
}
