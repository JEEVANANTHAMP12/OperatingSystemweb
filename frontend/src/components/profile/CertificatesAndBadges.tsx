import { useState } from "react";
import {
  Award,
  Check,
  Copy,
  Eye,
  Lock,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";

import { BrandLogoMark } from "@/components/brand-logo";
import type { BadgeRecord, CertificationRecord } from "@/lib/types";
import {
  CertificateShowcaseModal,
  type CertificateViewData,
} from "@/src/components/profile/CertificateShowcaseModal";
import type { ModuleProgressItem } from "@/src/components/profile/ModuleProgressCard";

type CertificatesAndBadgesProps = {
  learnerName?: string;
  certifications: CertificationRecord[];
  moduleProgress: ModuleProgressItem[];
  moduleTitleById: Map<string, string>;
  certifiedSlugs: Set<string>;
  fallbackUnmappedCerts: boolean;
  claimingModuleSlug: string | null;
  onClaimCertificate: (moduleSlug: string) => void;
  earnedBadges: BadgeRecord[];
  unearnedBadges: BadgeRecord[];
};

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function CertificatesAndBadges({
  learnerName,
  certifications,
  moduleProgress,
  moduleTitleById,
  certifiedSlugs,
  fallbackUnmappedCerts,
  claimingModuleSlug,
  onClaimCertificate,
  earnedBadges,
  unearnedBadges,
}: CertificatesAndBadgesProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [activeCertificate, setActiveCertificate] =
    useState<CertificateViewData | null>(null);

  const displayName = learnerName?.trim() || "OSLearn Scholar";

  const claimableModules = fallbackUnmappedCerts
    ? []
    : moduleProgress.filter(
        (m) =>
          m.lessons.length > 0 &&
          m.done >= m.lessons.length &&
          !certifiedSlugs.has(m.slug) &&
          !certifiedSlugs.has(m.id),
      );

  const totalModulesWithLessons = moduleProgress.filter(
    (m) => m.lessons.length > 0,
  ).length;
  const completedModulesCount = moduleProgress.filter(
    (m) => m.lessons.length > 0 && m.done >= m.lessons.length,
  ).length;
  const hasMasterCertificate =
    totalModulesWithLessons > 0 &&
    completedModulesCount >= totalModulesWithLessons;

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => {
        setCopiedCode((prev) => (prev === code ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard failures on restricted contexts.
    }
  }

  function openMasterCertificate() {
    setActiveCertificate({
      title: "Operating Systems Engineering Mastery",
      recipientName: displayName,
      certificateCode: `OSLEARN-MASTER-${completedModulesCount}M`,
      issuedAt:
        certifications[0]?.issued_at ?? new Date().toISOString(),
      isMaster: true,
    });
  }

  return (
    <div
      id="certifications-section"
      className="grid scroll-mt-24 gap-6 lg:grid-cols-2"
    >
      {/* Certificates */}
      <section className="rounded-[24px] border-2 border-[#e5e7eb] border-b-4 bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
              <Award className="size-4.5 text-[#58cc02]" aria-hidden="true" />
              Certificates
            </h2>
            <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">
              Interactive, downloadable credentials earned for completing modules.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-[#eefbe3] px-3 py-1 text-[12px] font-extrabold text-[#2b6b00] dark:bg-emerald-500/15 dark:text-emerald-300">
            {certifications.length} earned
          </span>
        </div>

        <div className="mt-5 space-y-3.5">
          {/* Grand Master Certificate (unlocked when all modules complete) */}
          {hasMasterCertificate ? (
            <div className="group relative overflow-hidden rounded-[20px] border-2 border-[#f5c451]/60 bg-gradient-to-br from-[#0c130f] via-[#131d16] to-[#090d0a] p-5 text-white shadow-lg">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-[#f5c451]/15 blur-2xl"
              />
              <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-[#f5c451]/50 bg-[#f5c451]/15 text-[#f5c451]">
                    <Trophy className="size-5" />
                  </div>
                  <div>
                    <p className="font-['JetBrains_Mono',monospace] text-[10px] font-bold uppercase tracking-[0.18em] text-[#f5c451]">
                      Master Credential · {completedModulesCount}/{totalModulesWithLessons} Modules
                    </p>
                    <p className="mt-0.5 text-[15px] font-extrabold text-white">
                      Operating Systems Engineering Mastery
                    </p>
                    <p className="text-[12px] font-semibold text-white/60">
                      Full curriculum completed — view or export your gold diploma.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openMasterCertificate}
                  className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border-b-4 border-[#c79522] bg-[#f5c451] px-4 text-[13px] font-extrabold text-[#241900] transition-all hover:bg-[#ffcf66] active:translate-y-[2px] active:border-b-2"
                >
                  <Eye className="size-4" />
                  View Diploma
                </button>
              </div>
            </div>
          ) : null}

          {/* Claimable Module Certificates */}
          {claimableModules.map((mod) => (
            <div
              key={mod.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border-2 border-dashed border-[#58cc02] bg-gradient-to-r from-[#eefbe3]/90 to-[#e3f9d0]/70 p-4 dark:from-emerald-500/15 dark:to-emerald-500/5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#58cc02]/20 text-[#2b6b00] dark:text-emerald-300">
                  <Sparkles className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                    {mod.title}
                  </p>
                  <p className="text-[12px] font-bold text-[#2b6b00] dark:text-emerald-300">
                    {mod.done}/{mod.lessons.length} lessons · 100% complete — ready to claim!
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={claimingModuleSlug === mod.slug}
                onClick={() => onClaimCertificate(mod.slug)}
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border-b-4 border-[#46a302] bg-[#58cc02] px-4 text-[13px] font-extrabold text-[#173a00] transition-all duration-150 hover:bg-[#61d800] active:translate-y-[2px] active:border-b-2 disabled:opacity-60"
              >
                <Award className="size-4" />
                {claimingModuleSlug === mod.slug
                  ? "Generating…"
                  : "Claim certificate"}
              </button>
            </div>
          ))}

          {/* Empty state */}
          {certifications.length === 0 &&
          claimableModules.length === 0 &&
          !hasMasterCertificate ? (
            <div className="rounded-[18px] border-2 border-dashed border-border py-10 text-center text-muted-foreground">
              <Award className="mx-auto size-9 opacity-40" />
              <p className="mt-2 text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                No certificates yet
              </p>
              <p className="mt-0.5 text-[12px] font-semibold">
                Finish all lessons in any module to unlock your verified diploma.
              </p>
            </div>
          ) : (
            certifications.map((cert) => {
              const isCopied = copiedCode === cert.certificate_code;
              const matchedModule = moduleProgress.find(
                (m) => m.id === cert.module_id || m.slug === cert.module_id,
              );
              const moduleTitle =
                moduleTitleById.get(cert.module_id) ??
                matchedModule?.title ??
                `Module ${cert.module_id.slice(0, 8)}`;
              const lessonsCount = matchedModule?.lessons.length;

              return (
                <div
                  key={cert.id}
                  className="group relative overflow-hidden rounded-[20px] border border-[#58cc02]/40 bg-gradient-to-br from-[#0a140f] via-[#0f1c16] to-[#09110d] p-4 text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#65dc0d]/70 hover:shadow-[0_14px_34px_-16px_rgba(88,204,2,0.5)]"
                >
                  {/* Subtle corner bracket */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-2.5 top-2.5 size-4 rounded-tl-[6px] border-l-2 border-t-2 border-[#58cc02]/60"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2.5 right-2.5 size-4 rounded-br-[6px] border-b-2 border-r-2 border-[#58cc02]/60"
                  />

                  <div className="relative z-10 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#58cc02]/35 bg-[#58cc02]/12">
                        <BrandLogoMark className="size-7" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[#74eb1f]">
                          <ShieldCheck className="size-3.5 shrink-0" />
                          <span className="font-['JetBrains_Mono',monospace] text-[10px] font-bold uppercase tracking-[0.14em]">
                            Verified · {formatShortDate(cert.issued_at)}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[15px] font-extrabold text-white">
                          {moduleTitle}
                        </p>
                        <p className="truncate font-['JetBrains_Mono',monospace] text-[11px] font-medium text-white/50">
                          ID: {cert.certificate_code}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveCertificate({
                            title: moduleTitle,
                            recipientName: displayName,
                            certificateCode: cert.certificate_code,
                            issuedAt: cert.issued_at,
                            lessonsCount,
                          })
                        }
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#58cc02] px-3.5 text-[12px] font-extrabold text-[#123000] transition-colors hover:bg-[#65dc0d]"
                      >
                        <Eye className="size-3.5" />
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyCode(cert.certificate_code)}
                        aria-label="Copy certificate ID"
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/20 bg-white/10 px-3 text-[12px] font-extrabold text-white transition-colors hover:bg-white/20"
                      >
                        {isCopied ? (
                          <>
                            <Check className="size-3.5 text-[#74eb1f]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="size-3.5" />
                            ID
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Badges */}
      <section className="rounded-[24px] border-2 border-[#e5e7eb] border-b-4 bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
              <Sparkles className="size-4.5 text-[#ffc800]" aria-hidden="true" />
              Badges
            </h2>
            <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">
              Milestones unlocked as you master operating systems.
            </p>
          </div>
          <span className="rounded-full bg-[#fff4d6] px-3 py-1 text-[12px] font-extrabold text-[#9a5b00] dark:bg-amber-500/15 dark:text-amber-300">
            {earnedBadges.length} / {earnedBadges.length + unearnedBadges.length}
          </span>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-[#2b6b00] dark:text-emerald-300">
              Earned ({earnedBadges.length})
            </p>
            {earnedBadges.length === 0 ? (
              <p className="rounded-[16px] border-2 border-dashed border-border py-6 text-center text-[13px] font-semibold text-muted-foreground">
                Complete your first lesson or challenge to earn a badge.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {earnedBadges.map((badge) => (
                  <div
                    key={badge.id}
                    className="flex flex-col items-center gap-2 rounded-[16px] border-2 border-[#cdeeb0] border-b-4 bg-[#eefbe3]/60 p-3.5 text-center dark:border-emerald-500/30 dark:bg-emerald-500/10"
                  >
                    <span className="text-3xl leading-none">{badge.icon}</span>
                    <p className="text-[13px] font-extrabold leading-tight text-[#1f2430] dark:text-foreground">
                      {badge.name}
                    </p>
                    {badge.description ? (
                      <p className="text-[11px] font-semibold leading-snug text-muted-foreground">
                        {badge.description}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>

          {unearnedBadges.length > 0 ? (
            <div>
              <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Locked ({unearnedBadges.length})
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {unearnedBadges.map((badge) => (
                  <div
                    key={badge.id}
                    className="flex flex-col items-center gap-2 rounded-[16px] border-2 border-dashed border-border bg-[#f6f7f9]/60 p-3.5 text-center opacity-75 dark:bg-secondary/20"
                  >
                    <div className="relative">
                      <span className="text-3xl leading-none grayscale opacity-60">
                        {badge.icon}
                      </span>
                      <Lock className="absolute -bottom-1 -right-2 size-3.5 rounded-full bg-white p-0.5 text-muted-foreground dark:bg-card" />
                    </div>
                    <p className="text-[13px] font-extrabold leading-tight text-muted-foreground">
                      {badge.name}
                    </p>
                    {badge.description ? (
                      <p className="text-[11px] font-semibold leading-snug text-muted-foreground/85">
                        {badge.description}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <CertificateShowcaseModal
        certificate={activeCertificate}
        onClose={() => setActiveCertificate(null)}
      />
    </div>
  );
}
