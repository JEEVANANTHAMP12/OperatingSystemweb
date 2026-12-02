import { IsOptional, IsString, IsUUID } from "class-validator";

export class ListLessonsQueryDto {
  @IsOptional()
  @IsUUID()
  moduleId?: string;

  @IsOptional()
  @IsString()
  moduleSlug?: string;
}
