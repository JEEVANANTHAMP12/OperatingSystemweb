import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";

import type { ProfileRecord } from "../common/types/entities";
import { SupabaseService } from "../supabase/supabase.service";
import type { UpdateProfileDto } from "./dto/update-profile.dto";

type ProfileResponse = {
  profile: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
    createdAt: string;
    updatedAt: string;
  };
};

const PROFILE_COLUMNS = "id, full_name, avatar_url, created_at, updated_at";

@Injectable()
export class UsersService {
  constructor(private readonly supabase: SupabaseService) {}

  async getProfile(userId: string, accessToken: string): Promise<ProfileResponse> {
    const client = this.supabase.getUserClient(accessToken);
    const { data, error } = await client
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    if (!data) {
      throw new NotFoundException("Profile not found.");
    }

    return this.toResponse(data as ProfileRecord);
  }

  async updateProfile(
    userId: string,
    accessToken: string,
    dto: UpdateProfileDto,
  ): Promise<ProfileResponse> {
    const updates: Record<string, string | null> = {};

    if (dto.fullName !== undefined) {
      updates.full_name = dto.fullName?.trim() || null;
    }
    if (dto.avatarUrl !== undefined) {
      updates.avatar_url = dto.avatarUrl?.trim() || null;
    }

    if (Object.keys(updates).length === 0) {
      return this.getProfile(userId, accessToken);
    }

    const client = this.supabase.getUserClient(accessToken);
    const { data, error } = await client
      .from("profiles")
      .update(updates)
      .eq("id", userId)
      .select(PROFILE_COLUMNS)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }
    if (!data) {
      throw new NotFoundException("Profile not found.");
    }

    return this.toResponse(data as ProfileRecord);
  }

  private toResponse(profile: ProfileRecord): ProfileResponse {
    return {
      profile: {
        id: profile.id,
        fullName: profile.full_name,
        avatarUrl: profile.avatar_url,
        createdAt: profile.created_at,
        updatedAt: profile.updated_at,
      },
    };
  }
}
