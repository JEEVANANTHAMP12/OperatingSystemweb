import type { ChallengeRecord } from "../types/challenges";
import { INITIAL_CHALLENGES } from "../data/challenges.data";

export class ChallengesService {
  private challenges: ChallengeRecord[] = [];

  constructor() {
    this.loadFromData(INITIAL_CHALLENGES);
  }

  async findAll(moduleId?: string): Promise<ChallengeRecord[]> {
    let filtered = this.challenges;
    if (moduleId) {
      filtered = filtered.filter((c) => c.module_id === moduleId);
    }
    return [...filtered].sort((a, b) => a.order_index - b.order_index);
  }

  findOne(id: string): ChallengeRecord {
    const challenge = this.challenges.find((c) => c.id === id);
    if (!challenge) {
      throw new Error("Challenge not found.");
    }
    return challenge;
  }

  findByLesson(lessonId: string): ChallengeRecord[] {
    return this.challenges
      .filter((c) => c.lesson_id === lessonId)
      .sort((a, b) => a.order_index - b.order_index);
  }

  create(dto: {
    moduleId: string;
    lessonId?: string | null;
    title: string;
    description: string;
    type: "terminal" | "code" | "quiz" | "simulation";
    instructions: string;
    starterCode?: string | null;
    solution?: string | null;
    testCases?: unknown[];
    orderIndex?: number;
    xpPoints?: number;
  }): ChallengeRecord {
    const now = new Date().toISOString();
    const created: ChallengeRecord = {
      id: crypto.randomUUID(),
      module_id: dto.moduleId,
      lesson_id: dto.lessonId ?? null,
      title: dto.title.trim(),
      description: dto.description.trim(),
      type: dto.type,
      instructions: dto.instructions.trim(),
      starter_code: dto.starterCode ?? null,
      solution: dto.solution ?? null,
      test_cases: dto.testCases ?? [],
      order_index: dto.orderIndex ?? 0,
      xp_points: dto.xpPoints ?? 10,
      created_at: now,
      updated_at: now,
    };
    this.challenges.push(created);
    return created;
  }

  update(
    id: string,
    dto: Partial<{
      title: string;
      description: string;
      type: "terminal" | "code" | "quiz" | "simulation";
      instructions: string;
      starterCode: string | null;
      solution: string | null;
      testCases: unknown[];
      orderIndex: number;
      xpPoints: number;
    }>,
  ): ChallengeRecord {
    const challenge = this.findOne(id);
    if (dto.title !== undefined) challenge.title = dto.title.trim();
    if (dto.description !== undefined) challenge.description = dto.description.trim();
    if (dto.type !== undefined) challenge.type = dto.type;
    if (dto.instructions !== undefined) challenge.instructions = dto.instructions.trim();
    if (dto.starterCode !== undefined) challenge.starter_code = dto.starterCode;
    if (dto.solution !== undefined) challenge.solution = dto.solution;
    if (dto.testCases !== undefined) challenge.test_cases = dto.testCases;
    if (dto.orderIndex !== undefined) challenge.order_index = dto.orderIndex;
    if (dto.xpPoints !== undefined) challenge.xp_points = dto.xpPoints;
    challenge.updated_at = new Date().toISOString();
    return challenge;
  }

  remove(id: string): { id: string; deleted: true } {
    const index = this.challenges.findIndex((c) => c.id === id);
    if (index === -1) {
      throw new Error("Challenge not found.");
    }
    this.challenges.splice(index, 1);
    return { id, deleted: true };
  }

  // For seeding initial challenges from data
  loadFromData(challenges: ChallengeRecord[]): void {
    this.challenges = [...challenges];
  }
}
