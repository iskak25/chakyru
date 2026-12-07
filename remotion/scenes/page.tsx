import type { CSSProperties, ReactNode } from "react";
import { Img, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { SCRIPT, SERIF } from "../fonts";
import type { PageContent, PageSection } from "../props";
import { Stage, assetSrc, fitSize, reveal, type SceneProps } from "./kit";

/** Сцены блоков страницы приглашения. Тексты и порядок приходят готовыми из `pageContent`, здесь только вид и движение. */
type Props = SceneProps & { page: PageContent };
type Of<T extends PageSection["type"]> = Props & { section: Extract<PageSection, { type: T }> };

const fade = "linear-gradient(to bottom, transparent, #000 38%)";

function Decor({ src, frame, height = 480 }: { src?: string; frame: number; height?: number }) {
  if (!src) return null;
  return <Img src={assetSrc(src)} style={{ position: "absolute", left: 0, right: 0, bottom: 0, width: "100%", height, objectFit: "cover", objectPosition: "50% 100%", WebkitMaskImage: fade, maskImage: fade, ...reveal(frame, 10, 30, 50) }} />;
}

function Heading({ text, frame, from = 0, size = 74, color }: { text: string; frame: number; from?: number; size?: number; color?: string }) {
  if (!text) return null;
  return <div style={{ fontSize: size, lineHeight: 1.12, textAlign: "center", color, ...reveal(frame, from) }}>{text}</div>;
}

const Rule = ({ frame, from, color }: { frame: number; from: number; color: string }) => (
  <div style={{ width: 150, height: 3, background: color, margin: "0 auto", opacity: 0.7, ...reveal(frame, from, 18, 0) }} />
);

function Column({ children, top = 0, gap = 44, style }: { children: ReactNode; top?: number; gap?: number; style?: CSSProperties }) {
  return <div style={{ position: "absolute", left: 110, right: 110, top, display: "grid", gap, justifyItems: "center", ...style }}>{children}</div>;
}

function PhotoFrame({ src, frame, width, height, radius, from = 4, color }: { src: string; frame: number; width: number; height: number; radius: string; from?: number; color: string }) {
  const { durationInFrames } = useVideoConfig();
  const zoom = interpolate(frame, [0, durationInFrames], [1.04, 1.16], { extrapolateRight: "clamp" });
  return (
    <div style={{ width, height, borderRadius: radius, overflow: "hidden", border: `4px solid ${color}`, boxShadow: "0 24px 60px #0003", ...reveal(frame, from, 26, 40) }}>
      <Img src={assetSrc(src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 35%", transform: `scale(${zoom})` }} />
    </div>
  );
}

/** Снимок во весь экран; если у шаблона он вырезан из общего файла, показываем только вырезку. */
function CoverPhoto({ page, frame }: { page: PageContent; frame: number }) {
  const { durationInFrames } = useVideoConfig();
  const zoom = interpolate(frame, [0, durationInFrames], [1, 1.08], { extrapolateRight: "clamp" });
  const crop = page.heroCrop;
  const W = 1080, H = 1920;
  const scale = crop ? Math.max(W / crop.w, H / crop.h) : 1;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", transform: `scale(${zoom})` }}>
      {crop
        ? <Img src={assetSrc(page.heroPhoto!)} style={{ position: "absolute", width: crop.width * scale, height: crop.height * scale, left: -crop.x * scale - (crop.w * scale - W) / 2, top: -crop.y * scale - (crop.h * scale - H) / 2, maxWidth: "none" }} />
        : <Img src={assetSrc(page.heroPhoto!)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
    </div>
  );
}

function CoverHeroScene({ page, design }: Props) {
  const frame = useCurrentFrame();
  const size = fitSize(page.names || " ", 880, 150, SCRIPT);
  return (
    <Stage design={design}>
      <CoverPhoto page={page} frame={frame} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, #fff9 0%, #fff0 45%, #fff0 100%)" }} />
      <Column top={190} gap={34}>
        {page.kicker ? <div style={{ fontSize: 36, letterSpacing: "0.34em", textAlign: "center", ...reveal(frame, 0) }}>{page.kicker}</div> : null}
        {page.note ? <div style={{ fontFamily: SCRIPT, fontSize: 130, lineHeight: 1.05, textAlign: "center", ...reveal(frame, 14) }}>{page.note}</div> : null}
      </Column>
      <Column top={1060} gap={26}>
        {page.names ? <div style={{ fontFamily: SCRIPT, fontSize: size, lineHeight: 1.1, textAlign: "center", ...reveal(frame, 28) }}>{page.names}</div> : null}
        <div style={{ fontSize: 56, letterSpacing: "0.08em", textAlign: "center", ...reveal(frame, 42) }}>{page.dateLine}{page.time ? <span style={{ display: "block", fontSize: 44, marginTop: 6 }}>{page.time}</span> : null}</div>
      </Column>
    </Stage>
  );
}

export function PageHeroScene(props: Props) {
  return props.page.cover && props.page.heroPhoto ? <CoverHeroScene {...props} /> : <ArchHeroScene {...props} />;
}

function ArchHeroScene({ page, design }: Props) {
  const frame = useCurrentFrame();
  const size = fitSize(page.names || " ", 820, 150, SCRIPT);
  return (
    <Stage design={design}>
      {page.kicker ? <div style={{ position: "absolute", top: 130, left: 0, right: 0, textAlign: "center", fontSize: 44, letterSpacing: "0.38em", textTransform: "uppercase", ...reveal(frame, 0) }}>{page.kicker}</div> : null}
      {page.heroPhoto ? <div style={{ position: "absolute", top: 220, left: 160 }}><PhotoFrame src={page.heroPhoto} frame={frame} width={760} height={780} radius="380px 380px 28px 28px" color={design.accent} /></div> : null}
      <Column top={page.heroPhoto ? 1040 : 700} gap={20}>
        {page.names ? <div style={{ fontFamily: SCRIPT, fontSize: size, lineHeight: 1.1, textAlign: "center", ...reveal(frame, 18) }}>{page.names}</div> : null}
        {page.note ? <div style={{ fontSize: 50, fontStyle: "italic", textAlign: "center", ...reveal(frame, 30) }}>{page.note}</div> : null}
        <div style={{ fontSize: 68, letterSpacing: "0.12em", textAlign: "center", marginTop: 14, ...reveal(frame, 42) }}>{page.dateLine}{page.time ? <span style={{ display: "block", fontSize: 46, letterSpacing: "0.2em", marginTop: 6 }}>{page.time}</span> : null}</div>
      </Column>
      <Decor src={design.decor} frame={frame} height={380} />
    </Stage>
  );
}

export function IntroScene({ section, design }: Of<"intro">) {
  const frame = useCurrentFrame();
  const long = section.message.length > 180;
  return (
    <Stage design={design}>
      <Column top={420} gap={56}>
        <Heading text={section.title} frame={frame} size={84} />
        <Rule frame={frame} from={14} color={design.accent} />
        {section.message ? <div style={{ fontSize: long ? 50 : 58, lineHeight: 1.42, fontStyle: "italic", textAlign: "center", whiteSpace: "pre-line", ...reveal(frame, 22, 24, 30) }}>{section.message}</div> : null}
        {section.hosts ? <div style={{ fontFamily: SCRIPT, fontSize: 60, textAlign: "center", color: design.accent === design.ink ? design.ink : design.accent, ...reveal(frame, 44) }}>{section.hosts}</div> : null}
      </Column>
      <Decor src={design.decor} frame={frame} />
    </Stage>
  );
}

export function CalendarPageScene({ section, design }: Of<"calendar">) {
  const frame = useCurrentFrame();
  const cells: (number | null)[] = [...Array<null>(section.offset).fill(null), ...Array.from({ length: section.days }, (_, i) => i + 1)];
  const cell = 124;
  return (
    <Stage design={design}>
      <Column top={330} gap={50}>
        <Heading text={section.title} frame={frame} size={80} />
        <div style={{ fontSize: 62, letterSpacing: "0.14em", textTransform: "uppercase", ...reveal(frame, 12) }}>{section.month}</div>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(7, ${cell}px)`, rowGap: 6, ...reveal(frame, 20, 24, 30) }}>
          {section.weekdays.map(day => <div key={day} style={{ height: 80, display: "grid", placeItems: "center", fontSize: 34, letterSpacing: "0.1em", opacity: 0.7 }}>{day}</div>)}
          {cells.map((day, i) => day === section.today
            ? <div key={i} style={{ width: cell - 10, height: cell - 10, margin: 5, borderRadius: "50%", background: design.accent, color: design.paper, display: "grid", placeItems: "center", fontSize: 56, fontWeight: 600, transform: `scale(${interpolate(frame, [34, 52], [0.4, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})` }}>{day}</div>
            : <div key={i} style={{ height: cell, display: "grid", placeItems: "center", fontSize: 52 }}>{day ?? ""}</div>)}
        </div>
        {section.timeLabel ? <div style={{ fontSize: 60, letterSpacing: "0.08em", ...reveal(frame, 50) }}>{section.timeLabel}</div> : null}
      </Column>
    </Stage>
  );
}

export function LocationScene({ section, design }: Of<"location">) {
  const frame = useCurrentFrame();
  const venueSize = section.venue ? fitSize(section.venue, 860, 84, SERIF) : 0;
  return (
    <Stage design={design}>
      {section.photo ? <div style={{ position: "absolute", top: 150, left: 110 }}><PhotoFrame src={section.photo} frame={frame} width={860} height={640} radius="28px" color={design.accent} /></div> : null}
      <Column top={section.photo ? 880 : 640} gap={36}>
        <Heading text={section.title} frame={frame} from={10} size={64} color={design.accent === design.ink ? undefined : design.accent} />
        {section.venue ? <div style={{ fontSize: venueSize, lineHeight: 1.15, textAlign: "center", ...reveal(frame, 22) }}>{section.venue}</div> : null}
        {section.address ? <div style={{ fontSize: 52, lineHeight: 1.4, textAlign: "center", whiteSpace: "pre-line", ...reveal(frame, 34) }}>{section.address}</div> : null}
      </Column>
      <Decor src={design.decor} frame={frame} height={section.photo ? 380 : 480} />
    </Stage>
  );
}

export function ProgrammeScene({ section, design }: Of<"programme">) {
  const frame = useCurrentFrame();
  return (
    <Stage design={design}>
      <Column top={330} gap={40}>
        <Heading text={section.title} frame={frame} size={72} />
        <Rule frame={frame} from={12} color={design.accent} />
        <div style={{ width: "100%", display: "grid", gap: 0, marginTop: 30 }}>
          {section.rows.map((row, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "230px 1fr", alignItems: "center", gap: 30, padding: "40px 10px", borderBottom: i < section.rows.length - 1 ? `2px solid ${design.accent}55` : "none", ...reveal(frame, 20 + i * 12, 22, 30) }}>
              <div style={{ fontSize: 76, letterSpacing: "0.06em", color: design.accent === design.ink ? undefined : design.accent }}>{row.time}</div>
              <div>
                <div style={{ fontSize: 52, lineHeight: 1.25, fontStyle: "italic" }}>{row.item}</div>
                {row.note ? <div style={{ fontSize: 36, lineHeight: 1.3, opacity: 0.7, marginTop: 6 }}>{row.note}</div> : null}
              </div>
            </div>
          ))}
        </div>
      </Column>
    </Stage>
  );
}

export function DetailsScene({ section, design }: Of<"details">) {
  const frame = useCurrentFrame();
  const mix = (percent: number) => `color-mix(in srgb, ${design.ink} ${percent}%, ${design.paper})`;
  const swatches = section.swatches ?? [design.paper, mix(28), mix(60), design.ink];
  return (
    <Stage design={design}>
      <Column top={section.photo ? 170 : 520} gap={38}>
        <Heading text={section.title} frame={frame} size={72} />
        <div style={{ display: "flex", gap: 30, ...reveal(frame, 12) }}>{swatches.map((color, i) => <div key={i} style={{ width: 104, height: 104, borderRadius: "50%", background: color, border: `3px solid ${design.accent}` }} />)}</div>
        {section.note ? <div style={{ fontSize: 50, lineHeight: 1.4, fontStyle: "italic", textAlign: "center", ...reveal(frame, 24) }}>{section.note}</div> : null}
        {section.photo ? <PhotoFrame src={section.photo} frame={frame} width={700} height={660} radius="350px 350px 28px 28px" from={32} color={design.accent} /> : null}
      </Column>
    </Stage>
  );
}

export function RsvpScene({ section, design }: Of<"rsvp">) {
  const frame = useCurrentFrame();
  return (
    <Stage design={design}>
      <Column top={640} gap={50}>
        <Heading text={section.title} frame={frame} size={84} />
        <Rule frame={frame} from={14} color={design.accent} />
        {section.note ? <div style={{ fontSize: 56, lineHeight: 1.4, fontStyle: "italic", textAlign: "center", ...reveal(frame, 24) }}>{section.note}</div> : null}
      </Column>
      <Decor src={design.decor} frame={frame} />
    </Stage>
  );
}

export function ClosingScene({ section, design }: Of<"closing">) {
  const frame = useCurrentFrame();
  const size = fitSize(section.names || " ", 820, 130, SCRIPT);
  return (
    <Stage design={design}>
      <Column top={640} gap={44}>
        <div style={{ fontFamily: SCRIPT, fontSize: 96, textAlign: "center", color: design.accent, ...reveal(frame, 0) }}>{section.heading}</div>
        {section.names ? <div style={{ fontFamily: SCRIPT, fontSize: size, lineHeight: 1.1, textAlign: "center", ...reveal(frame, 14) }}>{section.names}</div> : null}
        <div style={{ fontSize: 110, color: design.accent, ...reveal(frame, 26) }}>♥</div>
        <div style={{ fontSize: 46, letterSpacing: "0.12em", ...reveal(frame, 38) }}>{section.date}</div>
      </Column>
    </Stage>
  );
}
