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
    reads = new Set(),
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
    reads,
    canonical,
    entries,
    readDirectory,
    readFile: (p) => {
      const name = canonical(p),
        text = virtual.get(name);
      if (text !== undefined) {
        reads.add(name);
        if (
          path.posix.basename(name) === "package.json" &&
          Buffer.byteLength(text, "utf8") > 65536
        ) {
          limitations.push("Package manifest exceeds 64 KiB");
          return undefined;
        }
      }
      return text;
    },
    fileExists: (p) => virtual.has(canonical(p)),
    directoryExists: (p) => dirs.has(canonical(p)),
    getDirectories: (p) =>
      entries(p).directories.map((d) => path.posix.join(posix(p), d)),
  };
}

export function loadProject(
  fs,
  limitations,
  entrypoint = ROOT + "/tsconfig.json",
  loaded = new Map(),
) {
  if (ts.version !== "6.0.3" || typeof ts.matchFiles !== "function")
    limitations.push("Unsupported compiler file-matcher version");
  const unrecoverable = [];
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
      // Resolution manifests count toward the configuration budget and hash
      // evidence, but their arbitrary `extends` fields are not tsconfig input.
      if (path.posix.basename(name) === "package.json") return text;
      const parsed = ts.parseConfigFileTextToJson(name, text);
      const bases = parsed.config?.extends;
      for (const base of Array.isArray(bases)
        ? bases
        : typeof bases === "string"
          ? [bases]
          : []) {
        if (typeof base !== "string") continue; // Compiler reports invalid schema itself.
        const slash = posix(base);
        const local = slash.startsWith("./") || slash.startsWith("../");
        const packagePath =
          /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+(?:\/[a-z0-9._-]+)*$/i.test(
            slash,
          ) && !slash.split("/").some((s) => s === "." || s === "..");
        if (
          (local &&
            !fs.canonical(
              path.posix.resolve(path.posix.dirname(name), slash),
            )) ||
          (!local && !packagePath)
        )
          limitations.push(
            "Configuration inheritance must resolve within the Git snapshot",
          );
      }
    }
    return text;
  };
  const configured = fs.fileExists(entrypoint);
  if (!configured && entrypoint !== ROOT + "/tsconfig.json")
    limitations.push(
      `Missing referenced configuration: ${entrypoint.slice(ROOT.length + 1)}`,
    );
  const host = {
    ...fs,
    readFile: readConfig,
    useCaseSensitiveFileNames: true,
    getCurrentDirectory: () => ROOT,
    onUnRecoverableConfigFileDiagnostic: (d) => unrecoverable.push(d),
  };
  const parsed = configured
    ? ts.getParsedCommandLineOfConfigFile(entrypoint, undefined, host)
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
  if (options.plugins?.length)
    limitations.push("Compiler plugins are not executed");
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
  // TypeScript 6 defaults to no automatic ambient packages. An explicit list
  // (including '*') remains restricted to this snapshot's closed filesystem.
  options.types ??= [];
  const names = [...(parsed?.fileNames || [])].sort();
  if (
    !names.some((n) => /\.(tsx?|mts|cts)$/.test(n)) &&
    !parsed?.projectReferences?.length
  )
    limitations.push("No TypeScript source files selected");
  for (const name of names)
    if (!fs.canonical(name))
      limitations.push("Configuration selects paths outside the Git snapshot");
  const relative = (p) => fs.canonical(p)?.slice(ROOT.length + 1) || p;
  const configFiles = [...loaded]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([p, sha256]) => ({
      path: relative(p),
      sha256,
      ...(path.posix.basename(p) === "package.json"
        ? { kind: "package-manifest" }
        : {}),
    }));
  const metadata = {
    entrypoint: configured ? relative(entrypoint) : null,
    config_files: configFiles,
    root_files: names.map(relative),
    defaults: configured ? "typescript-config" : "atlas-strict-es2022-nodenext",
  };
  return {
    options,
    names,
    errors,
    parsed: {
      ...parsed,
      options: {
        ...options,
        configFile: parsed?.options.configFile,
        noEmit: parsed?.options.noEmit ?? false,
      },
    },
    metadata: { ...metadata, fingerprint: digest(JSON.stringify(metadata)) },
  };
}

// Parse and bound the complete local reference graph before invoking a compiler.
// The shared configuration budget includes both inheritance and references.
export function loadSolution(fs, limitations) {
  const loaded = new Map(),
    projects = new Map(),
    order = [],
    active = new Set();
  const root = ROOT + "/tsconfig.json";
  const visit = (entrypoint) => {
    if (active.has(entrypoint)) {
      limitations.push(
        `Cyclic project reference: ${entrypoint.slice(ROOT.length + 1)}`,
      );
      return;
    }
    if (projects.has(entrypoint)) return;
    if (projects.size >= 32) {
      limitations.push("Project references exceed 32 projects");
      return;
    }
    const project = loadProject(fs, limitations, entrypoint, loaded);
    projects.set(entrypoint, project);
    active.add(entrypoint);
    for (const ref of project.parsed.projectReferences || []) {
      const target = fs.canonical(ts.resolveProjectReferencePath(ref));
      if (!target)
        limitations.push("Project reference escapes the Git snapshot");
      else visit(target);
    }
    active.delete(entrypoint);
    order.push(entrypoint);
  };
  visit(root);
  const project = projects.get(root);
  if (!project.parsed.projectReferences?.length)
    return { ...project, projects, order, referenced: false };
  for (const p of projects.values()) {
    if (p.options.outFile)
      limitations.push("Bundled outFile project references are not supported");
    if (p.names.length && p.parsed.options.noEmit)
      limitations.push(
        "Project reference analysis requires declaration emit enabled",
      );
  }
  const relative = (p) => p.slice(ROOT.length + 1);
  const metadata = {
    ...project.metadata,
    config_files: [...loaded]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([p, sha256]) => ({
        path: relative(p),
        sha256,
        ...(path.posix.basename(p) === "package.json"
          ? { kind: "package-manifest" }
          : {}),
      })),
    root_files: [...new Set([...projects.values()].flatMap((p) => p.names))]
      .sort()
      .map(relative),
    projects: order.map((p) => ({
      config: relative(p),
      root_files: projects.get(p).names.map(relative),
      references: (projects.get(p).parsed.projectReferences || [])
        .map((r) => relative(ts.resolveProjectReferencePath(r)))
        .sort(),
    })),
    reference_mode: "fresh-in-memory-declarations",
  };
  delete metadata.fingerprint;
  return {
    ...project,
    projects,
    order,
    referenced: true,
    metadata: { ...metadata, fingerprint: digest(JSON.stringify(metadata)) },
  };
}
