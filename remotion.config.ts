import { Config } from "@remotion/cli/config";
import { webpackOverride } from "./remotion/webpack";

Config.setVideoImageFormat("png");
Config.setCodec("h264");
Config.setCrf(19);
Config.setPixelFormat("yuv420p");
Config.setOverwriteOutput(true);
Config.overrideWebpackConfig(webpackOverride);
