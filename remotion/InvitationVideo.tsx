import { AbsoluteFill, Audio, interpolate, staticFile, useVideoConfig } from "remotion";
import { TransitionSeries } from "@remotion/transitions";
import { designFor } from "./designs";
import { loadVideoFonts } from "./fonts";
import { planVideo } from "./plan";
import type { VideoProps } from "./props";
import { SCENES } from "./scenes";
import { CalendarPageScene, ClosingScene, DetailsScene, IntroScene, LocationScene, PageHeroScene, ProgrammeScene, RsvpScene } from "./scenes/page";
import { presentationFor, transitionTiming } from "./transitions";

const FADE_IN = 30, FADE_OUT = 60;

/** Знак «ДЕМО» поверх всех сцен: показывается, пока заказ не оплачен вместе с видео. */
function Watermark() {
  return (
    <AbsoluteFill style={{ pointerEvents: "none", justifyContent: "flex-end", alignItems: "center", paddingBottom: 90 }}>
      <div style={{ padding: "14px 34px", borderRadius: 100, background: "#000a", color: "#fff", fontFamily: "sans-serif", fontSize: 38, letterSpacing: "0.12em" }}>ДЕМО · toichakyru.com</div>
    </AbsoluteFill>
  );
}

/** Сцена по ключу: у страницы с блоками — сцены блоков, иначе общие сцены сценария. */
function renderScene(props: VideoProps, design: ReturnType<typeof designFor>, scene: { key: string; frames: number; sectionIndex?: number }) {
  const base = { props, design, frames: scene.frames, index: scene.sectionIndex };
  const page = props.page;
  if (page && scene.key !== "envelope") {
    const section = scene.sectionIndex === undefined ? undefined : page.sections[scene.sectionIndex];
    const common = { ...base, page };
    if (scene.key === "hero") return <PageHeroScene {...common} />;
    if (section?.type === "intro") return <IntroScene {...common} section={section} />;
    if (section?.type === "calendar") return <CalendarPageScene {...common} section={section} />;
    if (section?.type === "location") return <LocationScene {...common} section={section} />;
    if (section?.type === "programme") return <ProgrammeScene {...common} section={section} />;
    if (section?.type === "details") return <DetailsScene {...common} section={section} />;
    if (section?.type === "rsvp") return <RsvpScene {...common} section={section} />;
    if (section?.type === "closing") return <ClosingScene {...common} section={section} />;
  }
  const Scene = SCENES[scene.key as keyof typeof SCENES];
  return <Scene {...base} />;
}

/** Единая композиция: её играет `<Player>` на сайте и рендерит `renderMedia` на сервере. */
export function InvitationVideo(props: VideoProps) {
  const { durationInFrames } = useVideoConfig();
  const design = designFor(props.designId);
  const plan = planVideo(props, design.order, design.durations);
  void loadVideoFonts();

  return (
    <AbsoluteFill style={{ background: design.paper }}>
      <TransitionSeries>
        {plan.scenes.flatMap((scene, i) => {
          const item = (
            <TransitionSeries.Sequence key={`s${i}`} durationInFrames={scene.frames}>
              {renderScene(props, design, scene)}
            </TransitionSeries.Sequence>
          );
          return i === 0 ? [item] : [
            <TransitionSeries.Transition key={`t${i}`} presentation={presentationFor(plan.scenes[i - 1].key, scene.key, i)} timing={transitionTiming()} />,
            item,
          ];
        })}
      </TransitionSeries>
      {props.music?.url ? (
        <Audio
          src={props.music.url.startsWith("/") ? staticFile(props.music.url.slice(1)) : props.music.url}
          startFrom={Math.round((props.music.startSec ?? 0) * 30)}
          loop
          volume={frame => interpolate(frame, [0, FADE_IN, durationInFrames - FADE_OUT, durationInFrames], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        />
      ) : null}
      {props.watermark ? <Watermark /> : null}
    </AbsoluteFill>
  );
}
