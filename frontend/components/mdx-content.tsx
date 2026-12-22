import { useRef, useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import type { Components } from "react-markdown";
import { Link } from "react-router-dom";

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{6,32}$/;

function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    let candidate: string | null = null;
    if (
      parsed.hostname === "www.youtube.com" ||
      parsed.hostname === "youtube.com"
    ) {
      candidate = parsed.searchParams.get("v");
    } else if (parsed.hostname === "youtu.be") {
      candidate = parsed.pathname.slice(1) || null;
    }
    return candidate && YOUTUBE_ID_RE.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

function isLocalVideo(url: string): boolean {
  return url.startsWith("/") && /\.(mp4|webm|ogg|mov)(?:[?#].*)?$/i.test(url);
}

function videoMimeType(url: string): string {
  const extension = url.split(/[?#]/)[0].split(".").pop()?.toLowerCase();
  if (extension === "webm") return "video/webm";
  if (extension === "ogg") return "video/ogg";
  if (extension === "mov") return "video/quicktime";
  return "video/mp4";
}

function siblingAsset(url: string, suffix: string, extension: string): string {
  return url
    .split(/[?#]/)[0]
    .replace(/\.[a-z0-9]+$/i, `${suffix}.${extension}`);
}

export const mdxComponents: Components = {
  a: ({ href = "", children, ...props }) => {
    const ytId = extractYouTubeId(href);
    if (ytId) {
      return (
        <span className="my-6 block overflow-hidden rounded-2xl border border-border bg-muted/30 shadow-sm">
          <span className="block aspect-video w-full">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${ytId}`}
              title={typeof children === "string" ? children : "Lesson video"}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          </span>
          {children ? (
            <span className="block border-t border-border/60 px-4 py-2.5 text-xs font-medium text-muted-foreground">
              {children}
            </span>
          ) : null}
        </span>
      );
    }

    if (isLocalVideo(href)) {
      return (
        <span className="my-6 block overflow-hidden rounded-2xl border border-border bg-black shadow-sm">
          <video
            controls
            playsInline
            preload="metadata"
            poster={siblingAsset(href, "-poster", "jpg")}
            className="block aspect-video w-full bg-black"
          >
            <source src={href} type={videoMimeType(href)} />
            <track
              kind="captions"
              src={siblingAsset(href, "", "vtt")}
              srcLang="en"
              label="English"
              default
            />
          </video>
          {children ? (
            <span className="block border-t border-border/60 px-4 py-2.5 text-xs font-medium text-muted-foreground">
              {children}
            </span>
          ) : null}
        </span>
      );
    }

    if (href.startsWith("/")) {
      return (
        <Link
          to={href}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {children}
        </Link>
      );
    }

    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="font-medium text-foreground underline underline-offset-4"
        {...props}
      >
        {children}
      </a>
    );
  },
  table: ({ children, ...props }) => (
    <div className="my-6 overflow-x-auto">
      <table {...props}>{children}</table>
    </div>
  ),
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
};

// eslint-disable-next-line react-refresh/only-export-components
function CodeBlock({ children }: { children?: React.ReactNode }) {
  const preRef = useRef<HTMLPreElement | null>(null);
  const [copied, setCopied] = useState(false);

  const codeEl = children as { props?: { className?: string } } | undefined;
  const className = codeEl?.props?.className ?? "";
  const langMatch = /language-([a-z0-9]+)/i.exec(className);
  const lang = langMatch ? langMatch[1].toUpperCase() : "TERMINAL";

  async function handleCopy() {
    const text = preRef.current?.textContent ?? "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures in restricted contexts.
    }
  }

  return (
    <div className="not-prose my-5 overflow-hidden rounded-[14px] border border-[#1f2937] bg-[#0d1117] shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-[#1f2937] bg-[#161b22] px-3.5 py-2">
        <div className="flex items-center gap-2">
          <Terminal className="size-3.5 text-[#58cc02]" aria-hidden="true" />
          <span className="font-mono text-[11px] font-bold tracking-[0.12em] text-[#94a3b8]">
            {lang}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#30363d] bg-[#0d1117] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#cbd5e1] transition-colors hover:border-[#58cc02] hover:text-white"
        >
          {copied ? (
            <>
              <Check className="size-3 text-[#58cc02]" />
              Copied
            </>
          ) : (
            <>
              <Copy className="size-3" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre
        ref={preRef}
        className="overflow-x-auto p-4 font-mono text-[13px] leading-[1.6] text-[#e6edf3]"
      >
        {children}
      </pre>
    </div>
  );
}
