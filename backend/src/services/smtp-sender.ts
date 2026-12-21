import nodemailer, { type Transporter } from "nodemailer";

import type { MailSender, SmtpConfig } from "./email.service";

/**
 * Node-only Nodemailer SMTP sender used by the legacy Express server (`app.ts`).
 * Kept separate from `email.service.ts` so Cloudflare Workers bundles never
 * import `nodemailer`.
 */
export function createSmtpSender(smtp: SmtpConfig): {
  sender: MailSender;
  verify: () => Promise<void>;
} | null {
  if (!smtp.host || !smtp.user || !smtp.pass || !smtp.fromEmail) {
    return null;
  }

  let transporter: Transporter | null = null;
  const getTransporter = (): Transporter => {
    if (transporter) return transporter;
    transporter = nodemailer.createTransport({
      host: smtp.host!,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: {
        user: smtp.user!,
        pass: smtp.pass!,
      },
    });
    return transporter;
  };

  const fromAddress = smtp.fromEmail ?? smtp.user ?? "";
  const from = smtp.fromName
    ? `"${smtp.fromName.replace(/"/g, "")}" <${fromAddress}>`
    : fromAddress;

  return {
    sender: async (message) => {
      await getTransporter().sendMail({
        from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });
    },
    verify: async () => {
      await getTransporter().verify();
    },
  };
}
