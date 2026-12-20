const assert = require("node:assert/strict");
const { once } = require("node:events");
const express = require("express");
const test = require("node:test");
const User = require("../models/User");
const { errorHandler } = require("../middleware/errorMiddleware");

const generateTokenPath = require.resolve("../utils/generateToken");
const authControllerPath = require.resolve("../controllers/authController");
const authRoutesPath = require.resolve("../routes/authRoutes");
const originalGenerateTokenModule = require.cache[generateTokenPath];
const originalAuthControllerModule = require.cache[authControllerPath];
const originalAuthRoutesModule = require.cache[authRoutesPath];

require.cache[generateTokenPath] = {
  exports: () => "test-registration-token",
};
delete require.cache[authControllerPath];
delete require.cache[authRoutesPath];
const authRoutes = require("../routes/authRoutes");

test("registration succeeds normally and duplicate emails receive a generic conflict", async (t) => {
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  const existingUser = {
    _id: { toString: () => "existing-user-id" },
    name: "Existing User",
    email: "existing@example.com",
    role: "consumer",
  };
  const createdUser = {
    _id: { toString: () => "new-user-id" },
    name: "New User",
    email: "new@example.com",
    role: "founder",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  };
  let duplicateLookup = false;
  let simulateUniqueIndexRace = false;
  let createCalls = 0;

  User.findOne = async () => (duplicateLookup ? existingUser : null);
  User.create = async (userData) => {
    createCalls += 1;
    if (simulateUniqueIndexRace) {
      throw Object.assign(new Error("duplicate key"), { code: 11000 });
    }

    return { ...createdUser, email: userData.email, name: userData.name };
  };

  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRoutes);
  app.use(errorHandler);

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });

    User.findOne = originalFindOne;
    User.create = originalCreate;
    delete require.cache[authRoutesPath];
    delete require.cache[authControllerPath];
    delete require.cache[generateTokenPath];
    if (originalAuthRoutesModule) {
      require.cache[authRoutesPath] = originalAuthRoutesModule;
    }
    if (originalAuthControllerModule) {
      require.cache[authControllerPath] = originalAuthControllerModule;
    }
    if (originalGenerateTokenModule) {
      require.cache[generateTokenPath] = originalGenerateTokenModule;
    }
  });

  const registerUrl = `http://127.0.0.1:${server.address().port}/api/auth/register`;
  const registration = {
    name: "New User",
    email: "new@example.com",
    password: "valid-password",
    role: "founder",
  };

  const successResponse = await fetch(registerUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(registration),
  });
  assert.equal(successResponse.status, 201);
  assert.deepEqual(await successResponse.json(), {
    message: "Account created successfully.",
    token: "test-registration-token",
    user: {
      id: "new-user-id",
      name: "New User",
      email: "new@example.com",
      role: "founder",
      createdAt: createdUser.createdAt.toISOString(),
      updatedAt: createdUser.updatedAt.toISOString(),
    },
  });

  duplicateLookup = true;
  const duplicateResponse = await fetch(registerUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...registration, email: "existing@example.com" }),
  });
  const genericConflict = {
    message: "Unable to complete registration with the provided information.",
  };
  assert.equal(duplicateResponse.status, 409);
  assert.deepEqual(await duplicateResponse.json(), genericConflict);
  assert.equal(createCalls, 1);

  duplicateLookup = false;
  simulateUniqueIndexRace = true;
  const raceResponse = await fetch(registerUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(registration),
  });
  assert.equal(raceResponse.status, 409);
  assert.deepEqual(await raceResponse.json(), genericConflict);
});
