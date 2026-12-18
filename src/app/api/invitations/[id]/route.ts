import { revokeInvitation } from "@/services/organizations";
import { apiError, apiResult, getApiUser } from "@/lib/api-server";

type Context = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, context: Context) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  const { id } = await context.params;
  try {
    return apiResult(await revokeInvitation(auth.user.id, id));
  } catch (error) {
    console.error("DELETE /api/invitations/[id] failed", error);
    return apiError("Could not revoke the invitation. Please try again.", 500);
  }
}
