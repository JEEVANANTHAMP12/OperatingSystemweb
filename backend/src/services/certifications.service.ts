import type {
  CertificationRecord,
  UserChallengeProgressRecord,
} from "../types/challenges";

export class CertificationsService {
  private certifications: CertificationRecord[] = [];
  private challengeProgress: UserChallengeProgressRecord[] = [];

  findAllByUser(userId: string): Promise<CertificationRecord[]> {
    return Promise.resolve(
      this.certifications
        .filter((c) => c.user_id === userId)
        .sort((a, b) => new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime()),
    );
  }

  findOne(certificateCode: string): Promise<CertificationRecord | undefined> {
    return Promise.resolve(this.certifications.find((c) => c.certificate_code === certificateCode));
  }

  async create(dto: {
    userId: string;
    moduleId: string;
    certificateCode: string;
  }): Promise<CertificationRecord> {
    const now = new Date().toISOString();
    const created: CertificationRecord = {
      id: crypto.randomUUID(),
      user_id: dto.userId,
      module_id: dto.moduleId,
      certificate_code: dto.certificateCode,
      issued_at: now,
    };
    this.certifications.push(created);
    return created;
  }

  // Challenge progress methods
  findChallengeProgress(
    userId: string,
    challengeId: string,
  ): Promise<UserChallengeProgressRecord | undefined> {
    return Promise.resolve(
      this.challengeProgress.find(
        (p) => p.user_id === userId && p.challenge_id === challengeId,
      ),
    );
  }

  findAllChallengeProgressByUser(
    userId: string,
  ): Promise<UserChallengeProgressRecord[]> {
    return Promise.resolve(this.challengeProgress.filter((p) => p.user_id === userId));
  }

  async completeChallenge(dto: {
    userId: string;
    challengeId: string;
    xpPoints: number;
  }): Promise<{
    progress: UserChallengeProgressRecord;
    xpEarned: number;
    isNewCompletion: boolean;
  }> {
    const existing = await this.findChallengeProgress(dto.userId, dto.challengeId);
    const now = new Date().toISOString();

    if (existing && existing.completed) {
      return {
        progress: existing,
        xpEarned: 0,
        isNewCompletion: false,
      };
    }

    if (existing) {
      existing.attempts += 1;
      existing.completed = true;
      existing.completed_at = now;
      existing.updated_at = now;
    } else {
      const created: UserChallengeProgressRecord = {
        id: crypto.randomUUID(),
        user_id: dto.userId,
        challenge_id: dto.challengeId,
        completed: true,
        attempts: 1,
        completed_at: now,
        created_at: now,
        updated_at: now,
      };
      this.challengeProgress.push(created);
    }

    return {
      progress: existing ?? this.challengeProgress[this.challengeProgress.length - 1]!,
      xpEarned: dto.xpPoints,
      isNewCompletion: true,
    };
  }

  async getUserStats(userId: string): Promise<{
    totalXp: number;
    challengesCompleted: number;
    certificationsEarned: number;
    lessonsCompleted: number;
  }> {
    const userProgress = this.challengeProgress.filter((p) => p.user_id === userId);
    const completedChallenges = userProgress.filter((p) => p.completed);
    const totalXp = completedChallenges.reduce((sum, p) => sum + 10, 0);
    const userCerts = this.certifications.filter((c) => c.user_id === userId);

    return {
      totalXp,
      challengesCompleted: completedChallenges.length,
      certificationsEarned: userCerts.length,
      lessonsCompleted: 0,
    };
  }
}
