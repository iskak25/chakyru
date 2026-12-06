"use client";

import { useMemo } from "react";
import { Player } from "@remotion/player";
import { designFor } from "@/remotion/designs";
import { InvitationVideo } from "@/remotion/InvitationVideo";
import { FPS, HEIGHT, WIDTH, planScenes } from "@/remotion/plan";
import type { VideoProps } from "@/remotion/props";

/** Превью видео: та же композиция, что рендерится в MP4. Грузится лениво (`next/dynamic`), на гостевую страницу не попадает. */
export default function VideoPlayer({ videoProps }: { videoProps: VideoProps }) {
  const frames = useMemo(() => {
    const design = designFor(videoProps.designId);
    return planScenes(videoProps, design.order, design.durations).totalFrames;
  }, [videoProps]);
  return (
    <Player
      component={InvitationVideo}
      inputProps={videoProps}
      durationInFrames={Math.max(1, frames)}
      fps={FPS}
      compositionWidth={WIDTH}
      compositionHeight={HEIGHT}
      controls
      loop
      clickToPlay
      acknowledgeRemotionLicense
      style={{ width: "100%", aspectRatio: `${WIDTH} / ${HEIGHT}`, borderRadius: 24, overflow: "hidden" }}
    />
  );
}
