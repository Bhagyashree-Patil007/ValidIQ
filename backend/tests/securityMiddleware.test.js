const assert = require("node:assert/strict");
const { once } = require("node:events");
const express = require("express");
const test = require("node:test");
const { configureSecurity } = require("../middleware/securityMiddleware");

test("allows configured frontend origins and rejects other origins", async (t) => {
  const app = express();
  configureSecurity(app, {
    productionFrontendOrigin: "https://validiq.example",
  });
  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  const url = `http://127.0.0.1:${server.address().port}/health`;
  const localResponse = await fetch(url, {
    headers: { Origin: "http://localhost:5173" },
  });
  assert.equal(localResponse.status, 200);
  assert.equal(
    localResponse.headers.get("access-control-allow-origin"),
    "http://localhost:5173"
  );

  const preflightResponse = await fetch(url, {
    method: "OPTIONS",
    headers: {
      Origin: "http://localhost:5173",
      "Access-Control-Request-Method": "GET",
    },
  });
  assert.equal(preflightResponse.status, 204);
  assert.equal(
    preflightResponse.headers.get("access-control-allow-origin"),
    "http://localhost:5173"
  );

  const productionResponse = await fetch(url, {
    headers: { Origin: "https://validiq.example" },
  });
  assert.equal(productionResponse.status, 200);
  assert.equal(
    productionResponse.headers.get("access-control-allow-origin"),
    "https://validiq.example"
  );

  const deniedResponse = await fetch(url, {
    headers: { Origin: "https://unapproved.example" },
  });
  assert.equal(deniedResponse.status, 403);
  assert.deepEqual(await deniedResponse.json(), {
    message: "Origin is not allowed.",
  });
  assert.equal(deniedResponse.headers.get("access-control-allow-origin"), null);
});

test("sets security headers and permits requests without a browser origin", async (t) => {
  const app = express();
  configureSecurity(app, { productionFrontendOrigin: "" });
  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");

  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  const response = await fetch(
    `http://127.0.0.1:${server.address().port}/health`
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(response.headers.get("cross-origin-resource-policy"), "cross-origin");

  const contentSecurityPolicy = response.headers.get("content-security-policy");
  assert.ok(contentSecurityPolicy);
  assert.match(contentSecurityPolicy, /script-src 'self'/);
  assert.match(contentSecurityPolicy, /https:\/\/fonts\.googleapis\.com/);
  assert.match(contentSecurityPolicy, /ws:\/\/localhost:5173/);
  assert.doesNotMatch(contentSecurityPolicy, /upgrade-insecure-requests/);
});
