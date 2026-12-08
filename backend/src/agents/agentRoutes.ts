import { Router } from "express";
import { Role } from "@prisma/client";
import { z } from "zod";
import {
  requireAuth,
  requireRole,
} from "../auth/middleware.js";
import {
  AgentServiceError,
  createSupportAgent,
  removeSupportAgent,
} from "./agentService.js";

const createAgentSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const agentsRouter = Router();

agentsRouter.post(
  "/",
  requireAuth,
  requireRole(Role.ADMINISTRATOR),
  async (req, res) => {
    const parsed = createAgentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid agent payload" });
      return;
    }

    try {
      const user = await createSupportAgent(
        parsed.data.email,
        parsed.data.password,
      );
      res.status(201).json({ user });
    } catch (error) {
      if (error instanceof AgentServiceError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      throw error;
    }
  },
);

agentsRouter.delete(
  "/:id",
  requireAuth,
  requireRole(Role.ADMINISTRATOR),
  async (req, res) => {
    try {
      await removeSupportAgent(req.params.id);
      res.status(204).send();
    } catch (error) {
      if (error instanceof AgentServiceError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      throw error;
    }
  },
);
