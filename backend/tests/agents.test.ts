import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import request from "supertest";
import { createApp } from "../src/app.js";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  loginAs,
  prisma,
  resetDatabase,
  seedAdministrator,
} from "./helpers.js";

describe("agent provisioning", () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
    await seedAdministrator();
  });

  it("allows an administrator to create a support agent who can log in", async () => {
    const adminToken = await loginAs(app, ADMIN_EMAIL, ADMIN_PASSWORD);

    const createResponse = await request(app)
      .post("/agents")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        email: "agent@example.com",
        password: "AgentPassword123!",
      });

    assert.equal(createResponse.status, 201);
    assert.equal(createResponse.body.user.email, "agent@example.com");
    assert.equal(createResponse.body.user.role, "SUPPORT_AGENT");
    assert.equal("passwordHash" in createResponse.body.user, false);

    const loginResponse = await request(app).post("/auth/login").send({
      email: "agent@example.com",
      password: "AgentPassword123!",
    });

    assert.equal(loginResponse.status, 200);
    assert.equal(loginResponse.body.user.role, "SUPPORT_AGENT");
  });

  it("allows an administrator to hard-delete a support agent so they cannot log in", async () => {
    const adminToken = await loginAs(app, ADMIN_EMAIL, ADMIN_PASSWORD);

    const createResponse = await request(app)
      .post("/agents")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        email: "agent-remove@example.com",
        password: "AgentPassword123!",
      });

    const agentId = createResponse.body.user.id as string;

    const deleteResponse = await request(app)
      .delete(`/agents/${agentId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    assert.equal(deleteResponse.status, 204);

    const loginResponse = await request(app).post("/auth/login").send({
      email: "agent-remove@example.com",
      password: "AgentPassword123!",
    });

    assert.equal(loginResponse.status, 401);
    assert.equal(await prisma.user.findUnique({ where: { id: agentId } }), null);
  });

  it("forbids a support agent from creating or removing agents", async () => {
    const adminToken = await loginAs(app, ADMIN_EMAIL, ADMIN_PASSWORD);

    const created = await request(app)
      .post("/agents")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        email: "agent@example.com",
        password: "AgentPassword123!",
      });

    const agentToken = await loginAs(
      app,
      "agent@example.com",
      "AgentPassword123!",
    );

    const createAttempt = await request(app)
      .post("/agents")
      .set("Authorization", `Bearer ${agentToken}`)
      .send({
        email: "another@example.com",
        password: "AgentPassword123!",
      });

    const deleteAttempt = await request(app)
      .delete(`/agents/${created.body.user.id}`)
      .set("Authorization", `Bearer ${agentToken}`);

    assert.equal(createAttempt.status, 403);
    assert.equal(deleteAttempt.status, 403);
  });

  it("rejects unauthenticated agent create and remove", async () => {
    const createAttempt = await request(app).post("/agents").send({
      email: "agent@example.com",
      password: "AgentPassword123!",
    });

    const deleteAttempt = await request(app).delete("/agents/nonexistent");

    assert.equal(createAttempt.status, 401);
    assert.equal(deleteAttempt.status, 401);
  });

  it("rejects creating an agent with a duplicate email", async () => {
    const adminToken = await loginAs(app, ADMIN_EMAIL, ADMIN_PASSWORD);

    await request(app)
      .post("/agents")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        email: "agent@example.com",
        password: "AgentPassword123!",
      });

    const duplicate = await request(app)
      .post("/agents")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        email: "agent@example.com",
        password: "AgentPassword123!",
      });

    assert.equal(duplicate.status, 409);
  });
});
