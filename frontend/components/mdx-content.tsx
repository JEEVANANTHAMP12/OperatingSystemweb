import type { Components } from "react-markdown";
import { Link } from "react-router-dom";

function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (
      parsed.hostname === "www.youtube.com" ||
      parsed.hostname === "youtube.com"
    ) {
      return parsed.searchParams.get("v");
    }
    if (parsed.hostname === "youtu.be") {
      return parsed.pathname.slice(1) || null;
    }
  } catch {
    return null;
  }
  return null;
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
};
