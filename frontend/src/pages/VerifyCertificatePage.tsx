import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Award,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { BrandLogo, BrandLogoMark } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { getCurriculum, verifyCertificate } from "@/lib/api-service";
import type { CertificationRecord } from "@/lib/types";

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function VerifyCertificatePage() {
  const { code } = useParams<{ code?: string }>();
  const navigate = useNavigate();

  const [query, setQuery] = useState(code ?? "");
  const [loading, setLoading] = useState(Boolean(code));
  const [cert, setCert] = useState<CertificationRecord | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moduleTitle, setModuleTitle] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setQuery(code ?? "");
    if (!code) {
      setCert(null);
      setNotFound(false);
      setError(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setNotFound(false);
    setError(null);
    setCert(null);

    Promise.all([
      verifyCertificate(code),
      getCurriculum().catch(() => null),
    ])
      .then(([found, curriculum]) => {
        if (!active) return;
        if (!found) {
          setNotFound(true);
          return;
        }
        setCert(found);
        const mod = curriculum?.modules.find(
          (m) => m.id === found.module_id || m.slug === found.module_id,
        );
        setModuleTitle(mod?.title ?? `Module ${found.module_id.slice(0, 8)}`);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to verify certificate right now.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [code]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;
    navigate(`/verify/${encodeURIComponent(cleaned)}`);
  }

  const verifyUrl = cert
    ? `${window.location.origin}/verify/${encodeURIComponent(cert.certificate_code)}`
    : "";

  const linkedInUrl = cert
    ? `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(
        moduleTitle ?? "OSLearn Module Certificate",
      )}&organizationName=OSLearn&certId=${encodeURIComponent(
        cert.certificate_code,
      )}&certUrl=${encodeURIComponent(verifyUrl)}`
    : "";

  async function handleCopyLink() {
    if (!verifyUrl) return;
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore clipboard failures on restricted contexts.
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#f6f7f9] font-['Nunito',system-ui,sans-serif] text-[#1f2430] dark:bg-background dark:text-foreground">
      <header className="sticky top-0 z-40 border-b border-[#e5e7eb] bg-white dark:border-border dark:bg-card">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" aria-label="OSLearn Home" className="rounded-[12px]">
            <BrandLogo size="md" />
          </Link>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              to="/learn"
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#e5e7eb] bg-white px-3 text-[13px] font-extrabold text-[#1f2430] transition-colors hover:border-[#58cc02] dark:border-border dark:bg-secondary dark:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              <span>Course</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eefbe3] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#2b6b00] dark:bg-emerald-500/15 dark:text-emerald-300">
            <ShieldCheck className="size-3.5" />
            Public Credential Registry
          </span>
          <h1 className="mt-3 text-[30px] font-extrabold tracking-tight sm:text-[36px]">
            Verify an OSLearn Certificate
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-[15px] font-semibold text-muted-foreground">
            Enter a certificate ID to confirm authenticity and completion details.
            No personal account information is exposed.
          </p>
        </div>

        {/* Lookup Form */}
        <form
          onSubmit={handleSearch}
          className="mt-8 flex flex-col gap-2.5 sm:flex-row"
        >
          <div className="flex h-12 flex-1 items-center gap-2.5 rounded-[14px] border-2 border-[#e5e7eb] bg-white px-4 transition-colors focus-within:border-[#58cc02] dark:border-border dark:bg-card">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Paste certificate code (e.g. A1B2C3D4-...)"
              aria-label="Certificate code"
              className="min-w-0 flex-1 bg-transparent font-mono text-[14px] font-semibold text-[#1f2430] outline-none placeholder:font-sans placeholder:text-muted-foreground dark:text-foreground"
            />
          </div>
          <button
            type="submit"
            disabled={!query.trim()}
            className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[14px] border-b-4 border-[#3c8c02] bg-[#58cc02] px-6 text-[14px] font-extrabold text-[#123000] transition-all hover:bg-[#65dc0d] active:translate-y-[1px] active:border-b-2 disabled:opacity-50"
          >
            Verify
          </button>
        </form>

        {/* Result Area */}
        <div className="mt-8">
          {loading ? (
            <div className="flex flex-col items-center gap-3 rounded-[20px] border border-[#e5e7eb] bg-white p-12 text-center dark:border-border dark:bg-card">
              <Loader2 className="size-7 animate-spin text-[#58cc02]" />
              <p className="text-[14px] font-bold text-muted-foreground">
                Checking credential registry…
              </p>
            </div>
          ) : null}

          {!loading && error ? (
            <div className="rounded-[20px] border-2 border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-500/35 dark:bg-rose-500/10">
              <ShieldAlert className="mx-auto size-8 text-rose-600 dark:text-rose-400" />
              <p className="mt-2 text-[16px] font-extrabold text-rose-900 dark:text-rose-200">
                Verification failed
              </p>
              <p className="mt-1 text-[13px] font-semibold text-rose-700 dark:text-rose-300">
                {error}
              </p>
            </div>
          ) : null}

          {!loading && notFound ? (
            <div className="rounded-[20px] border-2 border-amber-200 bg-amber-50 p-8 text-center dark:border-amber-500/35 dark:bg-amber-500/10">
              <ShieldAlert className="mx-auto size-9 text-amber-600 dark:text-amber-400" />
              <p className="mt-2 text-[18px] font-extrabold text-amber-900 dark:text-amber-200">
                Certificate not found
              </p>
              <p className="mt-1 text-[13.5px] font-semibold text-amber-800 dark:text-amber-300">
                We couldn&apos;t find a valid credential matching{" "}
                <code className="rounded bg-black/10 px-1.5 py-0.5 font-mono text-[12px]">
                  {code}
                </code>
                . Double-check the ID and try again.
              </p>
            </div>
          ) : null}

          {!loading && cert ? (
            <div className="space-y-4">
              {/* Verified Credential Card */}
              <div className="relative overflow-hidden rounded-[24px] border-2 border-[#58cc02]/60 bg-gradient-to-br from-[#0a140f] via-[#0f1c16] to-[#08100c] p-6 text-white shadow-xl sm:p-10">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-[0.1]"
                  style={{
                    backgroundImage:
                      "radial-gradient(rgba(255,255,255,0.75) 1px, transparent 1px)",
                    backgroundSize: "22px 22px",
                  }}
                />
                <div className="relative z-10 flex flex-col items-center text-center">
                  <div className="flex items-center gap-2.5">
                    <BrandLogoMark className="size-8" />
                    <span className="text-[22px] font-extrabold tracking-tight">
                      <span className="text-[#65dc0d]">OS</span>Learn
                    </span>
                  </div>

                  <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#58cc02]/50 bg-[#58cc02]/15 px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#74eb1f]">
                    <ShieldCheck className="size-3.5" />
                    Verified Credential
                  </span>

                  <p className="mt-5 text-[13px] font-semibold text-white/60">
                    Official Certificate of Completion for
                  </p>
                  <h2 className="mt-1 text-[26px] font-extrabold text-[#74eb1f] sm:text-[32px]">
                    {moduleTitle}
                  </h2>

                  <div className="mt-6 grid w-full max-w-md grid-cols-1 gap-3 rounded-[16px] border border-white/10 bg-white/5 p-4 text-left sm:grid-cols-2">
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-white/45">
                        Issued On
                      </p>
                      <p className="mt-0.5 text-[14px] font-extrabold text-white">
                        {formatDate(cert.issued_at)}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-white/45">
                        Credential ID
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[12.5px] font-bold text-white">
                        {cert.certificate_code}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Share Actions */}
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[12px] border border-[#e5e7eb] bg-white px-4 text-[13px] font-extrabold text-[#1f2430] transition-colors hover:border-[#58cc02] dark:border-border dark:bg-card dark:text-foreground"
                >
                  {copiedLink ? (
                    <>
                      <Check className="size-4 text-[#58cc02]" />
                      Link copied
                    </>
                  ) : (
                    <>
                      <Copy className="size-4" />
                      Copy verification link
                    </>
                  )}
                </button>

                <a
                  href={linkedInUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-[12px] border-b-4 border-[#004182] bg-[#0a66c2] px-4 text-[13px] font-extrabold text-white transition-all hover:bg-[#004182]"
                >
                  <Award className="size-4" />
                  <span>Add to LinkedIn</span>
                  <ExternalLink className="size-3.5" />
                </a>
              </div>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
