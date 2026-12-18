import { createProject } from "@/services/projects";
import { apiError, apiResult, getApiUser, readJson } from "@/lib/api-server";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  const { id } = await context.params;
  try {
    const body = await readJson(request);
    return apiResult(
      await createProject(auth.user.id, id, {
        name: body.name,
        githubUrl: body.githubUrl,
        color: body.color,
      }),
      201,
    );
  } catch (error) {
    console.error("POST /api/organizations/[id]/projects failed", error);
    return apiError("Could not create the project. Please try again.", 500);
  }
}
