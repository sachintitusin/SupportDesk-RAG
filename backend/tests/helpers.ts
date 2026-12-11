import "dotenv/config";
import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcrypt";
import request from "supertest";
import type { Express } from "express";

export const prisma = new PrismaClient();

export const ADMIN_EMAIL = "admin@example.com";
export const ADMIN_PASSWORD = "AdminPassword123!";

export async function resetDatabase(): Promise<void> {
  await prisma.documentChunk.deleteMany();
  await prisma.document.deleteMany();
  await prisma.user.deleteMany();
}

export async function seedAdministrator(): Promise<void> {
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  await prisma.user.create({
    data: {
      email: ADMIN_EMAIL,
      passwordHash,
      role: Role.ADMINISTRATOR,
    },
  });
}

export async function loginAs(
  app: Express,
  email: string,
  password: string,
): Promise<string> {
  const response = await request(app).post("/auth/login").send({ email, password });
  if (response.status !== 200) {
    throw new Error(`Login failed for ${email}: ${response.status}`);
  }
  return response.body.token as string;
}
