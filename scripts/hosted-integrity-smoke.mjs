import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import path from "node:path";
import { chromium } from "@playwright/test";
import { readSiteBuildProof } from "./site-worker.mjs";
import { compareTerminal, compareSampleOutput } from "./dashboard-controls.mjs";
const root = path.resolve(import.meta.dirname, "..");
const output = path.join(root, "dist/hosted-integrity-smoke.json");
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(
  output,
  JSON.stringify({ completed: false, started_at: new Date().toISOString() }) +
    "\n",
);
const args = process.argv.slice(2);
const productLab = args[0] === "--product-lab";
const selected = readSiteBuildProof(root, productLab ? args.slice(1) : args);
const build = selected.proof;
const origin = "https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site";
const headers = [
  "strict-transport-security",
  "content-security-policy",
  "x-content-type-options",
  "referrer-policy",
  "permissions-policy",
];
const rows = [];
const queue = Object.entries(build.assets_sha256);
async function worker() {
  while (queue.length) {
    const [route, expected] = queue.shift();
    const url = new URL(route, origin);
    assert.equal(url.origin, origin);
    const response = await fetch(url, {
      signal: AbortSignal.timeout(30000),
      redirect: "error",
    });
    assert.equal(response.status, 200, route);
    const body = Buffer.from(await response.arrayBuffer());
    const sha = createHash("sha256").update(body).digest("hex");
    assert.equal(sha, expected, route);
    for (const name of headers)
      assert.ok(response.headers.get(name), route + " " + name);
    rows.push({
      route,
      status: response.status,
      sha256: sha,
      bytes: body.length,
    });
  }
}
await Promise.all(Array.from({ length: 8 }, worker));
const first = await fetch(origin + "/", { redirect: "error" });
const etag = first.headers.get("etag");
assert.ok(etag);
assert.equal(
  (
    await fetch(origin + "/", {
      headers: { "If-None-Match": etag },
      redirect: "error",
    })
  ).status,
  304,
);
assert.equal(
  (await fetch(origin + "/", { method: "HEAD", redirect: "error" })).status,
  200,
);
assert.equal(
  (await fetch(origin + "/", { method: "POST", redirect: "error" })).status,
  405,
);
const redirect = await fetch(origin + "/docs?from=worker-proof", {
  redirect: "manual",
});
assert.equal(redirect.status, 308);
assert.equal(redirect.headers.get("location"), "/docs/?from=worker-proof");
const browser = await chromium.launch({ channel: "chrome", headless: true });
let control;
try {
  const page = await browser.newPage();
  const errors = [],
    api = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/"))
      api.push(request.url());
  });
  await page.addInitScript(() => {
    globalThis.atlasCspEvents = [];
    document.addEventListener("securitypolicyviolation", (event) =>
      globalThis.atlasCspEvents.push({
        directive: event.effectiveDirective,
        blocked: event.blockedURI,
      }),
    );
  });
  await page.goto(origin + "/");
  if (productLab) await compareTerminal(page);
  else await compareSampleOutput(page);
  assert.deepEqual(await page.evaluate(() => globalThis.atlasCspEvents), []);
  const blocked = page.waitForEvent("console", {
    predicate: (message) =>
      message.type() === "error" &&
      /Content Security Policy|script-src/i.test(message.text()),
    timeout: 10000,
  });
  await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "globalThis.atlasUnapprovedInlineRan = true;";
    document.head.append(script);
  });
  await blocked;
  await page.waitForFunction(() => globalThis.atlasCspEvents.length > 0);
  assert.equal(
    await page.evaluate(() => globalThis.atlasUnapprovedInlineRan),
    undefined,
  );
  const violations = await page.evaluate(() => globalThis.atlasCspEvents);
  assert.ok(
    violations.every(
      (v) => v.blocked === "inline" && v.directive === "script-src-elem",
    ),
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(api, []);
  control = {
    normal_csp_violations: 0,
    injected_unapproved_inline: "BLOCKED",
    expected_control_violations: violations,
    unapproved_script_executed: false,
    page_errors: errors,
    api_requests: api,
  };
} finally {
  await browser.close();
}
const result = {
  schema_version: "1",
  recorded_at: new Date().toISOString(),
  completed: true,
  origin,
  build_proof: selected.path,
  build_proof_sha256: selected.sha256,
  site_source: build.site_source,
  site_version: build.site_version,
  worker_sha256: build.worker_sha256,
  assets: rows.sort((a, b) => a.route.localeCompare(b.route)),
  expected_interface: productLab ? "product-lab" : "direct-terminal",
  http_controls: {
    etag_304: true,
    head_200: true,
    write_405: true,
    directory_redirect_308: true,
  },
  browser: control,
  scope:
    "Actual anonymous production asset hashes and headers, HTTP controls and enforced CSP inline-script denial; expected probe violation is separate from zero normal violations.",
};
fs.writeFileSync(output, JSON.stringify(result, null, 2) + "\n");
console.log(
  JSON.stringify({
    completed: true,
    assets: rows.length,
    http_controls: result.http_controls,
    browser: control,
  }),
);
