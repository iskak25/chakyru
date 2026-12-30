"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Check, Eye, Heart, Link2, Link2Off, MessageSquare, Pencil, Play, Share2, Trash2 } from "lucide-react";
import { SiteShell } from "@/components/SiteShell";
import { PageHeader } from "@/components/app/AppShell";
import { fetchTemplateAccess, type TemplateAccessResponse } from "@/lib/accessClient";
import { formatPrice } from "@/lib/i18n";
import { useI18n } from "@/lib/locale";
import { canEditTemplate, isAdminUser, ownsInvitation } from "@/lib/auth";
import { hasActivePro } from "@/lib/proAccess";
import { deleteInvitation, setInvitationLinkDisabled, getInvitations, getUser, openPaidInvitation, previewInvitation, startInvitation } from "@/lib/store";
import { useCatalog } from "@/lib/useCatalog";
import { getTemplatePhotos } from "@/lib/templatePhotos";
import { referenceWedding } from "@/lib/referenceWeddings";
import { getPinterestDesign } from "@/lib/pinterestTemplates";
import { restoredTemplateImage, templateImageSource } from "@/lib/templateImageSources";
import { TemplatePaperPreview } from "@/components/TemplatePaperPreview";
import { AnniversaryHero } from "@/components/AnniversaryHero";
import { getAnniversaryDesign } from "@/lib/anniversaryTemplates";
import anniversaryCss from "@/components/AnniversaryInvite.module.css";
import { GuestResponseLinks } from "@/components/GuestResponseLinks";
import { CorporateThumb } from "@/components/invite-families/Corporate";
import { TushooNavyThumb } from "@/components/invite-families/TushooNavy";
import { getCollectionDesign } from "@/lib/collectionTemplates";
import { CollectionPreview } from "@/components/CollectionInvite";

// FormatInvite (behind TemplateRenderer) statically pulls in every site-look renderer
// (Site3D, PinterestInvite, ThemedSiteInvite, FamilySiteInvite, PhotoInvite...) — that's
// a lot of code. Load it as a separate chunk, fetched only once the person actually
// asks to see the interactive preview (see `previewOpen` below), not on page load.
const TemplateRenderer = dynamic(
  () => import("@/components/TemplateRenderer").then((m) => m.TemplateRenderer),
  { ssr: false },
);

export default function TemplatePreviewPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { locale, t } = useI18n();
  const { templates } = useCatalog();
  const id = params.id;
  const template = templates.find((item) => item.id === id);
  const invitation = useMemo(() => (template ? previewInvitation(template.id) : null), [template]);
  const anniversary = invitation ? getAnniversaryDesign(invitation) : undefined;
  const collection = invitation ? getCollectionDesign(invitation) : undefined;
  const paperPreview = template?.id === "minimal-white" || (invitation && getPinterestDesign(invitation)?.key === "pearl");
  const [access, setAccess] = useState<TemplateAccessResponse | null>(null);
  const [mounted, setMounted] = useState(false);
  const [syncTick, setSyncTick] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [copiedShareId, setCopiedShareId] = useState<string | null>(null);
  // Ссылка на открытую страницу, где любой вводит имя гостя и получает именную ссылку.
  async function copyShareLink(id: string) {
    const url = `${window.location.origin}/share/${encodeURIComponent(id)}?lang=${locale}`;
    try { await navigator.clipboard.writeText(url); }
    catch { window.prompt(locale === "ru" ? "Скопируйте ссылку" : "Шилтемени көчүрүңүз", url); }
    setCopiedShareId(id);
    window.setTimeout(() => setCopiedShareId(current => current === id ? null : current), 2500);
  }
  // The interactive renderer (Site3D / PinterestInvite / ThemedSiteInvite / etc.) pulls in
  // a lot of code. Show a lightweight static photo first and only mount the real,
  // heavy renderer once the person actually asks to see it.
  const [previewOpen, setPreviewOpen] = useState(false);

  const previewPhoto = useMemo(() => {
    if (!template) return undefined;
    const photo = getTemplatePhotos(template.id).hero;
    const reference = referenceWedding({ templateId: template.id, copy: template.canvas?.copy });
    const pinterest = getPinterestDesign({ templateId: template.id, copy: template.canvas?.copy });
    const crop = pinterest?.photos.hero || reference?.photos.hero;
    const restored = restoredTemplateImage(crop);
    return restored?.source || templateImageSource(crop?.source || photo);
  }, [template]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      void fetchTemplateAccess(id).then((next) => {
        if (!cancelled) setAccess(next);
      });
    };
    load();
    const onSync = () => {
      load();
      setSyncTick((n) => n + 1);
    };
    window.addEventListener("chakyru-sync", onSync);
    return () => {
      cancelled = true;
      window.removeEventListener("chakyru-sync", onSync);
    };
  }, [id]);

  // getUser() reads localStorage, which is unavailable during SSR — gate on
  // `mounted` so the first client render matches the server render exactly
  // and React doesn't report a hydration mismatch.
  const user = mounted ? getUser() : null;
  const canEdit = mounted && Boolean(
    access?.allowed || canEditTemplate(user, id) || (template && user && template.priceSom <= 0),
  );
  const displayPrice = access?.price ?? template?.priceSom ?? 0;
  // Admin/pro accounts aren't limited to one invitation per template: `access.accessType`
  // (from the server, refreshed on every sync) is the source of truth once it has loaded,
  // with a local fallback so the button doesn't flash the single-invitation label first.
  const multiRole = access
    ? access.accessType === "admin" || access.accessType === "pro"
    : mounted && (isAdminUser(user) || hasActivePro(user));

  const myTemplateInvitations = useMemo(() => {
    if (!mounted || !template || !user || !multiRole) return [];
    void syncTick;
    return getInvitations().filter(
      (inv) => inv.templateId === template.id && inv.id !== "demo" && !inv.id.startsWith("preview-") && ownsInvitation(user, inv),
    );
  }, [mounted, template, user, multiRole, syncTick]);

  async function onEdit() {
    if (!template) return;
    const latest = await fetchTemplateAccess(template.id);
    const freshUser = getUser();
    const freshMultiRole = latest
      ? latest.accessType === "admin" || latest.accessType === "pro"
      : isAdminUser(freshUser) || hasActivePro(freshUser);
    if (latest?.allowed || canEditTemplate(freshUser, template.id)) {
      const started = freshMultiRole ? startInvitation(template.id) : latest?.allowed ? openPaidInvitation(template.id) : startInvitation(template.id);
      if ("invitation" in started) router.push(`/create/${started.invitation.id}?setup=1`);
      else router.push(started.href);
      return;
    }
    if (!freshUser || freshUser.auth !== "google") {
      router.push(`/login?google=1&next=${encodeURIComponent(`/templates/${template.id}`)}`);
      return;
    }
    // Editing is free: open the editor now, pay later to remove the demo mark and share the page.
    router.push(`/create/new?template=${encodeURIComponent(template.id)}`);
  }

  async function onToggleLink(invitationId: string, disable: boolean) {
    const msg = locale === "ru"
      ? "Отключить ссылку? Гости перестанут видеть приглашение, пока вы не включите её снова."
      : "Шилтемени өчүрөсүзбү? Кайра иштетмейинче конокторго чакыруу көрүнбөйт.";
    if (disable && !window.confirm(msg)) return;
    setTogglingId(invitationId);
    const ok = await setInvitationLinkDisabled(invitationId, disable);
    setTogglingId(null);
    if (!ok) window.alert(locale === "ru" ? "Не удалось изменить ссылку" : "Шилтемени өзгөртүү оңунан чыккан жок");
  }

  async function onDelete(invitationId: string) {
    const msg = locale === "ru"
      ? "Удалить это приглашение? Ответы и пожелания гостей будут потеряны безвозвратно."
      : "Бул чакырууну өчүрөсүзбү? Коноктордун жооптору жана каалоолору кайра жаралгыс жоголот.";
    if (!window.confirm(msg)) return;
    setDeletingId(invitationId);
    const ok = await deleteInvitation(invitationId);
    setDeletingId(null);
    if (!ok) {
      window.alert(locale === "ru" ? "Не удалось удалить приглашение" : "Чакырууну өчүрүү оңунан чыккан жок");
    }
  }

  if (!template || !invitation) {
    return (
      <SiteShell>
        <div className="py-24 text-center">
          <p className="text-sm text-ink-soft">{t.catalogEmpty}</p>
          <Link href="/templates" className="mt-6 inline-block text-[11px] uppercase tracking-[0.16em] underline">
            {t.nav.templates}
          </Link>
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <PageHeader
        eyebrow={t.preview}
        title={template.name[locale]}
        description={t.editor.tapHint}
      />

      <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div className="mx-auto w-full max-w-[430px] overflow-hidden rounded-[var(--radius-xl)] bg-white p-3 sm:p-4" style={{ boxShadow: "var(--shadow-soft)" }}>
          {previewOpen ? (
            <TemplateRenderer
              templateId={invitation.templateId}
              data={invitation}
              locale={locale}
              interactive
            />
          ) : (
            <div
              role="button"
              tabIndex={0}
              onClick={() => setPreviewOpen(true)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPreviewOpen(true); } }}
              className="group relative block cursor-pointer aspect-[3/5] w-full overflow-hidden rounded-[calc(var(--radius-xl)-8px)]"
            >
              {collection ? (
                <div className="pointer-events-none h-full w-full overflow-hidden"><CollectionPreview invitation={invitation} design={collection} locale={locale} /></div>
              ) : template.style.pageLayout === "corporate" ? (
                <div className="h-full w-full"><CorporateThumb name={template.canvas?.names || ""} theme={template.canvas?.copy?.["corp.theme"]} /></div>
              ) : template.style.pageLayout === "tushooNavy" ? (
                <TushooNavyThumb name={invitation.names} falcon={template.id === "amir-falcon"} burgundy={template.id === "tushoo-burgundy"} locale={locale} />
              ) : anniversary ? (
                <div className={`${anniversaryCss.root} ${anniversaryCss[anniversary.key]} ${anniversaryCss.preview}`} aria-hidden="true">
                  <AnniversaryHero invitation={invitation} design={anniversary} locale={locale} preview eager />
                </div>
              ) : paperPreview ? (
                <TemplatePaperPreview template={template} locale={locale} eager />
              ) : previewPhoto ? (
                <img src={previewPhoto} alt="" loading="eager" className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full bg-[#f3ede2]" />
              )}
              <div className="absolute inset-0 bg-black/10 transition group-hover:bg-black/25" />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/95 px-5 py-2.5 text-[11px] uppercase tracking-[0.14em] text-ink shadow-[0_6px_20px_rgba(0,0,0,0.18)]">
                  <Play size={14} />
                  {locale === "ru" ? "Смотреть приглашение" : "Чакырууну көрүү"}
                </span>
              </span>
            </div>
          )}
        </div>

        <div className="rounded-[var(--radius-xl)] border border-[var(--line)] bg-white p-6 sm:p-8">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--gold)]">
            {template.id === "amir-falcon" ? "Сүннөт той" : t.events[template.eventTypes[0] ?? "wedding"]}
          </p>
          <h2 className="font-serif mt-3 text-4xl tracking-[-0.03em]">{template.name[locale]}</h2>
          {canEdit ? <p className="mt-4 text-[15px] leading-7 text-ink-soft">{t.templateView.purchased}</p> : null}
          {!canEdit ? (
            <p className="mt-4 rounded-[12px] bg-black/[0.04] px-4 py-3 text-sm leading-6 text-ink">
              {locale === "ru"
                ? "Редактирование бесплатно. Страница без отметки «ДЕМО» и публичный доступ — после оплаты"
                : "Түзөтүү акысыз. «ДЕМО» белгисиз барак жана ачык жеткиликтүүлүк — төлөгөндөн кийин"}
            </p>
          ) : null}
          <p className="mt-6 font-serif text-3xl">{canEdit ? t.templateView.purchased : formatPrice(locale, displayPrice)}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void onEdit()}
              className="inline-flex h-11 items-center rounded-[12px] bg-espresso px-5 text-[11px] uppercase tracking-[0.14em] text-cream transition hover:opacity-90"
            >
              {canEdit && multiRole ? t.templateView.createInvitation : t.templateView.edit}
            </button>
            <button
              type="button"
              className="inline-flex h-11 items-center gap-2 rounded-[12px] border border-[var(--line)] px-5 text-[11px] uppercase tracking-[0.14em]"
            >
              <Heart size={14} />
              {locale === "ru" ? "В избранное" : "Тандалмаларга"}
            </button>
          </div>

          {canEdit && multiRole && (
            <div className="mt-8 space-y-3 border-t border-[var(--line)] pt-6">
              <p className="text-[11px] uppercase tracking-[0.14em] text-meta">{t.templateView.myInvitations}</p>
              {myTemplateInvitations.length === 0 ? (
                <p className="text-sm text-ink-soft">{t.templateView.myInvitationsEmpty}</p>
              ) : (
                <ul className="space-y-2">
                  {myTemplateInvitations.map((inv) => (
                    <li
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-3 rounded-[12px] border border-[var(--line)] px-4 py-3"
                    >
                      <div className="min-w-0 max-sm:w-full">
                        <p className="truncate text-sm text-ink">{inv.names || template.name[locale]}</p>
                        <p className="text-[12px] text-ink-soft">{inv.date || "—"}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 max-sm:w-full max-sm:justify-between">
                        <Link
                          href={`/i/${inv.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={locale === "ru" ? "Посмотреть" : "Көрүү"}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] text-ink-soft transition hover:text-ink"
                        >
                          <Eye size={14} />
                        </Link>
                        <Link
                          href={`/responses?invitation=${inv.id}`}
                          aria-label={locale === "ru" ? "Ответы и пожелания гостей" : "Коноктордун жооптору жана каалоолору"}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] text-ink-soft transition hover:text-ink"
                        >
                          <MessageSquare size={14} />
                        </Link>
                        <Link
                          href={`/create/${inv.id}`}
                          aria-label={t.templateView.edit}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] text-ink-soft transition hover:text-ink"
                        >
                          <Pencil size={14} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => void copyShareLink(inv.id)}
                          disabled={Boolean(inv.linkDisabled)}
                          aria-label={locale === "ru" ? "Копировать ссылку на страницу именных приглашений" : "Жеке чакыруулар барагынын шилтемесин көчүрүү"}
                          title={inv.linkDisabled ? (locale === "ru" ? "Сначала включите ссылку" : "Адегенде шилтемени иштетиңиз") : (copiedShareId === inv.id ? (locale === "ru" ? "Ссылка скопирована" : "Шилтеме көчүрүлдү") : (locale === "ru" ? "Скопировать ссылку на страницу именных приглашений" : "Жеке чакыруулар барагынын шилтемесин көчүрүү"))}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] text-ink-soft transition hover:text-ink disabled:opacity-50"
                        >
                          {copiedShareId === inv.id ? <Check size={14} /> : <Share2 size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => void onToggleLink(inv.id, !inv.linkDisabled)}
                          disabled={togglingId === inv.id}
                          aria-pressed={Boolean(inv.linkDisabled)}
                          aria-label={inv.linkDisabled ? (locale === "ru" ? "Включить ссылку" : "Шилтемени иштетүү") : (locale === "ru" ? "Отключить ссылку" : "Шилтемени өчүрүп коюу")}
                          title={inv.linkDisabled ? (locale === "ru" ? "Ссылка отключена. Включить" : "Шилтеме өчүрүлгөн. Иштетүү") : (locale === "ru" ? "Отключить ссылку" : "Шилтемени өчүрүп коюу")}
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition disabled:opacity-50 ${inv.linkDisabled ? "border-amber-300 text-amber-600" : "border-[var(--line)] text-ink-soft hover:text-ink"}`}
                        >
                          {inv.linkDisabled ? <Link2Off size={14} /> : <Link2 size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDelete(inv.id)}
                          disabled={deletingId === inv.id}
                          aria-label={locale === "ru" ? "Удалить" : "Өчүрүү"}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] text-ink-soft transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {canEdit && <GuestResponseLinks templateId={template.id} locale={locale} />}

          <div className="mt-10 space-y-3 border-t border-[var(--line)] pt-8">
            {[t.editor.music, t.editor.addGuest, t.editor.images, t.editor.map, "RSVP"].map((label) => (
              <div key={label} className="flex items-center justify-between text-sm">
                <span className="text-ink">{label}</span>
                <span className="text-[11px] uppercase tracking-[0.14em] text-meta">✓</span>
              </div>
            ))}
          </div>

          <Link href="/templates" className="mt-8 inline-block text-[11px] uppercase tracking-[0.14em] text-meta underline underline-offset-4">
            {t.nav.templates}
          </Link>
        </div>
      </div>
    </SiteShell>
  );
}
