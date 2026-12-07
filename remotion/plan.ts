import type { VideoProps } from "./props";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
/** Перекрытие соседних сцен (длительность перехода), кадры: 0,8 с. */
export const TRANSITION_FRAMES = 24;

export type SceneKey = "envelope" | "hero" | "text" | "photo" | "calendar" | "venue" | "final";

export type PlannedScene = { key: SceneKey; frames: number; index?: number };
export type ScenePlan = { scenes: PlannedScene[]; totalFrames: number };

/** Длительности сцен в секундах; задаются дизайном, чтобы состав и тайминги не были захардкожены в сценах. */
export type SceneDurations = Record<SceneKey, number>;

/** Сколько секунд на одно фото и сколько фото показываем не больше. */
export const MAX_PHOTOS = 5;

const sec = (seconds: number) => Math.round(seconds * FPS);

/**
 * Состав сцен по данным: нет фото — сцена пропускается; нет места — пропускается сцена места.
 * Длительность = сумма сцен − перекрытия; больше фото → длиннее ролик.
 */
export function planScenes(props: VideoProps, order: SceneKey[], durations: SceneDurations): ScenePlan {
  const scenes: PlannedScene[] = [];
  const photos = props.photos.filter(Boolean).slice(0, MAX_PHOTOS);
  for (const key of order) {
    if (key === "photo") photos.forEach((_, index) => scenes.push({ key, frames: sec(durations.photo), index }));
    else if (key === "venue" && !props.venue && !props.address) continue;
    else scenes.push({ key, frames: sec(durations[key]) });
  }
  const overlap = Math.max(0, scenes.length - 1) * TRANSITION_FRAMES;
  return { scenes, totalFrames: scenes.reduce((sum, scene) => sum + scene.frames, 0) - overlap };
}

/** Длительности сцен страницы приглашения, секунды. Программа длиннее по числу строк. */
const PAGE_SECONDS = { envelope: 4, hero: 5, intro: 6, calendar: 4.5, location: 5, details: 5, rsvp: 4, closing: 4 } as const;

export type VideoScene = { key: string; frames: number; sectionIndex?: number };

/**
 * Сцены видео: у страницы с блоками (`props.page`) — конверт, обложка и блоки страницы в её порядке,
 * иначе общий сценарий `planScenes`. Нужен и композиции, и подсчёту длительности.
 */
export function planVideo(props: VideoProps, order: SceneKey[], durations: SceneDurations): { scenes: VideoScene[]; totalFrames: number } {
  const page = props.page;
  if (!page) {
    const plan = planScenes(props, order, durations);
    return { scenes: plan.scenes.map(scene => ({ key: scene.key, frames: scene.frames, sectionIndex: scene.index })), totalFrames: plan.totalFrames };
  }
  const scenes: VideoScene[] = [{ key: "envelope", frames: sec(PAGE_SECONDS.envelope) }, { key: "hero", frames: sec(PAGE_SECONDS.hero) }];
  page.sections.forEach((section, sectionIndex) => {
    const seconds = section.type === "programme" ? 3.5 + section.rows.length * 0.6 : PAGE_SECONDS[section.type];
    scenes.push({ key: section.type, frames: sec(seconds), sectionIndex });
  });
  const overlap = (scenes.length - 1) * TRANSITION_FRAMES;
  return { scenes, totalFrames: scenes.reduce((sum, scene) => sum + scene.frames, 0) - overlap };
}
