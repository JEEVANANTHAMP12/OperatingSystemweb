export type ModuleRecord = {
  id: string;
  title: string;
  slug: string;
  description: string;
  order: number;
  created_at: string;
  updated_at: string;
};

export type LessonSummary = {
  id: string;
  module_id: string;
  title: string;
  slug: string;
  description: string;
  duration: string;
  level: string;
  order: number;
  created_at: string;
  updated_at: string;
};

export type LessonDetail = LessonSummary & {
  content: string;
};

export type ModuleWithLessons = ModuleRecord & {
  lessons: LessonSummary[];
};

export type ProgressRecord = {
  id: string;
  user_id: string;
  lesson_id: string;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CurriculumResult = {
  modules: ModuleWithLessons[];
  lessons: LessonSummary[];
  error: string | null;
};

export type LessonResult = {
  lesson: (LessonDetail & { module: ModuleRecord }) | null;
  error: string | null;
};
