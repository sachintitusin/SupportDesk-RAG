import { Router } from "express";
import { Role } from "@prisma/client";
import multer from "multer";
import { requireAuth, requireRole, type AuthenticatedRequest } from "../auth/middleware.js";
import {
  DocumentServiceError,
  MAX_DOCUMENT_BYTES,
  createDocument,
  getDocument,
  listDocuments,
  removeDocument,
  replaceDocument,
} from "./documentService.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_DOCUMENT_BYTES },
});

export const documentsRouter = Router();

documentsRouter.use(requireAuth, requireRole(Role.ADMINISTRATOR));

function handleUpload(fieldName: string) {
  return (req: AuthenticatedRequest, res: import("express").Response, next: import("express").NextFunction) => {
    upload.single(fieldName)(req, res, (error: unknown) => {
      if (error) {
        res.status(400).json({ error: "Invalid upload" });
        return;
      }
      next();
    });
  };
}

function sendServiceError(
  error: unknown,
  res: import("express").Response,
): boolean {
  if (error instanceof DocumentServiceError) {
    res.status(error.statusCode).json({ error: error.message });
    return true;
  }
  return false;
}

documentsRouter.post("/", handleUpload("file"), async (req: AuthenticatedRequest, res) => {
  try {
    const document = await createDocument(req.auth!.userId, req.file);
    res.status(201).json({ document });
  } catch (error) {
    if (!sendServiceError(error, res)) {
      throw error;
    }
  }
});

documentsRouter.get("/", async (_req, res) => {
  const documents = await listDocuments();
  res.status(200).json({ documents });
});

documentsRouter.get("/:id", async (req, res) => {
  try {
    const document = await getDocument(req.params.id);
    res.status(200).json({ document });
  } catch (error) {
    if (!sendServiceError(error, res)) {
      throw error;
    }
  }
});

documentsRouter.put("/:id", handleUpload("file"), async (req: AuthenticatedRequest, res) => {
  try {
    const document = await replaceDocument(String(req.params.id), req.file);
    res.status(200).json({ document });
  } catch (error) {
    if (!sendServiceError(error, res)) {
      throw error;
    }
  }
});

documentsRouter.delete("/:id", async (req, res) => {
  try {
    await removeDocument(req.params.id);
    res.status(204).send();
  } catch (error) {
    if (!sendServiceError(error, res)) {
      throw error;
    }
  }
});
