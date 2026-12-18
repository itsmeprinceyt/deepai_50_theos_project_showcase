import { deleteIssue, updateIssue } from "@/services/issues";
import { apiError, apiResult, getApiUser, readJson } from "@/lib/api-server";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  const { id } = await context.params;
  try {
    const body = await readJson(request);
    return apiResult(
      await updateIssue(auth.user.id, id, {
        title: body.title,
        description: body.description,
        priority: body.priority,
      }),
    );
  } catch (error) {
    console.error("PATCH /api/issues/[id] failed", error);
    return apiError("Could not update the issue. Please try again.", 500);
  }
}

export async function DELETE(_request: Request, context: Context) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  const { id } = await context.params;
  try {
    return apiResult(await deleteIssue(auth.user.id, id));
  } catch (error) {
    console.error("DELETE /api/issues/[id] failed", error);
    return apiError("Could not delete the issue. Please try again.", 500);
  }
}
