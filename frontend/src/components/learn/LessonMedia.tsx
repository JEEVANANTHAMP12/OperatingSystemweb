import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  ExternalLink,
  Lightbulb,
  Play,
} from "lucide-react";

import { parseDurationMinutes } from "@/lib/lesson";

type LessonVideoProps = {
  title: string;
  moduleTitle: string;
  duration: string;
  videoId: string | null;
  localVideoUrl?: string | null;
  onStartReading: () => void;
  onVideoEnded?: () => void;
};

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement,
        opts: {
          videoId: string;
          host?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onStateChange?: (e: { data: number }) => void;
          };
        },
      ) => {
        getCurrentTime?: () => number;
        seekTo?: (seconds: number, allowSeekAhead: boolean) => void;
        destroy?: () => void;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

type ThumbnailTier = "max" | "hq" | "none";

function thumbnailUrl(videoId: string, tier: ThumbnailTier) {
  return `https://i.ytimg.com/vi/${videoId}/${tier === "max" ? "maxresdefault" : "hqdefault"}.jpg`;
}

function siblingAsset(url: string, suffix: string, extension: string): string {
  return url
    .split(/[?#]/)[0]
    .replace(/\.[a-z0-9]+$/i, `${suffix}.${extension}`);
}

export function LessonVideo({
  title,
  moduleTitle,
  duration,
  videoId,
  localVideoUrl = null,
  onStartReading,
  onVideoEnded,
}: LessonVideoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerHostRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [thumb, setThumb] = useState<ThumbnailTier>("max");
  const [localPosterVisible, setLocalPosterVisible] = useState(true);
  const minutes = parseDurationMinutes(duration);
  const hasVideo = Boolean(videoId || localVideoUrl);

  useEffect(() => {
    setPlaying(false);
    setThumb("max");
    setLocalPosterVisible(true);
  }, [videoId, localVideoUrl]);

  useEffect(() => {
    if (!playing || !videoId || !playerHostRef.current) return;

    let cancelled = false;
    let player: {
      destroy?: () => void;
    } | null = null;

    const mountPlayer = () => {
      if (cancelled || !playerHostRef.current || !window.YT?.Player) return;
      player = new window.YT.Player(playerHostRef.current, {
        videoId,
        host: "https://www.youtube-nocookie.com",
        playerVars: {
          autoplay: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
        },
        events: {
          onStateChange: (event) => {
            if (event.data === 0) {
              onVideoEnded?.();
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      mountPlayer();
    } else {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        mountPlayer();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      player?.destroy?.();
    };
  }, [playing, videoId, onVideoEnded]);

  function handlePlay() {
    if (hasVideo) {
      setPlaying(true);
      return;
    }
    onStartReading();
  }

  const watchUrl = videoId
    ? `https://www.youtube.com/watch?v=${videoId}`
    : null;
  const localPosterUrl = localVideoUrl
    ? siblingAsset(localVideoUrl, "-poster", "jpg")
    : null;
  const localCaptionsUrl = localVideoUrl
    ? siblingAsset(localVideoUrl, "", "vtt")
    : null;

  return (
    <div
      ref={containerRef}
      className="group/video relative aspect-video overflow-hidden rounded-2xl bg-[#0a0f1e] text-white shadow-[0_28px_65px_-38px_rgba(2,6,23,0.9)]"
    >
      {playing && videoId ? (
        <div
          ref={playerHostRef}
          title={title}
          className="absolute inset-0 z-30 h-full w-full"
        />
      ) : playing && localVideoUrl ? (
        <video
          controls
          autoPlay
          playsInline
          poster={localPosterUrl ?? undefined}
          onEnded={() => onVideoEnded?.()}
          className="absolute inset-0 z-30 h-full w-full bg-black"
        >
          <source src={localVideoUrl} type="video/mp4" />
          {localCaptionsUrl ? (
            <track
              kind="captions"
              src={localCaptionsUrl}
              srcLang="en"
              label="English"
              default
            />
          ) : null}
        </video>
      ) : (
        <>
          {videoId && thumb !== "none" ? (
            <img
              src={thumbnailUrl(videoId, thumb)}
              alt=""
              aria-hidden="true"
              loading="eager"
              onError={() =>
                setThumb((current) => (current === "max" ? "hq" : "none"))
              }
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : localPosterUrl && localPosterVisible ? (
            <img
              src={localPosterUrl}
              alt=""
              aria-hidden="true"
              loading="eager"
              onError={() => setLocalPosterVisible(false)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_22%_18%,rgba(79,70,229,0.42),transparent_56%),radial-gradient(circle_at_84%_80%,rgba(14,165,233,0.16),transparent_48%)]" />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/20" />
          <div className="absolute inset-0 bg-grid opacity-[0.08]" />

          <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] backdrop-blur-md">
              {moduleTitle}
            </span>
            {hasVideo ? (
              <span className="inline-flex items-center rounded-full bg-black/40 px-2 py-1 text-[10px] font-semibold tracking-wide backdrop-blur-md">
                VIDEO
              </span>
            ) : null}
          </div>

          {watchUrl ? (
            <a
              href={watchUrl}
              target="_blank"
              rel="noreferrer"
              className="absolute right-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 text-[10.5px] font-medium text-white/85 backdrop-blur-md transition-colors hover:bg-black/60 hover:text-white"
            >
              YouTube
              <ExternalLink className="size-3" />
            </a>
          ) : null}

          <button
            type="button"
            onClick={handlePlay}
            aria-label={
              hasVideo ? `Play the ${title} walkthrough` : `Start reading ${title}`
            }
            className="absolute left-1/2 top-1/2 z-20 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-white/15 backdrop-blur-md transition-all duration-200 hover:scale-105 hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <Play className="ml-0.5 size-6 fill-white text-white" />
          </button>

          <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-4 p-4 sm:p-5">
            <div className="min-w-0">
              <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-white/55">
                {hasVideo ? "Video walkthrough" : "Lesson overview"}
              </p>
              <h3 className="mt-1 max-w-md text-balance text-lg font-bold leading-tight tracking-tight sm:text-xl">
                {title}
              </h3>
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-white/70">
                {hasVideo ? (
                  <>
                    <Play className="size-3 fill-current" />
                    Watch · {minutes} min
                  </>
                ) : (
                  <>
                    <BookOpen className="size-3" />
                    Read · {minutes} min
                  </>
                )}
              </p>
            </div>
            {hasVideo ? (
              <span className="hidden shrink-0 rounded-lg bg-white/10 px-2 py-1 text-[10px] font-semibold tracking-wide text-white/70 backdrop-blur-md sm:block">
                HD
              </span>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

export function KeyTakeaways({ takeaways }: { takeaways: string[] }) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-indigo-100 bg-[#eef0ff] p-4 dark:border-indigo-400/15 dark:bg-indigo-500/10 sm:p-5">
      <div className="flex items-center gap-2.5">
        <Lightbulb className="size-5 text-slate-900 dark:text-indigo-300" />
        <h3 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-indigo-100">
          Key Takeaways
        </h3>
      </div>
      <ul className="mt-4 space-y-3.5">
        {takeaways.map((takeaway) => (
          <li key={takeaway} className="flex gap-2.5">
            <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-indigo-600 text-white">
              <Check className="size-2.5" strokeWidth={3} />
            </span>
            <span className="text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
              {takeaway}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
