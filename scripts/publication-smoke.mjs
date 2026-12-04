import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { publicationOrigin, publicPaths } from "../web/publication.mjs";
import { betaVersion, releasePublished, releaseAsset, targets } from "../web/release.mjs";

// Inspect the actual static export, independently of the metadata helper's output.
const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "web/out");
const origin = publicationOrigin();
const checks = [];
const hashes = {};
function read(file) {
  const content = fs.readFileSync(path.join(out, file), "utf8");
  hashes[file] = createHash("sha256").update(content).digest("hex");
  return content;
}
function attributes(html, tag, key, value, attribute) {
  return [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>`, "g"))]
    .map(([text]) =>
      Object.fromEntries(
        [...text.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]),
      ),
    )
    .filter((attrs) => attrs[key] === value)
    .map((attrs) => attrs[attribute]);
}
for (const route of publicPaths) {
  const head = read(path.join(route.slice(1), "index.html")).split(
    "</head>",
  )[0];
  const canonical = attributes(head, "link", "rel", "canonical", "href");
  const social = attributes(head, "meta", "property", "og:url", "content");
  const robots = attributes(head, "meta", "name", "robots", "content");
  assert.deepEqual(
    canonical,
    origin ? [origin + route] : [],
    `canonical: ${route}`,
  );
  assert.deepEqual(
    social,
    origin ? [origin + route] : [],
    `social URL: ${route}`,
  );
  assert.deepEqual(
    robots,
    [origin ? "index, follow" : "noindex, nofollow"],
    `robots: ${route}`,
  );
  assert.deepEqual(
    attributes(head, "meta", "property", "og:image", "content"),
    [(origin || "http://127.0.0.1:7431") + "/og.png"],
  );
  checks.push(`${route} canonical, social URL/image and crawler policy`);
}
const dashboard = read("dashboard/index.html").split("</head>")[0];
const downloads = read("downloads/index.html");
if (releasePublished()) {
  for (const [target, , ext] of targets)
    assert.ok(downloads.includes(releaseAsset(`atlas-${betaVersion}-${target}.${ext}`)));
} else {
  assert.ok(downloads.includes("Downloads are not enabled in this export"));
  assert.ok(!downloads.includes("/releases/download/"));
}
assert.ok(!downloads.includes("/releases/latest/"));
checks.push("downloads reflect explicit publication state and use versioned beta links");
const image = fs.readFileSync(path.join(out, "og.png"));
assert.equal(image.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
assert.equal(image.readUInt32BE(16), 1200);
assert.equal(image.readUInt32BE(20), 630);
checks.push("social image is an actual 1200 by 630 PNG");
const notices = read("third-party-notices.txt");
assert.ok(notices.includes("ATLAS LICENSE") && notices.includes("ATLAS ATTRIBUTION"));
assert.ok(notices.includes("Next.js ") && notices.includes("bundled component / dist/compiled/"));
checks.push("public export retains application, dependency and Next.js bundled notices");
assert.deepEqual(attributes(dashboard, "meta", "name", "robots", "content"), [
  "noindex, nofollow",
]);
assert.deepEqual(attributes(dashboard, "link", "rel", "canonical", "href"), []);
checks.push("dashboard always noindex and without a public canonical");
const robots = read("robots.txt");
assert.match(robots, /^User-Agent: \*$/m);
if (origin) {
  assert.match(robots, /^Allow: \/$/m);
  assert.match(robots, /^Disallow: \/dashboard\/$/m);
  assert.match(robots, /^Disallow: \/api\/$/m);
  assert.ok(robots.includes(`Sitemap: ${origin}/sitemap.xml`));
} else {
  assert.match(robots, /^Disallow: \/$/m);
  assert.doesNotMatch(robots, /^Allow:|^Sitemap:/m);
}
checks.push("robots.txt matches the configured publication mode");
const sitemap = read("sitemap.xml");
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (m) => m[1],
);
assert.deepEqual(
  locations,
  origin ? publicPaths.map((route) => origin + route) : [],
);
checks.push(
  "sitemap contains exactly the public routes, or no URLs in local mode",
);
const report = {
  tested_at: new Date().toISOString(),
  mode: origin ? "public-build-test" : "local",
  origin,
  deployed: false,
  checks,
  hashes,
};
fs.mkdirSync(path.join(root, "docs/evidence"), { recursive: true });
fs.writeFileSync(
  path.join(
    root,
    `docs/evidence/publication-${origin ? "public" : "local"}.json`,
  ),
  JSON.stringify(report, null, 2),
);
console.log(JSON.stringify(report, null, 2));
