import { useState } from "react";
import { Award, Check, Copy, Lock, Sparkles } from "lucide-react";

import type { BadgeRecord, CertificationRecord } from "@/lib/types";
import type { ModuleProgressItem } from "@/src/components/profile/ModuleProgressCard";

type CertificatesAndBadgesProps = {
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

export function CertificatesAndBadges({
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

  const claimableModules = fallbackUnmappedCerts
    ? []
    : moduleProgress.filter(
        (m) =>
          m.lessons.length > 0 &&
          m.done >= m.lessons.length &&
          !certifiedSlugs.has(m.slug) &&
          !certifiedSlugs.has(m.id),
      );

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

  return (
    <div id="certifications-section" className="grid scroll-mt-24 gap-6 lg:grid-cols-2">
      {/* Certificates */}
      <section className="rounded-[24px] border-2 border-[#e5e7eb] border-b-4 bg-white p-5 sm:p-6 dark:border-border dark:bg-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#1f2430] dark:text-foreground">
              <Award className="size-4.5 text-[#58cc02]" aria-hidden="true" />
              Certificates
            </h2>
            <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">
              Earned for completing every lesson in a module.
            </p>
          </div>
          <span className="rounded-full bg-[#eefbe3] px-3 py-1 text-[12px] font-extrabold text-[#2b6b00] dark:bg-emerald-500/15 dark:text-emerald-300">
            {certifications.length} earned
          </span>
        </div>

        <div className="mt-5 space-y-3">
          {claimableModules.map((mod) => (
            <div
              key={mod.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border-2 border-dashed border-[#58cc02] bg-[#eefbe3]/70 p-4 dark:bg-emerald-500/10"
            >
              <div className="min-w-0">
                <p className="truncate text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                  {mod.title}
                </p>
                <p className="text-[12px] font-semibold text-[#2b6b00] dark:text-emerald-300">
                  100% complete — ready to claim!
                </p>
              </div>
              <button
                type="button"
                disabled={claimingModuleSlug === mod.slug}
                onClick={() => onClaimCertificate(mod.slug)}
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[12px] border-b-4 border-[#46a302] bg-[#58cc02] px-4 text-[13px] font-extrabold text-[#173a00] transition-all duration-150 hover:bg-[#61d800] active:translate-y-[2px] active:border-b-2 disabled:opacity-60"
              >
                {claimingModuleSlug === mod.slug
                  ? "Claiming…"
                  : "Claim certificate"}
              </button>
            </div>
          ))}

          {certifications.length === 0 && claimableModules.length === 0 ? (
            <div className="rounded-[16px] border-2 border-dashed border-border py-10 text-center text-muted-foreground">
              <Award className="mx-auto size-9 opacity-40" />
              <p className="mt-2 text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                No certificates yet
              </p>
              <p className="mt-0.5 text-[12px] font-semibold">
                Finish all lessons in any module to unlock your first certificate.
              </p>
            </div>
          ) : (
            certifications.map((cert) => {
              const isCopied = copiedCode === cert.certificate_code;
              return (
                <div
                  key={cert.id}
                  className="flex items-center gap-3 rounded-[16px] border-2 border-[#e5e7eb] bg-[#f6f7f9]/70 p-3.5 dark:border-border dark:bg-secondary/35"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#58cc02] text-[14px] font-extrabold text-[#173a00]">
                    {cert.certificate_code.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-extrabold text-[#1f2430] dark:text-foreground">
                      {moduleTitleById.get(cert.module_id) ??
                        `Module ${cert.module_id.slice(0, 8)}`}
                    </p>
                    <p className="truncate font-mono text-[11px] font-medium text-muted-foreground">
                      {cert.certificate_code}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyCode(cert.certificate_code)}
                    className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-[#e5e7eb] bg-white px-3 text-[12px] font-extrabold text-[#1f2430] transition-colors hover:border-[#58cc02] dark:border-border dark:bg-card dark:text-foreground"
                  >
                    {isCopied ? (
                      <>
                        <Check className="size-3.5 text-[#58cc02]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" />
                        Copy code
                      </>
                    )}
                  </button>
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
    </div>
  );
}
