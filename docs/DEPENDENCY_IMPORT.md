# Import reviewed TypeScript dependencies

`atlas deps import` copies explicitly selected local declarations, JSON configs and
license texts into a new reviewable bundle. It never downloads, installs, runs
package scripts, stages files, changes tsconfig, or changes Git refs. Status and
preflight never invoke it implicitly. A bundle becomes analyzer/verifier input
only when its regular files are committed in the participating branches.

## Preview, review, apply, commit

Create `import-plan.json` in your project, adjusting these names to real packages
you have permission to redistribute. Source paths resolve relative to `--repo`;
an absolute source root is also an explicit authorization to read that root.

```json
{
  "schema_version": "1",
  "source_root": "node_modules",
  "destination": "vendor/atlas-deps/reviewed-v1",
  "packages": [
    { "name": "@example/contracts", "declarations": ["index.d.ts"] },
    { "name": "@example/tsconfig", "configs": ["strict.json"] }
  ]
}
```

Run the preview first (no writes):

```sh
./bin/atlas --repo /path/to/project deps import import-plan.json
```

Review every selected source file and its redistribution terms. The preview
contains names, versions, declared licenses, relative file paths, lengths and
SHA256 hashes, rather than contents or absolute host paths. Root LICENSE,
LICENCE, COPYING, NOTICE, COPYRIGHT and AUTHORS text variants are included
automatically. Add nested notices with `license_files`, for example
`["legal/LICENSE-MIT.txt", "legal/NOTICE.txt"]`. At least one nonempty license
text and a nonempty package `license` declaration are required; `UNLICENSED`
and legacy object-form license metadata are refused. This is conservative
retention, **not a legal-compliance or package-authenticity certification**.
Review transitive, nested, dual-license and third-party obligations yourself.

Use the exact `bundle_sha256` from that preview:

```sh
./bin/atlas --repo /path/to/project deps import import-plan.json --apply --expect PREVIEW_SHA256
```

`PREVIEW_SHA256` is a placeholder to replace, not a literal runnable hash.
Changed files, versions, licenses, selections or destination invalidate the
expectation. An existing destination is refused, including an empty directory.
Use a fresh bundle name for updates; ATLAS never overwrites an installed package
or previous bundle. Review/remove obsolete bundles through your normal Git workflow.

The output is `vendor/atlas-deps/reviewed-v1/snapshot/` containing `node_modules/`
and `import.json`. The latter records exactly the captured file hashes and package
metadata. It is capture provenance, not a signature, lockfile or mutable seal:
subsequent manual edits do not update it. The analyzer and receipts independently
hash actual committed bytes. Review the capture diff and current Git contents.

## Use the same files in TypeScript and verification

Point the project's own tsconfig at the bundle. No ATLAS-specific compiler overlay
is used. For the example above:

```json
{
  "extends": "./vendor/atlas-deps/reviewed-v1/snapshot/node_modules/@example/tsconfig/strict.json",
  "compilerOptions": {
    "paths": {
      "@example/contracts": ["./vendor/atlas-deps/reviewed-v1/snapshot/node_modules/@example/contracts"]
    }
  },
  "include": ["src/**/*.ts"]
}
```

Use explicit `typeRoots`/`types` for ambient packages as needed. Transitive
declarations/configs must also be selected in the plan; no lockfile reconstruction
or transitive discovery is attempted. Paths do not rewrite JavaScript imports;
this type/config-only bundle does not replace runtime dependency installation.
Review original `exports`, `typesVersions` and configuration-relative paths for
your actual compiler mode. Missing/unsupported context remains UNKNOWN.

Commit the bundle and the reviewed tsconfig together on the appropriate branches.
Many `.gitignore` files ignore every `node_modules` directory; inspect
`git status --ignored` and add only this bundle explicitly with `git add -f
vendor/atlas-deps/reviewed-v1`, after reviewing its contents. ATLAS deliberately
does not stage or commit them. Your approved container policy must run the same
tsconfig against the exact candidate tree. A local uncommitted import never
upgrades a preflight result or receipt.

## Limits, recovery and evidence

- At most 32 packages, 4096 files and 8 MiB payload; each selected file <=1 MiB,
  each package manifest and the plan <=64 KiB. Strict UTF-8 text and unambiguous
  strict JSON only; JSON comments/trailing commas are unsupported by the importer.
- Select only `.d.ts`, `.d.mts`, `.d.cts`, JSON configs and named license texts.
  Executable JavaScript, TypeScript implementations, private dotfiles and arbitrary
  directories are not copied. Raw package.json is preserved, including inert script
  fields: inspect it for sensitive/custom fields before committing.
- `os.Root` fences package traversal to the explicitly selected source root. Relative
  pnpm links inside that root work; escaping/absolute package links and selected-file
  symlinks are refused. External workspace links and Windows absolute junction layouts
  are unsupported; select an explicitly reviewed real source root instead.
- Portable path checks reject traversal, case collisions, device names and streams.
  Single-user processes with unrestricted filesystem access can still alter files;
  this is not a hostile-user sandbox. Mount/device access inherits the selected root.
- Exclusive directory creation permits only one concurrent publication. Files are
  staged under `.pending` then renamed to `snapshot`. Cancellation cleans the stage;
  a crash may leave an unpublished reserved directory. Inspect it and remove only
  your abandoned bundle, or use a new name. No automatic recursive recovery occurs.
  Publication is atomic at rename, not a promise of durability across power loss.
- Invalid plan/selections/changed preview return exit 2; cancellation or output
  execution failure returns 4; successful preview/apply returns 0. Neither is
  verification approval. Existing gate/receipt exits are unchanged.

`node scripts/demo.mjs --imported-packages` uses original Apache-2.0 fixture
packages, checks preview/apply/hash-change/overwrite refusal, deletes its ignored
installation, commits the bundle and exercises conflict/control/graph behavior.
With `ATLAS_TEST_IMAGE` set to an approved runner image, individual checks PASS,
combined incompatible code FAILs, the compatible control PASSes/lands, stale and
failed receipts are refused, and narrowed scope stays NOT_VERIFIED. Without an
image all execution verdicts remain NOT_VERIFIED. No real npm source is copied
into ATLAS; local importer tests are synthetic and clearly labeled.

The plan/report schema is `pkg/protocol/dependency-import.schema.json`. Go additionally
enforces portable paths, byte/file budgets, license retention and preview freshness.
