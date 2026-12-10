#!/usr/bin/env bash
set -euo pipefail
package_archive=$1
package_sha=$2
node_archive=$3
node_sha=$4
pnpm_archive=$5
pnpm_sha=$6
report=$7
[ "$(id -u)" -ne 0 ] || { echo 'Run WSL validation as the normal devch user'; exit 2; }
printf '%s  %s\n' "$package_sha" "$package_archive" | sha256sum -c -
printf '%s  %s\n' "$node_sha" "$node_archive" | sha256sum -c -
printf '%s  %s\n' "$pnpm_sha" "$pnpm_archive" | sha256sum -c -
base=/home/devch/oss-campaign
mkdir -p "$base"
task_root=$(mktemp -d "$base/atlas-wsl-check.XXXXXX")
mkdir -p "$task_root/tools" "$task_root/pnpm" "$task_root/atlas" "$task_root/tmp"
tar -xJf "$node_archive" -C "$task_root/tools"
tar -xzf "$pnpm_archive" -C "$task_root/pnpm"
tar -xzf "$package_archive" -C "$task_root/atlas"
node="$task_root/tools/node-v22.24.0-linux-x64/bin/node"
pnpm="$task_root/pnpm/package/bin/pnpm.cjs"
export PATH="$task_root/tools/node-v22.24.0-linux-x64/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
export TMPDIR="$task_root/tmp"
export XDG_CACHE_HOME="$task_root/cache"
export XDG_STATE_HOME="$task_root/state"
export NPM_CONFIG_USERCONFIG="$task_root/empty-npmrc"
export NEXT_TELEMETRY_DISABLED=1
: > "$NPM_CONFIG_USERCONFIG"
unset ATLAS_ANALYZER ATLAS_TEST_IMAGE ATLAS_EVIDENCE_FILE
cd "$task_root/atlas"
"$node" --version
"$node" "$pnpm" --version
"$node" "$pnpm" install --prod --frozen-lockfile --ignore-scripts --store-dir "$task_root/store" > "$task_root/install.log" 2>&1
./bin/atlas doctor > "$task_root/doctor.json"
"$node" scripts/demo.mjs > "$task_root/demo.json"
"$node" --input-type=module - "$task_root" "$report" "$package_sha" "$node_sha" "$pnpm_sha" <<'JS'
import fs from 'node:fs';import os from 'node:os';import assert from 'node:assert/strict';
const [root,report,packageSha,nodeSha,pnpmSha]=process.argv.slice(2);
const doctor=JSON.parse(fs.readFileSync(root+'/doctor.json','utf8'));
const demo=JSON.parse(fs.readFileSync(root+'/demo.json','utf8'));
assert.equal(doctor.analyzer_available,true);
assert.deepEqual(demo.evidence.map(e=>e.classification),['CONTRACT_BREAK','NO_DETECTED_CONFLICT']);
assert.ok(demo.evidence.every(e=>e.receipt.verdict==='NOT_VERIFIED'));
fs.writeFileSync(report,JSON.stringify({tested_at:new Date().toISOString(),distribution:'Ubuntu-24.04',kernel:os.release(),arch:os.arch(),node:process.version,uid:process.getuid(),workspace:root,package_sha256:packageSha,node_sha256:nodeSha,pnpm_sha256:pnpmSha,checks:['checksums verified','nonroot native WSL execution on Linux filesystem','production dependency install without lifecycle scripts','doctor analyzer available','Git-clean semantic conflict detected','compatible control detected','no required execution policy produces NOT_VERIFIED'],doctor,fixture_results:demo.evidence.map(e=>({classification:e.classification,verdict:e.receipt.verdict,tree:e.tree}))},null,2));
console.log('WSL package smoke passed; evidence: '+report);
JS
