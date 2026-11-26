import { test } from "node:test";
import assert from "node:assert/strict";
import {
  publicationOrigin,
  publicMetadataFor,
  publicPaths,
} from "../web/publication.mjs";
test("local builds have no public origin", () => {
  assert.equal(publicationOrigin(""), null);
  assert.equal(publicationOrigin("   "), null);
});
test("public origin rejects local hosts and secret-bearing or path-bearing URLs without echoing secrets", () => {
  for (const value of [
    "http://atlas.example",
    "https://127.0.0.1",
    "https://[::1]",
    "https://localhost",
    "https://atlas.local",
    "https://user:PRIVATE_SECRET@atlas.example",
    "https://atlas.example/path",
    "https://atlas.example?token=PRIVATE_SECRET",
    "https://atlas.example/#fragment",
    "not a URL",
  ]) {
    assert.throws(
      () => publicationOrigin(value),
      (e) => e instanceof Error && !e.message.includes("PRIVATE_SECRET"),
      value,
    );
  }
});
test("public canonicals and social URLs cover only known public routes", () => {
  const previous = process.env.ATLAS_PUBLIC_ORIGIN;
  process.env.ATLAS_PUBLIC_ORIGIN = "https://atlas.example.invalid/";
  try {
    assert.equal(publicationOrigin(), "https://atlas.example.invalid");
    assert.equal(new Set(publicPaths).size, publicPaths.length);
    for (const route of publicPaths) {
      const metadata = publicMetadataFor(route);
      assert.equal(
        metadata.alternates.canonical,
        "https://atlas.example.invalid" + route,
      );
      assert.equal(
        metadata.openGraph.url,
        "https://atlas.example.invalid" + route,
      );
    }
    assert.throws(() => publicMetadataFor("/dashboard/"));
    assert.throws(() => publicMetadataFor("/api/v1/health"));
  } finally {
    if (previous === undefined) delete process.env.ATLAS_PUBLIC_ORIGIN;
    else process.env.ATLAS_PUBLIC_ORIGIN = previous;
  }
});
test("unconfigured publication never invents canonical links", () => {
  const previous = process.env.ATLAS_PUBLIC_ORIGIN;
  delete process.env.ATLAS_PUBLIC_ORIGIN;
  try {
    assert.deepEqual(publicMetadataFor("/"), {});
  } finally {
    if (previous !== undefined) process.env.ATLAS_PUBLIC_ORIGIN = previous;
  }
});
