export type RequestLogEntry = {
  id: number;
  timestamp: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
  userId: string | null;
  email: string | null;
  message: string | null;
};

export type RequestLogSummary = {
  total: number;
  errors: number;
  lastErrorAt: string | null;
  logged: number;
  windowSize: number;
};

const MAX_ENTRIES = 200;

/**
 * Bounded in-memory ring buffer of recent API requests. It keeps the admin
 * console's "System logs" view useful without adding an external log service.
 */
export class RequestLogService {
  private readonly entries: RequestLogEntry[] = [];
  private total = 0;
  private errors = 0;
  private lastErrorAt: string | null = null;
  private nextId = 1;

  record(entry: Omit<RequestLogEntry, "id" | "timestamp">): void {
    const timestamp = new Date().toISOString();
    this.total += 1;

    if (entry.status >= 400) {
      this.errors += 1;
      this.lastErrorAt = timestamp;
    }

    this.entries.push({
      id: this.nextId++,
      timestamp,
      ...entry,
    });

    if (this.entries.length > MAX_ENTRIES) {
      this.entries.splice(0, this.entries.length - MAX_ENTRIES);
    }
  }

  list(limit = 50): RequestLogEntry[] {
    const safeLimit = Math.min(Math.max(limit, 1), MAX_ENTRIES);
    return this.entries.slice(-safeLimit).reverse();
  }

  summary(): RequestLogSummary {
    return {
      total: this.total,
      errors: this.errors,
      lastErrorAt: this.lastErrorAt,
      logged: this.entries.length,
      windowSize: MAX_ENTRIES,
    };
  }
}
