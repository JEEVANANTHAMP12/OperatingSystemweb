import type { AuthenticatedUser } from "../types/entities";
import type { SupabaseService } from "./supabase.service";

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export type MailSender = (message: MailMessage) => Promise<void>;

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
    const response = await fetch("https://api.resend.com/emails", {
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
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(
        `Email API failed with HTTP ${response.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`,
      );
    }
  };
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

function renderEmailShell(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;">
      <p style="margin:0 0 12px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#0284c7;">OS.learn</p>
      <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#0f172a;">${escapeHtml(title)}</h1>
      ${bodyHtml}
      <hr style="margin:28px 0 16px;border:none;border-top:1px solid #e2e8f0;" />
      <p style="margin:0;font-size:12px;color:#64748b;">Keep learning operating systems from first principles.</p>
    </div>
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
    appUrl?: string;
    sender?: MailSender;
    verify?: () => Promise<void>;
  }) {
    if (options?.sender) {
      this.sender = options.sender;
      this.verifier = options.verify;
      this.smtp = options.smtp ?? DEFAULT_SMTP_STATUS;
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
    const cleanName = params.name.replace(/[\r\n\0]+/g, " ").trim() || "Learner";
    const safeName = escapeHtml(cleanName);
    const learnUrl = `${this.appUrl}/learn`;
    const subject = `Welcome to OS.learn, ${cleanName}!`;
    const text = [
      `Hi ${cleanName},`,
      "",
      "Welcome to OS.learn! Your account is verified and ready.",
      "Explore 10 structured modules, 39 lessons, and interactive kernel challenges — all synced to your profile.",
      "",
      `Start your first lesson: ${learnUrl}`,
    ].join("\n");

    const html = renderEmailShell(
      `Welcome to OS.learn, ${cleanName}!`,
      `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">Hi ${safeName},</p>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">Your OS.learn account is verified and ready. Dive into 10 structured modules, 39 lessons, and interactive kernel challenges — your progress, XP, and certificates stay synced automatically.</p>
      <p style="margin:24px 0 8px;">
        <a href="${escapeHtml(learnUrl)}" style="display:inline-block;padding:12px 20px;background:#0284c7;color:#ffffff;text-decoration:none;border-radius:10px;font-size:14px;font-weight:600;">Start your first lesson</a>
      </p>`,
    );

    await this.sendMail({ to: params.to, subject, text, html });
  }

  async sendProgressStartedEmail(params: {
    to: string;
    name: string;
    activityTitle: string;
    kind: "lesson" | "challenge";
  }): Promise<void> {
    const cleanName = params.name.replace(/[\r\n\0]+/g, " ").trim() || "Learner";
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

    const html = renderEmailShell(
      "Your OS.learn progress has begun",
      `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">Hi ${safeName},</p>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">Great start — you completed your first ${kindLabel}: <strong>${safeTitle}</strong>. Your XP, streak, and module progress are now synced to your dashboard.</p>
      <p style="margin:24px 0 8px;">
        <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;padding:12px 20px;background:#0284c7;color:#ffffff;text-decoration:none;border-radius:10px;font-size:14px;font-weight:600;">Continue learning</a>
      </p>`,
    );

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
    const cleanName = params.name.replace(/[\r\n\0]+/g, " ").trim() || "Learner";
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

    const html = renderEmailShell(
      hasStarted ? "Your OS.learn Progress Update" : "Ready to start on OS.learn?",
      `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">Hi ${safeName},</p>
      ${
        hasStarted
          ? `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">Here is a snapshot of your learning progress so far:</p>
             <div style="margin:16px 0;padding:16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
               <p style="margin:0 0 6px;font-size:14px;color:#0f172a;"><strong>Lessons completed:</strong> ${params.completedLessons} / ${params.totalLessons} (${pct}%)</p>
               <p style="margin:0 0 6px;font-size:14px;color:#0f172a;"><strong>Challenges solved:</strong> ${params.completedChallenges}</p>
               <p style="margin:0;font-size:14px;color:#0f172a;"><strong>Total XP earned:</strong> ${params.totalXp} XP</p>
             </div>`
          : `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">You haven&apos;t marked your first lesson complete yet. Jump into Module 1 to start earning XP and tracking your progress.</p>`
      }
      <p style="margin:24px 0 8px;">
        <a href="${escapeHtml(hasStarted ? dashboardUrl : learnUrl)}" style="display:inline-block;padding:12px 20px;background:#0284c7;color:#ffffff;text-decoration:none;border-radius:10px;font-size:14px;font-weight:600;">${hasStarted ? "View dashboard" : "Start learning"}</a>
      </p>`,
    );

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
          `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">${escapeHtml(para).replace(/\n/g, "<br />")}</p>`,
      )
      .join("");

    const html = renderEmailShell(cleanSubject, paragraphs);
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
          await admin.from("profiles").upsert(
            {
              id: user.id,
              full_name: fallbackName,
              role: "learner",
            },
            { onConflict: "id", ignoreDuplicates: true },
          );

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
  }): Promise<{ sent: boolean }> {
    if (!this.emailService.isConfigured) {
      throw new Error("Email provider is not configured.");
    }

    const name =
      params.fullName?.trim() || params.email.split("@")[0]?.trim() || "Learner";

    await this.emailService.sendWelcomeEmail({
      to: params.email,
      name,
    });

    if (this.supabase.isAdminConfigured) {
      await this.supabase
        .getAdminClient()
        .from("profiles")
        .upsert(
          {
            id: params.id,
            full_name: name,
            role: "learner",
            welcome_email_sent_at: new Date().toISOString(),
          },
          { onConflict: "id" },
        );
    }

    return { sent: true };
  }

  async sendProgressToUser(params: {
    id: string;
    email: string;
    fullName?: string | null;
    completedLessons: number;
    totalLessons: number;
    completedChallenges: number;
    totalXp: number;
  }): Promise<{ sent: boolean }> {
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

    if (this.supabase.isAdminConfigured) {
      await this.supabase
        .getAdminClient()
        .from("profiles")
        .upsert(
          {
            id: params.id,
            full_name: name,
            role: "learner",
            progress_started_email_sent_at: new Date().toISOString(),
          },
          { onConflict: "id" },
        );
    }

    return { sent: true };
  }
}
