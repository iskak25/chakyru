import { continueRender, delayRender, staticFile } from "remotion";

export const SERIF = "'VideoSerif', Georgia, serif";
export const SCRIPT = "'VideoScript', 'VideoSerif', Georgia, serif";

const FACES: [string, string, FontFaceDescriptors][] = [
  ["VideoSerif", "video-fonts/CormorantGaramond-wght.woff2", { weight: "400 700", style: "normal" }],
  ["VideoSerif", "video-fonts/CormorantGaramond-Italic-wght.woff2", { weight: "400 700", style: "italic" }],
  ["VideoScript", "video-fonts/MarckScript-Regular.woff2", { weight: "400", style: "normal" }],
  ["VideoManrope", "video-fonts/Manrope-wght.woff2", { weight: "200 800", style: "normal" }],
];

let started: Promise<void> | null = null;

/** Грузит шрифты до первого кадра: рендер ждёт `delayRender`, поэтому в MP4 нет подмены шрифта. */
export function loadVideoFonts(): Promise<void> {
  if (started) return started;
  const handle = delayRender("fonts");
  started = Promise.all(FACES.map(async ([family, file, descriptors]) => {
    const face = new FontFace(family, `url(${staticFile(file)})`, descriptors);
    await face.load();
    document.fonts.add(face);
  })).then(() => continueRender(handle), error => { console.error("fonts", error); continueRender(handle); });
  return started;
}
