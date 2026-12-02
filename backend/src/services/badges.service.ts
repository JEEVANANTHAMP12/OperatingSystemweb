import type { BadgeRecord, UserBadgeRecord } from "../types/challenges";

export class BadgesService {
  private badges: BadgeRecord[] = [];
  private userBadges: UserBadgeRecord[] = [];

  async findAll(): Promise<BadgeRecord[]> {
    return [...this.badges];
  }

  async findOne(id: string): Promise<BadgeRecord> {
    const badge = this.badges.find((b) => b.id === id);
    if (!badge) {
      throw new Error("Badge not found.");
    }
    return badge;
  }

  async findUserBadges(userId: string): Promise<UserBadgeRecord[]> {
    return this.userBadges.filter((b) => b.user_id === userId);
  }

  async create(dto: {
    name: string;
    description: string;
    icon: string;
    criteria?: Record<string, unknown>;
  }): Promise<BadgeRecord> {
    const now = new Date().toISOString();
    const created: BadgeRecord = {
      id: crypto.randomUUID(),
      name: dto.name.trim(),
      description: dto.description.trim(),
      icon: dto.icon.trim(),
      criteria: dto.criteria ?? {},
      created_at: now,
    };
    this.badges.push(created);
    return created;
  }

  async awardBadge(dto: {
    userId: string;
    badgeId: string;
  }): Promise<{ badge: BadgeRecord; isNew: boolean }> {
    const existing = this.userBadges.find(
      (b) => b.user_id === dto.userId && b.badge_id === dto.badgeId,
    );

    if (existing) {
      const badge = await this.findOne(dto.badgeId);
      return { badge, isNew: false };
    }

    const now = new Date().toISOString();
    const created: UserBadgeRecord = {
      id: crypto.randomUUID(),
      user_id: dto.userId,
      badge_id: dto.badgeId,
      earned_at: now,
    };
    this.userBadges.push(created);

    const badge = await this.findOne(dto.badgeId);
    return { badge, isNew: true };
  }

  async checkAndAwardBadges(dto: {
    userId: string;
    lessonsCompleted: number;
    challengesCompleted: number;
    streak: number;
    certificationsEarned: number;
  }): Promise<{ badge: BadgeRecord; isNew: boolean }[]> {
    const awarded: { badge: BadgeRecord; isNew: boolean }[] = [];

    for (const badge of this.badges) {
      const alreadyHas = this.userBadges.some(
        (b) => b.user_id === dto.userId && b.badge_id === badge.id,
      );
      if (alreadyHas) continue;

      let shouldAward = false;
      const criteria = badge.criteria;

      if (
        criteria.lessons_completed &&
        typeof criteria.lessons_completed === "number" &&
        dto.lessonsCompleted >= criteria.lessons_completed
      ) {
        shouldAward = true;
      }
      if (
        criteria.challenges_completed &&
        typeof criteria.challenges_completed === "number" &&
        dto.challengesCompleted >= criteria.challenges_completed
      ) {
        shouldAward = true;
      }
      if (
        criteria.streak &&
        typeof criteria.streak === "number" &&
        dto.streak >= criteria.streak
      ) {
        shouldAward = true;
      }
      if (
        criteria.certifications_earned &&
        typeof criteria.certifications_earned === "number" &&
        dto.certificationsEarned >= criteria.certifications_earned
      ) {
        shouldAward = true;
      }

      if (shouldAward) {
        const result = await this.awardBadge({
          userId: dto.userId,
          badgeId: badge.id,
        });
        awarded.push(result);
      }
    }

    return awarded;
  }

  loadInitialBadges(): void {
    const now = new Date().toISOString();
    const initialBadges: BadgeRecord[] = [
      {
        id: crypto.randomUUID(),
        name: "First Steps",
        description: "Complete your first lesson",
        icon: "🐣",
        criteria: { lessons_completed: 1 },
        created_at: now,
      },
      {
        id: crypto.randomUUID(),
        name: "Week Warrior",
        description: "Maintain a 7-day learning streak",
        icon: "🔥",
        criteria: { streak: 7 },
        created_at: now,
      },
      {
        id: crypto.randomUUID(),
        name: "Challenge Accepted",
        description: "Complete your first challenge",
        icon: "⚔️",
        criteria: { challenges_completed: 1 },
        created_at: now,
      },
      {
        id: crypto.randomUUID(),
        name: "OS Foundations Certified",
        description: "Earn the OS Foundations certification",
        icon: "🏆",
        criteria: { certifications_earned: 1 },
        created_at: now,
      },
      {
        id: crypto.randomUUID(),
        name: "OS Master",
        description: "Complete all 6 modules",
        icon: "👑",
        criteria: { lessons_completed: 100 },
        created_at: now,
      },
    ];
    this.badges = initialBadges;
  }
}
