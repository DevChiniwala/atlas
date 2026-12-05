import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chromium } from "@playwright/test";

const root = path.resolve(import.meta.dirname, "..");
const source = fs.readFileSync(
  path.join(root, "dist/site-worker/server/index.js"),
);
const build = JSON.parse(
  fs.readFileSync(path.join(root, "dist/site-worker/build-proof.json"), "utf8"),
);
assert.equal(
  createHash("sha256").update(source).digest("hex"),
  build.worker_sha256,
);
const worker = (
  await import(`data:text/javascript;base64,${source.toString("base64")}`)
).default;
const origin = "https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site";
const server = http.createServer(async (req, res) => {
  try {
    const response = await worker.fetch(
      new Request(origin + req.url, {
        method: req.method,
        headers: req.headers,
      }),
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(500);
    res.end("Static preview failure");
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const local = `http://127.0.0.1:${server.address().port}`;
let browser,
  completed = false;
const violations = [],
  errors = [],
  api = [],
  checks = [];
try {
  for (const [name, expected] of Object.entries(build.assets_sha256)) {
    const response = await fetch(local + name);
    assert.equal(response.status, 200, name);
    assert.equal(
      createHash("sha256")
        .update(Buffer.from(await response.arrayBuffer()))
        .digest("hex"),
      expected,
      name + " byte equality",
    );
    for (const header of [
      "content-security-policy",
      "strict-transport-security",
      "x-content-type-options",
      "referrer-policy",
      "permissions-policy",
    ])
      assert.ok(response.headers.get(header), name + header);
  }
  checks.push(
    `${build.assets} static assets have original hashes and all five security headers`,
  );
  const missing = await fetch(local + "/missing-atlas-worker-route");
  assert.equal(missing.status, 404);
  assert.ok(missing.headers.get("content-security-policy"));
  const denied = await fetch(local + "/", { method: "POST" });
  assert.equal(denied.status, 405);
  const redirect = await fetch(local + "/docs?from=smoke", {
    redirect: "manual",
  });
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get("location"), "/docs/?from=smoke");
  checks.push("real 404, denied writes and canonical redirect");
  browser = await chromium.launch({
    ...(process.env.ATLAS_BROWSER_CHANNEL === "bundled"
      ? {}
      : { channel: process.env.ATLAS_BROWSER_CHANNEL || "chrome" }),
    headless: true,
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  await context.route(origin + "/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith("/api/")) {
      api.push(url.pathname);
      return route.fulfill({ status: 401, body: "" });
    }
    const response = await route.fetch({
      url: local + url.pathname + url.search,
    });
    return route.fulfill({ response });
  });
  await context.exposeBinding("atlasCspViolation", (_, value) =>
    violations.push(value),
  );
  await context.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) =>
      globalThis.atlasCspViolation({
        directive: event.effectiveDirective,
        blocked: event.blockedURI,
      }),
    );
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  for (const route of [
    "/",
    "/demo/",
    "/docs/",
    "/downloads/",
    "/integrations/",
    "/benchmarks/",
    "/docs/getting-started/",
    "/docs/concepts/",
    "/docs/cli/",
    "/docs/integrations/",
    "/docs/opencrawl/",
    "/docs/security/",
  ]) {
    await page.goto(origin + route);
    await page.locator("h1").first().waitFor();
  }
  checks.push(
    "12 exported pages hydrate under their exact script-hash policies",
  );
  await page.goto(origin + "/");
  await page.getByRole("link", { name: "Docs", exact: true }).first().click();
  await page.waitForURL(origin + "/docs/");
  await page.getByRole("heading", { name: "Run the evidence." }).waitFor();
  await page.goto(origin + "/");
  await page
    .getByRole("button", { name: "Without ATLAS", exact: true })
    .click();
  await page.getByText("Failure found after combining").waitFor();
  await page.getByRole("button", { name: "With ATLAS", exact: true }).click();
  await page.getByText("Integration blocked", { exact: false }).waitFor();
  for (const theme of ["dark", "light"]) {
    await page.evaluate((value) => {
      localStorage.setItem("atlas-theme", value);
      document.documentElement.dataset.theme = value;
    }, theme);
    for (const width of [320, 390, 768, 1440, 3840]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("dialog", { name: "Site navigation" }).waitFor();
  await page.keyboard.press("Escape");
  assert.equal(
    await page.getByRole("dialog", { name: "Site navigation" }).isVisible(),
    false,
  );
  checks.push(
    "interactive demo, both themes 320–3840px and keyboard-dismissed mobile navigation",
  );
  await context.addInitScript(() =>
    sessionStorage.setItem("atlas-token", "worker_fixture_token"),
  );
  await page.goto(origin + "/dashboard/#token=worker_fragment_fixture_token");
  await page.getByText("Public demo only.", { exact: false }).waitFor();
  for (const tab of [
    "Overview",
    "Runs",
    "Conflicts",
    "Graph",
    "Verification",
    "Settings",
  ])
    await page.getByRole("button", { name: tab, exact: false }).click();
  assert.equal(await page.evaluate(() => location.hash), "");
  assert.equal(
    await page.evaluate(() => sessionStorage.getItem("atlas-token")),
    null,
  );
  assert.deepEqual(api, []);
  assert.deepEqual(errors, []);
  assert.deepEqual(violations, []);
  checks.push(
    "six fixture dashboard tabs, cleared synthetic credentials, zero API calls, zero CSP violations and page errors",
  );
  fs.mkdirSync(path.join(root, "dist/site-worker-smoke"), { recursive: true });
  await page.screenshot({
    path: path.join(root, "dist/site-worker-smoke/dashboard.png"),
    fullPage: true,
  });
  completed = true;
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
  const report = {
    schema_version: "1",
    recorded_at: new Date().toISOString(),
    completed,
    worker_sha256: build.worker_sha256,
    assets: build.assets,
    checks,
    csp_violations: violations,
    page_errors: errors,
    api_requests: api,
    scope:
      "Local HTTP and real Chromium with production origin intercepted to exact generated static Worker; hosted deployment is separately verified",
  };
  fs.writeFileSync(
    path.join(root, "dist/site-worker-smoke.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(JSON.stringify(report));
}
