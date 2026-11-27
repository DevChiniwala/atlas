# TypeScript snapshot analysis

Analyzer v5 uses the pinned TypeScript 6.0.3 compiler. It never executes project
JavaScript, compiler plugins, package installs or build scripts. Project and
configuration reads use immutable Git snapshot contents, not the host checkout.
Only the compiler's bundled `lib.*.d.ts` files are read from disk.

## Snapshot dependency context

Package-based `extends`, explicit `types` (including `*`) and local `typeRoots`
use the compiler resolver against Git snapshot files only. A normal host install
does not supply evidence. TypeScript 6 defaults to an empty ambient `types` list;
ATLAS preserves that default. Provide reviewed declaration/configuration files
in the committed tree, for example a small vendored type root or selected package
files under `node_modules`. The separate explicit [dependency importer](DEPENDENCY_IMPORT.md)
captures selected local declarations/configs with retained notices; a committed
bundle and native tsconfig mapping are still required. Registry fetch and
lockfile reconstruction are absent. The bundled demo's packages are original
synthetic fixtures, not downloaded npm libraries.

`configuration.dependency_context` records `source: git-snapshot`, selected
package roots/names/versions, manifest SHA256, used file hashes and a content
fingerprint scoped explicitly to the package's TypeScript/JSON files. Selected
local declarations outside package directories also have path/hash evidence.
Unused TypeScript/JSON files in a selected package participate in its fingerprint
so same-name/version copies cannot silently hide differing declarations through
compiler deduplication. This is content provenance, not registry authentication
or a package-license audit. The receipt's Git tree still binds the complete input.

Selected packages require valid name/version metadata. Limits are 32 packages,
4096 TypeScript/JSON/declaration files and 8 MiB total; manifests are at most
64 KiB. Missing declarations, untyped import/export bindings, inconsistent copies,
invalid metadata and exceeded budgets yield UNKNOWN. A typed subpath cannot
conceal an untyped entry point in the same package. Manifest-only resolver probes
do not invent selected packages. Configuration resolution hashes include manifests
with `kind: package-manifest`, within the shared configuration budget.

## Supported configuration

The entry point is repository-root `tsconfig.json`. JSON comments and trailing
commas follow TypeScript's parser. Relative local `extends` paths, extensionless
JSON paths and arrays of local bases follow compiler precedence. Relative paths
in a base are resolved from that base's directory. `files`, `include`, `exclude`,
local `paths` aliases and ordinary compiler options use compiler semantics.
Excluding a file from root discovery does not prevent an import from including
it in the program. The virtual filesystem uses case-sensitive Linux semantics
on every host, matching the disposable verification environment.

With a root config, compiler defaults come from TypeScript. Without one, ATLAS
retains its strict / ES2022 / NodeNext defaults. Automatic external type-package
discovery stays disabled. Flat projects disable emit. Local project-reference
solutions use the public solution builder with each project's own compiler
options, forcing a fresh build entirely in memory. Tracked build outputs and
incremental caches cannot substitute for fresh declarations. Generated JavaScript
and source maps are discarded; no generated code is executed or written to disk.

References may name a local directory or JSON config file. Empty solution roots
and transitive references are supported. Each state lists the project graph and
fresh declaration paths, hashes, producing configs and immutable source files.
`program_files` contains original Git inputs, not generated declarations.
Compiler-bound references to generated declarations are mapped to a source node
only when its declaration-name lineage is unique. Edges disclose this inferred
mapping and the declaration hash in `via`; they are not TS declaration-map proofs.
Ambiguous overloads or synthetic declarations remain UNKNOWN rather than gaining
invented source locations. The graph uses the mapped original source identity.

Each state reports `configuration.entrypoint`, loaded config paths/SHA256 hashes,
its configuration fingerprint, root files, actual program files and TypeScript
files outside that program. This describes the selected project; it is not a
claim that every repository project has been checked. Root selection and module
resolution cannot read files outside the snapshot. Compiler tracing is suppressed
so repository `traceResolution` cannot corrupt the JSON protocol.

## Explicit limits

Missing/malformed/cyclic configs, out-of-snapshot selections, unavailable snapshot
packages/types, plugins,
`noCheck`, `noResolve` and JavaScript program inputs produce UNKNOWN. At most
64 configuration files of 64 KiB UTF-8 each are read across inheritance and at
most 32 projects. Cyclic/missing references, disabled declaration emit in a source
project, bundled outFile outputs, overlapping/escaping outputs and unavailable
source mappings remain UNKNOWN. Declaration retention is bounded to 4096 files,
1 MiB per file and 8 MiB total. Snapshot paths are limited to 128 components. An
empty selected solution cannot produce a clean classification. Local source exclusion is explicit
in metadata; no background project discovery or arbitrary nested entrypoint is
implied.

If a candidate config drops a still-present TS file that was analyzed on a base
or input branch, the combination is UNKNOWN even when its narrowed compiler
check is green. Changed exports from scoped-out files carry `scope_changed` in
change evidence, and the temporal graph does not infer that these contracts were
deleted. Earlier decisions remain historical; they do not prove current coverage.

The adapter uses public `getParsedCommandLineOfConfigFile` and
`parseJsonConfigFileContent` APIs. Reference builds use public
`resolveProjectReferencePath`, `getOutputFileNames`, `createSolutionBuilderHost`
and `createSolutionBuilder` with a closed compiler System and emit callback.
File matching delegates to TypeScript 6.0.3's
exported `matchFiles` implementation, whose signature was inspected in the
installed package. This helper is not declared as a public compiler API. Its
use is isolated behind an exact-version/runtime-export guard; another compiler
version yields UNKNOWN until parity tests and the adapter are updated. No
compiler source was copied and no new dependency was introduced.

## Reproduce

```sh
node --test analyzers/typescript/*.test.mjs
go build -o bin/atlas ./cmd/atlas
ATLAS_TEST_IMAGE=$(docker image inspect atlas-verifier:dev --format '{{.Id}}') ATLAS_EVIDENCE_FILE=docs/evidence/project-demo.json node scripts/demo.mjs --project-config
ATLAS_TEST_IMAGE=$(docker image inspect atlas-verifier:dev --format '{{.Id}}') ATLAS_EVIDENCE_FILE=docs/evidence/references-demo.json node scripts/demo.mjs --project-references
ATLAS_TEST_IMAGE=$(docker image inspect atlas-verifier:dev --format '{{.Id}}') ATLAS_EVIDENCE_FILE=docs/evidence/packages-demo.json node scripts/demo.mjs --snapshot-packages
ATLAS_TEST_IMAGE=$(docker image inspect atlas-verifier:dev --format '{{.Id}}') ATLAS_EVIDENCE_FILE=docs/evidence/imported-demo.json node scripts/demo.mjs --imported-packages
```

On Windows build `bin/atlas.exe`; set `ATLAS_TEST_IMAGE` and `ATLAS_EVIDENCE_FILE`
as PowerShell environment variables before the same Node demo command. The image
must already be built and approved as described in README. The fixture creates
its own disposable repositories and approves execution only for those fixtures.
It checks individually passing branches, inherited paths and aliases, a failing
combined contract, a compatible control and stale/failed/repeated landing denial.
Without an image it performs static checks and requires NOT_VERIFIED receipts.
