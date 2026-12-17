import { randomUUID } from "node:crypto";
import type { CertificationRecord } from "../types/challenges";
import { INITIAL_MODULES } from "../data/modules.data";
import type { LessonsService } from "./lessons.service";
import type { SupabaseService } from "./supabase.service";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class CertificationsService {
  private readonly fallbackCerts: CertificationRecord[] = [];

  constructor(
    private readonly supabase?: SupabaseService,
    private readonly lessons?: LessonsService,
  ) {}

  private get useDatabase(): boolean {
    return Boolean(this.supabase?.isPublicConfigured);
  }

  async findAllByUser(
    userId: string,
    accessToken?: string,
  ): Promise<CertificationRecord[]> {
    if (!this.useDatabase || !this.supabase) {
      return this.fallbackCerts
        .filter((c) => c.user_id === userId)
        .sort(
          (a, b) =>
            new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime(),
        );
    }

    if (!accessToken) {
      throw new Error("A Supabase access token is required.");
    }

    const client = this.supabase.getUserClient(accessToken);
    const { data, error } = await client
      .from("certifications")
      .select("id, user_id, module_id, certificate_code, issued_at")
      .eq("user_id", userId)
      .order("issued_at", { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []) as CertificationRecord[];
  }

  async findOne(
    certificateCode: string,
  ): Promise<Omit<CertificationRecord, "user_id"> | undefined> {
    if (!this.useDatabase || !this.supabase) {
      const found = this.fallbackCerts.find(
        (c) => c.certificate_code === certificateCode,
      );
      if (!found) return undefined;
      const { user_id: _userId, ...publicCert } = found;
      return publicCert;
    }

    if (!this.supabase.isAdminConfigured) {
      throw new Error(
        "Certificate verification requires SUPABASE_SERVICE_ROLE_KEY.",
      );
    }

    const { data, error } = await this.supabase
      .getAdminClient()
      .from("certifications")
      .select("id, module_id, certificate_code, issued_at")
      .eq("certificate_code", certificateCode)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return (
      (data as Omit<CertificationRecord, "user_id"> | null) ?? undefined
    );
  }

  async issueForModule(dto: {
    userId: string;
    accessToken?: string;
    moduleIdOrSlug: string;
  }): Promise<{ certification: CertificationRecord; created: boolean }> {
    if (!this.useDatabase || !this.supabase) {
      const mod = INITIAL_MODULES.find(
        (m) => m.id === dto.moduleIdOrSlug || m.slug === dto.moduleIdOrSlug,
      );
      if (!mod) throw new Error("Module not found or has no lessons.");
      const modLessons = this.lessons?.findAll(mod.id) ?? [];
      if (modLessons.length === 0) {
        throw new Error("Module not found or has no lessons.");
      }

      const existing = this.fallbackCerts.find(
        (c) => c.user_id === dto.userId && c.module_id === mod.id,
      );
      if (existing) {
        return { certification: existing, created: false };
      }

      const cert: CertificationRecord = {
        id: randomUUID(),
        user_id: dto.userId,
        module_id: mod.id,
        certificate_code: randomUUID().toUpperCase(),
        issued_at: new Date().toISOString(),
      };
      this.fallbackCerts.push(cert);
      return { certification: cert, created: true };
    }

    if (!dto.accessToken) {
      throw new Error("A Supabase access token is required.");
    }

    const userClient = this.supabase.getUserClient(dto.accessToken);
    const modSlugFromCode = INITIAL_MODULES.find(
      (m) => m.id === dto.moduleIdOrSlug || m.slug === dto.moduleIdOrSlug,
    )?.slug;

    const moduleQuery = UUID_RE.test(dto.moduleIdOrSlug)
      ? userClient
          .from("modules")
          .select("id, slug")
          .eq("id", dto.moduleIdOrSlug)
          .maybeSingle()
      : userClient
          .from("modules")
          .select("id, slug")
          .eq("slug", modSlugFromCode ?? dto.moduleIdOrSlug)
          .maybeSingle();

    const { data: moduleRow, error: modErr } = await moduleQuery;
    if (modErr) throw new Error(modErr.message);
    if (!moduleRow) throw new Error("Module not found or has no lessons.");

    const dbModuleId = (moduleRow as { id: string }).id;

    const [{ data: lessonRows, error: lessonsErr }, { data: progressRows, error: progErr }] =
      await Promise.all([
        userClient.from("lessons").select("id").eq("module_id", dbModuleId),
        userClient
          .from("progress")
          .select("lesson_id, completed")
          .eq("user_id", dto.userId),
      ]);

    if (lessonsErr) throw new Error(lessonsErr.message);
    if (progErr) throw new Error(progErr.message);

    const moduleLessons = (lessonRows ?? []) as { id: string }[];
    if (moduleLessons.length === 0) {
      throw new Error("Module not found or has no lessons.");
    }

    const completedLessonIds = new Set(
      ((progressRows ?? []) as { lesson_id: string; completed: boolean }[])
        .filter((p) => p.completed)
        .map((p) => p.lesson_id),
    );

    if (moduleLessons.some((l) => !completedLessonIds.has(l.id))) {
      throw new Error("Complete every lesson in this module first.");
    }

    const { data: existing } = await userClient
      .from("certifications")
      .select("id, user_id, module_id, certificate_code, issued_at")
      .eq("user_id", dto.userId)
      .eq("module_id", dbModuleId)
      .maybeSingle();

    if (existing) {
      return {
        certification: existing as CertificationRecord,
        created: false,
      };
    }

    if (!this.supabase.isAdminConfigured) {
      throw new Error(
        "Issuing certifications requires SUPABASE_SERVICE_ROLE_KEY.",
      );
    }

    const { data: inserted, error: insertErr } = await this.supabase
      .getAdminClient()
      .from("certifications")
      .upsert(
        {
          user_id: dto.userId,
          module_id: dbModuleId,
          certificate_code: randomUUID().toUpperCase(),
        },
        { onConflict: "user_id,module_id", ignoreDuplicates: true },
      )
      .select("id, user_id, module_id, certificate_code, issued_at")
      .maybeSingle();

    if (insertErr) {
      throw new Error(insertErr.message);
    }

    if (inserted) {
      return {
        certification: inserted as CertificationRecord,
        created: true,
      };
    }

    // Concurrent request inserted the certificate first; return the existing record.
    const { data: concurrent, error: fetchErr } = await userClient
      .from("certifications")
      .select("id, user_id, module_id, certificate_code, issued_at")
      .eq("user_id", dto.userId)
      .eq("module_id", dbModuleId)
      .single();

    if (fetchErr) {
      throw new Error(fetchErr.message);
    }

    return {
      certification: concurrent as CertificationRecord,
      created: false,
    };
  }

  async issueIfEligibleForLesson(
    userId: string,
    accessToken: string,
    dbLessonId: string,
  ): Promise<CertificationRecord | null> {
    if (!this.useDatabase || !this.supabase || !this.supabase.isAdminConfigured) {
      return null;
    }

    const { data: lessonRow, error } = await this.supabase
      .getUserClient(accessToken)
      .from("lessons")
      .select("module_id")
      .eq("id", dbLessonId)
      .maybeSingle();

    if (error || !lessonRow) return null;

    try {
      const result = await this.issueForModule({
        userId,
        accessToken,
        moduleIdOrSlug: (lessonRow as { module_id: string }).module_id,
      });
      return result.created ? result.certification : null;
    } catch {
      return null;
    }
  }
}
