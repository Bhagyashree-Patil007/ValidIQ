const assert = require("node:assert/strict");
const { once } = require("node:events");
const express = require("express");
const test = require("node:test");
const authRoutes = require("../routes/authRoutes");

test("limits failed login attempts and does not limit registration", async (t) => {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json());
  app.use("/api/auth", authRoutes);

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  const address = server.address();
  const loginUrl = `http://127.0.0.1:${address.port}/api/auth/login`;
  const registerUrl = `http://127.0.0.1:${address.port}/api/auth/register`;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const response = await fetch(loginUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Forwarded-For": "203.0.113.10",
      },
      body: "{}",
    });
    assert.equal(response.status, 400);
  }

  const limitedResponse = await fetch(loginUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Forwarded-For": "203.0.113.10",
    },
    body: "{}",
  });
  assert.equal(limitedResponse.status, 429);
  assert.deepEqual(await limitedResponse.json(), {
    message: "Too many login attempts. Please try again later.",
  });
  assert.ok(limitedResponse.headers.get("ratelimit-limit"));

  const registrationResponse = await fetch(registerUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  assert.equal(registrationResponse.status, 400);
});
