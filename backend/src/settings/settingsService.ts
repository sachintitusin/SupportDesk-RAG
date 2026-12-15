import { prisma } from "../prisma.js";
import { CUSTOM_PROMPT_MAX_LENGTH } from "../llm/answerSystemPrompt.js";

const SETTINGS_ID = "default";

export class SettingsServiceError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
  }
}

export type CustomPromptSettingsResponse = {
  customPrompt: string;
};

async function ensureSettingsRow(): Promise<{ customPrompt: string }> {
  return prisma.appSettings.upsert({
    where: { id: SETTINGS_ID },
    create: { id: SETTINGS_ID, customPrompt: "" },
    update: {},
    select: { customPrompt: true },
  });
}

export async function getCustomPrompt(): Promise<CustomPromptSettingsResponse> {
  const row = await ensureSettingsRow();
  return { customPrompt: row.customPrompt };
}

export async function saveCustomPrompt(
  rawCustomPrompt: unknown,
): Promise<CustomPromptSettingsResponse> {
  if (typeof rawCustomPrompt !== "string") {
    throw new SettingsServiceError("Custom prompt must be a string", 400);
  }

  const customPrompt = rawCustomPrompt.trim();
  if (customPrompt.length > CUSTOM_PROMPT_MAX_LENGTH) {
    throw new SettingsServiceError("Custom prompt is too long", 400);
  }

  const row = await prisma.appSettings.upsert({
    where: { id: SETTINGS_ID },
    create: { id: SETTINGS_ID, customPrompt },
    update: { customPrompt },
    select: { customPrompt: true },
  });

  return { customPrompt: row.customPrompt };
}

export async function resetCustomPrompt(): Promise<CustomPromptSettingsResponse> {
  const row = await prisma.appSettings.upsert({
    where: { id: SETTINGS_ID },
    create: { id: SETTINGS_ID, customPrompt: "" },
    update: { customPrompt: "" },
    select: { customPrompt: true },
  });

  return { customPrompt: row.customPrompt };
}
