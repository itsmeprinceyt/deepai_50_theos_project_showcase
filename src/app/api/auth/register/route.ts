import { registerUser } from "@/services/auth";
import { apiError, apiResult, readJson } from "@/lib/api-server";

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const result = await registerUser({
      username: body.username,
      password: body.password,
      confirmPassword: body.confirmPassword,
    });
    return apiResult(result, 201);
  } catch (error) {
    console.error("POST /api/auth/register failed", error);
    return apiError("Could not create the account. Please try again.", 500);
  }
}
