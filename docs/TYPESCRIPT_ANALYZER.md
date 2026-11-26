# TypeScript snapshot analysis

Analyzer v3 uses the pinned TypeScript 6.0.3 compiler. It never executes project
JavaScript, compiler plugins, package installs or build scripts. Project and
configuration reads use immutable Git snapshot contents, not the host checkout.
Only the compiler's bundled `lib.*.d.ts` files are read from disk.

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
retains its strict / ES2022 / NodeNext defaults. Analysis always disables emit
and automatic external type-package discovery. Composite/incremental settings
are parsed, but no incremental cache or build is executed. Referenced project
solutions are not analyzed and remain UNKNOWN.

Each state reports `configuration.entrypoint`, loaded config paths/SHA256 hashes,
its configuration fingerprint, root files, actual program files and TypeScript
files outside that program. This describes the selected project; it is not a
claim that every repository project has been checked. Root selection and module
resolution cannot read files outside the snapshot. Compiler tracing is suppressed
so repository `traceResolution` cannot corrupt the JSON protocol.

## Explicit limits

Missing/malformed/cyclic configs, out-of-snapshot selections, package-name
configuration inheritance, references, unavailable external types, plugins,
`noCheck`, `noResolve` and JavaScript program inputs produce UNKNOWN. At most
64 configuration files of 64 KiB UTF-8 each are read; excessive inheritance fails
closed. Snapshot paths are limited to 128 components. An empty selected TS
program cannot produce a clean classification. Local source exclusion is explicit
in metadata; no background project discovery or arbitrary nested entrypoint is
implied.

If a candidate config drops a still-present TS file that was analyzed on a base
or input branch, the combination is UNKNOWN even when its narrowed compiler
check is green. Changed exports from scoped-out files carry `scope_changed` in
change evidence, and the temporal graph does not infer that these contracts were
deleted. Earlier decisions remain historical; they do not prove current coverage.

The adapter uses public `getParsedCommandLineOfConfigFile` and
`parseJsonConfigFileContent` APIs. File matching delegates to TypeScript 6.0.3's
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
```

On Windows build `bin/atlas.exe`; set `ATLAS_TEST_IMAGE` and `ATLAS_EVIDENCE_FILE`
as PowerShell environment variables before the same Node demo command. The image
must already be built and approved as described in README. The fixture creates
its own disposable repositories and approves execution only for those fixtures.
It checks individually passing branches, inherited paths and aliases, a failing
combined contract, a compatible control and stale/failed/repeated landing denial.
Without an image it performs static checks and requires NOT_VERIFIED receipts.
