import { removeMember, updateMemberRole } from "@/services/organizations";
import { apiError, apiResult, getApiUser, readJson } from "@/lib/api-server";

type Context = { params: Promise<{ id: string; userId: string }> };

export async function PATCH(request: Request, context: Context) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  const { id, userId } = await context.params;
  try {
    const body = await readJson(request);
    return apiResult(await updateMemberRole(auth.user.id, id, userId, { role: body.role }));
  } catch (error) {
    console.error("PATCH /api/organizations/[id]/members/[userId] failed", error);
    return apiError("Could not update the member role. Please try again.", 500);
  }
}

export async function DELETE(_request: Request, context: Context) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  const { id, userId } = await context.params;
  try {
    return apiResult(await removeMember(auth.user.id, id, userId));
  } catch (error) {
    console.error("DELETE /api/organizations/[id]/members/[userId] failed", error);
    return apiError("Could not remove the member. Please try again.", 500);
  }
}
