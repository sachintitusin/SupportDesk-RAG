import path from "node:path";
import { DocumentStatus, type Document } from "@prisma/client";
import { prisma } from "../prisma.js";
import { chunkText } from "./chunking.js";
import { embedAndStoreChunks } from "./embeddings.js";
import { isRetrievalEligible } from "./eligibility.js";
import { extensionOf, extractText } from "./extract.js";

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

const ALLOWED_EXTENSIONS = new Set([".pdf", ".txt", ".md"]);

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/x-markdown",
  "application/octet-stream",
]);

export class DocumentServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
  }
}

export type PublicDocument = {
  id: string;
  originalFilename: string;
  contentType: string;
  sizeBytes: number;
  status: DocumentStatus;
  failureReason: string | null;
  uploadedById: string;
  createdAt: Date;
  updatedAt: Date;
  retrievalEligible: boolean;
};

function toPublicDocument(document: Document): PublicDocument {
  return {
    id: document.id,
    originalFilename: document.originalFilename,
    contentType: document.contentType,
    sizeBytes: document.sizeBytes,
    status: document.status,
    failureReason: document.failureReason,
    uploadedById: document.uploadedById,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
    retrievalEligible: isRetrievalEligible(document.status),
  };
}

export function storedFilename(originalName: string): string {
  const normalized = originalName.replace(/\\/g, "/");
  return path.basename(normalized);
}

export function validateUpload(file: Express.Multer.File | undefined): void {
  if (!file) {
    throw new DocumentServiceError("File is required", 400);
  }

  if (file.size > MAX_DOCUMENT_BYTES) {
    throw new DocumentServiceError("File exceeds 10 MB limit", 400);
  }

  const filename = storedFilename(file.originalname);
  const ext = extensionOf(filename);
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new DocumentServiceError("Unsupported file type", 400);
  }

  if (file.mimetype && !ALLOWED_MIME_TYPES.has(file.mimetype)) {
    throw new DocumentServiceError("Unsupported file type", 400);
  }
}

// Extract -> chunk -> embed. READY only after embeddings succeed.
async function processDocument(
  documentId: string,
  filename: string,
  buffer: Buffer,
): Promise<Document> {
  await prisma.documentChunk.deleteMany({ where: { documentId } });

  try {
    const extracted = await extractText(filename, buffer);
    const chunks = chunkText(extracted);

    if (chunks.length === 0) {
      return prisma.document.update({
        where: { id: documentId },
        data: {
          status: DocumentStatus.FAILED,
          extractedText: extracted,
          failureReason: "No extractable text",
        },
      });
    }

    await prisma.documentChunk.createMany({
      data: chunks.map((content, index) => ({
        documentId,
        index,
        content,
      })),
    });

    const storedChunks = await prisma.documentChunk.findMany({
      where: { documentId },
      orderBy: { index: "asc" },
      select: { id: true, content: true },
    });

    try {
      await embedAndStoreChunks(storedChunks);
    } catch (error) {
      console.error("Document embedding failed", { documentId, error });
      return prisma.document.update({
        where: { id: documentId },
        data: {
          status: DocumentStatus.FAILED,
          extractedText: extracted,
          failureReason: "Embedding failed",
        },
      });
    }

    return prisma.document.update({
      where: { id: documentId },
      data: {
        status: DocumentStatus.READY,
        extractedText: extracted,
        failureReason: null,
      },
    });
  } catch {
    return prisma.document.update({
      where: { id: documentId },
      data: {
        status: DocumentStatus.FAILED,
        extractedText: null,
        failureReason: "Processing failed",
      },
    });
  }
}

export async function createDocument(
  uploadedById: string,
  file: Express.Multer.File | undefined,
): Promise<PublicDocument> {
  validateUpload(file);
  const upload = file!;
  const originalFilename = storedFilename(upload.originalname);

  const document = await prisma.document.create({
    data: {
      originalFilename,
      contentType: upload.mimetype || "application/octet-stream",
      sizeBytes: upload.size,
      status: DocumentStatus.PROCESSING,
      uploadedById,
    },
  });

  const processed = await processDocument(
    document.id,
    originalFilename,
    upload.buffer,
  );
  return toPublicDocument(processed);
}

export async function listDocuments(): Promise<PublicDocument[]> {
  const documents = await prisma.document.findMany({
    orderBy: { createdAt: "desc" },
  });
  return documents.map(toPublicDocument);
}

export async function getDocument(id: string): Promise<PublicDocument> {
  const document = await prisma.document.findUnique({ where: { id } });
  if (!document) {
    throw new DocumentServiceError("Document not found", 404);
  }
  return toPublicDocument(document);
}

export async function replaceDocument(
  id: string,
  file: Express.Multer.File | undefined,
): Promise<PublicDocument> {
  const existing = await prisma.document.findUnique({ where: { id } });
  if (!existing) {
    throw new DocumentServiceError("Document not found", 404);
  }

  validateUpload(file);
  const upload = file!;
  const originalFilename = storedFilename(upload.originalname);

  await prisma.document.update({
    where: { id },
    data: {
      originalFilename,
      contentType: upload.mimetype || "application/octet-stream",
      sizeBytes: upload.size,
      status: DocumentStatus.PROCESSING,
      extractedText: null,
      failureReason: null,
    },
  });

  const processed = await processDocument(id, originalFilename, upload.buffer);
  return toPublicDocument(processed);
}

export async function removeDocument(id: string): Promise<void> {
  const existing = await prisma.document.findUnique({ where: { id } });
  if (!existing) {
    throw new DocumentServiceError("Document not found", 404);
  }

  await prisma.document.delete({ where: { id } });
}
