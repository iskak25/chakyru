"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { SiteShell } from "@/components/SiteShell";
import { fromInvitation } from "@/remotion/fromInvitation";
import { useI18n } from "@/lib/locale";
import { useInviteHistory } from "@/lib/useInviteHistory";

const VideoPlayer = dynamic(() => import("@/components/video/VideoPlayer"), {
  ssr: false,
  loading: () => <div className="aspect-[9/16] w-full animate-pulse rounded-3xl bg-black/5" />,
});

export default function VideoPage() {
  const { invitationId } = useParams<{ invitationId: string }>();
  const { locale } = useI18n();
  const ru = locale === "ru";
  const { inv, ready } = useInviteHistory(invitationId);
  // Превью всегда со знаком «ДЕМО»: чистое видео решается только на сервере (фаза 5).
  const videoProps = useMemo(() => (inv ? fromInvitation(inv, { watermark: true, origin: typeof window === "undefined" ? undefined : window.location.origin }) : null), [inv]);

  return (
    <SiteShell footer={false}>
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-md flex-col gap-5 px-4 py-5">
        {videoProps ? (
          <>
            <div className="rounded-[2rem] border border-[var(--line)] bg-black/90 p-2 shadow-lg">
              <VideoPlayer videoProps={videoProps} />
            </div>
            <p className="text-center text-sm opacity-70">
              {ru ? "Это пробный просмотр со знаком «ДЕМО». Данные берутся из вашего приглашения." : "Бул «ДЕМО» белгиси бар сынак көрүнүш. Маалымат чакырууңуздан алынат."}
            </p>
            <div className="mt-auto grid gap-3">
              <button type="button" disabled className="min-h-12 rounded-xl bg-[var(--accent,#8a6a3b)] px-4 text-base font-medium text-white opacity-50">
                {ru ? "Получить видео (скоро)" : "Видеону алуу (жакында)"}
              </button>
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
