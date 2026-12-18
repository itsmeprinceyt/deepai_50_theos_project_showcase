import { createOrganization } from "@/services/organizations";
import { apiError, apiResult, getApiUser, readJson } from "@/lib/api-server";

export async function POST(request: Request) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  try {
    const body = await readJson(request);
    return apiResult(await createOrganization(auth.user.id, { name: body.name }), 201);
  } catch (error) {
    console.error("POST /api/organizations failed", error);
    return apiError("Could not create the organization. Please try again.", 500);
  }
}
