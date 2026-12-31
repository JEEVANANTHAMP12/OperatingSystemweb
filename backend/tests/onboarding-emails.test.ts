import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  EmailService,
  OnboardingEmailService,
  type MailMessage,
} from "../src/services/email.service";
import type { SupabaseService } from "../src/services/supabase.service";
import type { AuthenticatedUser } from "../src/types/entities";

type ProfileRow = {
  id: string;
  full_name: string | null;
  welcome_email_sent_at: string | null;
  progress_started_email_sent_at: string | null;
};

function createMockProfileSupabase(
  initial: ProfileRow,
  options: { upsertError?: string } = {},
): {
  supabase: SupabaseService;
  getProfile: () => ProfileRow;
  upserts: Array<Record<string, unknown>>;
} {
  const row: ProfileRow = { ...initial };
  const upserts: Array<Record<string, unknown>> = [];

  const adminClient = {
    from(table: string) {
      assert.equal(table, "profiles");
      return {
        update(patch: Partial<ProfileRow>) {
          const filters: Array<() => boolean> = [];
          const builder = {
            eq(col: keyof ProfileRow, val: unknown) {
              filters.push(() => row[col] === val);
              return builder;
            },
            is(col: keyof ProfileRow, val: unknown) {
              filters.push(() => row[col] === val);
              return builder;
            },
            not(col: keyof ProfileRow, op: string, val: unknown) {
              if (op === "is" && val === null) {
                filters.push(() => row[col] !== null);
              }
              return builder;
            },
            select() {
              return {
                async maybeSingle() {
                  if (!filters.every((fn) => fn())) {
                    return { data: null, error: null };
                  }
                  Object.assign(row, patch);
                  return {
                    data: { id: row.id, full_name: row.full_name },
                    error: null,
                  };
                },
              };
            },
            then(
              resolve: (val: { data: null; error: null }) => void,
              reject?: (err: unknown) => void,
            ) {
              try {
                if (filters.every((fn) => fn())) {
                  Object.assign(row, patch);
                }
                resolve({ data: null, error: null });
              } catch (err) {
                reject?.(err);
              }
            },
          };
          return builder;
        },
        async upsert(values: Record<string, unknown>) {
          upserts.push(values);
          if (options.upsertError) {
            return { error: { message: options.upsertError } };
          }
          Object.assign(row, values);
          return { error: null };
        },
      };
    },
  };

  return {
    supabase: {
      isPublicConfigured: true,
      isAdminConfigured: true,
      getAdminClient: () => adminClient as never,
    } as unknown as SupabaseService,
    getProfile: () => ({ ...row }),
    upserts,
  };
}

const sampleUser: AuthenticatedUser = {
  id: "user-123",
  email: "ada@example.com",
  role: "authenticated",
  userMetadata: { full_name: "Ada <Lovelace>" },
  appMetadata: {},
  token: "token",
};

describe("Onboarding welcome and start-progress emails", () => {
  it("escapes user names and lesson titles in rendered HTML emails", async () => {
    const sent: MailMessage[] = [];
    const emailService = new EmailService({
      appUrl: "https://operatingsystemlearn.vercel.app/",
      sender: async (msg) => {
        sent.push(msg);
      },
    });

    await emailService.sendWelcomeEmail({
      to: "ada@example.com",
      name: "Ada <script>alert(1)</script> https://evil.example/phish",
    });
    await emailService.sendProgressStartedEmail({
      to: "ada@example.com",
      name: "Ada <script>",
      activityTitle: "1.1 <Kernel> & Boot",
      kind: "lesson",
    });

    assert.equal(sent.length, 2);
    assert.match(sent[0].subject, /^Welcome to OS\.learn/);
    assert.equal(sent[0].subject.includes("evil.example"), false);
    assert.equal(sent[0].html.includes("evil.example"), false);
    assert.equal(sent[0].html.includes("<script>"), false);
    assert.equal(sent[0].html.includes("&lt;script&gt;"), true);
    assert.equal(
      sent[0].html.includes("https://operatingsystemlearn.vercel.app/learn"),
      true,
    );

    assert.equal(sent[1].subject, "You started your OS.learn progress!");
    assert.equal(sent[1].html.includes("1.1 &lt;Kernel&gt; &amp; Boot"), true);
    assert.equal(
      sent[1].html.includes("https://operatingsystemlearn.vercel.app/dashboard"),
      true,
    );
  });

  it("sends welcome email once, then start-progress email once after welcome", async () => {
    const sent: MailMessage[] = [];
    const emailService = new EmailService({
      appUrl: "https://operatingsystemlearn.vercel.app",
      sender: async (msg) => {
        sent.push(msg);
      },
    });
    const { supabase, getProfile } = createMockProfileSupabase({
      id: sampleUser.id,
      full_name: "Ada Lovelace",
      welcome_email_sent_at: null,
      progress_started_email_sent_at: null,
    });
    const onboarding = new OnboardingEmailService(supabase, emailService);

    const w1 = await onboarding.ensureWelcomeEmail(sampleUser);
    const w2 = await onboarding.ensureWelcomeEmail(sampleUser);
    assert.deepEqual(w1, { sent: true });
    assert.deepEqual(w2, { sent: false });
    assert.equal(sent.length, 1);
    assert.match(sent[0].subject, /Welcome to OS\.learn, Ada Lovelace!/);
    assert.notEqual(getProfile().welcome_email_sent_at, null);

    const p1 = await onboarding.notifyProgressStarted(sampleUser, {
      activityTitle: "What is an Operating System?",
      kind: "lesson",
    });
    const p2 = await onboarding.notifyProgressStarted(sampleUser, {
      activityTitle: "OS Structure & Kernel",
      kind: "challenge",
    });
    assert.deepEqual(p1, { sent: true });
    assert.deepEqual(p2, { sent: false });
    assert.equal(sent.length, 2);
    assert.equal(sent[1].subject, "You started your OS.learn progress!");
    assert.match(sent[1].text, /What is an Operating System\?/);
    assert.notEqual(getProfile().progress_started_email_sent_at, null);
  });

  it("sends welcome before start-progress if first progress happens first, and rolls back on SMTP failure", async () => {
    const sent: MailMessage[] = [];
    let failFirst = true;
    const emailService = new EmailService({
      appUrl: "https://operatingsystemlearn.vercel.app",
      sender: async (msg) => {
        if (failFirst) {
          failFirst = false;
          throw new Error("Temporary SMTP failure");
        }
        sent.push(msg);
      },
    });
    const { supabase, getProfile } = createMockProfileSupabase({
      id: sampleUser.id,
      full_name: null,
      welcome_email_sent_at: null,
      progress_started_email_sent_at: null,
    });
    const onboarding = new OnboardingEmailService(supabase, emailService);

    // First call fails on welcome email -> claim is rolled back.
    const failed = await onboarding.ensureWelcomeEmail(sampleUser);
    assert.deepEqual(failed, { sent: false });
    assert.equal(getProfile().welcome_email_sent_at, null);

    // Completing first progress triggers welcome first, then start-progress.
    const started = await onboarding.notifyProgressStarted(sampleUser, {
      activityTitle: "System Call Dispatcher",
      kind: "challenge",
    });
    assert.deepEqual(started, { sent: true });
    assert.equal(sent.length, 2);
    assert.match(sent[0].subject, /Welcome to OS\.learn/);
    assert.equal(sent[1].subject, "You started your OS.learn progress!");
    assert.match(sent[1].text, /first challenge.*System Call Dispatcher/);
  });

  it("omits the nonexistent profile role column and reports whether email tracking was saved", async () => {
    const sent: MailMessage[] = [];
    const emailService = new EmailService({
      appUrl: "https://operatingsystemlearn.vercel.app",
      sender: async (message) => {
        sent.push(message);
      },
    });
    const { supabase, upserts } = createMockProfileSupabase({
      id: sampleUser.id,
      full_name: "Ada Lovelace",
      welcome_email_sent_at: null,
      progress_started_email_sent_at: null,
    });
    const onboarding = new OnboardingEmailService(supabase, emailService);

    const welcome = await onboarding.sendWelcomeToUser({
      id: sampleUser.id,
      email: sampleUser.email!,
      fullName: "Ada Lovelace",
    });
    assert.deepEqual(welcome, { sent: true, trackingSaved: true });

    const progress = await onboarding.sendProgressToUser({
      id: sampleUser.id,
      email: sampleUser.email!,
      fullName: "Ada Lovelace",
      completedLessons: 1,
      totalLessons: 10,
      completedChallenges: 0,
      totalXp: 10,
    });
    assert.deepEqual(progress, { sent: true, trackingSaved: true });
    assert.equal(sent.length, 2);
    assert.equal(upserts.length, 2);
    assert.equal(upserts.some((record) => "role" in record), false);

    const failing = createMockProfileSupabase(
      {
        id: sampleUser.id,
        full_name: "Ada Lovelace",
        welcome_email_sent_at: null,
        progress_started_email_sent_at: null,
      },
      { upsertError: "database unavailable" },
    );
    const result = await new OnboardingEmailService(
      failing.supabase,
      emailService,
    ).sendWelcomeToUser({
      id: sampleUser.id,
      email: sampleUser.email!,
      fullName: "Ada Lovelace",
    });
    assert.deepEqual(result, { sent: true, trackingSaved: false });
  });
});
