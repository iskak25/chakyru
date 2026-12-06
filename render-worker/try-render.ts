/** Пробный рендер без Firestore и Storage: `npm run video:try -- out/try.mp4`. Показывает, что сборка и рендер работают. */
import { demoProps } from "../remotion/props";
import { renderVideo } from "./render";

const output = process.argv[2] || "out/try.mp4";
const started = Date.now();
renderVideo({ props: demoProps, outputLocation: output, concurrency: Number(process.env.VIDEO_CONCURRENCY) || 2, browserExecutable: process.env.CHROME_PATH || null, onProgress: p => process.stdout.write(`\r${Math.round(p * 100)}%`) })
  .then(({ seconds }) => { console.log(`\n${output}: ${seconds.toFixed(1)} с видео за ${((Date.now() - started) / 1000).toFixed(0)} с`); process.exit(0); })
  .catch(error => { console.error(error); process.exit(1); });
