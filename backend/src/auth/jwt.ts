import jwt from "jsonwebtoken";
import type { Role } from "@prisma/client";
import { config } from "../config.js";

export type AccessTokenPayload = {
  sub: string;
  role: Role;
};

export function issueAccessToken(userId: string, role: Role): string {
  return jwt.sign({ role }, config.jwtSecret, {
    subject: userId,
    expiresIn: config.jwtExpiresIn,
  } as jwt.SignOptions);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, config.jwtSecret);
  if (typeof decoded === "string" || !decoded.sub || !decoded.role) {
    throw new Error("Invalid token payload");
  }

  return {
    sub: decoded.sub,
    role: decoded.role as Role,
  };
}
