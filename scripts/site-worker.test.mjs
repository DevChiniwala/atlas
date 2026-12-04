import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import {
  buildSiteWorker,
  contentPolicy,
  staticHandler,
} from "./site-worker.mjs";

test("static delivery preserves bytes, per-page script hashes and restrictive headers", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "atlas-static-worker-"));
  try {
    const input = path.join(root, "out"),
      output = path.join(root, "dist");
    fs.mkdirSync(path.join(input, "dashboard"), { recursive: true });
    const script = 'self.__next_f.push([1,"atlas Ω"]);';
    const html = `<script src="/app.js"></script><script>${script}</script>`;
    for (const [name, text] of Object.entries({
      "index.html": html,
      "404.html": "<h1>Not found</h1>",
      "dashboard/index.html": "dashboard",
      "third-party-notices.txt": "retained attribution",
      "app.js": "const atlas = true;",
    }))
      fs.writeFileSync(path.join(input, name), text);
    const first = buildSiteWorker(input, output, "appgprj_fixture123");
    assert.deepEqual(
      first,
      buildSiteWorker(input, output, "appgprj_fixture123"),
    );
    const source = fs.readFileSync(path.join(output, "server/index.js"));
    const handler = (
      await import(`data:text/javascript;base64,${source.toString("base64")}`)
    ).default;
    const response = await handler.fetch(
      new Request("https://example.invalid/"),
    );
    assert.equal(await response.text(), html);
    const csp = response.headers.get("content-security-policy");
    assert.ok(response.headers.get("cache-control").includes("no-transform"));
    assert.ok(
      csp.includes(
        `'sha256-${createHash("sha256").update(script).digest("base64")}'`,
      ),
    );
    assert.ok(!/script-src[^;]*(unsafe-inline|unsafe-eval)/.test(csp));
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(
      response.headers.get("strict-transport-security"),
      "max-age=31536000",
    );
    assert.ok(response.headers.get("permissions-policy").includes("camera=()"));
    assert.equal(
      response.headers.get("referrer-policy"),
      "strict-origin-when-cross-origin",
    );
    const etag = response.headers.get("etag");
    const cached = await handler.fetch(
      new Request("https://example.invalid/", {
        headers: { "If-None-Match": `W/${etag}` },
      }),
    );
    assert.equal(cached.status, 304);
    assert.equal(await cached.text(), "");
    const head = await handler.fetch(
      new Request("https://example.invalid/", { method: "HEAD" }),
    );
    assert.equal(await head.text(), "");
    assert.equal(+head.headers.get("content-length"), Buffer.byteLength(html));
    const redirect = await handler.fetch(
      new Request("https://example.invalid/dashboard?q=1"),
    );
    assert.equal(redirect.status, 308);
    assert.equal(redirect.headers.get("location"), "/dashboard/?q=1");
    const missing = await handler.fetch(
      new Request("https://example.invalid/missing"),
    );
    assert.equal(missing.status, 404);
    assert.equal(await missing.text(), "<h1>Not found</h1>");
    assert.notEqual(missing.headers.get("content-security-policy"), csp);
    for (const route of ["/%00", "/a%2fb", "/a%5cb", "/%252e%252e/"]) {
      const denied = await handler.fetch(
        new Request("https://example.invalid" + route),
      );
      assert.equal(denied.status, 400, route);
      assert.ok(denied.headers.get("content-security-policy"));
    }
    for (const method of ["POST", "DELETE", "PUT"]) {
      const denied = await handler.fetch(
        new Request("https://example.invalid/", { method }),
      );
      assert.equal(denied.status, 405);
      assert.equal(denied.headers.get("allow"), "GET, HEAD");
    }
    fs.writeFileSync(path.join(input, ".env"), "fixture value, never packaged");
    assert.throws(
      () => buildSiteWorker(input, output, "appgprj_fixture123"),
      /Hidden/,
    );
    fs.unlinkSync(path.join(input, ".env"));
    assert.throws(() => buildSiteWorker(input, output, "invented"), /Site ID/);
    fs.writeFileSync(path.join(input, "extra.exe"), "unsupported");
    assert.throws(
      () => buildSiteWorker(input, output, "appgprj_fixture123"),
      /Unsupported/,
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("empty and external script policies do not authorize inline code", async () => {
  assert.ok(
    !contentPolicy('<script src="/external.js"></script>').includes("sha256-"),
  );
  assert.ok(contentPolicy("<script>one()</script>").includes("sha256-"));
  const missing = await staticHandler({}).fetch(
    new Request("https://example.invalid/"),
  );
  assert.equal(missing.status, 404);
  assert.equal(await missing.text(), "Not found");
});
