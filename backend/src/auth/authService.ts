import { Role, type User } from "@prisma/client";
import { prisma } from "../prisma.js";
import { hashPassword, verifyPassword } from "./password.js";
import { issueAccessToken } from "./jwt.js";

export type PublicUser = {
  id: string;
  email: string;
  role: Role;
};

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
  };
}

export class AuthError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
  }
}

export async function login(
  email: string,
  password: string,
): Promise<{ token: string; user: PublicUser }> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new AuthError("Invalid email or password", 401);
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new AuthError("Invalid email or password", 401);
  }

  return {
    token: issueAccessToken(user.id, user.role),
    user: toPublicUser(user),
  };
}

export async function getUserById(id: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    throw new AuthError("Unauthorized", 401);
  }
  return toPublicUser(user);
}

export async function ensureAdministratorSeed(
  email: string,
  password: string,
): Promise<void> {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return;
  }

  await prisma.user.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      role: Role.ADMINISTRATOR,
    },
  });
}
