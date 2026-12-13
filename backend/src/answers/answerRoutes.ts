import { Router } from "express";
import { Role } from "@prisma/client";
import { requireAuth, requireRole } from "../auth/middleware.js";
import { AnswerServiceError, askQuestion } from "./answerService.js";

export const answersRouter = Router();

// Ask is agent-only in the initial product; admins manage documents instead.
answersRouter.use(requireAuth, requireRole(Role.SUPPORT_AGENT));

answersRouter.post("/", async (req, res) => {
  try {
    const result = await askQuestion(req.body?.question);
    res.status(200).json(result);
  } catch (error) {
    if (error instanceof AnswerServiceError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    throw error;
  }
});
