import type { CSSProperties } from "react";

export type LimbKind = "legA" | "legB" | "armA" | "armB";
type Props = { className?: string; style?: CSSProperties };

/** Годовалый малыш анфас в системе координат 48×72, ступни на y=66.
 *  Пропорции младенческие: огромная круглая голова, крупные глаза ниже середины лица, пухлые щёки,
 *  низкая шапочка-калпак, короткое круглое тельце и коротенькие ножки.
 *  Как качаются ручки и ножки, решает вызывающий: для дорожки это CSS-переменные, для истории — классы. */
export function Toddler({ limb, body }: { limb: (kind: LimbKind, x: number, y: number) => Props; body: Props }) {
  return <g {...body} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
    <g {...limb("legA", 19.5, 57)}><path d="M19.5 57 V63" strokeWidth="7" /><ellipse cx="19.5" cy="65.4" rx="5.2" ry="2.5" fill="currentColor" strokeWidth="1" /></g>
    <g {...limb("legB", 28.5, 57)}><path d="M28.5 57 V63" strokeWidth="7" /><ellipse cx="28.5" cy="65.4" rx="5.2" ry="2.5" fill="currentColor" strokeWidth="1" /></g>
    <g {...limb("armB", 16.5, 48)}><path d="M16.5 48 L9.5 43" strokeWidth="4.8" /><circle cx="8.6" cy="42.2" r="3" fill="#f6ead3" strokeWidth="0" /></g>
    <g {...limb("armA", 31.5, 48)}><path d="M31.5 48 L38.5 43" strokeWidth="4.8" /><circle cx="39.4" cy="42.2" r="3" fill="#f6ead3" strokeWidth="0" /></g>
    <path d="M15.5 45 Q24 42 32.5 45 L34.5 58.5 Q24 62 13.5 58.5 Z" fill="currentColor" strokeWidth="2" />
    <path d="M24 46 V58" stroke="#4a0f1e" strokeWidth="1.1" opacity=".7" />
    <circle cx="24" cy="29" r="14.5" fill="#f6ead3" strokeWidth="0" />
    <circle cx="9.6" cy="31" r="2.6" fill="#f6ead3" strokeWidth="0" /><circle cx="38.4" cy="31" r="2.6" fill="#f6ead3" strokeWidth="0" />
    <circle cx="18.6" cy="32" r="2" fill="#4a0f1e" stroke="none" /><circle cx="29.4" cy="32" r="2" fill="#4a0f1e" stroke="none" />
    <circle cx="18" cy="31.3" r=".7" fill="#fff" stroke="none" /><circle cx="28.8" cy="31.3" r=".7" fill="#fff" stroke="none" />
    <circle cx="14.2" cy="36.2" r="3.2" fill="#e3a58f" stroke="none" opacity=".75" /><circle cx="33.8" cy="36.2" r="3.2" fill="#e3a58f" stroke="none" opacity=".75" />
    <circle cx="24" cy="34.6" r=".9" fill="#d9a98f" stroke="none" />
    <path d="M21.2 37.6 Q24 40.2 26.8 37.6" fill="none" stroke="#4a0f1e" strokeWidth="1.1" />
    <path d="M12.5 23 Q12.5 11.5 24 11.5 Q35.5 11.5 35.5 23 Z" fill="#f6ead3" strokeWidth="1.5" />
    <path d="M11.5 22.4 H36.5 V26 Q24 28 11.5 26 Z" fill="currentColor" strokeWidth="1" />
    <path d="M24 14.4 Q21.4 17 24 19.6 Q26.6 17 24 14.4 Z" fill="none" strokeWidth="1" />
  </g>;
}
