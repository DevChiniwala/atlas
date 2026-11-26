import ts from "typescript";
import path from "node:path";
import { createHash } from "node:crypto";

export const ROOT = "/atlas";
const digest = (s) => createHash("sha256").update(s).digest("hex");
const posix = (s) => s.replaceAll("\\", "/");

// All project/config lookup stays in this immutable map. Only bundled compiler
// libraries are read from disk, separately by the worker's compiler host.
export function snapshotFS(files, limitations) {
  const virtual = new Map(),
    dirs = new Map([[ROOT, { files: new Set(), directories: new Set() }]]);
  const canonical = (p) => {
    if (
      typeof p !== "string" ||
      /[\0]/.test(p) ||
      /^[A-Za-z]:/.test(p) ||
      p.startsWith("//")
    )
      return undefined;
    const resolved = path.posix.resolve(ROOT, posix(p));
    return resolved === ROOT || resolved.startsWith(ROOT + "/")
      ? resolved
      : undefined;
  };
  for (const [name, text] of Object.entries(files)) {
    const absolute = canonical(name);
    if (
      typeof text !== "string" ||
      !absolute ||
      name.startsWith("/") ||
      name.includes("\\") ||
      name.split("/").some((p) => !p || p === "." || p === "..") ||
      name.split("/").length > 128
    ) {
      limitations.push("Unsupported snapshot path or content");
      continue;
    }
    virtual.set(absolute, text);
    let child = path.posix.basename(absolute),
      parent = path.posix.dirname(absolute),
      kind = "files";
    for (;;) {
      if (!dirs.has(parent))
        dirs.set(parent, { files: new Set(), directories: new Set() });
      dirs.get(parent)[kind].add(child);
      if (parent === ROOT) break;
      child = path.posix.basename(parent);
      parent = path.posix.dirname(parent);
      kind = "directories";
    }
  }
  const entries = (p) => {
    const d = dirs.get(canonical(p));
    return {
      files: [...(d?.files || [])].sort(),
      directories: [...(d?.directories || [])].sort(),
    };
  };
  const readDirectory = (root, extensions, excludes, includes, depth) => {
    // matchFiles is an exported implementation helper, not a public TS declaration.
    // Pin its exact implementation version and fail closed on a toolchain change.
    if (ts.version !== "6.0.3" || typeof ts.matchFiles !== "function") {
      limitations.push("Unsupported compiler file-matcher version");
      return [];
    }
    if (!canonical(root)) {
      limitations.push("Configuration selects paths outside the Git snapshot");
      return [];
    }
    return ts.matchFiles(
      posix(root),
      extensions,
      excludes,
      includes,
      true,
      ROOT,
      depth,
      (p) => {
        if (!canonical(p))
          limitations.push(
            "Configuration selects paths outside the Git snapshot",
          );
        return entries(p);
      },
      (p) => canonical(p) || posix(p),
    );
  };
  return {
    virtual,
    canonical,
    entries,
    readDirectory,
    readFile: (p) => virtual.get(canonical(p)),
    fileExists: (p) => virtual.has(canonical(p)),
    directoryExists: (p) => dirs.has(canonical(p)),
    getDirectories: (p) =>
      entries(p).directories.map((d) => path.posix.join(posix(p), d)),
  };
}

export function loadProject(fs, limitations) {
  if (ts.version !== "6.0.3" || typeof ts.matchFiles !== "function")
    limitations.push("Unsupported compiler file-matcher version");
  const loaded = new Map(),
    unrecoverable = [];
  const readConfig = (p) => {
    const name = fs.canonical(p),
      text = fs.readFile(p);
    if (text === undefined) return undefined;
    if (!loaded.has(name)) {
      if (loaded.size >= 64 || Buffer.byteLength(text, "utf8") > 65536) {
        limitations.push("Configuration exceeds 64 files or 64 KiB per file");
        return undefined;
      }
      loaded.set(name, digest(text));
      const parsed = ts.parseConfigFileTextToJson(name, text);
      const bases = parsed.config?.extends;
      for (const base of Array.isArray(bases)
        ? bases
        : typeof bases === "string"
          ? [bases]
          : []) {
        if (typeof base !== "string") continue; // Compiler reports invalid schema itself.
        const slash = posix(base);
        if (
          !(slash.startsWith("./") || slash.startsWith("../")) ||
          !fs.canonical(path.posix.resolve(path.posix.dirname(name), slash))
        )
          limitations.push(
            "Only repository-local relative JSON configuration inheritance is supported",
          );
      }
    }
    return text;
  };
  const configured = fs.fileExists(ROOT + "/tsconfig.json");
  const host = {
    ...fs,
    readFile: readConfig,
    useCaseSensitiveFileNames: true,
    getCurrentDirectory: () => ROOT,
    onUnRecoverableConfigFileDiagnostic: (d) => unrecoverable.push(d),
  };
  const parsed = configured
    ? ts.getParsedCommandLineOfConfigFile(
        ROOT + "/tsconfig.json",
        undefined,
        host,
      )
    : ts.parseJsonConfigFileContent({}, host, ROOT);
  const errors = [...unrecoverable, ...(parsed?.errors || [])];
  if (errors.length) limitations.push("TypeScript configuration has errors");
  const options = {
    ...(configured
      ? {}
      : {
          strict: true,
          target: ts.ScriptTarget.ES2022,
          module: ts.ModuleKind.NodeNext,
          moduleResolution: ts.ModuleResolutionKind.NodeNext,
        }),
    ...(parsed?.options || {}),
    noEmit: true,
  };
  if (parsed?.projectReferences?.length)
    limitations.push(
      "Project references require solution analysis and are not supported",
    );
  if (options.plugins?.length)
    limitations.push("Compiler plugins are not executed");
  if (options.types?.length || options.typeRoots?.length)
    limitations.push("External type packages are not loaded");
  if (options.noCheck || options.noResolve)
    limitations.push(
      "Disabled type checking or module resolution is not supported",
    );
  for (const p of [
    options.baseUrl,
    options.rootDir,
    ...(options.rootDirs || []),
    ...(options.typeRoots || []),
  ])
    if (p && !fs.canonical(p))
      limitations.push("Configuration selects paths outside the Git snapshot");
  options.types = [];
  const names = [...(parsed?.fileNames || [])].sort();
  if (!names.some((n) => /\.(tsx?|mts|cts)$/.test(n)))
    limitations.push("No TypeScript source files selected");
  for (const name of names)
    if (!fs.canonical(name))
      limitations.push("Configuration selects paths outside the Git snapshot");
  const relative = (p) => fs.canonical(p)?.slice(ROOT.length + 1) || p;
  const configFiles = [...loaded]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([p, sha256]) => ({ path: relative(p), sha256 }));
  const metadata = {
    entrypoint: configured ? "tsconfig.json" : null,
    config_files: configFiles,
    root_files: names.map(relative),
    defaults: configured ? "typescript-config" : "atlas-strict-es2022-nodenext",
  };
  return {
    options,
    names,
    errors,
    metadata: { ...metadata, fingerprint: digest(JSON.stringify(metadata)) },
  };
}
