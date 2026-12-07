import { join } from "node:path";
import type { WebpackOverrideFn } from "@remotion/bundler";

/** Компоненты сайта (конверт) импортируют `@/…`: даём композиции тот же псевдоним, что у Next. */
export const webpackOverride: WebpackOverrideFn = config => ({
  ...config,
  resolve: { ...config.resolve, alias: { ...(config.resolve?.alias as Record<string, string> | undefined), "@": join(process.cwd()) } },
});
