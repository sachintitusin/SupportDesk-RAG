import { Prisma, Role } from "@prisma/client";
import { prisma } from "../prisma.js";
import { hashPassword } from "../auth/password.js";
import { toPublicUser, type PublicUser } from "../auth/authService.js";

export class AgentServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
  }
}

export async function listSupportAgents(): Promise<PublicUser[]> {
  const users = await prisma.user.findMany({
    where: { role: Role.SUPPORT_AGENT },
    orderBy: { email: "asc" },
  });
  return users.map(toPublicUser);
}

export async function createSupportAgent(
  email: string,
  password: string,
): Promise<PublicUser> {
  try {
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: await hashPassword(password),
        role: Role.SUPPORT_AGENT,
      },
    });
    return toPublicUser(user);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AgentServiceError("Email already in use", 409);
    }
    throw error;
  }
}

export async function removeSupportAgent(agentId: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: agentId } });
  if (!user || user.role !== Role.SUPPORT_AGENT) {
    throw new AgentServiceError("Support agent not found", 404);
  }

  await prisma.user.delete({ where: { id: agentId } });
}
