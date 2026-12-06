import { Img, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { envelopeVariants } from "../../lib/envelopes";
import { monthGrid } from "../calendar";
import { DATE_LABEL, KIND_TITLE, MONTHS, PLACE_LABEL, WAITING, WEEKDAYS, bodyOf, greetingOf, pick } from "../copy";
import { SCRIPT } from "../fonts";
import { Lines, Names, Photo, Stage, assetSrc, fitSize, reveal, type SceneProps } from "./kit";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ruLang = (p: SceneProps["props"]) => (p.lang === "ru" ? "ru" : "ky");

/** Тонкая двойная рамка по краю кадра. */
function Border({ color }: { color: string }) {
  return <div style={{ position: "absolute", inset: 56, border: `3px double ${color}`, borderRadius: 8, opacity: 0.7 }} />;
}

function Decor({ src, frame }: { src?: string; frame: number }) {
  if (!src) return null;
  const fade = "linear-gradient(to bottom, transparent, #000 38%)";
  return <Img src={assetSrc(src)} style={{ position: "absolute", left: 0, right: 0, bottom: 0, width: "100%", height: 560, objectFit: "cover", objectPosition: "50% 100%", WebkitMaskImage: fade, maskImage: fade, ...reveal(frame, 14, 30, 60) }} />;
}

/** Конверт открывается: клапан откидывается, письмо поднимается, печать гаснет. */
export function EnvelopeScene({ props, design, frames }: SceneProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const colors = envelopeVariants[design.envelope];
  const paper = props.envelope?.color ?? colors.paper;
  const open = spring({ frame: frame - 20, fps, config: { damping: 200 }, durationInFrames: 40 });
  const flap = interpolate(open, [0, 1], [0, 180]);
  const letter = interpolate(open, [0, 1], [0, -380]);
  const fadeOut = interpolate(frame, [frames - 14, frames], [1, 0], clamp);
  const W = 760, H = 520;
  return (
    <Stage design={{ ...design, background: colors.background }}>
      <div style={{ position: "absolute", left: (1080 - W) / 2, top: 760, width: W, height: H, opacity: fadeOut, perspective: 1800, ...reveal(frame, 0, 16, 60) }}>
        <div style={{ position: "absolute", inset: 0, background: colors.shade, borderRadius: 10 }} />
        <div style={{ position: "absolute", left: 40, right: 40, bottom: 20, height: H - 60, background: colors.light, borderRadius: 6, transform: `translateY(${letter}px)`, display: "grid", placeItems: "center", boxShadow: "0 6px 18px #0002" }}>
          <div style={{ fontFamily: SCRIPT, fontSize: 64, color: colors.ink === "#f4e5c7" ? "#5a4a3a" : design.ink }}>{pick(props.lang, KIND_TITLE[props.kind])[0]}</div>
        </div>
        <div style={{ position: "absolute", inset: 0, background: paper, borderRadius: 10, clipPath: "polygon(0 100%, 50% 38%, 100% 100%, 100% 100%, 0 100%)", boxShadow: "0 10px 30px #0003" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: H * 0.62, transformOrigin: "50% 0", transform: `rotateX(${flap}deg)`, background: colors.light, clipPath: "polygon(0 0, 100% 0, 50% 100%)", backfaceVisibility: "hidden", filter: "drop-shadow(0 4px 6px #0003)", zIndex: flap > 90 ? 0 : 3 }} />
        <div style={{ position: "absolute", left: W / 2 - 46, top: H * 0.62 - 56, width: 92, height: 92, borderRadius: "50%", background: colors.seal, opacity: interpolate(open, [0, 0.25], [1, 0], clamp), boxShadow: "inset 0 -4px 8px #0004", zIndex: 4 }} />
      </div>
    </Stage>
  );
}

/** Обложка: двойная овальная рамка с именами, надпись о событии. */
export function HeroScene({ props, design, frames }: SceneProps) {
  const frame = useCurrentFrame();
  const title = pick(props.lang, KIND_TITLE[props.kind]);
  const mirror = design.frame === "mirror";
  const zoom = interpolate(frame, [0, frames], [1, 1.04], clamp);
  return (
    <Stage design={design}>
      <Border color={design.accent} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 230, textAlign: "center", fontSize: 44, letterSpacing: "0.3em", textTransform: "uppercase", ...reveal(frame, 0) }}>{title.join(" · ")}</div>
      <div style={{ position: "absolute", left: 110, right: 110, top: 400, height: 1010, display: "grid", placeItems: "center", transform: `scale(${zoom})`, ...(mirror ? { border: `14px double ${design.accent}`, outline: `3px solid ${design.accent}`, outlineOffset: 10, borderRadius: "48%", background: "#fffdf7", boxShadow: "0 14px 30px #76735a30" } : { borderTop: `2px solid ${design.accent}`, borderBottom: `2px solid ${design.accent}` }) }}>
        <div style={{ display: "grid", gap: 36, justifyItems: "center", padding: "0 70px" }}>
          <Names props={props} frame={frame} design={design} />
          {props.names.hosts ? <div style={{ fontSize: 40, fontStyle: "italic", ...reveal(frame, 30) }}>{props.names.hosts}</div> : null}
          {props.names.age ? <div style={{ fontFamily: SCRIPT, fontSize: 130, ...reveal(frame, 26) }}>{props.names.age}</div> : null}
          <div style={{ fontSize: 52, letterSpacing: "0.12em", ...reveal(frame, 44) }}>{formatDate(props)}</div>
        </div>
      </div>
      <Decor src={design.decor} frame={frame} />
    </Stage>
  );
}

/** Приветствие и текст приглашения. */
export function TextScene({ props, design }: SceneProps) {
  const frame = useCurrentFrame();
  const body = bodyOf(props);
  return (
    <Stage design={design}>
      <Border color={design.accent} />
      <div style={{ position: "absolute", left: 130, right: 130, top: 330, display: "grid", gap: 56, textAlign: "center" }}>
        <div style={{ display: "grid", gap: 10 }}><Lines lines={greetingOf(props)} size={fitSize(greetingOf(props).reduce((a, b) => (b.length > a.length ? b : a), ""), 820, 66, SCRIPT)} style={{ fontFamily: SCRIPT }} frame={frame} /></div>
        <div style={{ width: 160, height: 2, background: design.accent, margin: "0 auto", ...reveal(frame, 14, 14, 0) }} />
        <div style={{ display: "grid", gap: 28 }}><Lines lines={body} size={body.join("").length > 160 ? 46 : 54} style={{ fontStyle: "italic" }} frame={frame} from={22} /></div>
        {props.names.hosts ? <div style={{ fontSize: 50, ...reveal(frame, 70) }}>{props.names.hosts}</div> : null}
      </div>
      <Decor src={design.decor} frame={frame} />
    </Stage>
  );
}

/** Одно фото во весь кадр, медленное приближение, рамка поверх. */
export function PhotoScene({ props, design, frames, index = 0 }: SceneProps) {
  const frame = useCurrentFrame();
  const src = props.photos[index];
  return (
    <Stage design={design}>
      {src ? <Photo src={src} frames={frames} frame={frame} /> : null}
      <div style={{ position: "absolute", inset: 56, border: "3px solid #ffffffb0", borderRadius: 8 }} />
    </Stage>
  );
}

/** Календарь месяца с обведённым днём. */
export function CalendarScene({ props, design }: SceneProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lang = ruLang(props);
  const grid = monthGrid(props.date);
  const pop = spring({ frame: frame - 40, fps, config: { damping: 12, stiffness: 140 } });
  const label = pick(props.lang, DATE_LABEL);
  return (
    <Stage design={design}>
      <Border color={design.accent} />
      <div style={{ position: "absolute", left: 120, right: 120, top: 300, textAlign: "center", ...reveal(frame, 0) }}>
        <div style={{ fontSize: 46, letterSpacing: "0.25em", textTransform: "uppercase" }}>{label.join(" · ")}</div>
        <div style={{ fontFamily: SCRIPT, fontSize: 120, marginTop: 40 }}>{MONTHS[lang][grid.month]}</div>
        <div style={{ fontSize: 56, letterSpacing: "0.2em", marginTop: 4 }}>{grid.year}</div>
      </div>
      <div style={{ position: "absolute", left: 130, right: 130, top: 740, display: "grid", gridTemplateColumns: "repeat(7, 1fr)", rowGap: 22, textAlign: "center", fontSize: 54, ...reveal(frame, 10, 20, 24) }}>
        {WEEKDAYS[lang].map(day => <div key={day} style={{ fontSize: 38, opacity: 0.6, letterSpacing: "0.08em" }}>{day}</div>)}
        {grid.cells.map((cell, i) => (
          <div key={i} style={{ position: "relative", height: 100, display: "grid", placeItems: "center" }}>
            {cell === grid.day ? <div style={{ position: "absolute", width: 112, height: 112, borderRadius: "50%", background: design.ink, transform: `scale(${pop})` }} /> : null}
            <span style={{ position: "relative", color: cell === grid.day ? design.paper : design.ink }}>{cell ?? ""}</span>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 300, textAlign: "center", fontSize: 76, letterSpacing: "0.12em", ...reveal(frame, 50) }}>{props.time ? `${props.time}` : ""}</div>
    </Stage>
  );
}

/** Место проведения. */
export function VenueScene({ props, design }: SceneProps) {
  const frame = useCurrentFrame();
  const label = pick(props.lang, PLACE_LABEL);
  return (
    <Stage design={design}>
      <Border color={design.accent} />
      <div style={{ position: "absolute", left: 120, right: 120, top: 520, display: "grid", gap: 46, textAlign: "center" }}>
        <div style={{ fontSize: 46, letterSpacing: "0.25em", textTransform: "uppercase", ...reveal(frame, 0) }}>{label.join(" · ")}</div>
        <div style={{ width: 160, height: 2, background: design.accent, margin: "0 auto", ...reveal(frame, 8, 14, 0) }} />
        {props.venue ? <div style={{ fontFamily: SCRIPT, fontSize: fitSize(props.venue, 820, 96, SCRIPT), lineHeight: 1.2, ...reveal(frame, 16) }}>{props.venue}</div> : null}
        {props.address ? <div style={{ fontSize: 56, fontStyle: "italic", ...reveal(frame, 28) }}>{props.address}</div> : null}
        {props.time ? <div style={{ fontSize: 64, letterSpacing: "0.1em", ...reveal(frame, 40) }}>{props.time}</div> : null}
      </div>
      <Decor src={design.decor} frame={frame} />
    </Stage>
  );
}

/** Финал: «Ждём вас!». */
export function FinalScene({ props, design }: SceneProps) {
  const frame = useCurrentFrame();
  const waiting = pick(props.lang, WAITING);
  return (
    <Stage design={design}>
      <Border color={design.accent} />
      <div style={{ position: "absolute", left: 100, right: 100, top: 560, display: "grid", gap: 60, textAlign: "center" }}>
        {waiting.map((line, i) => <div key={i} style={{ fontFamily: SCRIPT, fontSize: fitSize(line, 860, i === 0 ? 170 : 110, SCRIPT), ...reveal(frame, i * 10) }}>{line}</div>)}
        <div style={{ ...reveal(frame, 26) }}><Names props={props} frame={frame} design={design} maxSize={90} /></div>
        <div style={{ fontSize: 52, letterSpacing: "0.12em", ...reveal(frame, 40) }}>{formatDate(props)}</div>
      </div>
      <Decor src={design.decor} frame={frame} />
    </Stage>
  );
}

/** «12 июнь 2027» без `Intl`: Chromium на VPS может быть без нужной локали. */
export function formatDate(props: SceneProps["props"]): string {
  const [y, m, d] = props.date.split("-").map(Number);
  const months = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  const ky = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];
  return props.lang === "ru" ? `${d} ${months[m - 1]} ${y}` : `${y}-жыл, ${d}-${ky[m - 1]}`;
}

export const SCENES = { envelope: EnvelopeScene, hero: HeroScene, text: TextScene, photo: PhotoScene, calendar: CalendarScene, venue: VenueScene, final: FinalScene } as const;
