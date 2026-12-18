import { createIssue } from "@/services/issues";
import { apiError, apiResult, getApiUser, readJson } from "@/lib/api-server";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  const { id } = await context.params;
  try {
    const body = await readJson(request);
    return apiResult(
      await createIssue(auth.user.id, id, {
        title: body.title,
        description: body.description,
        priority: body.priority,
      }),
      201,
    );
  } catch (error) {
    console.error("POST /api/projects/[id]/issues failed", error);
    return apiError("Could not create the issue. Please try again.", 500);
  }
}
