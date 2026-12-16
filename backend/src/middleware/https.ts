import type { NextFunction, Request, Response } from "express";

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const HEALTH_PATHS = new Set(["/health", "/api/health"]);

export type EnforceHttpsOptions = {
  allowedHosts?: string[];
  trustProxy?: boolean;
};

function isLoopbackIp(ip: string | undefined): boolean {
  if (!ip) return false;
  const normalized = ip.replace(/^::ffff:/, "").toLowerCase();
  return normalized === "127.0.0.1" || normalized === "::1";
}

function parseHost(
  req: Request,
  trustProxy: boolean,
): { host: string; hostname: string } | null {
  const forwarded = trustProxy ? req.headers["x-forwarded-host"] : undefined;
  const rawForwarded = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const candidate = (rawForwarded?.split(",")[0] ?? req.headers.host ?? "").trim();

  if (!candidate || /[\s\\/@]/.test(candidate)) {
    return null;
  }

  try {
    const parsed = new URL(`http://${candidate}`);
    if (parsed.username || parsed.password || !parsed.hostname) {
      return null;
    }
    return {
      host: parsed.host,
      hostname: parsed.hostname.toLowerCase(),
    };
  } catch {
    return null;
  }
}

/**
 * Enforces HTTPS for incoming requests when enabled in production:
 * - Exempts `/health` and `/api/health` for internal platform health checks.
 * - Exempts loopback hosts (`localhost`, `127.0.0.1`, `::1`) only when the
 *   connection originates from loopback without a non-loopback client IP.
 * - Redirects `GET`/`HEAD` requests with `301` only when the host matches
 *   configured `allowedHosts` (preventing Host/X-Forwarded-Host open redirects).
 * - Rejects mutating requests and disallowed hosts with `426 Upgrade Required`.
 */
export function enforceHttps(options: EnforceHttpsOptions = {}) {
  const allowedHosts = new Set(
    (options.allowedHosts ?? []).map((host) => host.trim().toLowerCase()).filter(Boolean),
  );
  const trustProxy = options.trustProxy ?? false;

  return function enforceHttpsMiddleware(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    const normalizedPath = req.path.replace(/\/+$/, "") || "/";
    if (HEALTH_PATHS.has(normalizedPath) || req.secure) {
      next();
      return;
    }

    const parsedHost = parseHost(req, trustProxy);
    if (!parsedHost) {
      res.status(426).json({ message: "HTTPS is required." });
      return;
    }

    const isDirectLoopback =
      isLoopbackIp(req.socket.remoteAddress) &&
      (!trustProxy || !req.headers["x-forwarded-for"] || isLoopbackIp(req.ip));

    if (isDirectLoopback && LOOPBACK_HOSTS.has(parsedHost.hostname)) {
      next();
      return;
    }

    if (
      (req.method === "GET" || req.method === "HEAD") &&
      (allowedHosts.has(parsedHost.hostname) || allowedHosts.has(parsedHost.host.toLowerCase()))
    ) {
      res.redirect(301, `https://${parsedHost.host}${req.originalUrl}`);
      return;
    }

    res.setHeader("Upgrade", "TLS/1.2");
    res.status(426).json({ message: "HTTPS is required." });
  };
}
