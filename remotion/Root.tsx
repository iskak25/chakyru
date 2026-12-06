import { Composition, type CalculateMetadataFunction } from "remotion";
import { designFor } from "./designs";
import { InvitationVideo } from "./InvitationVideo";
import { FPS, HEIGHT, WIDTH, planScenes } from "./plan";
import { demoProps, videoPropsSchema, type VideoProps } from "./props";

const calculateMetadata: CalculateMetadataFunction<VideoProps> = ({ props }) => {
  const design = designFor(props.designId);
  return { durationInFrames: planScenes(props, design.order, design.durations).totalFrames };
};

export function Root() {
  return (
    <Composition
      id="InvitationVideo"
      component={InvitationVideo}
      schema={videoPropsSchema}
      defaultProps={demoProps}
      width={WIDTH}
      height={HEIGHT}
      fps={FPS}
      durationInFrames={FPS * 30}
      calculateMetadata={calculateMetadata}
    />
  );
}
