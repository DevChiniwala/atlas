import ts from "typescript";
import path from "node:path";
import { createHash } from "node:crypto";
import { ROOT } from "./project.mjs";

const digest = (s) => createHash("sha256").update(s).digest("hex");

// Public solution-builder APIs only. Neither the compiler System nor its emit
// callback can read a host project, write to disk, or execute generated code.
export function buildSolution(fs, solution, limitations, readLibrary, libRoot) {
  const diagnostics = [],
    programs = new Map(),
    outputs = new Map();
  const expected = new Map(),
    directories = new Set();
  let bytes = 0;
  const reject = (message) => {
    limitations.push(message);
  };
  const relative = (p) => p.slice(ROOT.length + 1);
  try {
    for (const [config, project] of solution.projects) {
      for (const input of project.names) {
        for (const output of ts.getOutputFileNames(
          project.parsed,
          input,
          false,
        )) {
          const name = fs.canonical(output);
          if (!name || name.split("/").length > 130)
            reject("Compiler output escapes snapshot bounds");
          else if (!name.endsWith(".tsbuildinfo")) {
            if (expected.has(name) && expected.get(name) !== config)
              reject(`Overlapping project outputs: ${relative(name)}`);
            expected.set(name, config);
          }
        }
      }
    }
  } catch {
    reject("Unable to determine bounded project outputs");
  }
  if (limitations.length)
    return { programs: [], diagnostics, generated: outputs };

  const read = (p) => {
    const name = fs.canonical(p);
    if (name?.endsWith(".tsbuildinfo")) return undefined;
    // Even tracked declaration outputs are hidden until regenerated this run.
    if (expected.has(name)) return outputs.get(name)?.text;
    return fs.readFile(p) ?? readLibrary(p);
  };
  const createDirectory = (p) => {
    const name = fs.canonical(p);
    if (!name || name.split("/").length > 130) {
      reject("Compiler directory escapes snapshot bounds");
      return;
    }
    for (let dir = name; dir !== ROOT; dir = path.posix.dirname(dir))
      directories.add(dir);
  };
  const write = (p, text, _bom, _onError, sources) => {
    const name = fs.canonical(p);
    if (!name || name.split("/").length > 130) {
      reject("Compiler output escapes snapshot bounds");
      return;
    }
    if (name.endsWith(".tsbuildinfo")) return;
    if (!expected.has(name)) {
      reject("Unexpected project compiler output");
      return;
    }
    // JS and source maps are never retained or executed.
    if (!/\.d\.[cm]?ts$/.test(name)) return;
    const size = Buffer.byteLength(text, "utf8");
    if (
      size > 1024 * 1024 ||
      bytes + size > 8 * 1024 * 1024 ||
      outputs.size >= 4096
    ) {
      reject(
        "Declaration output exceeds 4096 files, 1 MiB per file or 8 MiB total",
      );
      return;
    }
    if (outputs.has(name)) {
      reject(`Repeated declaration output: ${relative(name)}`);
      return;
    }
    const sourceFiles = (sources || []).map((s) => fs.canonical(s.fileName));
    if (
      sourceFiles.length !== 1 ||
      !sourceFiles[0] ||
      !fs.virtual.has(sourceFiles[0])
    )
      reject("Declaration output lacks one immutable source file");
    bytes += size;
    outputs.set(name, {
      text,
      path: relative(name),
      sha256: digest(text),
      source_files: sourceFiles.filter(Boolean).map(relative),
      project: relative(expected.get(name)),
    });
    createDirectory(path.posix.dirname(name));
  };
  const system = {
    args: [],
    newLine: "\n",
    useCaseSensitiveFileNames: true,
    write: () => {},
    readFile: read,
    fileExists: (p) => read(p) !== undefined,
    directoryExists: (p) =>
      fs.directoryExists(p) ||
      directories.has(fs.canonical(p)) ||
      path.resolve(p) === libRoot,
    getDirectories: (p) =>
      [
        ...new Set([
          ...fs.getDirectories(p),
          ...[...directories].filter(
            (d) => path.posix.dirname(d) === fs.canonical(p),
          ),
        ]),
      ].sort(),
    readDirectory: fs.readDirectory,
    writeFile: write,
    createDirectory,
    resolvePath: (p) => fs.canonical(p) || p.replaceAll("\\", "/"),
    realpath: (p) => fs.canonical(p) || p.replaceAll("\\", "/"),
    getExecutingFilePath: () => path.join(libRoot, "typescript.js"),
    getCurrentDirectory: () => ROOT,
    getModifiedTime: (p) => (read(p) === undefined ? undefined : new Date(1)),
    setModifiedTime: () => {},
    deleteFile: (p) => {
      outputs.delete(fs.canonical(p));
    },
    createHash: digest,
    createSHA256Hash: digest,
    exit: () => {
      throw Error("Unexpected compiler exit");
    },
  };
  try {
    const host = ts.createSolutionBuilderHost(
      system,
      undefined,
      (d) => diagnostics.push(d),
      () => {},
    );
    host.getParsedCommandLine = (p) =>
      solution.projects.get(fs.canonical(p))?.parsed;
    host.trace = () => {};
    host.afterProgramEmitAndDiagnostics = (builder) => {
      const program = builder.getProgram();
      programs.set(
        fs.canonical(program.getCompilerOptions().configFilePath),
        program,
      );
    };
    const status = ts
      .createSolutionBuilder(host, [ROOT + "/tsconfig.json"], {
        force: true,
        stopBuildOnErrors: false,
      })
      .build(undefined, undefined, write);
    if (status !== ts.ExitStatus.Success && !diagnostics.length)
      reject("Project reference compiler did not complete");
    for (const [config, project] of solution.projects)
      if (project.names.length && !programs.has(config))
        reject(`Project was not analyzed: ${relative(config)}`);
  } catch {
    reject("Project reference compiler failed within the snapshot filesystem");
  }
  return {
    programs: solution.order.flatMap((p) =>
      programs.has(p) ? [programs.get(p)] : [],
    ),
    diagnostics,
    generated: outputs,
  };
}
