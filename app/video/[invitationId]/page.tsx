"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { SiteShell } from "@/components/SiteShell";
import { fromInvitation } from "@/remotion/fromInvitation";
import { useI18n } from "@/lib/locale";
import { youtubeId } from "@/lib/music";
import { useInviteHistory } from "@/lib/useInviteHistory";
import { VideoRequestError, requestVideoRender, videoDownloadUrl, videoRenderStatus, type RenderView, type VideoError } from "@/lib/videoClient";

const VideoPlayer = dynamic(() => import("@/components/video/VideoPlayer"), {
  ssr: false,
  loading: () => <div className="aspect-[9/16] w-full animate-pulse rounded-3xl bg-black/5" />,
});

export default function VideoPage() {
  const { invitationId } = useParams<{ invitationId: string }>();
  const { locale } = useI18n();
  const ru = locale === "ru";
  const { inv, ready } = useInviteHistory(invitationId);
  // Превью всегда со знаком «ДЕМО»: чистое видео решается только на сервере (оплаченный тариф).
  const videoProps = useMemo(() => (inv ? fromInvitation(inv, { watermark: true, origin: typeof window === "undefined" ? undefined : window.location.origin }) : null), [inv]);

  const [phase, setPhase] = useState<"idle" | "working" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<VideoError | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const start = useCallback(async () => {
    setError(null); setUrl(null); setProgress(0); setPhase("working");
    try {
      let render: RenderView = await requestVideoRender(invitationId);
      while (alive.current && !render.ready) {
        if (render.status === "failed") throw new VideoRequestError("failed");
        setProgress(render.progress);
        await new Promise(resolve => setTimeout(resolve, 3000));
        render = await videoRenderStatus(render.id);
      }
      if (!alive.current) return;
      setUrl(await videoDownloadUrl(render.id));
      setPhase("done");
    } catch (e) {
      if (!alive.current) return;
      setError(e instanceof VideoRequestError ? e.code : "unavailable");
      setPhase("idle");
    }
  }, [invitationId]);

  const errorText: Record<VideoError, [string, string]> = {
    auth: ["Войдите в аккаунт, чтобы получить видео.", "Видеону алуу үчүн аккаунтка кириңиз."],
    payment: ["Видео входит в оплаченный тариф. Оплатите приглашение, и видео без знака «ДЕМО» станет доступно.", "Видео төлөнгөн тарифке кирет. Чакырууну төлөңүз, «ДЕМО» белгисиз видео жеткиликтүү болот."],
    limit: ["Лимит бесплатных пересборок исчерпан.", "Акысыз кайра түзүү лимити бүттү."],
    failed: ["Не удалось собрать видео. Попробуйте ещё раз.", "Видео түзүлгөн жок. Кайра аракет кылыңыз."],
    unavailable: ["Сервис видео сейчас недоступен. Попробуйте позже.", "Видео кызматы азыр жеткиликсиз. Кийинчерээк аракет кылыңыз."],
  };

  return (
    <SiteShell footer={false}>
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-md flex-col gap-5 px-4 py-5">
        {videoProps ? (
          <>
            <div className="rounded-[2rem] border border-[var(--line)] bg-black/90 p-2 shadow-lg">
              <VideoPlayer videoProps={videoProps} />
            </div>
            <p className="text-center text-sm opacity-70">
              {ru ? "Это пробный просмотр со знаком «ДЕМО». В готовом видео после оплаты тарифа знака нет. Данные берутся из вашего приглашения." : "Бул «ДЕМО» белгиси бар сынак көрүнүш. Тариф төлөнгөндөн кийин даяр видеодо белги жок. Маалымат чакырууңуздан алынат."}
            </p>
            {inv?.musicUrl && youtubeId(inv.musicUrl) && inv.music !== false ? (
              <p role="note" className="rounded-xl border border-[var(--line)] px-4 py-3 text-center text-sm">
                {ru ? "Музыка с YouTube в видео не попадает, поэтому в нём играет стандартная мелодия сайта. Хотите свою: выберите трек из библиотеки или загрузите аудиофайл (mp3) в редакторе." : "YouTube музыкасы видеого кирбейт, ошондуктан анда сайттын стандарттык обону ойнойт. Өзүңүздүкүн кааласаңыз: редакторден китепканадан тандаңыз же аудио файл (mp3) жүктөңүз."}
              </p>
            ) : null}
            <div className="mt-auto grid gap-3">
              {error ? <p role="alert" className="text-center text-sm text-red-700">{errorText[error][ru ? 0 : 1]}</p> : null}
              {phase === "done" && url ? (
                <a href={url} download className="flex min-h-12 items-center justify-center rounded-xl bg-[var(--accent,#8a6a3b)] px-4 text-base font-medium text-white">
                  {ru ? "Скачать видео" : "Видеону жүктөө"}
                </a>
              ) : (
                <button type="button" onClick={start} disabled={phase === "working"} className="min-h-12 rounded-xl bg-[var(--accent,#8a6a3b)] px-4 text-base font-medium text-white disabled:opacity-60">
                  {phase === "working"
                    ? (ru ? `Собираем видео… ${Math.round(progress * 100)}%` : `Видео түзүлүүдө… ${Math.round(progress * 100)}%`)
                    : (ru ? "Получить видео" : "Видеону алуу")}
                </button>
              )}
              {error === "payment" ? (
                <Link href={`/create/${invitationId}`} className="flex min-h-12 items-center justify-center rounded-xl border border-[var(--line)] px-4 text-base font-medium">
                  {ru ? "Перейти к оплате" : "Төлөөгө өтүү"}
                </Link>
              ) : null}
              <Link href={`/create/${invitationId}`} className="flex min-h-12 items-center justify-center rounded-xl border border-[var(--line)] px-4 text-base font-medium">
                {ru ? "Изменить данные" : "Маалыматты өзгөртүү"}
              </Link>
            </div>
          </>
        ) : (
          <p className="m-auto text-center opacity-70">{ready ? (ru ? "Приглашение не найдено" : "Чакыруу табылган жок") : (ru ? "Загрузка…" : "Жүктөлүүдө…")}</p>
        )}
      </main>
    </SiteShell>
  );
}
