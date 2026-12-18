export const betaVersion = "0.1.0-beta.6";
export const repository = "https://github.com/DevChiniwala/atlas";
export const betaTag = `v${betaVersion}`;
export const feedbackURL = repository + "/issues/new?template=first_run.yml";
export const betaRelease = `${repository}/releases/tag/${betaTag}`;
export const targets = [
  ["linux-amd64", "Linux · Intel / AMD 64-bit", "tar.gz"],
  ["linux-arm64", "Linux · ARM64", "tar.gz"],
  ["darwin-amd64", "macOS · Intel", "tar.gz"],
  ["darwin-arm64", "macOS · Apple silicon", "tar.gz"],
  ["windows-amd64", "Windows · Intel / AMD 64-bit", "zip"],
];
export function releasePublished(value = process.env.ATLAS_RELEASE_PUBLISHED) {
  if (value === undefined || value === "" || value === "0") return false;
  if (value === "1") return true;
  throw Error("ATLAS_RELEASE_PUBLISHED must be 0 or 1");
}
export function releaseAsset(name) {
  const allowed = targets.map(([target, , ext]) => `atlas-${betaVersion}-${target}.${ext}`);
  if (![...allowed, "SHA256SUMS", "manifest.json", "sbom.cdx.json"].includes(name))
    throw Error("Unknown release asset");
  return `${repository}/releases/download/${betaTag}/${name}`;
}
