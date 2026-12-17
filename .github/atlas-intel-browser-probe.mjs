import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const smoke = pathToFileURL(path.resolve("scripts/web-smoke.mjs")).href;
assert.equal(pathToFileURL(path.resolve(process.argv[1])).href, smoke);

const classifications = new Set([
  "NO_DETECTED_CONFLICT", "CONTRACT_BREAK", "TEXTUAL_CONFLICT", "UNKNOWN",
]);
const describeReason = (reason) => {
  if (typeof reason !== "string" || !reason) return null;
  if (reason.startsWith("TypeScript analyzer unavailable")) return "analyzer-unavailable";
  if (reason.includes("context deadline exceeded")) return "deadline";
  if (reason.includes("signal: killed")) return "child-killed";
  if (reason.startsWith("analyzer failed:")) return "analyzer-exit";
  if (reason.startsWith("git ")) return "git-error";
  return "other";
};

globalThis[Symbol.for("atlas.intelPreflightProbe")] = (page, origin) => {
  let started;
  const responseFacts = [];
  const record = (facts) => console.error(JSON.stringify({ preflightDiagnostic: facts }));
  const matches = (request) =>
    request.method() === "POST" && request.url() === origin + "/api/v1/preflight";
  page.on("request", (request) => {
    if (!matches(request)) return;
    started = performance.now();
    record({ event: "request" });
  });
  page.on("requestfailed", (request) => {
    if (!matches(request)) return;
    record({
      event: "request-failed",
      elapsedMs: started === undefined ? null : Math.round(performance.now() - started),
      aborted: request.failure()?.errorText === "net::ERR_ABORTED",
    });
  });
  page.on("response", (response) => {
    if (!matches(response.request())) return;
    const facts = {
      event: "response",
      status: response.status(),
      elapsedMs: started === undefined ? null : Math.round(performance.now() - started),
    };
    const diagnostic = async () => {
      if (response.ok()) {
        const report = await response.json();
        facts.classification = classifications.has(report?.classification)
          ? report.classification
          : "unrecognized";
        facts.reason = describeReason(report?.reason);
      }
    };
    responseFacts.push(diagnostic().catch(() => { facts.bodyUnreadable = true; }).then(() => record(facts)));
  });
  return async () => {
    await Promise.race([
      Promise.allSettled(responseFacts),
      new Promise((resolve) => {
        const timer = setTimeout(resolve, 1_000);
        timer.unref();
      }),
    ]);
    const alerts = await page.getByRole("alert").allTextContents().catch(() => []);
    record({
      event: "browser-error",
      requestSent: started !== undefined,
      alert: alerts.some((value) => /Timeout|timed out|aborted/i.test(value))
        ? "timeout"
        : alerts.some((value) => value.includes("Invalid preflight report"))
          ? "invalid-response"
          : alerts.some((value) => /Preflight returned [45]\d\d/.test(value))
            ? "http-error"
            : alerts.length ? "other" : "none",
    });
  };
};

function instrument(source, search, replacement) {
  assert.equal(source.split(search).length, 2, "Expected one browser diagnostic anchor");
  return source.replace(search, replacement);
}

registerHooks({
  load(url, context, nextLoad) {
    const loaded = nextLoad(url, context);
    if (url !== smoke) return loaded;
    let source = Buffer.from(loaded.source).toString("utf8");
    source = instrument(source, "let browser;", "let browser, recordFailure;");
    source = instrument(
      source, "  const page = await context.newPage();",
      "  const page = await context.newPage();\n" +
        "  recordFailure = globalThis[Symbol.for('atlas.intelPreflightProbe')](page, origin);",
    );
    source = instrument(source, "} finally {\n  try {\n    await browser?.close();",
      "} catch (error) {\n  await recordFailure?.().catch(() => {});\n  throw error;\n" +
        "} finally {\n  try {\n    await browser?.close();");
    return { ...loaded, source };
  },
});
