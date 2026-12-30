"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Toddler, type LimbKind } from "./Toddler";
import css from "./ProgramWave.module.css";

const W = 430;
const ROW = 178;
const LEFT = 118;
const RIGHT = 312;

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Линейные иконки пунктов: юрта (встреча), следы малыша (тушоо кесүү), дасторкон, торт. */
const ICONS: ReactNode[] = [
  <g key="yurt" {...stroke}><path d="M9 38 Q32 6 55 38" /><path d="M11 38 H53 V55 H11 Z" /><path d="M27 55 V45 Q32 40 37 45 V55" /><path d="M32 12 V7 M28 8 H36" /><path d="M11 46 H25 M39 46 H53" /></g>,
  <g key="feet" {...stroke} fill="currentColor"><path d="M18 30 C9 30 8 44 12 53 C15 59 25 58 26 50 C27 42 25 30 18 30 Z" /><circle cx="11" cy="23" r="3" /><circle cx="18" cy="20" r="3.2" /><circle cx="25" cy="22" r="2.8" /><path d="M44 12 C35 12 34 26 38 35 C41 41 51 40 52 32 C53 24 51 12 44 12 Z" /><circle cx="37" cy="6" r="2.8" /><circle cx="44" cy="3.5" r="3" /><circle cx="51" cy="6" r="2.6" /></g>,
  <g key="plate" {...stroke}><circle cx="32" cy="32" r="15" /><circle cx="32" cy="32" r="10" /><path d="M9 14 V28 M6 14 V24 Q6 28 9 28 Q12 28 12 24 V14 M9 28 V52" /><path d="M56 14 Q51 20 52 32 H56 V52" /></g>,
  <g key="cake" {...stroke}><path d="M14 52 H50 V42 H14 Z" /><path d="M19 42 V32 H45 V42" /><path d="M25 32 V23 H39 V32" /><path d="M14 47 Q20 51 26 47 T38 47 T50 47" /><path d="M32 23 V15" /><path d="M32 8 Q35 11 32 14 Q29 11 32 8 Z" /></g>,
];

/** Годовалый малыш в калпаке: руки в стороны для равновесия, шаги маленькие и неуверенные.
 *  --swing качает ножки и ручки, --wobble слегка раскачивает всю фигурку с боку на бок. */
const GAIT: Record<LimbKind, number> = { legA: 1, legB: -1, armA: 0.7, armB: -0.7 };
function Boy() {
  return <svg viewBox="0 0 48 72" aria-hidden="true">
    <ellipse cx="24" cy="68" rx="11" ry="2.2" fill="#00000040" />
    <Toddler
      limb={(kind, x, y) => ({ style: { transformOrigin: `${x}px ${y}px`, transform: `rotate(calc(var(--swing, 0deg) * ${GAIT[kind]}))` } })}
      body={{ style: { transformOrigin: "24px 66px", transform: "rotate(var(--wobble, 0deg))" } }}
    />
  </svg>;
}

export type WaveRow = { time: ReactNode; note: ReactNode };

/** Волнистая линия по пунктам программы: калпак едет по ней при прокрутке. */
export function ProgramWave({ rows }: { rows: WaveRow[] }) {
  const root = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const H = rows.length * ROW;
  const xs = rows.map((_, i) => (i % 2 === 0 ? RIGHT : LEFT));
  let d = `M${W / 2} 0 C${W / 2} ${ROW / 4} ${xs[0]} ${ROW / 4} ${xs[0]} ${ROW / 2}`;
  for (let i = 1; i < rows.length; i++) {
    const y1 = (i - 1) * ROW + ROW / 2, y2 = i * ROW + ROW / 2, mid = (y1 + y2) / 2;
    d += ` C${xs[i - 1]} ${mid} ${xs[i]} ${mid} ${xs[i]} ${y2}`;
  }
  const last = rows.length - 1;
  d += ` C${xs[last]} ${H - ROW / 4} ${W / 2} ${H - ROW / 4} ${W / 2} ${H}`;

  useEffect(() => {
    let frame = 0;
    const place = () => {
      frame = 0;
      const box = root.current, path = line.current, dot = marker.current;
      if (!box || !path || !dot) return;
      const rect = box.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (window.innerHeight * 0.55 - rect.top) / rect.height));
      const point = path.getPointAtLength(path.getTotalLength() * progress);
      // фаза зависит от пройденной длины, поэтому малыш шагает только пока прокручивают; шаги мелкие и редкие
      const phase = (path.getTotalLength() * progress) / 22;
      dot.style.setProperty("--swing", `${Math.sin(phase) * 11}deg`);
      dot.style.setProperty("--wobble", `${Math.sin(phase + Math.PI / 2) * 5}deg`);
      dot.style.left = `${(point.x / W) * 100}%`;
      dot.style.top = `${(point.y / H) * 100}%`;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(place); };
    place();
    // capture: приглашение может прокручиваться во вложенном контейнере редактора
    document.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    return () => {
      document.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [H]);

  return <div ref={root} className={css.wave} style={{ height: H }}>
    <svg className={css.line} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <path ref={line} d={d} fill="none" stroke="currentColor" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
    </svg>
    <div ref={marker} className={css.marker} aria-hidden="true"><Boy /></div>
    {rows.map((row, i) => <div key={i} className={`${css.row} ${i % 2 === 0 ? css.onLeft : css.onRight}`} style={{ top: i * ROW, height: ROW }}>
      <div className={css.head}>
        <svg viewBox="0 0 64 64" className={css.icon} aria-hidden="true">{ICONS[i % ICONS.length]}</svg>
        <span className={css.time}>{row.time}</span>
      </div>
      <p className={css.note}>{row.note}</p>
    </div>)}
  </div>;
}
