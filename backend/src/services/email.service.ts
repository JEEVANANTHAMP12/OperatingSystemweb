import type { AuthenticatedUser } from "../types/entities";
import type { SupabaseService } from "./supabase.service";

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export type MailSender = (message: MailMessage) => Promise<void>;

export type TrackedEmailResult = {
  sent: true;
  trackingSaved: boolean;
};

export type SmtpConfig = {
  host: string | null;
  port: number;
  user: string | null;
  pass: string | null;
  fromEmail: string | null;
  fromName: string;
};

export type ResendConfig = {
  apiKey: string | null;
  fromEmail: string | null;
  fromName: string;
};

export type WebhookEmailConfig = {
  url: string | null;
  secret: string | null;
  fromEmail: string | null;
  fromName: string;
};

/**
 * Pure Web Fetch adapter for a Google Apps Script Gmail Web App.
 * Works on Cloudflare Workers without SMTP sockets or a custom domain.
 */
export function createAppsScriptSender(options: {
  url: string;
  secret: string;
  fromName?: string;
}): { sender: MailSender; verify: () => Promise<void> } {
  const fromName = (options.fromName ?? "OS.learn").replace(/[\r\n]+/g, " ").trim();

  async function post(payload: Record<string, unknown>): Promise<void> {
    let response: Response;
    try {
      response = await fetch(options.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret: options.secret, ...payload }),
        redirect: "follow",
        signal: AbortSignal.timeout(10_000),
      });
    } catch (err) {
      if (err instanceof Error && err.name === "TimeoutError") {
        throw new Error("Email webhook timed out after 10s.");
      }
      throw err;
    }

    const text = await response.text().catch(() => "");
    let parsed: { ok?: unknown; error?: unknown } | null = null;
    try {
      parsed = text ? (JSON.parse(text) as { ok?: unknown; error?: unknown }) : null;
    } catch {
      parsed = null;
    }

    if (!response.ok || parsed?.ok !== true) {
      const detail =
        typeof parsed?.error === "string"
          ? parsed.error
          : text
            ? text.slice(0, 200)
            : `HTTP ${response.status}`;
      throw new Error(`Email webhook failed: ${detail}`);
    }
  }

  return {
    sender: async (message: MailMessage): Promise<void> => {
      await post({
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
        fromName,
      });
    },
    verify: async (): Promise<void> => {
      await post({ action: "verify" });
    },
  };
}

/**
 * Pure Web Fetch email adapter for Resend (https://resend.com/docs/api-reference/emails/send-email).
 * Runs natively on Cloudflare Workers without Node SMTP sockets.
 */
export function createResendSender(options: {
  apiKey: string;
  fromEmail: string;
  fromName?: string;
}): MailSender {
  const cleanName = (options.fromName ?? "OS.learn").replace(/["\r\n]+/g, "").trim();
  const from = cleanName
    ? `${cleanName} <${options.fromEmail}>`
    : options.fromEmail;

  return async (message: MailMessage): Promise<void> => {
    let response: Response;
    try {
      response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${options.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
          html: message.html,
        }),
        signal: AbortSignal.timeout(10_000),
      });
    } catch (err) {
      if (err instanceof Error && err.name === "TimeoutError") {
        throw new Error("Email API timed out after 10s.");
      }
      throw err;
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(
        `Email API failed with HTTP ${response.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`,
      );
    }
  };
}

function sanitizeEmailDisplayName(rawName: string): string {
  const withoutUrls = rawName
    .replace(/[\r\n\0]+/g, " ")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/\bwww\.\S+/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  const capped = withoutUrls.slice(0, 60).trim();
  return capped || "Learner";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveDisplayName(
  profileName: string | null | undefined,
  user: AuthenticatedUser,
): string {
  const fromProfile = profileName?.trim();
  if (fromProfile) return fromProfile;

  const metaFull =
    typeof user.userMetadata?.full_name === "string"
      ? user.userMetadata.full_name.trim()
      : "";
  if (metaFull) return metaFull;

  const metaName =
    typeof user.userMetadata?.name === "string"
      ? user.userMetadata.name.trim()
      : "";
  if (metaName) return metaName;

  const localPart = user.email?.split("@")[0]?.trim();
  return localPart || "Learner";
}

function renderCtaButton(label: string, url: string): string {
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 6px;">
  <tr>
    <td align="center" style="border-radius:10px;background:#58cc02;border-bottom:3px solid #46a302;">
      <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 22px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:14px;font-weight:800;line-height:1;color:#173a00;text-decoration:none;border-radius:10px;">${escapeHtml(label)}</a>
    </td>
  </tr>
</table>`;
}

function renderEmailShell(options: {
  title: string;
  preheader: string;
  badge: string;
  bodyHtml: string;
  appUrl: string;
}): string {
  const safeAppUrl = escapeHtml(options.appUrl);
  const safeLearnUrl = escapeHtml(`${options.appUrl}/learn`);
  const safePrivacyUrl = escapeHtml(`${options.appUrl}/privacy`);
  const safeContributingUrl = escapeHtml(`${options.appUrl}/contributing`);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${escapeHtml(options.title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f6f7f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2430;-webkit-font-smoothing:antialiased;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;color:transparent;font-size:1px;line-height:1px;">
      ${escapeHtml(options.preheader)}&#847;&#847;&#847;&#847;&#847;&#847;&#847;&#847;&#847;&#847;
    </div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f6f7f9;">
      <tr>
        <td align="center" style="padding:28px 14px 36px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;width:100%;">
            <tr>
              <td style="padding:0 4px 16px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                    <td align="left" valign="middle">
                      <a href="${safeAppUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:inline-block;">
                        <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                          <tr>
                            <td valign="middle" style="width:32px;height:32px;border-radius:9px;background:#58cc02;border-bottom:2px solid #46a302;text-align:center;font-size:13px;font-weight:900;color:#173a00;letter-spacing:-0.02em;">OS</td>
                            <td valign="middle" style="padding-left:10px;font-size:18px;font-weight:800;color:#1f2430;letter-spacing:-0.02em;">OS<span style="color:#3c8c02;">.learn</span></td>
                          </tr>
                        </table>
                      </a>
                    </td>
                    <td align="right" valign="middle">
                      <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#eefbe3;font-size:11px;font-weight:800;color:#2b6b00;letter-spacing:0.04em;">OS 101</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="background:#ffffff;border:1px solid #e5e7eb;border-top:4px solid #58cc02;border-radius:16px;padding:30px 28px;">
                <p style="margin:0 0 12px;">
                  <span style="display:inline-block;padding:4px 10px;border-radius:8px;background:#eefbe3;font-size:11px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#2b6b00;">${escapeHtml(options.badge)}</span>
                </p>
                <h1 style="margin:0 0 16px;font-size:23px;line-height:1.28;font-weight:800;letter-spacing:-0.02em;color:#1f2430;">${escapeHtml(options.title)}</h1>
                ${options.bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:18px 8px 0;text-align:center;font-size:12px;line-height:1.6;color:#6b7280;">
                <p style="margin:0 0 6px;font-weight:600;color:#4b5263;">OS.learn &middot; Interactive operating systems from first principles.</p>
                <p style="margin:0;">
                  <a href="${safeLearnUrl}" style="color:#2b6b00;text-decoration:none;font-weight:700;">Open Course</a>
                  &nbsp;&middot;&nbsp;
                  <a href="${safePrivacyUrl}" style="color:#6b7280;text-decoration:none;font-weight:600;">Privacy</a>
                  &nbsp;&middot;&nbsp;
                  <a href="${safeContributingUrl}" style="color:#6b7280;text-decoration:none;font-weight:600;">Contribute</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

const DEFAULT_SMTP_STATUS: SmtpConfig = {
  host: null,
  port: 465,
  user: null,
  pass: null,
  fromEmail: null,
  fromName: "OS.learn",
};

export class EmailService {
  private readonly smtp: SmtpConfig;
  private readonly appUrl: string;
  private readonly sender?: MailSender;
  private readonly verifier?: () => Promise<void>;

  constructor(options?: {
    smtp?: SmtpConfig;
    resend?: ResendConfig;
    webhook?: WebhookEmailConfig;
    appUrl?: string;
    sender?: MailSender;
    verify?: () => Promise<void>;
  }) {
    if (options?.sender) {
      this.sender = options.sender;
      this.verifier = options.verify;
      this.smtp = options.smtp ?? DEFAULT_SMTP_STATUS;
    } else if (options?.webhook?.url && options.webhook.secret) {
      const adapter = createAppsScriptSender({
        url: options.webhook.url,
        secret: options.webhook.secret,
        fromName: options.webhook.fromName,
      });
      this.sender = adapter.sender;
      this.verifier = adapter.verify;
      let host = "script.google.com";
      try {
        host = new URL(options.webhook.url).host || host;
      } catch {
        host = "script.google.com";
      }
      this.smtp = {
        host,
        port: 443,
        user: null,
        pass: null,
        fromEmail: options.webhook.fromEmail ?? "Gmail (Apps Script)",
        fromName: options.webhook.fromName,
      };
    } else if (options?.resend?.apiKey && options.resend.fromEmail) {
      this.sender = createResendSender({
        apiKey: options.resend.apiKey,
        fromEmail: options.resend.fromEmail,
        fromName: options.resend.fromName,
      });
      this.smtp = {
        host: "api.resend.com",
        port: 443,
        user: null,
        pass: null,
        fromEmail: options.resend.fromEmail,
        fromName: options.resend.fromName,
      };
    } else {
      this.smtp = options?.smtp ?? DEFAULT_SMTP_STATUS;
    }

    this.appUrl = (
      options?.appUrl ?? "https://operatingsystemlearn.vercel.app"
    ).replace(/\/+$/, "");
  }

  get isConfigured(): boolean {
    return Boolean(this.sender);
  }

  async sendMail(message: MailMessage): Promise<void> {
    if (!this.sender) {
      return;
    }

    await this.sender(message);
  }

  async sendWelcomeEmail(params: { to: string; name: string }): Promise<void> {
    const cleanName = sanitizeEmailDisplayName(params.name);
    const safeName = escapeHtml(cleanName);
    const learnUrl = `${this.appUrl}/learn`;
    const subject = `Welcome to OS.learn, ${cleanName}!`;
    const text = [
      `Hi ${cleanName},`,
      "",
      "Welcome to OS.learn! Your account is verified and ready.",
      "Explore 13 structured modules, 53 lessons, and interactive kernel challenges — all synced to your profile.",
      "",
      `Start your first lesson: ${learnUrl}`,
    ].join("\n");

    const html = renderEmailShell({
      title: `Welcome to OS.learn, ${cleanName}!`,
      preheader: "Your account is verified — start your first OS lesson and track XP.",
      badge: "Account Verified",
      appUrl: this.appUrl,
      bodyHtml: `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#4b5263;">Hi <strong style="color:#1f2430;">${safeName}</strong>,</p>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#4b5263;">Your OS.learn account is verified and ready. Learn operating systems from first principles with crisp visuals, real C examples, and synced progress.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0;background:#f6f7f9;border:1px solid #eef0f3;border-radius:12px;">
        <tr>
          <td style="padding:14px 16px;border-bottom:1px solid #eef0f3;font-size:14px;color:#1f2430;">
            <strong style="color:#2b6b00;">01</strong>&nbsp;&nbsp;<strong>10 structured modules</strong> &mdash; processes to security
          </td>
        </tr>
        <tr>
          <td style="padding:14px 16px;border-bottom:1px solid #eef0f3;font-size:14px;color:#1f2430;">
            <strong style="color:#2b6b00;">02</strong>&nbsp;&nbsp;<strong>53 interactive lessons</strong> with diagrams &amp; C code
          </td>
        </tr>
        <tr>
          <td style="padding:14px 16px;font-size:14px;color:#1f2430;">
            <strong style="color:#2b6b00;">03</strong>&nbsp;&nbsp;<strong>XP, streaks &amp; badges</strong> synced to your profile
          </td>
        </tr>
      </table>
      ${renderCtaButton("Start your first lesson", learnUrl)}
      <p style="margin:16px 0 0;font-size:12px;line-height:1.5;color:#6b7280;">Or open this link directly: <a href="${escapeHtml(learnUrl)}" style="color:#2b6b00;text-decoration:none;">${escapeHtml(learnUrl)}</a></p>`,
    });

    await this.sendMail({ to: params.to, subject, text, html });
  }

  async sendProgressStartedEmail(params: {
    to: string;
    name: string;
    activityTitle: string;
    kind: "lesson" | "challenge";
  }): Promise<void> {
    const cleanName = sanitizeEmailDisplayName(params.name);
    const safeName = escapeHtml(cleanName);
    const safeTitle = escapeHtml(params.activityTitle);
    const dashboardUrl = `${this.appUrl}/dashboard`;
    const kindLabel = params.kind === "challenge" ? "challenge" : "lesson";
    const subject = "You started your OS.learn progress!";
    const text = [
      `Hi ${cleanName},`,
      "",
      `Great start! You just completed your first ${kindLabel} on OS.learn: ${params.activityTitle}.`,
      "Your XP, streak, and module progress are now underway. Keep the momentum going!",
      "",
      `View your dashboard: ${dashboardUrl}`,
    ].join("\n");

    const html = renderEmailShell({
      title: "Your OS.learn progress has begun",
      preheader: `Nice start! You completed your first ${kindLabel}: ${params.activityTitle}.`,
      badge: "First Milestone",
      appUrl: this.appUrl,
      bodyHtml: `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#4b5263;">Hi <strong style="color:#1f2430;">${safeName}</strong>,</p>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#4b5263;">Great start &mdash; you completed your first ${kindLabel} on OS.learn! Your XP, streak, and module progress are now underway.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0;background:#eefbe3;border:1px solid #ccefa9;border-radius:12px;">
        <tr>
          <td style="padding:16px 18px;">
            <p style="margin:0 0 4px;font-size:11px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#2b6b00;">Completed ${kindLabel}</p>
            <p style="margin:0;font-size:16px;font-weight:800;line-height:1.35;color:#173a00;">${safeTitle}</p>
          </td>
        </tr>
      </table>
      ${renderCtaButton("Continue learning", dashboardUrl)}
      <p style="margin:16px 0 0;font-size:12px;line-height:1.5;color:#6b7280;">Keep the momentum going &mdash; even one short lesson a day builds deep systems intuition.</p>`,
    });

    await this.sendMail({ to: params.to, subject, text, html });
  }

  async sendProgressUpdateEmail(params: {
    to: string;
    name: string;
    completedLessons: number;
    totalLessons: number;
    completedChallenges: number;
    totalXp: number;
  }): Promise<void> {
    const cleanName = sanitizeEmailDisplayName(params.name);
    const safeName = escapeHtml(cleanName);
    const dashboardUrl = `${this.appUrl}/dashboard`;
    const learnUrl = `${this.appUrl}/learn`;
    const total = Math.max(1, params.totalLessons);
    const pct = Math.min(100, Math.round((params.completedLessons / total) * 100));
    const hasStarted = params.completedLessons > 0 || params.completedChallenges > 0;
    const subject = hasStarted
      ? `Your OS.learn Progress Update (${pct}% complete)`
      : "Continue your OS.learn kernel journey";

    const text = [
      `Hi ${cleanName},`,
      "",
      hasStarted
        ? `Here is your latest progress on OS.learn: ${params.completedLessons}/${params.totalLessons} lessons completed (${pct}%), ${params.completedChallenges} challenges solved, and ${params.totalXp} XP earned.`
        : "Your OS.learn workspace is ready whenever you want to dive into your first operating systems lesson.",
      "",
      `Open your dashboard: ${dashboardUrl}`,
    ].join("\n");

    const barWidth = Math.max(hasStarted ? 4 : 0, pct);
    const html = renderEmailShell({
      title: hasStarted
        ? "Your OS.learn Progress Update"
        : "Ready to start on OS.learn?",
      preheader: hasStarted
        ? `${params.completedLessons}/${params.totalLessons} lessons complete (${pct}%) and ${params.totalXp} XP earned.`
        : "Your OS 101 workspace is ready whenever you want to begin.",
      badge: "Progress Report",
      appUrl: this.appUrl,
      bodyHtml: `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#4b5263;">Hi <strong style="color:#1f2430;">${safeName}</strong>,</p>
      ${
        hasStarted
          ? `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#4b5263;">Here is a live snapshot of your operating systems progress so far:</p>
             <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0;border-collapse:separate;border-spacing:8px 0;">
               <tr>
                 <td width="33%" align="center" style="background:#f6f7f9;border:1px solid #eef0f3;border-radius:12px;padding:14px 8px;">
                   <p style="margin:0;font-size:20px;font-weight:800;color:#1f2430;">${params.completedLessons}/${params.totalLessons}</p>
                   <p style="margin:4px 0 0;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.04em;">Lessons</p>
                 </td>
                 <td width="33%" align="center" style="background:#f6f7f9;border:1px solid #eef0f3;border-radius:12px;padding:14px 8px;">
                   <p style="margin:0;font-size:20px;font-weight:800;color:#1f2430;">${params.completedChallenges}</p>
                   <p style="margin:4px 0 0;font-size:11px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.04em;">Challenges</p>
                 </td>
                 <td width="33%" align="center" style="background:#eefbe3;border:1px solid #ccefa9;border-radius:12px;padding:14px 8px;">
                   <p style="margin:0;font-size:20px;font-weight:800;color:#2b6b00;">${params.totalXp} XP</p>
                   <p style="margin:4px 0 0;font-size:11px;font-weight:700;color:#2b6b00;text-transform:uppercase;letter-spacing:0.04em;">Earned</p>
                 </td>
               </tr>
             </table>
             <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0 6px;">
               <tr>
                 <td style="font-size:12px;font-weight:700;color:#6b7280;padding-bottom:6px;">Course completion</td>
                 <td align="right" style="font-size:12px;font-weight:800;color:#2b6b00;padding-bottom:6px;">${pct}%</td>
               </tr>
               <tr>
                 <td colspan="2" style="background:#eef0f3;border-radius:999px;height:10px;overflow:hidden;">
                   <table role="presentation" width="${barWidth}%" cellspacing="0" cellpadding="0" border="0" style="background:#58cc02;border-radius:999px;height:10px;">
                     <tr><td style="font-size:0;line-height:0;height:10px;">&nbsp;</td></tr>
                   </table>
                 </td>
               </tr>
             </table>`
          : `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#4b5263;">You haven&apos;t marked your first lesson complete yet. Jump into Module 1 to start earning XP and tracking your progress.</p>`
      }
      ${renderCtaButton(hasStarted ? "View dashboard" : "Start learning", hasStarted ? dashboardUrl : learnUrl)}`,
    });

    await this.sendMail({ to: params.to, subject, text, html });
  }

  getSmtpStatus(): {
    configured: boolean;
    host: string | null;
    port: number;
    fromEmail: string | null;
    fromName: string;
  } {
    return {
      configured: this.isConfigured,
      host: this.smtp.host,
      port: this.smtp.port,
      fromEmail: this.smtp.fromEmail,
      fromName: this.smtp.fromName,
    };
  }

  async verifyConnection(): Promise<void> {
    if (!this.isConfigured) {
      throw new Error("Email provider is not configured.");
    }
    if (this.verifier) {
      await this.verifier();
    }
  }

  async sendCustomEmail(params: {
    to: string;
    subject: string;
    message: string;
  }): Promise<void> {
    const cleanSubject = params.subject.replace(/[\r\n\0]+/g, " ").trim();
    const paragraphs = params.message
      .trim()
      .split(/\n{2,}/)
      .map(
        (para) =>
          `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#4b5263;">${escapeHtml(para).replace(/\n/g, "<br />")}</p>`,
      )
      .join("");

    const preview = params.message.trim().replace(/\s+/g, " ").slice(0, 110);
    const html = renderEmailShell({
      title: cleanSubject,
      preheader: preview || "A message from the OS.learn team.",
      badge: "OS.learn Update",
      appUrl: this.appUrl,
      bodyHtml: `${paragraphs}${renderCtaButton("Open OS.learn", `${this.appUrl}/learn`)}`,
    });
    await this.sendMail({
      to: params.to,
      subject: cleanSubject,
      text: params.message.trim(),
      html,
    });
  }
}

export class OnboardingEmailService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly emailService: EmailService,
  ) {}

  async ensureWelcomeEmail(user: AuthenticatedUser): Promise<{ sent: boolean }> {
    if (
      !user.email ||
      !this.emailService.isConfigured ||
      !this.supabase.isAdminConfigured
    ) {
      return { sent: false };
    }

    const admin = this.supabase.getAdminClient();
    const claimedAt = new Date().toISOString();

    const { data, error } = await admin
      .from("profiles")
      .update({ welcome_email_sent_at: claimedAt })
      .eq("id", user.id)
      .is("welcome_email_sent_at", null)
      .select("id, full_name")
      .maybeSingle();

    let claimedRow = data as { id: string; full_name: string | null } | null;

    if (!error && !claimedRow) {
      const profilesTable = admin.from("profiles") as unknown as {
        select?: (...args: unknown[]) => unknown;
        upsert?: (...args: unknown[]) => Promise<{ error: unknown }>;
      };

      if (
        typeof profilesTable.select === "function" &&
        typeof profilesTable.upsert === "function"
      ) {
        const { data: existingProfile } = await admin
          .from("profiles")
          .select("id, welcome_email_sent_at")
          .eq("id", user.id)
          .maybeSingle();

        if (!existingProfile) {
          const fallbackName = resolveDisplayName(null, user);
          const { error: upsertError } = await admin.from("profiles").upsert(
            {
              id: user.id,
              full_name: fallbackName,
            },
            { onConflict: "id", ignoreDuplicates: true },
          );
          if (upsertError) {
            console.warn(
              "[ONBOARDING_EMAIL] Failed to create profile for email tracking:",
              upsertError.message,
            );
            return { sent: false };
          }

          const retry = await admin
            .from("profiles")
            .update({ welcome_email_sent_at: claimedAt })
            .eq("id", user.id)
            .is("welcome_email_sent_at", null)
            .select("id, full_name")
            .maybeSingle();

          claimedRow =
            (retry.data as { id: string; full_name: string | null } | null) ??
            null;
        }
      }
    }

    if (error || !claimedRow) {
      return { sent: false };
    }

    const name = resolveDisplayName(claimedRow.full_name, user);

    try {
      await this.emailService.sendWelcomeEmail({ to: user.email, name });
      return { sent: true };
    } catch (err) {
      await admin
        .from("profiles")
        .update({ welcome_email_sent_at: null })
        .eq("id", user.id)
        .eq("welcome_email_sent_at", claimedAt);
      console.warn(
        "[ONBOARDING_EMAIL] Failed to send welcome email:",
        err instanceof Error ? err.message : err,
      );
      return { sent: false };
    }
  }

  async notifyProgressStarted(
    user: AuthenticatedUser,
    activity: { activityTitle: string; kind: "lesson" | "challenge" },
  ): Promise<{ sent: boolean }> {
    if (
      !user.email ||
      !this.emailService.isConfigured ||
      !this.supabase.isAdminConfigured
    ) {
      return { sent: false };
    }

    await this.ensureWelcomeEmail(user);

    const admin = this.supabase.getAdminClient();
    const claimedAt = new Date().toISOString();

    const { data, error } = await admin
      .from("profiles")
      .update({ progress_started_email_sent_at: claimedAt })
      .eq("id", user.id)
      .not("welcome_email_sent_at", "is", null)
      .is("progress_started_email_sent_at", null)
      .select("id, full_name")
      .maybeSingle();

    if (error || !data) {
      return { sent: false };
    }

    const name = resolveDisplayName(
      (data as { full_name: string | null }).full_name,
      user,
    );

    try {
      await this.emailService.sendProgressStartedEmail({
        to: user.email,
        name,
        activityTitle: activity.activityTitle,
        kind: activity.kind,
      });
      return { sent: true };
    } catch (err) {
      await admin
        .from("profiles")
        .update({ progress_started_email_sent_at: null })
        .eq("id", user.id)
        .eq("progress_started_email_sent_at", claimedAt);
      console.warn(
        "[ONBOARDING_EMAIL] Failed to send progress-started email:",
        err instanceof Error ? err.message : err,
      );
      return { sent: false };
    }
  }

  async sendWelcomeToUser(params: {
    id: string;
    email: string;
    fullName?: string | null;
  }): Promise<TrackedEmailResult> {
    if (!this.emailService.isConfigured) {
      throw new Error("Email provider is not configured.");
    }

    const name =
      params.fullName?.trim() || params.email.split("@")[0]?.trim() || "Learner";

    await this.emailService.sendWelcomeEmail({
      to: params.email,
      name,
    });

    let trackingSaved = false;
    if (this.supabase.isAdminConfigured) {
      const { error } = await this.supabase
        .getAdminClient()
        .from("profiles")
        .upsert(
          {
            id: params.id,
            full_name: name,
            welcome_email_sent_at: new Date().toISOString(),
          },
          { onConflict: "id" },
        );
      trackingSaved = !error;
      if (error) {
        console.warn(
          "[ADMIN_EMAIL] Welcome email sent, but profile tracking failed:",
          error.message,
        );
      }
    }

    return { sent: true, trackingSaved };
  }

  async sendProgressToUser(params: {
    id: string;
    email: string;
    fullName?: string | null;
    completedLessons: number;
    totalLessons: number;
    completedChallenges: number;
    totalXp: number;
  }): Promise<TrackedEmailResult> {
    if (!this.emailService.isConfigured) {
      throw new Error("Email provider is not configured.");
    }

    const name =
      params.fullName?.trim() || params.email.split("@")[0]?.trim() || "Learner";

    await this.emailService.sendProgressUpdateEmail({
      to: params.email,
      name,
      completedLessons: params.completedLessons,
      totalLessons: params.totalLessons,
      completedChallenges: params.completedChallenges,
      totalXp: params.totalXp,
    });

    let trackingSaved = false;
    if (this.supabase.isAdminConfigured) {
      const { error } = await this.supabase
        .getAdminClient()
        .from("profiles")
        .upsert(
          {
            id: params.id,
            full_name: name,
            progress_started_email_sent_at: new Date().toISOString(),
          },
          { onConflict: "id" },
        );
      trackingSaved = !error;
      if (error) {
        console.warn(
          "[ADMIN_EMAIL] Progress email sent, but profile tracking failed:",
          error.message,
        );
      }
    }

    return { sent: true, trackingSaved };
  }
}
