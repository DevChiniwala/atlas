import ts from "typescript";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { snapshotFS, loadSolution, ROOT } from "./project.mjs";
import { buildSolution } from "./solution.mjs";
import { dependencyContext } from "./context.mjs";

const hash = (x) =>
  createHash("sha256").update(JSON.stringify(x)).digest("hex");
const libRoot = path.resolve(path.dirname(ts.getDefaultLibFilePath({})));
const normalize = (p) => p.replaceAll("\\", "/");
export function analyze(files) {
  const root = ROOT + "/";
  const limitations = [];
  const fs = snapshotFS(files, limitations),
    project = loadSolution(fs, limitations);
  const { options, names } = project;
  const allowedLib = (p) =>
    path.resolve(p).startsWith(libRoot + path.sep) &&
    /^lib\..*\.d\.ts$/.test(path.basename(p));
  const readLibrary = (p) => (allowedLib(p) ? ts.sys.readFile(p) : undefined);
  const read = (p) => fs.readFile(p) ?? readLibrary(p);
  const host = {
    ...ts.createCompilerHost(options),
    getCurrentDirectory: () => ROOT,
    getCanonicalFileName: normalize,
    useCaseSensitiveFileNames: () => true,
    fileExists: (p) => read(p) !== undefined,
    readFile: read,
    readDirectory: fs.readDirectory,
    getDirectories: fs.getDirectories,
    writeFile: () => {
      throw Error("emit disabled");
    },
    directoryExists: fs.directoryExists,
    realpath: (p) => fs.canonical(p) || normalize(p),
    getSourceFile: (p, lang) => {
      const s = read(p);
      return s === undefined
        ? undefined
        : ts.createSourceFile(p, s, lang, true);
    },
  };
  host.trace = () => {}; // Repository traceResolution must not corrupt the JSON channel.
  const result = project.referenced
    ? buildSolution(fs, project, limitations, readLibrary, libRoot)
    : {
        programs: [ts.createProgram(names, options, host)],
        diagnostics: project.errors,
        generated: new Map(),
      };
  const diagnosticFacts = [
    ...result.diagnostics,
    ...[...project.projects.values()].flatMap((p) => p.errors),
    ...result.programs.flatMap((p) => ts.getPreEmitDiagnostics(p)),
  ].map((d) => {
    const loc =
      d.file && d.start !== undefined
        ? d.file.getLineAndCharacterOfPosition(d.start)
        : null;
    return {
      code: d.code,
      path: d.file
        ? normalize(d.file.fileName).replace(root, "")
        : "tsconfig.json",
      line: loc ? loc.line + 1 : 0,
      column: loc ? loc.character + 1 : 0,
      message: ts.flattenDiagnosticMessageText(d.messageText, "\n"),
    };
  });
  const diagnostics = [
    ...new Map(diagnosticFacts.map((d) => [JSON.stringify(d), d])).values(),
  ].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  if (diagnostics.some((d) => [2307, 2688, 6053, 2318].includes(d.code)))
    limitations.push("Missing modules, files or type dependencies");
  const original = (sf) =>
    sf.fileName.startsWith(root) &&
    fs.virtual.has(fs.canonical(sf.fileName)) &&
    !result.generated.has(fs.canonical(sf.fileName));
  const programFiles = [
    ...new Set(
      result.programs.flatMap((p) =>
        p
          .getSourceFiles()
          .filter(original)
          .map((s) => s.fileName.slice(root.length)),
      ),
    ),
  ].sort();
  if (programFiles.some((p) => /\.[cm]?jsx?$/.test(p)))
    limitations.push("JavaScript sources are not supported by this analyzer");
  const symbols = [],
    dependencies = [],
    scopes = new Map();
  const location = (n) => {
    const sf = n.getSourceFile(),
      loc = sf.getLineAndCharacterOfPosition(n.getStart());
    return {
      path: normalize(sf.fileName).replace(root, ""),
      line: loc.line + 1,
      column: loc.character + 1,
    };
  };
  const identity = (decl, fallback) => {
    const loc = location(decl),
      name = decl.name?.getText?.() || fallback || "<module>";
    const parents = [];
    for (let p = decl.parent; p && !ts.isSourceFile(p); p = p.parent)
      if (
        p.name &&
        [
          ts.SyntaxKind.ClassDeclaration,
          ts.SyntaxKind.FunctionDeclaration,
          ts.SyntaxKind.ModuleDeclaration,
        ].includes(p.kind)
      )
        parents.unshift(p.name.getText());
    const qualified_name = [...parents, name].join("."),
      symbol_key = hash([loc.path, qualified_name, loc.line, loc.column]);
    return { name, qualified_name, symbol_key, ...loc };
  };
  const sourceScope = (n) => {
    for (let p = n.parent; p && !ts.isSourceFile(p); p = p.parent)
      if (
        p.name &&
        (ts.isFunctionDeclaration(p) ||
          ts.isMethodDeclaration(p) ||
          ts.isVariableDeclaration(p) ||
          ts.isClassDeclaration(p) ||
          ts.isInterfaceDeclaration(p) ||
          ts.isTypeAliasDeclaration(p))
      )
        return identity(p);
    return identity(n.getSourceFile(), "<module>");
  };
  // Compiler binding targets a freshly emitted declaration. Map it back only
  // when its declaration-name lineage identifies one immutable source node.
  // This provenance is explicit; it is not a claim to use TS declaration maps.
  const namedDeclaration = (n) =>
    n.name &&
    (ts.isVariableDeclaration(n) ||
      ts.isFunctionDeclaration(n) ||
      ts.isInterfaceDeclaration(n) ||
      ts.isTypeAliasDeclaration(n) ||
      ts.isClassDeclaration(n) ||
      ts.isModuleDeclaration(n) ||
      ts.isEnumDeclaration(n) ||
      ts.isEnumMember(n) ||
      ts.isPropertyDeclaration(n) ||
      ts.isPropertySignature(n) ||
      ts.isPropertyAssignment(n) ||
      ts.isShorthandPropertyAssignment(n) ||
      ts.isMethodDeclaration(n) ||
      ts.isMethodSignature(n) ||
      ts.isParameter(n) ||
      ts.isTypeParameterDeclaration(n) ||
      ts.isGetAccessorDeclaration(n) ||
      ts.isSetAccessorDeclaration(n) ||
      ts.isBindingElement(n));
  const lineage = (n) => {
    const parts = [];
    for (let p = n; p && !ts.isSourceFile(p); p = p.parent)
      if (namedDeclaration(p)) parts.unshift(p.name.getText());
    return parts.join("/");
  };
  const declarations = new Map();
  for (const program of result.programs)
    for (const sf of program.getSourceFiles().filter(original)) {
      const visit = (n) => {
        if (namedDeclaration(n)) {
          const key = sf.fileName + ":" + lineage(n);
          if (!declarations.has(key)) declarations.set(key, new Map());
          declarations.get(key).set(identity(n).symbol_key, n);
        }
        ts.forEachChild(n, visit);
      };
      visit(sf);
    }
  const targetIdentity = (d, fallback) => {
    const generated = result.generated.get(
      fs.canonical(d.getSourceFile().fileName),
    );
    if (!generated) return { target: identity(d, fallback) };
    const source = generated.source_files[0],
      matches = declarations.get(root + source + ":" + lineage(d));
    if (!matches || matches.size !== 1) {
      limitations.push(
        `Generated declaration cannot be uniquely mapped to source: ${generated.path}`,
      );
      return undefined;
    }
    return {
      target: identity(matches.values().next().value, fallback),
      via: {
        declaration_path: generated.path,
        declaration_sha256: generated.sha256,
        project: generated.project,
        source_mapping: "unique-declaration-name",
      },
    };
  };
  for (const program of result.programs) {
    const checker = program.getTypeChecker();
    for (const sf of program.getSourceFiles()) {
      if (!original(sf)) continue;
      const mod = checker.getSymbolAtLocation(sf);
      for (const exp of mod ? checker.getExportsOfModule(mod) : []) {
        const s =
          exp.flags & ts.SymbolFlags.Alias
            ? checker.getAliasedSymbol(exp)
            : exp;
        const decl = s.declarations?.[0];
        if (!decl) continue;
        const type =
          s.flags & ts.SymbolFlags.Type
            ? checker.getDeclaredTypeOfSymbol(s)
            : checker.getTypeOfSymbolAtLocation(s, decl);
        const properties = checker
          .getPropertiesOfType(type)
          .map((p) => ({
            name: p.name,
            type: checker.typeToString(
              checker.getTypeOfSymbolAtLocation(
                p,
                p.valueDeclaration || p.declarations?.[0] || decl,
              ),
              undefined,
              ts.TypeFormatFlags.NoTruncation,
            ),
            optional: !!(p.flags & ts.SymbolFlags.Optional),
          }))
          .sort((a, b) => a.name.localeCompare(b.name));
        const signatures = type
          .getCallSignatures()
          .map((s) =>
            checker.signatureToString(
              s,
              undefined,
              ts.TypeFormatFlags.NoTruncation,
            ),
          );
        const signature = {
          type: checker.typeToString(
            type,
            undefined,
            ts.TypeFormatFlags.NoTruncation,
          ),
          properties,
          signatures,
        };
        symbols.push({
          ...identity(decl),
          name: exp.name,
          signature,
          signature_hash: hash(signature),
        });
      }
      function visit(n) {
        if (
          ((ts.isImportDeclaration(n) && n.importClause) ||
            ts.isExportDeclaration(n)) &&
          n.moduleSpecifier &&
          ts.isStringLiteralLike(n.moduleSpecifier) &&
          !checker.getSymbolAtLocation(n.moduleSpecifier)?.declarations?.length
        ) {
          const at = location(n);
          limitations.push(
            `Unresolved or untyped module binding: ${at.path}:${at.line}`,
          );
        }
        if (ts.isIdentifier(n)) {
          let s = checker.getSymbolAtLocation(n);
          if (s?.flags & ts.SymbolFlags.Alias) s = checker.getAliasedSymbol(s);
          const d = s?.declarations?.[0];
          if (
            d &&
            d.getSourceFile() !== sf &&
            d.getSourceFile().fileName.startsWith(root)
          ) {
            const mapped = targetIdentity(d, s.name);
            if (!mapped) {
              ts.forEachChild(n, visit);
              return;
            }
            const scope = sourceScope(n),
              { target, via } = mapped;
            scopes.set(scope.symbol_key, {
              ...scope,
              signature: {
                type: scope.name === "<module>" ? "module" : "scope",
              },
              signature_hash: hash(scope),
            });
            scopes.set(target.symbol_key, {
              ...target,
              signature: { type: "declaration" },
              signature_hash: hash(target),
            });
            dependencies.push({
              from: {
                ...location(n),
                name: scope.qualified_name,
                symbol_key: scope.symbol_key,
                declaration_line: scope.line,
                declaration_column: scope.column,
              },
              to: target,
              kind: "reference",
              confidence: via
                ? "compiler-bound-declaration; source-name-mapped"
                : "compiler-bound",
              ...(via ? { via } : {}),
            });
          }
        }
        ts.forEachChild(n, visit);
      }
      visit(sf);
    }
  }
  const interpretations = new Map();
  for (const s of symbols) {
    const old = interpretations.get(s.symbol_key);
    if (old && old !== s.signature_hash)
      limitations.push(
        `Source contract has multiple project interpretations: ${s.path}:${s.qualified_name}`,
      );
    interpretations.set(s.symbol_key, s.signature_hash);
  }
  symbols.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  const unique = (values) => [
    ...new Map(values.map((v) => [JSON.stringify(v), v])).values(),
  ];
  return {
    diagnostics,
    symbols: unique(symbols),
    scopes: [...scopes.values()].sort((a, b) =>
      a.symbol_key.localeCompare(b.symbol_key),
    ),
    dependencies: unique(dependencies).sort((a, b) =>
      JSON.stringify(a).localeCompare(JSON.stringify(b)),
    ),
    configuration: {
      ...project.metadata,
      dependency_context: dependencyContext(fs, limitations),
      ...(project.referenced
        ? {
            generated_declarations: [...result.generated.values()]
              .map(({ text, ...fact }) => fact)
              .sort((a, b) => a.path.localeCompare(b.path)),
          }
        : {}),
      program_files: programFiles,
      unselected_typescript_files: [...fs.virtual.keys()]
        .filter(
          (p) =>
            /\.(tsx?|mts|cts)$/.test(p) &&
            !programFiles.includes(p.slice(root.length)),
        )
        .map((p) => p.slice(root.length))
        .sort(),
    },
    limitations: [...new Set(limitations)].sort(),
  };
}
export function compare(snapshots) {
  const states = Object.fromEntries(
    Object.entries(snapshots).map(([k, v]) => [k, analyze(v)]),
  );
  const key = (d) => `${d.path}:${d.code}:${d.message}`;
  const existing = new Set(
    ["base", "left", "right"].flatMap((k) => states[k].diagnostics.map(key)),
  );
  const introduced = states.candidate.diagnostics.filter(
    (d) => !existing.has(key(d)),
  );
  const limitations = [
    ...new Set(Object.values(states).flatMap((s) => s.limitations)),
  ];
  const candidateFiles = new Set(states.candidate.configuration.program_files);
  const previousFiles = new Set(
    ["base", "left", "right"].flatMap(
      (k) => states[k].configuration.program_files,
    ),
  );
  for (const file of [...previousFiles].sort())
    if (Object.hasOwn(snapshots.candidate, file) && !candidateFiles.has(file))
      limitations.push(
        `Candidate configuration omits previously analyzed TypeScript source: ${file}`,
      );
  if (["base", "left", "right"].some((k) => states[k].diagnostics.length))
    limitations.push(
      "Baseline or individual branch has compiler errors; combination attribution is limited",
    );
  const changes = [];
  for (const side of ["left", "right"])
    for (const old of states.base.symbols) {
      const current = states[side].symbols.find(
        (s) => s.name === old.name && s.path === old.path,
      );
      if (!current || current.signature_hash !== old.signature_hash) {
        const scopeChanged =
          !current &&
          Object.hasOwn(snapshots[side], old.path) &&
          !states[side].configuration.program_files.includes(old.path);
        changes.push({
          side,
          name: old.name,
          path: old.path,
          line: old.line,
          before: old.signature,
          after: current?.signature ?? null,
          ...(scopeChanged ? { scope_changed: true } : {}),
          consumers: states[
            side === "left" ? "right" : "left"
          ].dependencies.filter(
            (d) => d.to.name === old.name && d.to.path === old.path,
          ),
        });
      }
    }
  return {
    schema_version: "1",
    analyzer_version: `atlas-ts/5 typescript/${ts.version}`,
    classification: limitations.length
      ? "UNKNOWN"
      : introduced.length
        ? "CONTRACT_BREAK"
        : "NO_DETECTED_CONFLICT",
    introduced,
    changes,
    states,
    limitations,
  };
}
if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
) {
  if (process.argv[2] === "--health")
    process.stdout.write(
      JSON.stringify({
        schema_version: "1",
        analyzer_version: `atlas-ts/5 typescript/${ts.version}`,
      }),
    );
  else {
    let data = "";
    for await (const chunk of process.stdin) {
      data += chunk;
      if (data.length > 128 * 1024 * 1024) throw Error("input limit exceeded");
    }
    process.stdout.write(JSON.stringify(compare(JSON.parse(data))));
  }
}
