import express from "express";
import { authRouter } from "./auth/authRoutes.js";
import { agentsRouter } from "./agents/agentRoutes.js";
import { answersRouter } from "./answers/answerRoutes.js";
import { documentsRouter } from "./documents/documentRoutes.js";
import { settingsRouter } from "./settings/settingsRoutes.js";

export function createApp() {
  const app = express();
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/auth", authRouter);
  app.use("/agents", agentsRouter);
  app.use("/documents", documentsRouter);
  app.use("/answers", answersRouter);
  app.use("/settings", settingsRouter);

  return app;
}
