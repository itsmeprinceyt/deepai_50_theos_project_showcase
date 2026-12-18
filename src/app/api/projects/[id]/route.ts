import { deleteProject, updateProject } from "@/services/projects";
import { apiError, apiResult, getApiUser, readJson } from "@/lib/api-server";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  const { id } = await context.params;
  try {
    const body = await readJson(request);
    return apiResult(
      await updateProject(auth.user.id, id, {
        name: body.name,
        githubUrl: body.githubUrl,
        color: body.color,
      }),
    );
  } catch (error) {
    console.error("PATCH /api/projects/[id] failed", error);
    return apiError("Could not update the project. Please try again.", 500);
  }
}

export async function DELETE(_request: Request, context: Context) {
  const auth = await getApiUser();
  if (auth.response) return auth.response;
  const { id } = await context.params;
  try {
    return apiResult(await deleteProject(auth.user.id, id));
  } catch (error) {
    console.error("DELETE /api/projects/[id] failed", error);
    return apiError("Could not delete the project. Please try again.", 500);
  }
}
