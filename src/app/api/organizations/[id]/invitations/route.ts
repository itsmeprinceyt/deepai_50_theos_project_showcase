import { inviteToOrganization } from "@/services/organizations";
import { apiError, apiResult, getApiUser, readJson } from "@/lib/api-server";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  const { id } = await context.params;
  try {
    const body = await readJson(request);
    return apiResult(
      await inviteToOrganization(auth.user.id, id, { username: body.username }),
      201,
    );
  } catch (error) {
    console.error("POST /api/organizations/[id]/invitations failed", error);
    return apiError("Could not send the invitation. Please try again.", 500);
  }
}
