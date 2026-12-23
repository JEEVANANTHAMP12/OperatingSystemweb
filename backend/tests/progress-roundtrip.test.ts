import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { LessonsService } from "../src/services/lessons.service";
import { ProgressService } from "../src/services/progress.service";
import {
  ServiceRoleConfigurationError,
  type SupabaseService,
} from "../src/services/supabase.service";

const LESSON_UUID = "11111111-1111-4111-8111-111111111111";

function createMockSupabase(options: {
  missingLesson?: boolean;
  adminConfigured?: boolean;
} = {}): SupabaseService {
  const progressRows: Array<Record<string, unknown>> = [];

  const mockClient = {
    from(table: string) {
      if (table === "lessons") {
        return {
          select() {
            return {
              eq(_col: string, slug: string) {
                return {
                  async maybeSingle() {
                    if (options.missingLesson || slug !== "process-concept") {
                      return { data: null, error: null };
                    }
                    return {
                      data: { id: LESSON_UUID, slug: "process-concept" },
                      error: null,
                    };
                  },
                };
              },
              async limit() {
                if (options.missingLesson) {
                  return { data: [], error: null };
                }
                return {
                  data: [{ id: LESSON_UUID, slug: "process-concept" }],
                  error: null,
                };
              },
            };
          },
        };
      }

      if (table === "progress") {
        return {
          select() {
            return {
              eq() {
                return {
                  async order() {
                    return { data: progressRows, error: null };
                  },
                };
              },
            };
          },
          upsert(row: Record<string, unknown>) {
            const stored = {
              id: "prog-1",
              ...row,
              created_at: "2026-01-01T00:00:00.000Z",
              updated_at: "2026-01-01T00:00:00.000Z",
            };
            progressRows.splice(0, progressRows.length, stored);
            return {
              select() {
                return {
                  async single() {
                    return { data: stored, error: null };
                  },
                };
              },
            };
          },
        };
      }

      throw new Error(`Unexpected table: ${table}`);
    },
  };

  return {
    isPublicConfigured: true,
    isAdminConfigured: options.adminConfigured ?? false,
    getUserClient: () => mockClient,
    getPublicClient: () => mockClient,
    getAdminClient: () => {
      if (options.adminConfigured) return mockClient;
      throw new ServiceRoleConfigurationError();
    },
  } as unknown as SupabaseService;
}

describe("ProgressService local ID <-> DB UUID round-trip", () => {
  it("resolves lesson-<slug> to DB UUID and maps back with the service-role client", async () => {
    const lessons = new LessonsService();
    const service = new ProgressService(
      createMockSupabase({ adminConfigured: true }),
      lessons,
    );

    const writeResult = await service.setCompleted(
      "user-1",
      "token-1",
      "lesson-process-concept",
      true,
    );

    assert.equal(writeResult.dbLessonId, LESSON_UUID);
    assert.equal(writeResult.record.lesson_id, "lesson-process-concept");
    assert.equal(writeResult.record.completed, true);

    const listed = await service.list("user-1", "token-1");
    assert.equal(listed.length, 1);
    assert.equal(listed[0].lesson_id, "lesson-process-concept");
  });

  it("requires service-role access for progress writes", async () => {
    const service = new ProgressService(createMockSupabase(), new LessonsService());
    await assert.rejects(
      () =>
        service.setCompleted(
          "user-1",
          "token-1",
          "lesson-process-concept",
          true,
        ),
      ServiceRoleConfigurationError,
    );
  });

  it("throws when the lesson is missing from the database", async () => {
    const lessons = new LessonsService();
    const service = new ProgressService(
      createMockSupabase({ missingLesson: true }),
      lessons,
    );

    await assert.rejects(
      () =>
        service.setCompleted(
          "user-1",
          "token-1",
          "lesson-process-concept",
          true,
        ),
      /not available in the database/i,
    );
  });
});
