import { updateIssueStatus } from "@/services/issues";
import { apiError, apiResult, getApiUser, readJson } from "@/lib/api-server";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  const { id } = await context.params;
  try {
    const body = await readJson(request);
    return apiResult(await updateIssueStatus(auth.user.id, id, { status: body.status }));
  } catch (error) {
    console.error("PATCH /api/issues/[id]/status failed", error);
    return apiError("Could not update the issue status. Please try again.", 500);
  }
}
