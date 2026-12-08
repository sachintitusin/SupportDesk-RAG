import { Router } from "express";
import { z } from "zod";
import { AuthError, getUserById, login } from "./authService.js";
import {
  requireAuth,
  type AuthenticatedRequest,
} from "./middleware.js";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const authRouter = Router();

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid login payload" });
    return;
  }

  try {
    const result = await login(parsed.data.email, parsed.data.password);
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof AuthError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    throw error;
  }
});

authRouter.get("/me", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await getUserById(req.auth!.userId);
    res.status(200).json({ user });
  } catch (error) {
    if (error instanceof AuthError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    throw error;
  }
});
