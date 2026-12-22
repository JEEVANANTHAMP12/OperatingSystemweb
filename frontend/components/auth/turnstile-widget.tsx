import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

import { cn } from "@/lib/utils";
import {
  TURNSTILE_SITE_KEY,
  getTurnstilePendingMessage,
  isTurnstileEnabled,
  type TurnstileAction,
  type TurnstileStatus,
} from "@/lib/turnstile";

export type TurnstileWidgetHandle = {
  reset: () => void;
};

type TurnstileRenderOptions = {
  sitekey: string;
  action?: string;
  theme?: "light" | "dark" | "auto";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: (errorCode?: string) => void;
  "timeout-callback"?: () => void;
};

type TurnstileGlobal = {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileGlobal;
  }
}

const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let scriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.resolve();
  }
  if (window.turnstile) {
    return Promise.resolve();
  }
  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-turnstile-script="true"]',
    );

    const handleLoad = () => {
      if (window.turnstile) {
        resolve();
      } else {
        scriptPromise = null;
        reject(new Error("Turnstile script loaded without global object."));
      }
    };

    const handleError = () => {
      scriptPromise = null;
      reject(new Error("Failed to load Cloudflare Turnstile."));
    };

    if (existing) {
      existing.addEventListener("load", handleLoad, { once: true });
      existing.addEventListener("error", handleError, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.dataset.turnstileScript = "true";
    script.addEventListener("load", handleLoad, { once: true });
    script.addEventListener("error", handleError, { once: true });
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export const TurnstileWidget = forwardRef<
  TurnstileWidgetHandle,
  {
    action: TurnstileAction;
    onToken: (token: string | null) => void;
    onStatusChange?: (status: TurnstileStatus) => void;
    theme?: "light" | "dark" | "auto";
    className?: string;
  }
>(function TurnstileWidget(
  { action, onToken, onStatusChange, theme = "light", className },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  const onStatusChangeRef = useRef(onStatusChange);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    onStatusChangeRef.current = onStatusChange;
  }, [onStatusChange]);

  useImperativeHandle(
    ref,
    () => ({
      reset() {
        onTokenRef.current(null);
        onStatusChangeRef.current?.("ready");
        if (widgetIdRef.current !== null && window.turnstile) {
          try {
            window.turnstile.reset(widgetIdRef.current);
          } catch {
            // Widget may have been torn down during a step transition.
          }
        }
      },
    }),
    [],
  );

  useEffect(() => {
    if (!isTurnstileEnabled) return;

    let cancelled = false;
    onTokenRef.current(null);
    onStatusChangeRef.current?.("loading");
    setLoadFailed(false);

    loadTurnstileScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        onStatusChangeRef.current?.("ready");
        const widgetId = window.turnstile.render(containerRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          theme,
          callback(token: string) {
            if (cancelled) return;
            setLoadFailed(false);
            onTokenRef.current(token);
            onStatusChangeRef.current?.("verified");
          },
          "expired-callback"() {
            if (cancelled) return;
            onTokenRef.current(null);
            onStatusChangeRef.current?.("expired");
          },
          "timeout-callback"() {
            if (cancelled) return;
            onTokenRef.current(null);
            onStatusChangeRef.current?.("expired");
          },
          "error-callback"() {
            if (cancelled) return;
            setLoadFailed(true);
            onTokenRef.current(null);
            onStatusChangeRef.current?.("error");
          },
        });
        widgetIdRef.current = widgetId;
      })
      .catch(() => {
        if (cancelled) return;
        setLoadFailed(true);
        onTokenRef.current(null);
        onStatusChangeRef.current?.("error");
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current !== null && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore teardown errors if DOM node was already removed.
        }
      }
      widgetIdRef.current = null;
    };
  }, [action, theme]);

  if (!isTurnstileEnabled) {
    return null;
  }

  return (
    <div className={cn("relative z-0 flex w-full flex-col items-center gap-1.5 overflow-hidden", className)}>
      <div
        ref={containerRef}
        className="flex min-h-[65px] w-full items-center justify-center"
      />
      {loadFailed ? (
        <p role="alert" className="text-center text-xs text-destructive">
          {getTurnstilePendingMessage("error")}
        </p>
      ) : null}
    </div>
  );
});
