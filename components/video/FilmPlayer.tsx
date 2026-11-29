"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { createFilm, loadFilmFonts, type Assets, type Film, type Offsets, type OrderData, type VideoTemplate } from "@/lib/video-engine";
import css from "./FilmPlayer.module.css";

export type FilmPlayerHandle = { seek(ms: number): void; play(): void; pause(): void };

/** Превью рендерится в 720×1280; на слабых телефонах (мало ядер или < 24 к/с на первых 30 кадрах) — в 540×960. */
const SIZES = { high: { width: 720, height: 1280 }, low: { width: 540, height: 960 } } as const;
const SAMPLE_FRAMES = 30;
/** Расхождение звука и часов плеера больше этого подтягиваем. */
const DRIFT_MS = 80;

const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

export function FilmPlayer({ template, order, assets = {}, offsets, watermark = true, musicUrl, musicStartMs = 0, locale = "ru", handleRef }: {
  template: VideoTemplate; order: OrderData; assets?: Assets; offsets?: Offsets; watermark?: boolean;
  musicUrl?: string; musicStartMs?: number; locale?: string; handleRef?: Ref<FilmPlayerHandle>;
}) {
  const ru = locale === "ru";
  const canvas = useRef<HTMLCanvasElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const film = useRef<Film | null>(null);
  const time = useRef(0);
  const wall = useRef({ start: 0, from: 0 });
  const [now, setNow] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [quality, setQuality] = useState<keyof typeof SIZES>(() => typeof navigator !== "undefined" && (navigator.hardwareConcurrency || 8) <= 4 ? "low" : "high");
  const duration = template.durationMs;

  const draw = useCallback((ms: number) => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx && film.current) film.current.renderFrame(ms, ctx);
  }, []);

  // Плёнка пересоздаётся при смене данных; шрифты грузятся до первого кадра.
  useEffect(() => {
    let cancelled = false;
    const size = SIZES[quality];
    void loadFilmFonts(template).catch(() => {}).then(() => {
      if (cancelled || !canvas.current) return;
      film.current?.dispose();
      film.current = createFilm(template, order, assets, { ...size, watermark, offsets });
      draw(time.current);
    });
    return () => { cancelled = true; };
  }, [template, order, assets, offsets, watermark, quality, draw]);

  const syncAudio = useCallback((ms: number, hard: boolean) => {
    const el = audio.current;
    if (!el || !musicUrl) return;
    const target = (musicStartMs + ms) / 1000;
    if (hard || Math.abs(el.currentTime - target) * 1000 > DRIFT_MS) el.currentTime = target;
    const { fadeInMs, fadeOutMs } = template.music;
    el.volume = Math.max(0, Math.min(1, fadeInMs > 0 ? ms / fadeInMs : 1, fadeOutMs > 0 ? (duration - ms) / fadeOutMs : 1));
  }, [musicUrl, musicStartMs, template.music, duration]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0, last = performance.now(), sampled = 0, total = 0;
    const tick = (stamp: number) => {
      const ms = Math.min(duration, wall.current.from + (stamp - wall.current.start));
      time.current = ms;
      draw(ms);
      setNow(ms);
      syncAudio(ms, false);
      if (sampled < SAMPLE_FRAMES) {
        total += stamp - last; sampled++;
        if (sampled === SAMPLE_FRAMES && total / sampled > 1000 / 24) setQuality("low");
      }
      last = stamp;
      if (ms >= duration) { audio.current?.pause(); setPlaying(false); return; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration, draw, syncAudio]);

  const play = useCallback(() => {
    const from = time.current >= duration - 50 ? 0 : time.current;
    time.current = from;
    wall.current = { start: performance.now(), from };
    syncAudio(from, true);
    void audio.current?.play().catch(() => {});
    setPlaying(true);
  }, [duration, syncAudio]);
  const pause = useCallback(() => { audio.current?.pause(); setPlaying(false); }, []);
  const seek = useCallback((ms: number) => {
    const next = Math.max(0, Math.min(duration, ms));
    time.current = next;
    wall.current = { start: performance.now(), from: next };
    setNow(next);
    draw(next);
    syncAudio(next, true);
  }, [duration, draw, syncAudio]);
  useImperativeHandle(handleRef, () => ({ seek, play, pause }), [seek, play, pause]);

  const size = SIZES[quality];
  return <div className={css.player}>
    <div className={css.phone}>
      <canvas ref={canvas} className={css.canvas} width={size.width} height={size.height} role="img" aria-label={ru ? "Превью видеоприглашения" : "Видеочакыруунун алдын ала көрүнүшү"} />
    </div>
    {musicUrl && <audio ref={audio} src={musicUrl} preload="auto" muted={muted} />}
    <div className={css.bar}>
      <button type="button" onClick={playing ? pause : play} aria-label={playing ? (ru ? "Пауза" : "Токтотуу") : (ru ? "Играть" : "Ойнотуу")}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
      <input type="range" min={0} max={duration} step={10} value={now} onChange={event => seek(Number(event.target.value))} aria-label={ru ? "Перемотка" : "Артка/алдыга"} />
      <span className={css.time}>{clock(now)} / {clock(duration)}</span>
      {musicUrl && <button type="button" onClick={() => setMuted(value => !value)} aria-pressed={muted} aria-label={muted ? (ru ? "Включить звук" : "Үнүн күйгүзүү") : (ru ? "Выключить звук" : "Үнүн өчүрүү")}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>}
    </div>
  </div>;
}
