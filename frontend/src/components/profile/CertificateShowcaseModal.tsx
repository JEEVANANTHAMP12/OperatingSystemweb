import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Printer,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

import { BrandLogoMark } from "@/components/brand-logo";
import { cn } from "@/lib/utils";

export type CertificateViewData = {
  title: string;
  recipientName: string;
  certificateCode: string;
  issuedAt: string;
  lessonsCount?: number;
  isMaster?: boolean;
};

type CertificateShowcaseModalProps = {
  certificate: CertificateViewData | null;
  onClose: () => void;
};

function formatIssueDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function sanitizeFileName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

/**
 * Draws a crisp 1600×1040 high-DPI PNG diploma on an offscreen HTMLCanvasElement
 * with zero external dependencies (100% CSP-safe).
 */
function downloadCertificatePng(cert: CertificateViewData) {
  const width = 1600;
  const height = 1040;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isMaster = Boolean(cert.isMaster);
  const accent = isMaster ? "#f5c451" : "#58cc02";
  const accentSoft = isMaster ? "rgba(245,196,81,0.16)" : "rgba(88,204,2,0.14)";
  const accentLine = isMaster ? "rgba(245,196,81,0.55)" : "rgba(88,204,2,0.5)";

  // Deep obsidian-emerald gradient background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  if (isMaster) {
    bg.addColorStop(0, "#0b120e");
    bg.addColorStop(0.5, "#111b15");
    bg.addColorStop(1, "#0a0e0b");
  } else {
    bg.addColorStop(0, "#0b1410");
    bg.addColorStop(0.5, "#0f1c16");
    bg.addColorStop(1, "#09110d");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient radial glow
  const glow = ctx.createRadialGradient(
    width / 2,
    height * 0.4,
    60,
    width / 2,
    height * 0.4,
    620,
  );
  glow.addColorStop(0, accentSoft);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Micro dot matrix pattern
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let x = 60; x < width - 60; x += 36) {
    for (let y = 60; y < height - 60; y += 36) {
      ctx.beginPath();
      ctx.arc(x, y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Outer & inner precision borders
  ctx.strokeStyle = accentLine;
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, width - 84, height - 84);

  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(60, 60, width - 120, height - 120);

  // Corner L-brackets
  const cLen = 54;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  const corners = [
    [42, 42, 1, 1],
    [width - 42, 42, -1, 1],
    [42, height - 42, 1, -1],
    [width - 42, height - 42, -1, -1],
  ] as const;
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * cLen);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * cLen, cy);
    ctx.stroke();
  }

  // Top brand badge
  ctx.textAlign = "center";
  ctx.fillStyle = accent;
  ctx.font = "800 32px Nunito, system-ui, sans-serif";
  ctx.fillText("OSLearn", width / 2, 152);

  // Eyebrow label
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.font = "700 18px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText(
    isMaster
      ? "MASTER CERTIFICATE OF OPERATING SYSTEMS MASTERY"
      : "OFFICIAL CERTIFICATE OF COMPLETION",
    width / 2,
    198,
  );

  // Divider line
  ctx.strokeStyle = accentLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 140, 228);
  ctx.lineTo(width / 2 + 140, 228);
  ctx.stroke();

  // Presented to
  ctx.fillStyle = "rgba(255,255,255,0.58)";
  ctx.font = "600 22px Nunito, system-ui, sans-serif";
  ctx.fillText("This certifies that", width / 2, 315);

  // Recipient name
  ctx.fillStyle = "#ffffff";
  ctx.font = "italic 88px 'Instrument Serif', Georgia, serif";
  ctx.fillText(cert.recipientName, width / 2, 425);

  // Subtle underline beneath name
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 340, 456);
  ctx.lineTo(width / 2 + 340, 456);
  ctx.stroke();

  // Citation
  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.font = "600 24px Nunito, system-ui, sans-serif";
  ctx.fillText(
    isMaster
      ? "has successfully completed all 13 modules, 53 lessons, and hands-on labs in"
      : "has successfully completed all lessons and hands-on practice in",
    width / 2,
    522,
  );

  // Module Title
  ctx.fillStyle = accent;
  ctx.font = "800 44px Nunito, system-ui, sans-serif";
  ctx.fillText(cert.title, width / 2, 594);

  // Lessons / badge line
  if (cert.lessonsCount && !isMaster) {
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.font = "700 18px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillText(
      `${cert.lessonsCount} / ${cert.lessonsCount} LESSONS COMPLETED · 100% VERIFIED`,
      width / 2,
      642,
    );
  } else if (isMaster) {
    ctx.fillStyle = "rgba(245,196,81,0.8)";
    ctx.font = "700 18px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillText(
      "FULL CURRICULUM COMPLETE · 13 / 13 MODULES · 53 LESSONS",
      width / 2,
      642,
    );
  }

  // Bottom footer row
  const footerY = 855;

  // Left: Signature
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "italic 36px 'Instrument Serif', Georgia, serif";
  ctx.fillText("OSLearn Faculty", 150, footerY - 22);
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(150, footerY);
  ctx.lineTo(430, footerY);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.font = "700 15px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText("ACADEMIC BOARD · OSLEARN", 150, footerY + 28);

  // Center: Verified seal circle
  const sx = width / 2;
  const sy = footerY - 12;
  ctx.beginPath();
  ctx.arc(sx, sy, 62, 0, Math.PI * 2);
  ctx.fillStyle = accentSoft;
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(sx, sy, 50, 0, Math.PI * 2);
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = accentLine;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = "center";
  ctx.fillStyle = accent;
  ctx.font = "800 15px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText("VERIFIED", sx, sy - 6);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 18px Nunito, system-ui, sans-serif";
  ctx.fillText("100%", sx, sy + 18);

  // Right: Issue date & ID
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 22px Nunito, system-ui, sans-serif";
  ctx.fillText(formatIssueDate(cert.issuedAt), width - 150, footerY - 22);
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width - 430, footerY);
  ctx.lineTo(width - 150, footerY);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.font = "700 14px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText(`ID: ${cert.certificateCode}`, width - 150, footerY + 28);

  // Trigger download
  const link = document.createElement("a");
  link.download = `OSLearn-Certificate-${sanitizeFileName(cert.title)}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export function CertificateShowcaseModal({
  certificate,
  onClose,
}: CertificateShowcaseModalProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!certificate) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [certificate, onClose]);

  if (!certificate) return null;

  const isMaster = Boolean(certificate.isMaster);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 12,
      gx: px * 100,
      gy: py * 100,
    });
  }

  function handleMouseLeave() {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  }

  async function handleCopy() {
    if (!certificate) return;
    try {
      await navigator.clipboard.writeText(certificate.certificateCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures on restricted contexts.
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${certificate.title} Certificate`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-md print:bg-white print:p-0"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-[920px] flex-col gap-4"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 print:hidden">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[12px] font-extrabold tracking-wide text-white backdrop-blur-sm">
            {isMaster ? (
              <Sparkles className="size-3.5 text-[#f5c451]" />
            ) : (
              <ShieldCheck className="size-3.5 text-[#58cc02]" />
            )}
            <span>
              {isMaster
                ? "Master Credential Unlocked"
                : "Verified OSLearn Credential"}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close certificate preview"
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="size-4.5" />
          </button>
        </div>

        {/* 3D Interactive Certificate Frame */}
        <div
          style={{ perspective: "1400px" }}
          className="w-full"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          <div
            ref={cardRef}
            style={{
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition:
                tilt.rx === 0 && tilt.ry === 0
                  ? "transform 450ms cubic-bezier(0.22, 1, 0.36, 1)"
                  : "transform 100ms ease-out",
            }}
            className={cn(
              "relative overflow-hidden rounded-[26px] border-2 p-6 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.85)] sm:p-10 md:p-12 print:shadow-none",
              isMaster
                ? "border-[#f5c451]/60 bg-gradient-to-br from-[#0c130f] via-[#131d16] to-[#090d0a]"
                : "border-[#58cc02]/55 bg-gradient-to-br from-[#0a140f] via-[#0f1d17] to-[#08100c]",
            )}
          >
            {/* Dynamic Holographic Glare */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-60 transition-opacity duration-200 print:hidden"
              style={{
                background: `radial-gradient(520px circle at ${tilt.gx}% ${tilt.gy}%, ${
                  isMaster
                    ? "rgba(245,196,81,0.18)"
                    : "rgba(96,225,20,0.15)"
                }, transparent 60%)`,
              }}
            />

            {/* Subtle dot pattern */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.12]"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(255,255,255,0.7) 1px, transparent 1px)",
                backgroundSize: "22px 22px",
              }}
            />

            {/* Inner double hairline border + corner brackets */}
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-3 rounded-[18px] border sm:inset-4",
                isMaster ? "border-[#f5c451]/30" : "border-[#58cc02]/25",
              )}
            />
            {[
              "top-3 left-3 border-t-2 border-l-2 rounded-tl-[10px]",
              "top-3 right-3 border-t-2 border-r-2 rounded-tr-[10px]",
              "bottom-3 left-3 border-b-2 border-l-2 rounded-bl-[10px]",
              "bottom-3 right-3 border-b-2 border-r-2 rounded-br-[10px]",
            ].map((pos) => (
              <span
                key={pos}
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute size-7 sm:size-9",
                  pos,
                  isMaster ? "border-[#f5c451]" : "border-[#58cc02]",
                )}
              />
            ))}

            {/* Certificate Body */}
            <div className="relative z-10 flex flex-col items-center text-center text-white">
              {/* Brand Lockup */}
              <div className="flex items-center gap-2.5">
                <BrandLogoMark className="size-8" />
                <span className="font-['Nunito',system-ui,sans-serif] text-[22px] font-extrabold tracking-[-0.02em]">
                  <span
                    className={
                      isMaster ? "text-[#f5c451]" : "text-[#65dc0d]"
                    }
                  >
                    OS
                  </span>
                  <span>Learn</span>
                </span>
              </div>

              <p
                className={cn(
                  "mt-3 font-['JetBrains_Mono',monospace] text-[10px] font-bold uppercase tracking-[0.22em] sm:text-[11px]",
                  isMaster ? "text-[#f5c451]/85" : "text-white/65",
                )}
              >
                {isMaster
                  ? "Master Certificate of Operating Systems Mastery"
                  : "Official Certificate of Completion"}
              </p>

              <div
                className={cn(
                  "my-4 h-[2px] w-24 rounded-full",
                  isMaster
                    ? "bg-gradient-to-r from-transparent via-[#f5c451] to-transparent"
                    : "bg-gradient-to-r from-transparent via-[#58cc02] to-transparent",
                )}
              />

              <p className="text-[13px] font-semibold text-white/60 sm:text-[14px]">
                This certifies that
              </p>

              <h3 className="mt-1 font-['Instrument_Serif',Georgia,serif] text-[44px] leading-[1.08] italic tracking-tight text-white sm:text-[62px]">
                {certificate.recipientName}
              </h3>

              <div className="mt-3 h-px w-full max-w-[360px] bg-gradient-to-r from-transparent via-white/25 to-transparent" />

              <p className="mt-5 max-w-[560px] text-[13px] font-semibold leading-relaxed text-white/70 sm:text-[15px]">
                {isMaster
                  ? "has successfully completed all 13 modules, 53 lessons, and hands-on systems engineering practice across the entire OSLearn curriculum."
                  : "has successfully completed all lessons and hands-on practice requirements for"}
              </p>

              <h4
                className={cn(
                  "mt-2 font-['Nunito',system-ui,sans-serif] text-[22px] font-extrabold tracking-tight sm:text-[30px]",
                  isMaster ? "text-[#f5c451]" : "text-[#74eb1f]",
                )}
              >
                {certificate.title}
              </h4>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-['JetBrains_Mono',monospace] text-[10px] font-bold uppercase tracking-wider sm:text-[11px]",
                    isMaster
                      ? "border-[#f5c451]/40 bg-[#f5c451]/10 text-[#f5c451]"
                      : "border-[#58cc02]/35 bg-[#58cc02]/12 text-[#8df542]",
                  )}
                >
                  <ShieldCheck className="size-3.5" />
                  {isMaster
                    ? "13 / 13 Modules · 53 Lessons"
                    : certificate.lessonsCount
                      ? `${certificate.lessonsCount} / ${certificate.lessonsCount} Lessons · 100%`
                      : "100% Module Mastery"}
                </span>
              </div>

              {/* Footer Signatures & Embossed Seal */}
              <div className="mt-8 grid w-full grid-cols-1 items-end gap-6 pt-4 sm:mt-10 sm:grid-cols-[1fr_auto_1fr]">
                {/* Left: Faculty Signature */}
                <div className="flex flex-col items-center sm:items-start">
                  <span className="font-['Instrument_Serif',Georgia,serif] text-[24px] italic leading-none text-white/95">
                    OSLearn Faculty
                  </span>
                  <div className="mt-2 h-px w-40 bg-white/25" />
                  <span className="mt-1.5 font-['JetBrains_Mono',monospace] text-[10px] font-bold uppercase tracking-[0.14em] text-white/45">
                    Academic Board
                  </span>
                </div>

                {/* Center: Embossed Seal */}
                <div className="mx-auto flex flex-col items-center">
                  <div
                    className={cn(
                      "relative flex size-[78px] items-center justify-center rounded-full border-2 shadow-lg",
                      isMaster
                        ? "border-[#f5c451] bg-[#f5c451]/15 shadow-[#f5c451]/20"
                        : "border-[#58cc02] bg-[#58cc02]/15 shadow-[#58cc02]/25",
                    )}
                  >
                    <div
                      className={cn(
                        "flex size-[62px] flex-col items-center justify-center rounded-full border border-dashed",
                        isMaster
                          ? "border-[#f5c451]/70 text-[#f5c451]"
                          : "border-[#65dc0d]/70 text-[#74eb1f]",
                      )}
                    >
                      <span className="font-['JetBrains_Mono',monospace] text-[8px] font-bold tracking-[0.14em]">
                        VERIFIED
                      </span>
                      <span className="font-['Nunito',system-ui,sans-serif] text-[15px] font-extrabold leading-tight text-white">
                        100%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Issue Date & Code */}
                <div className="flex flex-col items-center sm:items-end">
                  <span className="text-[14px] font-extrabold text-white/95">
                    {formatIssueDate(certificate.issuedAt)}
                  </span>
                  <div className="mt-2 h-px w-40 bg-white/25" />
                  <span className="mt-1.5 max-w-[200px] truncate font-['JetBrains_Mono',monospace] text-[10px] font-bold tracking-wider text-white/45">
                    ID: {certificate.certificateCode}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[18px] border border-white/15 bg-white/10 p-3 backdrop-blur-md print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[12px] border border-white/20 bg-white/10 px-4 text-[13px] font-extrabold text-white transition-colors hover:bg-white/20"
            >
              {copied ? (
                <>
                  <Check className="size-4 text-[#65dc0d]" />
                  ID Copied
                </>
              ) : (
                <>
                  <Copy className="size-4" />
                  Copy ID
                </>
              )}
            </button>

            {!isMaster ? (
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/verify/${encodeURIComponent(certificate.certificateCode)}`;
                  void navigator.clipboard?.writeText(url).then(() => {
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1800);
                  });
                }}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/20 bg-white/10 px-3.5 text-[13px] font-extrabold text-white transition-colors hover:bg-white/20"
              >
                <Copy className="size-3.5" />
                Copy link
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isMaster ? (
              <a
                href={`https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(
                  certificate.title,
                )}&organizationName=OSLearn&certId=${encodeURIComponent(
                  certificate.certificateCode,
                )}&certUrl=${encodeURIComponent(
                  `${window.location.origin}/verify/${encodeURIComponent(certificate.certificateCode)}`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[12px] bg-[#0a66c2] px-3.5 text-[13px] font-extrabold text-white transition-colors hover:bg-[#004182]"
              >
                <ExternalLink className="size-3.5" />
                Add to LinkedIn
              </a>
            ) : null}

            {!isMaster ? (
              <a
                href={`/verify/${encodeURIComponent(certificate.certificateCode)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/20 bg-white/10 px-3.5 text-[13px] font-extrabold text-white transition-colors hover:bg-white/20"
              >
                <ExternalLink className="size-3.5" />
                Verify
              </a>
            ) : null}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[12px] border border-white/20 bg-white/10 px-4 text-[13px] font-extrabold text-white transition-colors hover:bg-white/20"
            >
              <Printer className="size-4" />
              Print / PDF
            </button>

            <button
              type="button"
              onClick={() => downloadCertificatePng(certificate)}
              className={cn(
                "inline-flex h-10 cursor-pointer items-center gap-2 rounded-[12px] border-b-4 px-5 text-[13px] font-extrabold transition-all active:translate-y-[2px] active:border-b-2",
                isMaster
                  ? "border-[#c79522] bg-[#f5c451] text-[#241900] hover:bg-[#ffcf66]"
                  : "border-[#3c8c02] bg-[#58cc02] text-[#123000] hover:bg-[#65dc0d]",
              )}
            >
              <Download className="size-4" />
              Download PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
