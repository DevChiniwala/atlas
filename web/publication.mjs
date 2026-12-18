export const publicPaths = [
  "/",
  "/demo/",
  "/docs/",
  "/downloads/",
  "/integrations/",
  "/benchmarks/",
  "/open-source/",
  "/changelog/",
  "/teams/",
  "/security/",
  "/manifesto/",
  ...[
    "getting-started",
    "concepts",
    "cli",
    "integrations",
    "opencrawl",
    "security",
  ].map((slug) => `/docs/${slug}/`),
];
export const socialMetadata = {
  title: "atlas — One verified result",
  description:
    "An open-source integration control plane for parallel coding agents.",
  images: ["/og.png"],
};
export function publicationOrigin(value = process.env.ATLAS_PUBLIC_ORIGIN) {
  if (!value?.trim()) return null;
  let url;
  try {
    url = new URL(value);
  } catch {
    throw Error(
      "ATLAS_PUBLIC_ORIGIN must be a public HTTPS origin without credentials, path, query or fragment",
    );
  }
  const host = url.hostname;
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    !host.includes(".") ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.includes(":") ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host)
  )
    throw Error(
      "ATLAS_PUBLIC_ORIGIN must be a public HTTPS origin without credentials, path, query or fragment",
    );
  return url.origin;
}
export function publicMetadataFor(route) {
  if (!publicPaths.includes(route))
    throw Error("Only public marketing routes have canonical URLs");
  const origin = publicationOrigin();
  return origin
    ? {
        alternates: { canonical: origin + route },
        openGraph: { ...socialMetadata, url: origin + route },
      }
    : {};
}
