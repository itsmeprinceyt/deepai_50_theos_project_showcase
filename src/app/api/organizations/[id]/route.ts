import {
  deleteOrganization,
  updateOrganization,
} from "@/services/organizations";
import { apiError, apiResult, getApiUser, readJson } from "@/lib/api-server";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  const { id } = await context.params;
  try {
    const body = await readJson(request);
    return apiResult(await updateOrganization(auth.user.id, id, { name: body.name }));
  } catch (error) {
    console.error("PATCH /api/organizations/[id] failed", error);
    return apiError("Could not update the organization. Please try again.", 500);
  }
}

export async function DELETE(_request: Request, context: Context) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  const { id } = await context.params;
  try {
    return apiResult(await deleteOrganization(auth.user.id, id));
  } catch (error) {
    console.error("DELETE /api/organizations/[id] failed", error);
    return apiError("Could not delete the organization. Please try again.", 500);
  }
}
