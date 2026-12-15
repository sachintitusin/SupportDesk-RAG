import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { Role } from "@prisma/client";
import bcrypt from "bcrypt";
import request from "supertest";
import { createApp } from "../src/app.js";
import { CORE_ANSWER_SYSTEM_PROMPT } from "../src/llm/answerSystemPrompt.js";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  loginAs,
  prisma,
  resetDatabase,
  seedAdministrator,
  useFakeLlm,
} from "./helpers.js";

const AGENT_EMAIL = "agent-settings@example.com";
const AGENT_PASSWORD = "AgentPassword123!";
const MAX_CUSTOM_PROMPT_LENGTH = 5000;

async function seedAgent(): Promise<void> {
  await prisma.user.create({
    data: {
      email: AGENT_EMAIL,
      passwordHash: await bcrypt.hash(AGENT_PASSWORD, 10),
      role: Role.SUPPORT_AGENT,
    },
  });
}

describe("custom prompt settings", () => {
  const app = createApp();

  beforeEach(async () => {
    useFakeLlm();
    await resetDatabase();
    await seedAdministrator();
    await seedAgent();
  });

  async function adminToken(): Promise<string> {
    return loginAs(app, ADMIN_EMAIL, ADMIN_PASSWORD);
  }

  async function agentToken(): Promise<string> {
    return loginAs(app, AGENT_EMAIL, AGENT_PASSWORD);
  }

  it("returns empty custom prompt for admin before any save and never exposes core", async () => {
    const token = await adminToken();
    const response = await request(app)
      .get("/settings/custom-prompt")
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.customPrompt, "");
    assert.equal("coreSystemPrompt" in response.body, false);
    assert.equal("core" in response.body, false);
    assert.equal("annex" in response.body, false);
    assert.equal(JSON.stringify(response.body).includes(CORE_ANSWER_SYSTEM_PROMPT), false);
  });

  it("allows admin to save and get custom prompt; rejects oversized values", async () => {
    const token = await adminToken();
    const customPrompt =
      "Prefer a concise tone. When related content exists, say so clearly.";

    const saved = await request(app)
      .put("/settings/custom-prompt")
      .set("Authorization", `Bearer ${token}`)
      .send({ customPrompt });
    assert.equal(saved.status, 200);
    assert.equal(saved.body.customPrompt, customPrompt);
    assert.equal("coreSystemPrompt" in saved.body, false);

    const got = await request(app)
      .get("/settings/custom-prompt")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(got.status, 200);
    assert.equal(got.body.customPrompt, customPrompt);

    const tooLong = "x".repeat(MAX_CUSTOM_PROMPT_LENGTH + 1);
    const rejected = await request(app)
      .put("/settings/custom-prompt")
      .set("Authorization", `Bearer ${token}`)
      .send({ customPrompt: tooLong });
    assert.equal(rejected.status, 400);

    const still = await request(app)
      .get("/settings/custom-prompt")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(still.body.customPrompt, customPrompt);
  });

  it("allows empty custom prompt save and reset clears it", async () => {
    const token = await adminToken();

    await request(app)
      .put("/settings/custom-prompt")
      .set("Authorization", `Bearer ${token}`)
      .send({ customPrompt: "Be formal." });

    const emptied = await request(app)
      .put("/settings/custom-prompt")
      .set("Authorization", `Bearer ${token}`)
      .send({ customPrompt: "   " });
    assert.equal(emptied.status, 200);
    assert.equal(emptied.body.customPrompt, "");

    await request(app)
      .put("/settings/custom-prompt")
      .set("Authorization", `Bearer ${token}`)
      .send({ customPrompt: "Be formal again." });

    const reset = await request(app)
      .post("/settings/custom-prompt/reset")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(reset.status, 200);
    assert.equal(reset.body.customPrompt, "");
    assert.equal("coreSystemPrompt" in reset.body, false);

    const got = await request(app)
      .get("/settings/custom-prompt")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(got.body.customPrompt, "");
  });

  it("forbids agents and unauthenticated callers", async () => {
    const agentTok = await agentToken();

    for (const req of [
      request(app).get("/settings/custom-prompt"),
      request(app).put("/settings/custom-prompt").send({ customPrompt: "x" }),
      request(app).post("/settings/custom-prompt/reset"),
    ]) {
      const unauth = await req;
      assert.equal(unauth.status, 401);
    }

    for (const build of [
      () =>
        request(app)
          .get("/settings/custom-prompt")
          .set("Authorization", `Bearer ${agentTok}`),
      () =>
        request(app)
          .put("/settings/custom-prompt")
          .set("Authorization", `Bearer ${agentTok}`)
          .send({ customPrompt: "x" }),
      () =>
        request(app)
          .post("/settings/custom-prompt/reset")
          .set("Authorization", `Bearer ${agentTok}`),
    ]) {
      const forbidden = await build();
      assert.equal(forbidden.status, 403);
    }
  });

  it("composes core and custom prompt into the ask system prompt", async () => {
    const adminTok = await adminToken();
    const customPrompt =
      "Use a warm, helpful tone. If related content exists, mention it.";

    await request(app)
      .put("/settings/custom-prompt")
      .set("Authorization", `Bearer ${adminTok}`)
      .send({ customPrompt });

    let capturedSystemPrompt = "";
    useFakeLlm({
      complete: (input) => {
        capturedSystemPrompt = input.systemPrompt;
        return {
          status: "answered",
          answer: "Refunds are available within 30 days.",
        };
      },
    });

    await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${adminTok}`)
      .attach(
        "file",
        Buffer.from("Refunds are available within 30 days of purchase."),
        "policy.txt",
      );

    const agentTok = await agentToken();
    const ask = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${agentTok}`)
      .send({ question: "What are the refunds available?" });

    assert.equal(ask.status, 200);
    assert.equal(ask.body.status, "answered");
    assert.ok(capturedSystemPrompt.includes(CORE_ANSWER_SYSTEM_PROMPT));
    assert.ok(capturedSystemPrompt.includes(customPrompt));
    assert.match(CORE_ANSWER_SYSTEM_PROMPT, /json/i);
    assert.match(CORE_ANSWER_SYSTEM_PROMPT, /company document/i);
    assert.match(CORE_ANSWER_SYSTEM_PROMPT, /violent|explicit|inappropriate/i);
    assert.match(CORE_ANSWER_SYSTEM_PROMPT, /coding|general-purpose|general purpose/i);
  });

  it("uses core only when custom prompt is empty", async () => {
    let capturedSystemPrompt = "";
    useFakeLlm({
      complete: (input) => {
        capturedSystemPrompt = input.systemPrompt;
        return {
          status: "answered",
          answer: "Refunds are available within 30 days.",
        };
      },
    });

    const adminTok = await adminToken();
    await request(app)
      .post("/documents")
      .set("Authorization", `Bearer ${adminTok}`)
      .attach(
        "file",
        Buffer.from("Refunds are available within 30 days of purchase."),
        "policy.txt",
      );

    const agentTok = await agentToken();
    const ask = await request(app)
      .post("/answers")
      .set("Authorization", `Bearer ${agentTok}`)
      .send({ question: "What are the refunds available?" });

    assert.equal(ask.status, 200);
    assert.equal(capturedSystemPrompt, CORE_ANSWER_SYSTEM_PROMPT);
  });
});
