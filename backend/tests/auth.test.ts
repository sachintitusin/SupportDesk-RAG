import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import request from "supertest";
import { createApp } from "../src/app.js";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  loginAs,
  resetDatabase,
  seedAdministrator,
} from "./helpers.js";

describe("auth", () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
    await seedAdministrator();
  });

  it("logs in an administrator and returns token with ADMINISTRATOR role", async () => {
    const response = await request(app).post("/auth/login").send({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });

    assert.equal(response.status, 200);
    assert.equal(typeof response.body.token, "string");
    assert.equal(response.body.user.email, ADMIN_EMAIL);
    assert.equal(response.body.user.role, "ADMINISTRATOR");
    assert.equal("password" in response.body.user, false);
    assert.equal("passwordHash" in response.body.user, false);
  });

  it("rejects invalid credentials with a generic unauthorized error", async () => {
    const wrongPassword = await request(app).post("/auth/login").send({
      email: ADMIN_EMAIL,
      password: "WrongPassword!",
    });
    const unknownEmail = await request(app).post("/auth/login").send({
      email: "unknown@example.com",
      password: ADMIN_PASSWORD,
    });

    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.equal(wrongPassword.body.error, "Invalid email or password");
    assert.equal(unknownEmail.body.error, "Invalid email or password");
  });

  it("rejects empty login payloads with validation error", async () => {
    const response = await request(app).post("/auth/login").send({
      email: "",
      password: "",
    });

    assert.equal(response.status, 400);
  });

  it("returns the authenticated user from /auth/me", async () => {
    const token = await loginAs(app, ADMIN_EMAIL, ADMIN_PASSWORD);

    const response = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.user.email, ADMIN_EMAIL);
    assert.equal(response.body.user.role, "ADMINISTRATOR");
    assert.equal("passwordHash" in response.body.user, false);
  });

  it("rejects /auth/me without a token", async () => {
    const response = await request(app).get("/auth/me");
    assert.equal(response.status, 401);
  });

  it("rejects /auth/me with a malformed token", async () => {
    const response = await request(app)
      .get("/auth/me")
      .set("Authorization", "Bearer not-a-real-token");

    assert.equal(response.status, 401);
  });
});
