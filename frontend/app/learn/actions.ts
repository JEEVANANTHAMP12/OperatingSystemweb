"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { ApiError } from "@/lib/api";
import { markLessonCompleted } from "@/lib/api-service";
import { getAuthContext } from "@/lib/auth";

const progressSchema = z.object({
  lessonId: z.uuid(),
  slug: z.string().min(1),
  completed: z.enum(["true", "false"]),
});

export async function toggleLessonProgressAction(formData: FormData) {
  const parsed = progressSchema.safeParse({
    lessonId: formData.get("lessonId"),
    slug: formData.get("slug"),
    completed: formData.get("completed"),
  });

  if (!parsed.success) return;

  const { user, accessToken } = await getAuthContext();

  if (!user) {
    redirect(`/login?callbackUrl=/learn/${parsed.data.slug}`);
  }

  if (!accessToken) {
    throw new Error(
      "Your session has expired. Sign in again to update your progress.",
    );
  }

  const completed = parsed.data.completed !== "true";

  try {
    await markLessonCompleted(accessToken, parsed.data.lessonId, completed);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect(`/login?callbackUrl=/learn/${parsed.data.slug}`);
    }

    throw error;
  }

  revalidatePath(`/learn/${parsed.data.slug}`);
  revalidatePath("/learn");
  revalidatePath("/dashboard");
}
