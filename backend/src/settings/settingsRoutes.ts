import { Router } from "express";
import { Role } from "@prisma/client";
import { requireAuth, requireRole } from "../auth/middleware.js";
import {
  getCustomPrompt,
  resetCustomPrompt,
  saveCustomPrompt,
  SettingsServiceError,
} from "./settingsService.js";

export const settingsRouter = Router();

settingsRouter.get(
  "/custom-prompt",
  requireAuth,
  requireRole(Role.ADMINISTRATOR),
  async (_req, res) => {
    const body = await getCustomPrompt();
    res.status(200).json(body);
  },
);

settingsRouter.put(
  "/custom-prompt",
  requireAuth,
  requireRole(Role.ADMINISTRATOR),
  async (req, res) => {
    try {
      const body = await saveCustomPrompt(req.body?.customPrompt);
      res.status(200).json(body);
    } catch (error) {
      if (error instanceof SettingsServiceError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      throw error;
    }
  },
);

settingsRouter.post(
  "/custom-prompt/reset",
  requireAuth,
  requireRole(Role.ADMINISTRATOR),
  async (_req, res) => {
    const body = await resetCustomPrompt();
    res.status(200).json(body);
  },
);
