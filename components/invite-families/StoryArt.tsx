import type { CSSProperties, ReactNode } from "react";
import { Toddler, type LimbKind } from "./Toddler";
import css from "./StoryArt.module.css";

const SPARK = "M0 -5 L1.4 -1.4 L5 0 L1.4 1.4 L0 5 L-1.4 1.4 L-5 0 L-1.4 -1.4Z";
const SKIN = "#f6ead3", FAR = "#d9c7a6", INK = "#4a0f1e", BLUSH = "#e3a58f";

/** Голова малыша анфас: центр (0,0), радиус 22, плечики снизу. Рот рисует вызывающий. */
function Face({ children }: { children?: ReactNode }) {
  return <>
    <path d="M-19 30 Q-19 17 0 17 Q19 17 19 30 V38 H-19 Z" fill="currentColor" />
    <circle cx="-22" cy="4" r="4" fill={SKIN} /><circle cx="22" cy="4" r="4" fill={SKIN} />
    <circle r="22" fill={SKIN} />
    <path d="M-18.5 -9 Q-18.5 -25 0 -25 Q18.5 -25 18.5 -9 Z" fill={SKIN} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M-20.5 -9.5 H20.5 V-4.5 Q0 -1.5 -20.5 -4.5 Z" fill="currentColor" />
    <path d="M0 -21 Q-3.4 -17.5 0 -14 Q3.4 -17.5 0 -21 Z" fill="none" stroke="currentColor" strokeWidth="1.1" />
    <g className={css.eyes}><circle cx="-9" cy="7" r="3.1" fill={INK} /><circle cx="9" cy="7" r="3.1" fill={INK} /><circle cx="-10" cy="6" r="1" fill="#fff" /><circle cx="8" cy="6" r="1" fill="#fff" /></g>
    <circle cx="-15" cy="14" r="4.6" fill={BLUSH} opacity=".75" className={css.cheek} /><circle cx="15" cy="14" r="4.6" fill={BLUSH} opacity=".75" className={css.cheek} />
    <circle cx="0" cy="11.5" r="1.3" fill="#d9a98f" />
    {children}
  </>;
}

/** Ползёт на четвереньках, лицом вправо: ручки прямые и стоят на ладошках, ножки согнуты в коленях,
 *  голень лежит на земле, голова крупная и поднята. Дальняя рука и нога чуть темнее и качаются в противофазе. */
function Crawler() {
  const arm = (x: number, color: string, cls: string) => <g className={`${css.limb} ${cls}`} style={{ transformOrigin: "44px 51px" }}>
    <path d={`M44 51 L${x} 66`} stroke={color} strokeWidth="5.6" fill="none" />
    <ellipse cx={x + 2.5} cy="68.4" rx="4.4" ry="2.2" fill={color} stroke="none" />
  </g>;
  const leg = (dx: number, color: string, cls: string) => <g className={`${css.limb} ${cls}`} style={{ transformOrigin: `${25 + dx}px 57px` }}>
    <path d={`M${25 + dx} 57 L${33 + dx} 66 L${18 + dx} 68.4`} stroke={color} strokeWidth="6" fill="none" />
    <ellipse cx={16 + dx} cy="68.2" rx="3.2" ry="2.3" fill={color} stroke="none" />
  </g>;
  return <g strokeLinecap="round" strokeLinejoin="round">
    {arm(40, FAR, css.armB)}{leg(5, FAR, css.legB)}
    <path d="M28 55 L42 50" stroke="currentColor" strokeWidth="14" fill="none" />
    {leg(0, SKIN, css.legA)}{arm(49, SKIN, css.armA)}
    <circle cx="48" cy="36" r="3" fill={SKIN} />
    <circle cx="57" cy="34" r="14.5" fill={SKIN} />
    <g transform="translate(0 -1) rotate(6 57 28)"><path d="M45.5 29 Q45.5 17.5 57 17.5 Q68.5 17.5 68.5 29 Z" fill={SKIN} stroke="currentColor" strokeWidth="1.4" />
      <path d="M44.5 28.4 H69.5 V32 Q57 34 44.5 32 Z" fill="currentColor" stroke="none" /></g>
    <circle cx="63.5" cy="37.4" r="2.1" fill={INK} /><circle cx="62.8" cy="36.6" r=".7" fill="#fff" />
    <circle cx="60.2" cy="42" r="3" fill={BLUSH} opacity=".75" /><circle cx="66.8" cy="41.2" r=".9" fill="#d9a98f" />
    <path d="M62.6 43.6 Q65.3 45.6 67.8 43" fill="none" stroke={INK} strokeWidth="1.15" />
  </g>;
}

/** Тот же малыш, что идёт по дорожке программы, но ножки и ручки качаются CSS-классами. */
function Walker() {
  const limb = (kind: LimbKind, x: number, y: number) => ({ className: `${css.limb} ${css[kind]}`, style: { transformOrigin: `${x}px ${y}px` } });
  return <g transform="translate(18 14) scale(.9)"><Toddler limb={limb} body={{ className: css.wobble }} /></g>;
}

const delay = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

/** Одна сцена на весь блок истории: малыш по очереди смеётся, говорит «Апа», ползёт и идёт; цикл 8 с. */
export function StoryScene() {
  return <svg viewBox="0 0 80 80" className={css.art} aria-hidden="true">
    <g className={css.scene} style={delay(0)}>
      <g transform="translate(40 38) scale(.9)"><Face>
        <path d="M-9 17 Q0 27 9 17" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" className={css.smile} />
      </Face></g>
      <path d={SPARK} fill="currentColor" transform="translate(67 15)" className={`${css.spark} ${css.s1}`} />
      <path d={SPARK} fill="currentColor" transform="translate(13 20) scale(.7)" className={`${css.spark} ${css.s2}`} />
    </g>
    <g className={css.scene} style={delay(2)}>
      <g transform="translate(28 46) scale(.8)"><Face>
        <ellipse cx="0" cy="19" rx="4.2" ry="5" fill={INK} className={css.talk} />
      </Face></g>
      <g className={css.bubble}>
        <path d="M42 5 H72 Q78 5 78 11 V23 Q78 29 72 29 H53 L45 37 L46 29 H42 Q36 29 36 23 V11 Q36 5 42 5 Z" fill="currentColor" />
        <text x="57" y="21.5" textAnchor="middle" fontSize="13" fill={INK} style={{ fontFamily: "var(--font-cormorant), Georgia, serif", fontWeight: 600 }}>Апа</text>
      </g>
      <path d="M71 41 Q66 36 66 33 Q66 29 69 29 Q71 29 71 32 Q71 29 74 29 Q77 29 77 33 Q77 36 71 41 Z" fill="currentColor" className={css.heartUp} />
    </g>
    <g className={css.scene} style={delay(4)}>
      <path d="M4 70 H76" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 4" strokeLinecap="round" opacity=".7" />
      <g className={css.crawlMove}><Crawler /></g>
    </g>
    <g className={`${css.scene} ${css.sceneLast}`} style={delay(6)}>
      <path d="M4 70 H76" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 4" strokeLinecap="round" opacity=".7" />
      <g className={css.walkMove}><Walker /></g>
    </g>
  </svg>;
}
