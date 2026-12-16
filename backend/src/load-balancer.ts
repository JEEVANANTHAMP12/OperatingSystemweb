import cluster from "node:cluster";
import http, {
  type IncomingHttpHeaders,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";

import { createApp } from "./app";
import { config } from "./config";
import {
  createRateLimiter,
  HOP_BY_HOP_HEADERS,
} from "./services/rate-limit.service";
import { createTokenVerifier } from "./services/token-verifier";

type WorkerInfo = {
  id: number;
  port: number;
  active: number;
};

const agent = new http.Agent({ keepAlive: true, maxSockets: 256 });

function startWorker(): void {
  // The load balancer process already applies the shared rate limiter across
  // all workers, so workers skip per-process rate limiting.
  const app = createApp({ enableRateLimit: false });
  // The load balancer overwrites X-Forwarded-For with the real client IP.
  app.set("trust proxy", 1);

  const server = http.createServer(app);
  server.listen({ port: 0, host: "127.0.0.1", exclusive: true }, () => {
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;
    process.send?.({ type: "ready", port });
    console.log(`Worker ${cluster.worker?.id ?? process.pid} ready on ${port}`);
  });

  const shutdown = () => server.close(() => process.exit(0));
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
  process.on("message", (message) => {
    if (message === "shutdown") shutdown();
  });
}

function forwardedProto(req: IncomingMessage): "http" | "https" {
  if (config.trustProxy) {
    const raw = req.headers["x-forwarded-proto"];
    const headerValue = Array.isArray(raw) ? raw[0] : raw;
    const proto = headerValue?.split(",")[0]?.trim().toLowerCase();
    if (proto === "https" || proto === "http") return proto;
  }
  return (req.socket as { encrypted?: boolean }).encrypted ? "https" : "http";
}

function forwardHeaders(
  req: IncomingMessage,
  worker: WorkerInfo,
): IncomingHttpHeaders {
  const headers: IncomingHttpHeaders = { ...req.headers };
  for (const name of HOP_BY_HOP_HEADERS) delete headers[name];
  // Never trust a client-supplied x-forwarded-host; propagate the actual Host header.
  if (req.headers.host) {
    headers["x-forwarded-host"] = req.headers.host;
  } else {
    delete headers["x-forwarded-host"];
  }
  delete headers.host;
  headers.host = `127.0.0.1:${worker.port}`;
  if (config.trustProxy && req.headers["x-forwarded-for"]) {
    headers["x-forwarded-for"] = req.headers["x-forwarded-for"];
  } else {
    headers["x-forwarded-for"] = req.socket.remoteAddress ?? "unknown";
  }
  headers["x-forwarded-proto"] = forwardedProto(req);
  return headers;
}

let rotation = 0;

function pickWorker(workers: Map<number, WorkerInfo>): WorkerInfo | null {
  const available = [...workers.values()].filter((worker) => worker.port !== 0);
  if (available.length === 0) return null;

  const leastActive = Math.min(...available.map((worker) => worker.active));
  const candidates = available.filter((worker) => worker.active === leastActive);
  rotation = (rotation + 1) % candidates.length;
  return candidates[rotation];
}

function proxyRequest(
  req: IncomingMessage,
  res: ServerResponse,
  worker: WorkerInfo,
): void {
  worker.active += 1;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    worker.active -= 1;
  };

  const upstream = http.request(
    {
      hostname: "127.0.0.1",
      port: worker.port,
      method: req.method,
      path: req.url,
      headers: forwardHeaders(req, worker),
      agent,
    },
    (upstreamRes) => {
      res.statusCode = upstreamRes.statusCode ?? 502;
      for (const [name, value] of Object.entries(upstreamRes.headers)) {
        if (HOP_BY_HOP_HEADERS.has(name.toLowerCase())) continue;
        if (value !== undefined) res.setHeader(name, value);
      }
      upstreamRes.on("error", () => {
        if (!res.headersSent) {
          res.statusCode = 502;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify({ message: "Upstream service unavailable." }));
        } else {
          res.destroy();
        }
      });
      upstreamRes.pipe(res);
    },
  );

  res.setHeader("x-served-by", `worker-${worker.id}`);
  upstream.setTimeout(60_000, () => upstream.destroy(new Error("Upstream timeout")));
  upstream.on("error", () => {
    if (!res.headersSent) {
      res.statusCode = 502;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(
        JSON.stringify({
          message: "Upstream service unavailable.",
        }),
      );
    } else {
      res.destroy();
    }
  });

  res.on("finish", release);
  res.on("close", release);
  req.on("aborted", () => upstream.destroy());
  req.on("error", () => upstream.destroy());

  req.pipe(upstream);
}

function startLoadBalancer(): void {
  const workers = new Map<number, WorkerInfo>();
  const tokenVerifier = createTokenVerifier({
    issuer: config.supabaseUrl
      ? `${config.supabaseUrl.replace(/\/$/, "")}/auth/v1`
      : null,
    secret: config.supabaseJwtSecret ?? null,
  });
  const rateLimit = createRateLimiter({
    ...config.rateLimit,
    trustProxy: config.trustProxy,
    tokenVerifier,
  });
  let shuttingDown = false;

  cluster.on("message", (_worker, message) => {
    if (
      message &&
      typeof message === "object" &&
      message.type === "ready" &&
      typeof message.port === "number"
    ) {
      const info = workers.get(_worker.id);
      if (info) info.port = message.port;
    }
  });

  cluster.on("exit", (worker) => {
    workers.delete(worker.id);
    if (!shuttingDown) forkWorker();
  });

  function forkWorker(): void {
    const worker = cluster.fork();
    workers.set(worker.id, { id: worker.id, port: 0, active: 0 });
  }

  for (let i = 0; i < config.webConcurrency; i += 1) forkWorker();

  const server = http.createServer((req, res) => {
    void (async () => {
      try {
        if (!(await rateLimit(req, res))) return;

        const worker = pickWorker(workers);
        if (!worker) {
          res.statusCode = 503;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify({ message: "No backend workers are ready." }));
          return;
        }

        proxyRequest(req, res, worker);
      } catch {
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify({ message: "Load balancer error." }));
        } else {
          res.destroy();
        }
      }
    })();
  });

  server.requestTimeout = 65_000;
  server.headersTimeout = 20_000;
  server.listen(config.port, "0.0.0.0", () => {
    console.log(
      `API load balancer listening on http://localhost:${config.port}/api`,
    );
    console.log(
      `Workers: ${config.webConcurrency} | rate limit: ${config.rateLimit.enabled ? "on" : "off"} (${config.rateLimit.windowMs}ms window)`,
    );
    console.log(`CORS origins: ${config.corsOrigins.join(", ")}`);
  });

  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    server.close();
    for (const worker of Object.values(cluster.workers ?? {})) {
      if (worker?.isConnected()) {
        worker.send("shutdown");
      }
    }
    setTimeout(() => process.exit(0), 2_000).unref();
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

if (cluster.isPrimary) startLoadBalancer();
else startWorker();
