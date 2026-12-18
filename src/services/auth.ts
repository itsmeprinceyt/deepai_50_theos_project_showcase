// Auth service: account creation (used by POST /api/auth/register).

import "server-only";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { validatePassword, validateUsername } from "@/lib/validation";
import { actionError, actionOk, type ActionResult } from "@/lib/result";

export type RegisterInput = {
  username?: unknown;
  password?: unknown;
  confirmPassword?: unknown;
};

export async function registerUser(
  input: RegisterInput,
): Promise<ActionResult<{ username: string }>> {
  const usernameResult = validateUsername(
    typeof input.username === "string" ? input.username : "",
  );
  if (!usernameResult.ok) return actionError(usernameResult.error);

  const passwordResult = validatePassword(
    typeof input.password === "string" ? input.password : "",
  );
  if (!passwordResult.ok) return actionError(passwordResult.error);

  const confirm = typeof input.confirmPassword === "string" ? input.confirmPassword : "";
  if (passwordResult.value !== confirm) return actionError("Passwords do not match.");

  const username = usernameResult.value;
  const usernameLower = username.toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { usernameLower },
    select: { id: true },
  });
  if (existing) return actionError("That username is already taken. Try another one.");

  const passwordHash = await bcrypt.hash(passwordResult.value, 10);
  try {
    await prisma.user.create({
      data: { username, usernameLower, passwordHash },
      select: { id: true },
    });
  } catch {
    return actionError("That username is already taken. Try another one.");
  }

  return actionOk({ username }, "Account created.");
}
