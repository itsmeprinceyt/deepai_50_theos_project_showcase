import { leaveOrganization } from "@/services/organizations";
import { apiError, apiResult, getApiUser } from "@/lib/api-server";

type Context = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: Context) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  const { id } = await context.params;
  try {
    return apiResult(await leaveOrganization(auth.user.id, id));
  } catch (error) {
    console.error("POST /api/organizations/[id]/leave failed", error);
    return apiError("Could not leave the organization. Please try again.", 500);
  }
}
