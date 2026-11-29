"use client";
import { useMemo, useRef, useState } from "react";
import { FilmPlayer, type FilmPlayerHandle } from "@/components/video/FilmPlayer";
import { demoOrder, demoVideoTemplate } from "@/lib/video-templates/demo";
import type { Assets, OrderData } from "@/lib/video-engine";

/** Фото-заглушка, нарисованная прямо в холсте: проверяем слот фото без загрузки файлов. */
function samplePhoto() {
  const canvas = document.createElement("canvas");
  canvas.width = 800; canvas.height = 1000;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createLinearGradient(0, 0, 800, 1000);
  gradient.addColorStop(0, "#d9b77e"); gradient.addColorStop(1, "#5a2230");
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 800, 1000);
  ctx.fillStyle = "#fff6e6"; ctx.font = "700 90px Georgia"; ctx.textAlign = "center"; ctx.fillText("ФОТО", 400, 520);
  return canvas;
}

export function FilmReview() {
  const handle = useRef<FilmPlayerHandle>(null);
  const [kind, setKind] = useState("wedding");
  const [lang, setLang] = useState<OrderData["lang"]>("both");
  const [longNames, setLongNames] = useState(false);
  const [photo, setPhoto] = useState(false);
  const [watermark, setWatermark] = useState(true);
  const order = useMemo<OrderData>(() => kind === "jubilee"
    ? { ...demoOrder, kind, lang, name: longNames ? "Нурсултан Айкөкүл уулу" : "Асан", age: "60" }
    : { ...demoOrder, kind, lang, groom: longNames ? "Нурсултан" : "Азат", bride: longNames ? "Айкөкүл" : "Ай" }, [kind, lang, longNames]);
  const assets = useMemo<Assets>(() => photo ? { "photo:main": samplePhoto() } : {}, [photo]);
  return <main style={{ display: "grid", gap: 16, padding: 16, justifyItems: "center" }}>
    <nav aria-label="QA" style={{ display: "flex", flexWrap: "wrap", gap: 12, fontSize: 14 }}>
      <label>Вид <select value={kind} onChange={event => setKind(event.target.value)}><option>wedding</option><option>kyz-uzatuu</option><option>jubilee</option></select></label>
      <label>Язык <select value={lang} onChange={event => setLang(event.target.value as OrderData["lang"])}><option>both</option><option>ky</option><option>ru</option></select></label>
      <label><input type="checkbox" checked={longNames} onChange={event => setLongNames(event.target.checked)} /> Длинные имена</label>
      <label><input type="checkbox" checked={photo} onChange={event => setPhoto(event.target.checked)} /> Фото</label>
      <label><input type="checkbox" checked={watermark} onChange={event => setWatermark(event.target.checked)} /> Знак ДЕМО</label>
      <button type="button" onClick={() => handle.current?.seek(demoVideoTemplate.photoSlots[0].showAtMs)}>К фото-слоту</button>
    </nav>
    <FilmPlayer template={demoVideoTemplate} order={order} assets={assets} watermark={watermark} handleRef={handle} />
  </main>;
}
