import fs from "node:fs";
import path from "node:path";
import { expectSample, openSection, compareTerminal, compareSampleOutput } from "./dashboard-controls.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chromium } from "@playwright/test";
import { betaTag, betaVersion, targets } from "../web/release.mjs";
import { publicPaths } from "../web/publication.mjs";
const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
fs.mkdirSync(dist, { recursive: true });
assert.equal(fs.lstatSync(dist).isSymbolicLink(), false);
const origin = "https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site";
const args = process.argv.slice(2);
assert.ok(
  new Set(args).size === args.length &&
  args.every((arg) => arg === "--require-headers" || arg === "--site-version=8"),
  "Usage: node scripts/hosted-smoke.mjs [--require-headers] [--site-version=8]",
);
const site8 = args.includes("--site-version=8");
const hostedTag = site8 ? "v0.1.0-beta.4" : betaTag;
const hostedVersion = site8 ? "0.1.0-beta.4" : betaVersion;
const requireHeaders = args.includes("--require-headers");
const report = site8 ? "hosted-smoke-site8" : "hosted-smoke";
const requiredHeaders = [
  "strict-transport-security",
  "content-security-policy",
  "x-content-type-options",
  "referrer-policy",
  "permissions-policy",
];
function checkHeaders(response) {
  if (!requireHeaders) return;
  for (const header of requiredHeaders)
    assert.ok(response.headers.get(header), `Missing hosted ${header}`);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.ok(
    !/script-src[^;]*(unsafe-inline|unsafe-eval)/.test(
      response.headers.get("content-security-policy"),
    ),
  );
}
const directory = path.join(dist, report);
fs.mkdirSync(directory, { recursive: true });
assert.equal(fs.lstatSync(directory).isSymbolicLink(), false);
const site8Routes = [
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
];
const routes = site8 ? site8Routes : publicPaths;
const results = [],
  checks = [],
  errors = [],
  api = [];
let completed = false,
  browser,
  headers;
try {
  for (const route of routes) {
    const res = await fetch(origin + route, {
      redirect: "manual",
      signal: AbortSignal.timeout(30000),
    });
    assert.equal(res.status, 200, route + " anonymous HTTP");
    checkHeaders(res);
    const body = await res.text();
    assert.ok(
      body.includes(`rel="canonical" href="${origin + route}"`),
      route + " canonical",
    );
    assert.ok(body.includes(`${origin}/og.png`), route + " social image");
    if (route === "/") headers = Object.fromEntries(res.headers.entries());
    results.push({ route, status: res.status, bytes: Buffer.byteLength(body),
      observed_sha256: createHash("sha256").update(body).digest("hex") });
  }
  const robots = await fetch(origin + "/robots.txt"),
    sitemap = await fetch(origin + "/sitemap.xml"),
    notice = await fetch(origin + "/third-party-notices.txt");
  assert.equal(robots.status, 200);
  assert.equal(sitemap.status, 200);
  assert.equal(notice.status, 200);
  for (const response of [robots, sitemap, notice]) checkHeaders(response);
  assert.ok((await notice.text()).length > 10000);
  const sitemapText = await sitemap.text();
  const sitemapURLs = [...sitemapText.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(sitemapURLs.sort(), routes.map((route) => origin + route).sort());
  assert.ok(!sitemapText.includes("/dashboard/"));
  assert.ok((await robots.text()).includes(origin + "/sitemap.xml"));
  const missing = await fetch(origin + "/_atlas_missing_beta_route_0943", {
    redirect: "manual",
  });
  assert.equal(missing.status, 404);
  checkHeaders(missing);
  checks.push(
    `${routes.length} public routes, metadata, sitemap, robots, notices and real 404`,
  );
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
  await context.route("**/api/**", (route) => {
    api.push(route.request().url());
    return route.fulfill({ status: 401, body: "" });
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(origin + "/");
  await page
    .getByRole("heading", {
      name: site8
        ? /Parallel agents\.\s*One verified result\./
        : /Agents pass alone\.\s*Atlas proves they pass together\./,
    })
    .waitFor();
  if (site8) await compareSampleOutput(page);
  else await compareTerminal(page);
  checks.push("truthfully simulated incompatible integration toggle");
  for (const theme of ["dark", "light"]) {
    await page.evaluate((t) => {
      localStorage.setItem("atlas-theme", t);
      document.documentElement.dataset.theme = t;
    }, theme);
    for (const width of [320, 390, 768, 1440, 3840]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${theme} ${width} overflow`,
      );
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForFunction(() => scrollY === 0);
    await page.screenshot({
      path: path.join(directory, `home-${theme}.png`),
      fullPage: true,
    });
  }
  checks.push("both themes from 320px to 3840px");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("dialog", { name: "Site navigation" }).waitFor();
  await page.keyboard.press("Escape");
  assert.equal(
    await page.getByRole("dialog", { name: "Site navigation" }).isVisible(),
    false,
  );
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForFunction(() => scrollY === 0);
  await page.screenshot({
    path: path.join(directory, "home-mobile.png"),
    fullPage: true,
  });
  checks.push("mobile navigation and Escape");
  await page.goto(origin + "/downloads/");
  for (const [target, , ext] of targets)
    assert.ok(
      (await page
        .locator(
          `a[href="https://github.com/DevChiniwala/atlas/releases/download/${hostedTag}/atlas-${hostedVersion}-${target}.${ext}"]`,
        )
        .count()) > 0,
    );
  checks.push("five exact published beta download links");
  await context.addInitScript(() =>
    sessionStorage.setItem("atlas-token", "hosted_fixture_token"),
  );
  await page.goto(origin + "/dashboard/#token=hosted_fragment_fixture_token");
  if (site8) {
    await page.getByText("Fixture mode.", { exact: false }).waitFor();
    await page.getByText("Public demo only.", { exact: false }).waitFor();
  } else {
    await expectSample(page, { hosted: true });
  }
  assert.equal(await page.evaluate(() => location.hash), "");
  assert.equal(
    await page.evaluate(() => sessionStorage.getItem("atlas-token")),
    null,
  );
  const directive = await page
    .locator('meta[name="robots"]')
    .getAttribute("content");
  assert.ok(/noindex/.test(directive));
  for (const tab of [
    "Overview",
    "Runs",
    "Conflicts",
    "Graph",
    "Verification",
    "Settings",
  ]) {
    if (site8) await page.getByRole("button", { name: tab, exact: false }).click();
    else await openSection(page, tab);
  }
  assert.ok(
    !(await page.locator("body").innerText()).includes("fixture_token"),
  );
  assert.deepEqual(api, []);
  assert.deepEqual(errors, []);
  await page.screenshot({
    path: path.join(directory, "dashboard-fixture.png"),
    fullPage: true,
  });
  checks.push(
    "public dashboard clears synthetic tokens, has no API requests and renders all six tabs",
  );
  completed = true;
} finally {
  await browser?.close();
  const selectedHeaders = {};
  for (const name of [
    "strict-transport-security",
    "content-security-policy",
    "x-content-type-options",
    "referrer-policy",
    "permissions-policy",
    "server",
  ])
    selectedHeaders[name] = headers?.[name] ?? null;
  const result = {
    schema_version: "1",
    recorded_at: new Date().toISOString(),
    completed,
    origin,
    source_tag: betaTag,
    expected_interface: site8 ? "site-8" : "website-v3",
    anonymous: true,
    required_security_headers: requireHeaders,
    routes: results,
    checks,
    page_errors: errors,
    api_requests: api,
    observed_headers: selectedHeaders,
    header_limitations: Object.entries(selectedHeaders)
      .filter(([k, v]) => v === null && k !== "server")
      .map(([k]) => k + " absent on actual host"),
    scope:
      "Anonymous browser checks with synthetic tokens. Observed HTML hashes describe the responses only. They do not establish the deployed source or full asset integrity.",
  };
  fs.writeFileSync(
    path.join(dist, report + ".json"),
    JSON.stringify(result, null, 2) + "\n",
  );
  console.log(JSON.stringify(result));
}
