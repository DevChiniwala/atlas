<p align="center">
  <img src="docs/assets/atlas-banner.svg" alt="ATLAS" width="720" />
</p>

<p align="center">
  <strong>AI Agent Integration Control Plane</strong><br/>
  Detect incompatible changes across parallel agent branches.<br/>
  Verify the combined result in an isolated container.<br/>
  Land only what passes.
</p>

<p align="center">
  <a href="https://github.com/DevChiniwala/atlas/actions/workflows/ci.yml"><img src="https://github.com/DevChiniwala/atlas/actions/workflows/ci.yml/badge.svg?branch=master" alt="CI"></a>
  <a href="https://github.com/DevChiniwala/atlas/releases/tag/v0.1.0-beta.2"><img src="https://img.shields.io/badge/release-v0.1.0--beta.2-blue" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-green" alt="License"></a>
  <a href="https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site"><img src="https://img.shields.io/badge/website-live-brightgreen" alt="Website"></a>
  <img src="https://img.shields.io/badge/platform-linux%20%7C%20macOS%20%7C%20windows-lightgrey" alt="Platform">
  <img src="https://img.shields.io/badge/go-1.27-00ADD8?logo=go&logoColor=white" alt="Go">
  <img src="https://img.shields.io/badge/node-22-339933?logo=nodedotjs&logoColor=white" alt="Node">
</p>

---

## The Problem

When multiple AI coding agents work on the same repository in parallel, each branch may pass its own checks independently. But when two branches merge, their combined code can break — even though Git merges cleanly.

<p align="center">

```
  Agent A (Claude)              Agent B (Codex)
  ───────────────              ────────────────
  Renames AuthResponse.userId   References AuthResponse.userId
  → AuthResponse.id             in a new consumer module

         ✅ Passes alone              ✅ Passes alone

                    Git merge: ✅ Clean
                    Combined typecheck: ❌ BROKEN
```

</p>

**ATLAS catches this.** It analyzes the semantic contracts between branches — not just text diffs — and verifies the combined code actually compiles before allowing a staging merge.

---

## How It Works

<!--
  Architecture flow: from agent branches through ATLAS verification to staging
-->
<p align="center">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 340" width="760" fill="none">
  <style>
    .box{fill:#1a1a2e;stroke:#3a3a5c;stroke-width:1.5;rx:10}
    .box-accent{fill:#16213e;stroke:#0f3460;stroke-width:1.5;rx:10}
    .box-pass{fill:#0a2e1a;stroke:#2ecc71;stroke-width:1.5;rx:10}
    .box-fail{fill:#2e0a0a;stroke:#e74c3c;stroke-width:1.5;rx:10}
    .title{font:bold 13px system-ui,sans-serif;fill:#e0e0e0}
    .label{font:11px system-ui,sans-serif;fill:#a0a0b0}
    .label-sm{font:10px system-ui,sans-serif;fill:#707088}
    .accent{fill:#3498db}
    .arrow{stroke:#3498db;stroke-width:1.5;marker-end:url(#ah)}
    .arrow-pass{stroke:#2ecc71;stroke-width:1.5;marker-end:url(#ahg)}
    .arrow-fail{stroke:#e74c3c;stroke-width:1.5;marker-end:url(#ahr)}
    .num{font:bold 18px system-ui,sans-serif;fill:#3498db}
    .num-g{font:bold 18px system-ui,sans-serif;fill:#2ecc71}
    .num-r{font:bold 18px system-ui,sans-serif;fill:#e74c3c}
  </style>
  <defs>
    <marker id="ah" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#3498db"/></marker>
    <marker id="ahg" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#2ecc71"/></marker>
    <marker id="ahr" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#e74c3c"/></marker>
  </defs>
  <!-- Step 1: Agent Branches -->
  <rect x="20" y="20" width="150" height="60" class="box"/>
  <text x="95" y="45" text-anchor="middle" class="title">Agent A Branch</text>
  <text x="95" y="62" text-anchor="middle" class="label-sm">claude/feature-auth</text>
  <rect x="20" y="100" width="150" height="60" class="box"/>
  <text x="95" y="125" text-anchor="middle" class="title">Agent B Branch</text>
  <text x="95" y="142" text-anchor="middle" class="label-sm">codex/api-consumer</text>
  <!-- Step number 1 -->
  <text x="95" y="192" text-anchor="middle" class="num">1</text>
  <text x="95" y="208" text-anchor="middle" class="label">Parallel work</text>
  <!-- Arrow to preflight -->
  <line x1="170" y1="50" x2="220" y2="80" class="arrow"/>
  <line x1="170" y1="130" x2="220" y2="100" class="arrow"/>
  <!-- Step 2: Preflight -->
  <rect x="225" y="55" width="150" height="70" class="box-accent"/>
  <text x="300" y="80" text-anchor="middle" class="title">Preflight</text>
  <text x="300" y="97" text-anchor="middle" class="label-sm">Static analysis</text>
  <text x="300" y="111" text-anchor="middle" class="label-sm">Contract extraction</text>
  <text x="300" y="155" text-anchor="middle" class="num">2</text>
  <text x="300" y="171" text-anchor="middle" class="label">Detect conflicts</text>
  <!-- Arrow to verify -->
  <line x1="375" y1="90" x2="420" y2="90" class="arrow"/>
  <!-- Step 3: Verify -->
  <rect x="425" y="40" width="160" height="100" class="box-accent"/>
  <text x="505" y="65" text-anchor="middle" class="title">Container Verify</text>
  <text x="505" y="82" text-anchor="middle" class="label-sm">Pinned Docker image</text>
  <text x="505" y="96" text-anchor="middle" class="label-sm">Isolated tmpfs sandbox</text>
  <text x="505" y="110" text-anchor="middle" class="label-sm">Approved argv only</text>
  <text x="505" y="124" text-anchor="middle" class="label-sm">Immutable receipt</text>
  <text x="505" y="168" text-anchor="middle" class="num">3</text>
  <text x="505" y="184" text-anchor="middle" class="label">Verify combined</text>
  <!-- Arrow to Land (pass) -->
  <line x1="585" y1="70" x2="635" y2="50" class="arrow-pass"/>
  <!-- Arrow to Reject (fail) -->
  <line x1="585" y1="115" x2="635" y2="135" class="arrow-fail"/>
  <!-- Step 4a: Land -->
  <rect x="640" y="20" width="140" height="60" class="box-pass"/>
  <text x="710" y="45" text-anchor="middle" class="title" style="fill:#2ecc71">PASS: Land</text>
  <text x="710" y="62" text-anchor="middle" class="label-sm">CAS staging update</text>
  <text x="710" y="100" text-anchor="middle" class="num-g">4</text>
  <text x="710" y="116" text-anchor="middle" class="label">Atomic merge</text>
  <!-- Step 4b: Reject -->
  <rect x="640" y="120" width="140" height="60" class="box-fail"/>
  <text x="710" y="145" text-anchor="middle" class="title" style="fill:#e74c3c">FAIL: Reject</text>
  <text x="710" y="162" text-anchor="middle" class="label-sm">Evidence preserved</text>
  <!-- Bottom: Temporal Graph -->
  <rect x="175" y="230" width="450" height="80" class="box" style="stroke-dasharray:5,5;stroke:#505070"/>
  <text x="400" y="257" text-anchor="middle" class="title">Temporal Change Impact Graph</text>
  <text x="400" y="275" text-anchor="middle" class="label-sm">Sessions  ·  Changesets  ·  Symbols  ·  Edges  ·  Decisions</text>
  <text x="400" y="295" text-anchor="middle" class="label-sm">Track which agents depend on which contracts across time</text>
  <!-- Dashed arrows from steps to graph -->
  <line x1="300" y1="125" x2="300" y2="230" stroke="#505070" stroke-width="1" stroke-dasharray="4,4"/>
  <line x1="505" y1="140" x2="505" y2="230" stroke="#505070" stroke-width="1" stroke-dasharray="4,4"/>
</svg>
</p>

| Step | What happens |
|------|-------------|
| **1. Parallel work** | Multiple AI agents (Claude, Codex, etc.) work on separate Git branches simultaneously |
| **2. Preflight** | ATLAS extracts TypeScript contracts from each branch and detects semantic conflicts — renamed exports, changed signatures, broken dependencies |
| **3. Verify** | The combined code runs inside a pinned, isolated Docker container with no network, no host mounts, and approved-only commands |
| **4. Land or Reject** | If verification passes, ATLAS fast-forwards the staging ref with compare-and-swap. If it fails, the receipt preserves exactly what broke and why |

---

## Key Features

<table>
<tr>
<td width="50%" valign="top">

### Semantic Conflict Detection

Goes beyond Git's textual merge. ATLAS uses the TypeScript Compiler API to extract contracts — exported types, function signatures, interface shapes — and detects when parallel changes create incompatible combinations, even when Git merges cleanly.

</td>
<td width="50%" valign="top">

### Isolated Container Verification

Verification runs inside a pinned Docker image with `--read-only` rootfs, `--network=none`, `--cap-drop=ALL`, and no host bind mounts. Source code enters via tar archive into tmpfs. The image ID, check commands, and policy are immutable.

</td>
</tr>
<tr>
<td valign="top">

### Immutable Receipts

Every verification produces a cryptographic receipt binding input OIDs, candidate tree, image identity, policy hash, check results, and manifest. Receipts cannot be forged — `land` re-derives all preconditions and uses Git's compare-and-swap.

</td>
<td valign="top">

### Temporal Change Impact Graph

Tracks which agents touch which contracts over time. When a contract signature changes, ATLAS identifies every active session that depends on it and marks prior compatibility decisions as stale.

</td>
</tr>
<tr>
<td valign="top">

### Multi-Agent Coordination

Lease-based scope claims prevent duplicate work. Intent declarations surface potential conflicts before verification. Clock-fenced epochs detect and expire stale claims after backward jumps.

</td>
<td valign="top">

### Three Integration Surfaces

**CLI** for scripts and automation, **REST API** for dashboards and tooling, **MCP server** for direct AI agent integration. All three share the same SQLite ledger and produce identical receipts.

</td>
</tr>
</table>

---

## Architecture

<!--
  Component architecture diagram
-->
<p align="center">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" width="760" fill="none">
  <style>
    .cbox{rx:8;stroke-width:1.5}
    .go{fill:#0d2137;stroke:#00ADD8}
    .node{fill:#1a2e1a;stroke:#339933}
    .web{fill:#2a1a2e;stroke:#8b5cf6}
    .store{fill:#2e2a1a;stroke:#f59e0b}
    .docker{fill:#1a2a3e;stroke:#2496ED}
    .ext{fill:#1a1a2e;stroke:#3a3a5c;stroke-dasharray:5,5}
    .ht{font:bold 12px system-ui,sans-serif}
    .hl{font:10px system-ui,sans-serif;fill:#a0a0b0}
    .conn{stroke-width:1.2;fill:none}
  </style>
  <defs>
    <marker id="a2" markerWidth="7" markerHeight="5" refX="7" refY="2.5" orient="auto"><path d="M0,0 L7,2.5 L0,5" fill="#607080"/></marker>
  </defs>

  <!-- Title -->
  <text x="400" y="24" text-anchor="middle" font-size="15" font-weight="bold" fill="#e0e0e0" font-family="system-ui,sans-serif">Component Architecture</text>

  <!-- Go CLI Layer -->
  <rect x="20" y="45" width="760" height="130" rx="12" fill="#0a1520" stroke="#00ADD8" stroke-width="1" opacity="0.4"/>
  <text x="40" y="68" class="ht" fill="#00ADD8">Go CLI &amp; Engine</text>

  <rect x="40" y="80" width="110" height="45" class="cbox go"/>
  <text x="95" y="100" text-anchor="middle" class="ht" fill="#00ADD8">Git Ops</text>
  <text x="95" y="115" text-anchor="middle" class="hl">merge-tree, refs</text>

  <rect x="165" y="80" width="110" height="45" class="cbox go"/>
  <text x="220" y="100" text-anchor="middle" class="ht" fill="#00ADD8">Conflicts</text>
  <text x="220" y="115" text-anchor="middle" class="hl">semantic diff</text>

  <rect x="290" y="80" width="110" height="45" class="cbox go"/>
  <text x="345" y="100" text-anchor="middle" class="ht" fill="#00ADD8">Verification</text>
  <text x="345" y="115" text-anchor="middle" class="hl">container exec</text>

  <rect x="415" y="80" width="110" height="45" class="cbox go"/>
  <text x="470" y="100" text-anchor="middle" class="ht" fill="#00ADD8">Coordination</text>
  <text x="470" y="115" text-anchor="middle" class="hl">leases, intents</text>

  <rect x="540" y="80" width="110" height="45" class="cbox go"/>
  <text x="595" y="100" text-anchor="middle" class="ht" fill="#00ADD8">Graph</text>
  <text x="595" y="115" text-anchor="middle" class="hl">TCIG queries</text>

  <rect x="665" y="80" width="100" height="45" class="cbox go"/>
  <text x="715" y="100" text-anchor="middle" class="ht" fill="#00ADD8">REST API</text>
  <text x="715" y="115" text-anchor="middle" class="hl">14+ endpoints</text>

  <!-- Ledger bar -->
  <rect x="40" y="140" width="725" height="28" class="cbox store"/>
  <text x="400" y="159" text-anchor="middle" class="ht" fill="#f59e0b">SQLite Ledger (WAL)  —  Events · Receipts · Facts · Claims · Sessions · Graph</text>

  <!-- Node Layer -->
  <rect x="20" y="195" width="470" height="90" rx="12" fill="#0a200a" stroke="#339933" stroke-width="1" opacity="0.4"/>
  <text x="40" y="218" class="ht" fill="#339933">Node.js Adapters</text>

  <rect x="40" y="230" width="130" height="40" class="cbox node"/>
  <text x="105" y="248" text-anchor="middle" class="ht" fill="#339933">TS Analyzer</text>
  <text x="105" y="262" text-anchor="middle" class="hl">Compiler API v5</text>

  <rect x="185" y="230" width="130" height="40" class="cbox node"/>
  <text x="250" y="248" text-anchor="middle" class="ht" fill="#339933">MCP Server</text>
  <text x="250" y="262" text-anchor="middle" class="hl">stdio transport</text>

  <rect x="330" y="230" width="145" height="40" class="cbox node"/>
  <text x="402" y="248" text-anchor="middle" class="ht" fill="#339933">OpenCrawl Client</text>
  <text x="402" y="262" text-anchor="middle" class="hl">opt-in discovery</text>

  <!-- Docker -->
  <rect x="510" y="195" width="270" height="90" rx="12" fill="#0a1a2e" stroke="#2496ED" stroke-width="1" opacity="0.4"/>
  <text x="530" y="218" class="ht" fill="#2496ED">Verification Sandbox</text>

  <rect x="525" y="230" width="240" height="40" class="cbox docker"/>
  <text x="645" y="248" text-anchor="middle" class="ht" fill="#2496ED">Pinned Docker Container</text>
  <text x="645" y="262" text-anchor="middle" class="hl">read-only · no-network · tmpfs</text>

  <!-- Web Layer -->
  <rect x="20" y="310" width="470" height="90" rx="12" fill="#1a0a20" stroke="#8b5cf6" stroke-width="1" opacity="0.4"/>
  <text x="40" y="333" class="ht" fill="#8b5cf6">Dashboard &amp; Website</text>

  <rect x="40" y="345" width="130" height="40" class="cbox web"/>
  <text x="105" y="363" text-anchor="middle" class="ht" fill="#8b5cf6">Landing Page</text>
  <text x="105" y="377" text-anchor="middle" class="hl">Next.js 16 static</text>

  <rect x="185" y="345" width="130" height="40" class="cbox web"/>
  <text x="250" y="363" text-anchor="middle" class="ht" fill="#8b5cf6">Dashboard</text>
  <text x="250" y="377" text-anchor="middle" class="hl">12 live panels</text>

  <rect x="330" y="345" width="145" height="40" class="cbox web"/>
  <text x="402" y="363" text-anchor="middle" class="ht" fill="#8b5cf6">Interactive Demo</text>
  <text x="402" y="377" text-anchor="middle" class="hl">6-scene walkthrough</text>

  <!-- External integrations -->
  <rect x="510" y="310" width="270" height="90" rx="12" fill="#0a0a1e" stroke="#3a3a5c" stroke-width="1" opacity="0.3"/>
  <text x="530" y="333" class="ht" fill="#808090">Agent Integrations</text>

  <rect x="525" y="345" width="110" height="40" class="cbox ext"/>
  <text x="580" y="363" text-anchor="middle" class="ht" fill="#808090">Claude</text>
  <text x="580" y="377" text-anchor="middle" class="hl">hooks + MCP</text>

  <rect x="650" y="345" width="110" height="40" class="cbox ext"/>
  <text x="705" y="363" text-anchor="middle" class="ht" fill="#808090">Codex</text>
  <text x="705" y="377" text-anchor="middle" class="hl">wrapper + JSONL</text>

  <!-- Connection lines -->
  <line x1="105" y1="230" x2="105" y2="168" stroke="#607080" stroke-width="1" marker-end="url(#a2)"/>
  <line x1="250" y1="230" x2="250" y2="168" stroke="#607080" stroke-width="1" marker-end="url(#a2)"/>
  <line x1="402" y1="230" x2="402" y2="168" stroke="#607080" stroke-width="1" marker-end="url(#a2)"/>
  <line x1="645" y1="230" x2="500" y2="168" stroke="#607080" stroke-width="1" marker-end="url(#a2)"/>
  <line x1="250" y1="345" x2="400" y2="168" stroke="#607080" stroke-width="1" marker-end="url(#a2)" stroke-dasharray="4,4"/>

  <!-- Counts -->
  <text x="400" y="445" text-anchor="middle" font-size="11" fill="#606078" font-family="system-ui,sans-serif">10 Go packages  ·  8 Node modules  ·  12 dashboard components  ·  24 benchmark cases  ·  5 build targets</text>

  <!-- Tech labels -->
  <rect x="130" y="460" width="90" height="22" rx="11" fill="#00ADD8" opacity="0.15" stroke="#00ADD8" stroke-width="0.5"/>
  <text x="175" y="475" text-anchor="middle" font-size="10" fill="#00ADD8" font-family="system-ui,sans-serif">Go 1.27</text>

  <rect x="235" y="460" width="90" height="22" rx="11" fill="#339933" opacity="0.15" stroke="#339933" stroke-width="0.5"/>
  <text x="280" y="475" text-anchor="middle" font-size="10" fill="#339933" font-family="system-ui,sans-serif">Node 22</text>

  <rect x="340" y="460" width="90" height="22" rx="11" fill="#3178c6" opacity="0.15" stroke="#3178c6" stroke-width="0.5"/>
  <text x="385" y="475" text-anchor="middle" font-size="10" fill="#3178c6" font-family="system-ui,sans-serif">TypeScript 6</text>

  <rect x="445" y="460" width="90" height="22" rx="11" fill="#8b5cf6" opacity="0.15" stroke="#8b5cf6" stroke-width="0.5"/>
  <text x="490" y="475" text-anchor="middle" font-size="10" fill="#8b5cf6" font-family="system-ui,sans-serif">Next.js 16</text>

  <rect x="550" y="460" width="90" height="22" rx="11" fill="#2496ED" opacity="0.15" stroke="#2496ED" stroke-width="0.5"/>
  <text x="595" y="475" text-anchor="middle" font-size="10" fill="#2496ED" font-family="system-ui,sans-serif">Docker</text>
</svg>
</p>

---

## Quick Start

```bash
git clone https://github.com/DevChiniwala/atlas.git
cd atlas
pnpm install --frozen-lockfile --ignore-scripts
go build -o bin/atlas ./cmd/atlas     # bin/atlas.exe on Windows
./bin/atlas doctor                     # verify environment
pnpm demo                             # run the interactive demo
```

The demo creates disposable repositories demonstrating `CONTRACT_BREAK` detection — two branches that Git merges cleanly but that break when combined.

<details>
<summary><strong>Prerequisites</strong></summary>

| Tool | Version | Purpose |
|------|---------|---------|
| Git | with `merge-tree --write-tree` | Candidate computation |
| Go | 1.27+ | CLI and engine |
| Node.js | 22+ | Analyzer and adapters |
| pnpm | 10+ | Dependency management |
| Docker | Optional | Container verification |

On Windows, use `bin\atlas.exe`. The binary finds the analyzer and adapters relative to its location — keep it in `bin/`.

</details>

---

## Conflict Detection In Detail

<!--
  How semantic conflict detection works
-->
<p align="center">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400" width="760" fill="none">
  <style>
    .cb{rx:8;stroke-width:1.5}
    .code-bg{fill:#0d1117;stroke:#30363d;rx:6;stroke-width:1}
    .code{font:11px 'Cascadia Code',Consolas,monospace;fill:#c9d1d9}
    .code-key{fill:#ff7b72}
    .code-str{fill:#a5d6ff}
    .code-type{fill:#d2a8ff}
    .code-fn{fill:#d2a8ff}
    .code-comment{fill:#8b949e}
    .stitle{font:bold 13px system-ui,sans-serif;fill:#e0e0e0}
    .slabel{font:11px system-ui,sans-serif;fill:#a0a0b0}
    .pass-tag{fill:#0a2e1a;stroke:#2ecc71;rx:4;stroke-width:1}
    .fail-tag{fill:#2e0a0a;stroke:#e74c3c;rx:4;stroke-width:1}
    .tag-text{font:bold 10px system-ui,sans-serif}
  </style>

  <!-- Title -->
  <text x="400" y="24" text-anchor="middle" font-size="14" font-weight="bold" fill="#e0e0e0" font-family="system-ui,sans-serif">Semantic Conflict: Git Clean, TypeScript Broken</text>

  <!-- Left: Base -->
  <text x="135" y="52" text-anchor="middle" class="stitle">Shared Contract (main)</text>
  <rect x="20" y="60" width="230" height="70" class="code-bg"/>
  <text x="30" y="80" class="code"><tspan class="code-comment">// auth.ts</tspan></text>
  <text x="30" y="96" class="code"><tspan class="code-key">export interface</tspan> <tspan class="code-type">AuthResponse</tspan> {</text>
  <text x="30" y="112" class="code">  <tspan class="code-fn">userId</tspan>: <tspan class="code-type">string</tspan>;</text>
  <text x="30" y="122" class="code">}</text>

  <!-- Middle: Agent A -->
  <text x="400" y="52" text-anchor="middle" class="stitle">Agent A renames field</text>
  <rect x="275" y="60" width="250" height="70" class="code-bg"/>
  <text x="285" y="80" class="code"><tspan class="code-comment">// auth.ts (modified)</tspan></text>
  <text x="285" y="96" class="code"><tspan class="code-key">export interface</tspan> <tspan class="code-type">AuthResponse</tspan> {</text>
  <text x="285" y="112" class="code">  <tspan class="code-fn" style="fill:#ff7b72;text-decoration:line-through">userId</tspan> → <tspan class="code-fn">id</tspan>: <tspan class="code-type">string</tspan>;</text>
  <text x="285" y="122" class="code">}</text>

  <!-- Right: Agent B -->
  <text x="665" y="52" text-anchor="middle" class="stitle">Agent B uses old field</text>
  <rect x="545" y="60" width="240" height="70" class="code-bg"/>
  <text x="555" y="80" class="code"><tspan class="code-comment">// consumer.ts (new)</tspan></text>
  <text x="555" y="96" class="code"><tspan class="code-key">import</tspan> { <tspan class="code-type">AuthResponse</tspan> } ...</text>
  <text x="555" y="112" class="code"><tspan class="code-key">const</tspan> uid = resp.<tspan class="code-fn">userId</tspan>;</text>

  <!-- Arrow down to merge -->
  <line x1="400" y1="135" x2="400" y2="165" stroke="#3498db" stroke-width="1.5" marker-end="url(#a2)"/>

  <!-- Git merge result -->
  <text x="400" y="188" text-anchor="middle" class="stitle">After Git Merge</text>
  <rect x="200" y="195" width="400" height="85" class="code-bg"/>
  <text x="210" y="215" class="code"><tspan class="code-comment">// Git: clean merge, no conflicts</tspan></text>
  <text x="210" y="233" class="code"><tspan class="code-key">export interface</tspan> <tspan class="code-type">AuthResponse</tspan> { <tspan class="code-fn">id</tspan>: <tspan class="code-type">string</tspan>; }  <tspan class="code-comment">← renamed</tspan></text>
  <text x="210" y="251" class="code"><tspan class="code-key">const</tspan> uid = resp.<tspan class="code-fn" style="fill:#ff7b72">userId</tspan>;                 <tspan class="code-comment">← broken!</tspan></text>
  <text x="210" y="269" class="code"><tspan style="fill:#ff7b72">                       ^^^^^^ Property does not exist</tspan></text>

  <!-- Tags -->
  <rect x="143" y="207" width="48" height="20" class="pass-tag"/>
  <text x="167" y="221" text-anchor="middle" class="tag-text" fill="#2ecc71">GIT ✓</text>
  <rect x="610" y="207" width="48" height="20" class="fail-tag"/>
  <text x="634" y="221" text-anchor="middle" class="tag-text" fill="#e74c3c">TS ✗</text>

  <!-- ATLAS detection -->
  <line x1="400" y1="285" x2="400" y2="310" stroke="#f59e0b" stroke-width="1.5" marker-end="url(#a2)"/>
  <rect x="180" y="315" width="440" height="65" rx="8" fill="#2e2a1a" stroke="#f59e0b" stroke-width="1.5"/>
  <text x="400" y="340" text-anchor="middle" font-size="13" font-weight="bold" fill="#f59e0b" font-family="system-ui,sans-serif">ATLAS Report: CONTRACT_BREAK</text>
  <text x="400" y="358" text-anchor="middle" font-size="11" fill="#c0b080" font-family="system-ui,sans-serif">AuthResponse.userId removed in auth.ts, still referenced in consumer.ts:2</text>
  <text x="400" y="372" text-anchor="middle" font-size="10" fill="#908060" font-family="system-ui,sans-serif">Exit code 1  ·  Compiler evidence attached  ·  Landing blocked</text>
</svg>
</p>

ATLAS understands five classifications:

| Classification | Meaning | Exit |
|---------------|---------|------|
| `NO_DETECTED_CONFLICT` | Combined code compiles cleanly | 0 |
| `CONTRACT_BREAK` | Semantic incompatibility across branches | 1 |
| `TEXTUAL_CONFLICT` | Git cannot merge (textual conflict) | 1 |
| `UNKNOWN` | Analyzer cannot determine compatibility | 3 |
| `NOT_VERIFIED` | No approved container policy | 3 |

---

## Container Verification

ATLAS never trusts static analysis alone. When a container policy is approved, the combined candidate code is verified inside an isolated Docker container.

<!--
  Container security model
-->
<p align="center">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 300" width="680" fill="none">
  <style>
    .shield{fill:#0a1a2e;stroke:#2496ED;stroke-width:1.5;rx:10}
    .lock{font:11px system-ui,sans-serif;fill:#90b0d0}
    .lockh{font:bold 12px system-ui,sans-serif;fill:#2496ED}
    .check-mark{fill:#2ecc71}
    .x-mark{fill:#e74c3c}
  </style>

  <text x="350" y="24" text-anchor="middle" font-size="14" font-weight="bold" fill="#e0e0e0" font-family="system-ui,sans-serif">Verification Sandbox Security Model</text>

  <rect x="20" y="40" width="315" height="240" class="shield"/>
  <text x="177" y="65" text-anchor="middle" class="lockh">Enforced Constraints</text>

  <text x="40" y="92" class="lock"><tspan class="check-mark">&#x2713;</tspan>  --read-only rootfs</text>
  <text x="40" y="114" class="lock"><tspan class="check-mark">&#x2713;</tspan>  --network=none</text>
  <text x="40" y="136" class="lock"><tspan class="check-mark">&#x2713;</tspan>  --cap-drop=ALL</text>
  <text x="40" y="158" class="lock"><tspan class="check-mark">&#x2713;</tspan>  --security-opt=no-new-privileges</text>
  <text x="40" y="180" class="lock"><tspan class="check-mark">&#x2713;</tspan>  --user=65534:65534 (nobody)</text>
  <text x="40" y="202" class="lock"><tspan class="check-mark">&#x2713;</tspan>  --memory=512m --pids-limit=64</text>
  <text x="40" y="224" class="lock"><tspan class="check-mark">&#x2713;</tspan>  Tar transport into tmpfs (no bind mount)</text>
  <text x="40" y="246" class="lock"><tspan class="check-mark">&#x2713;</tspan>  --pull=never (pinned image ID)</text>
  <text x="40" y="268" class="lock"><tspan class="check-mark">&#x2713;</tspan>  Manifest integrity verification</text>

  <rect x="365" y="40" width="315" height="240" class="shield" style="stroke:#e74c3c"/>
  <text x="522" y="65" text-anchor="middle" font-size="12" font-weight="bold" fill="#e74c3c" font-family="system-ui,sans-serif">Never Allowed</text>

  <text x="385" y="92" class="lock"><tspan class="x-mark">&#x2717;</tspan>  Network access</text>
  <text x="385" y="114" class="lock"><tspan class="x-mark">&#x2717;</tspan>  Host filesystem mounts</text>
  <text x="385" y="136" class="lock"><tspan class="x-mark">&#x2717;</tspan>  Docker socket access</text>
  <text x="385" y="158" class="lock"><tspan class="x-mark">&#x2717;</tspan>  Credential exposure</text>
  <text x="385" y="180" class="lock"><tspan class="x-mark">&#x2717;</tspan>  Unapproved commands</text>
  <text x="385" y="202" class="lock"><tspan class="x-mark">&#x2717;</tspan>  Image pulls or fallbacks</text>
  <text x="385" y="224" class="lock"><tspan class="x-mark">&#x2717;</tspan>  Symlinks or submodules</text>
  <text x="385" y="246" class="lock"><tspan class="x-mark">&#x2717;</tspan>  Mutable state between checks</text>
  <text x="385" y="268" class="lock"><tspan class="x-mark">&#x2717;</tspan>  Missing runner = silent PASS</text>
</svg>
</p>

```bash
# Build the verifier image
docker build -f scripts/verifier.Dockerfile -t atlas-verifier:dev .

# Run verified demo
ATLAS_TEST_IMAGE=$(docker image inspect atlas-verifier:dev --format '{{.Id}}') pnpm demo

# For your own repo
./bin/atlas --repo /path/to/project init
./bin/atlas --repo /path/to/project config approve --accept-execution
./bin/atlas --repo /path/to/project verify agent/a agent/b --target refs/heads/atlas/staging
./bin/atlas --repo /path/to/project land --receipt RECEIPT_ID --target refs/heads/atlas/staging
```

---

## Temporal Change Impact Graph

The graph tracks contract dependencies across agent sessions over time. When a contract changes, ATLAS identifies every affected agent and marks stale decisions.

<!--
  Temporal graph visualization
-->
<p align="center">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 310" width="740" fill="none">
  <style>
    .gnode{stroke-width:1.5;rx:6}
    .sess{fill:#16213e;stroke:#3498db}
    .sym{fill:#1a2e1a;stroke:#2ecc71}
    .sym-stale{fill:#2e1a1a;stroke:#e74c3c}
    .dec{fill:#2e2a1a;stroke:#f59e0b}
    .edge{stroke:#505070;stroke-width:1.2}
    .edge-stale{stroke:#e74c3c;stroke-width:1.2;stroke-dasharray:5,3}
    .gt{font:bold 11px system-ui,sans-serif}
    .gs{font:9px system-ui,sans-serif;fill:#909090}
  </style>

  <text x="380" y="22" text-anchor="middle" font-size="14" font-weight="bold" fill="#e0e0e0" font-family="system-ui,sans-serif">Temporal Change Impact Graph (TCIG)</text>

  <!-- Sessions -->
  <rect x="20" y="50" width="140" height="50" class="gnode sess"/>
  <text x="90" y="72" text-anchor="middle" class="gt" fill="#3498db">Claude Session</text>
  <text x="90" y="88" text-anchor="middle" class="gs">claude/auth-refactor</text>

  <rect x="20" y="130" width="140" height="50" class="gnode sess"/>
  <text x="90" y="152" text-anchor="middle" class="gt" fill="#3498db">Codex Session</text>
  <text x="90" y="168" text-anchor="middle" class="gs">codex/api-consumer</text>

  <!-- Symbols -->
  <rect x="230" y="40" width="150" height="40" class="gnode sym"/>
  <text x="305" y="58" text-anchor="middle" class="gt" fill="#2ecc71">AuthResponse</text>
  <text x="305" y="72" text-anchor="middle" class="gs">auth.ts · export</text>

  <rect x="230" y="100" width="150" height="40" class="gnode sym-stale"/>
  <text x="305" y="118" text-anchor="middle" class="gt" fill="#e74c3c">AuthResponse.userId</text>
  <text x="305" y="132" text-anchor="middle" class="gs">SIGNATURE CHANGED</text>

  <rect x="230" y="160" width="150" height="40" class="gnode sym"/>
  <text x="305" y="178" text-anchor="middle" class="gt" fill="#2ecc71">UserProfile</text>
  <text x="305" y="192" text-anchor="middle" class="gs">profile.ts · export</text>

  <!-- Decisions -->
  <rect x="460" y="55" width="140" height="45" class="gnode dec"/>
  <text x="530" y="75" text-anchor="middle" class="gt" fill="#f59e0b">Decision</text>
  <text x="530" y="90" text-anchor="middle" class="gs">COMPATIBLE ✓</text>

  <rect x="460" y="120" width="140" height="45" class="gnode dec" style="stroke:#e74c3c"/>
  <text x="530" y="140" text-anchor="middle" class="gt" fill="#e74c3c">Decision</text>
  <text x="530" y="155" text-anchor="middle" class="gs">STALE ⚠</text>

  <!-- Receipt -->
  <rect x="460" y="195" width="140" height="45" class="gnode" style="fill:#1a2e2a;stroke:#2ecc71"/>
  <text x="530" y="215" text-anchor="middle" class="gt" fill="#2ecc71">Receipt</text>
  <text x="530" y="230" text-anchor="middle" class="gs">PASS · sha256:a3f...</text>

  <!-- Edges -->
  <line x1="160" y1="75" x2="230" y2="60" class="edge"/>
  <line x1="160" y1="75" x2="230" y2="120" class="edge-stale"/>
  <line x1="160" y1="155" x2="230" y2="120" class="edge-stale"/>
  <line x1="160" y1="155" x2="230" y2="175" class="edge"/>
  <line x1="380" y1="60" x2="460" y2="72" class="edge"/>
  <line x1="380" y1="120" x2="460" y2="140" class="edge-stale"/>
  <line x1="380" y1="175" x2="460" y2="215" class="edge"/>

  <!-- Legend -->
  <rect x="630" y="50" width="110" height="120" rx="6" fill="#12121e" stroke="#30363d" stroke-width="1"/>
  <text x="685" y="70" text-anchor="middle" font-size="10" font-weight="bold" fill="#c0c0d0" font-family="system-ui,sans-serif">Legend</text>
  <line x1="645" y1="85" x2="675" y2="85" class="edge"/>
  <text x="680" y="89" class="gs" fill="#b0b0c0">dependency</text>
  <line x1="645" y1="105" x2="675" y2="105" class="edge-stale"/>
  <text x="680" y="109" class="gs" fill="#b0b0c0">stale</text>
  <rect x="645" y="120" width="12" height="10" class="gnode sess"/>
  <text x="680" y="129" class="gs" fill="#b0b0c0">session</text>
  <rect x="645" y="137" width="12" height="10" class="gnode sym"/>
  <text x="680" y="146" class="gs" fill="#b0b0c0">symbol</text>
  <rect x="645" y="154" width="12" height="10" class="gnode dec"/>
  <text x="680" y="163" class="gs" fill="#b0b0c0">decision</text>

  <!-- CLI examples -->
  <rect x="20" y="230" width="720" height="65" rx="6" fill="#0d1117" stroke="#30363d" stroke-width="1"/>
  <text x="30" y="250" font-size="10" fill="#8b949e" font-family="Consolas,monospace">$ atlas graph affected src/auth.ts AuthResponse</text>
  <text x="30" y="265" font-size="10" fill="#c9d1d9" font-family="Consolas,monospace">{"affected":[{"session_id":"...","agent":"codex","branch_ref":"codex/api-consumer","symbols":["userId"]}]}</text>
  <text x="30" y="280" font-size="10" fill="#8b949e" font-family="Consolas,monospace">$ atlas graph stale</text>
  <text x="30" y="290" font-size="10" fill="#ff7b72" font-family="Consolas,monospace">{"stale_decisions":[{"contract_name":"AuthResponse","old_signature_hash":"a3f...","assessment":"COMPATIBLE"}]}</text>
</svg>
</p>

```bash
atlas graph                                          # full graph view
atlas graph affected src/auth.ts AuthService         # who depends on this?
atlas graph stale                                    # which decisions are outdated?
atlas graph coverage src/auth.ts AuthService         # which receipts cover this?
atlas inspect --branch agent/feature                 # branch-scoped view
```

---

## CLI Reference

ATLAS provides 20+ subcommands. All output JSON by default.

| Command | Purpose | Exit Codes |
|---------|---------|------------|
| `atlas doctor` | Verify environment (Git, Node, Docker) | 0/4 |
| `atlas init` | Create `.atlas/config.json` and ledger | 0/2 |
| `atlas preflight A B` | Offline static conflict analysis | 0/1/3/4 |
| `atlas verify A B` | Container-verified combined check | 0/1/3/4 |
| `atlas land --receipt ID --target REF` | CAS staging fast-forward | 0/1/2 |
| `atlas receipt show ID` | Display a verification receipt | 0/2 |
| `atlas config validate` | Check policy structure | 0/2 |
| `atlas config approve` | Approve policy (requires `--accept-execution`) | 0/2 |
| `atlas status` | Worktree/branch summary | 0/4 |
| `atlas graph` | Full temporal graph | 0 |
| `atlas graph affected PATH NAME` | Agents depending on a contract | 0/1 |
| `atlas graph stale` | Decisions with changed signatures | 0/1 |
| `atlas graph coverage PATH NAME` | Receipts covering a symbol | 0 |
| `atlas inspect --branch NAME` | Branch-scoped graph view | 0 |
| `atlas prune` | Delete old events (default 30 days) | 0 |
| `atlas task create TITLE` | Create a coordination task | 0 |
| `atlas intent publish` | Declare work intent on a scope | 0/2/4 |
| `atlas intent conflicts` | Detect overlapping agent intents | 0/1 |
| `atlas claim acquire\|renew\|release` | Manage scope leases | 0/2 |
| `atlas agents install\|uninstall\|run` | Manage agent hooks | 0 |
| `atlas open` | Launch local dashboard | 0/4 |
| `atlas recover` | Clean up expired containers | 0 |
| `atlas mcp` | Start MCP stdio server | — |

---

## REST API

The local API binds to `127.0.0.1:7431` with Bearer token authentication. 120 requests/minute rate limit.

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/health` | GET | Health check (unauthenticated) |
| `/api/v1/state` | GET | Full ledger projection |
| `/api/v1/tasks` | GET | Task list |
| `/api/v1/agents` | GET | Claims and sessions |
| `/api/v1/changesets` | GET | Changeset list |
| `/api/v1/decisions` | GET | Decision list |
| `/api/v1/graph` | GET | Full temporal graph |
| `/api/v1/graph/affected` | GET | Affected sessions for a contract |
| `/api/v1/graph/stale` | GET | Stale decisions |
| `/api/v1/graph/coverage` | GET | Receipt coverage for a symbol |
| `/api/v1/branches` | GET | Repository branches |
| `/api/v1/policy` | GET | Policy status and approval |
| `/api/v1/receipts/:id` | GET | Specific receipt with integrity check |
| `/api/v1/preflight` | POST | Trigger offline analysis |
| `/api/v1/verify` | POST | Start async verification (returns job) |
| `/api/v1/jobs/:id` | GET | Poll job status |
| `/api/v1/jobs/:id/cancel` | POST | Cancel running verification |

---

## MCP Server

ATLAS exposes three tools via the [Model Context Protocol](https://modelcontextprotocol.io/) for direct AI agent integration:

| Tool | Read-Only | Timeout | Description |
|------|-----------|---------|-------------|
| `atlas_status` | Yes | 60s | Current worktree and branch status |
| `atlas_preflight` | Yes | 60s | Offline conflict analysis between two branches |
| `atlas_verify` | No | 600s | Full container verification (requires approved policy) |

```bash
./bin/atlas --repo /path/to/project mcp   # start stdio MCP server
```

Agent adapters:
- **Claude**: Git hooks + MCP integration (`atlas agents install claude`)
- **Codex**: JSONL event wrapper (`atlas agents run codex "prompt"`)

---

## Dashboard

The dashboard provides real-time visibility into the verification pipeline, the temporal graph, and agent coordination state.

<p align="center">
  <img src="docs/evidence/dashboard-v2-graph.png" alt="ATLAS Dashboard — Graph View" width="720" />
</p>

12 live panels: **Overview** (tasks, claims, events) · **Graph** (interactive dependency visualization) · **Runs** (verification history) · **Inspection** (branch-scoped analysis) · **Verification** (receipt viewer) · **Policy** (current config and approval) · **Receipt Lookup** · **Receipt Card** · **Conflict Evidence** · **Graph Evidence** · **Settings** · **Sidebar** navigation.

```bash
./bin/atlas --repo /path/to/project open   # launches at 127.0.0.1:7431
```

The [public website](https://atlas-agent-infrastructure.dev-chiniwala.chatgpt.site) includes an interactive demo with labeled fixture data.

---

## Cross-Platform Builds

ATLAS compiles to 5 targets from any platform:

| Target | OS | Arch | Archive |
|--------|----|------|---------|
| `linux-amd64` | Linux | x86_64 | `.tar.gz` |
| `linux-arm64` | Linux | ARM64 | `.tar.gz` |
| `darwin-amd64` | macOS | Intel | `.tar.gz` |
| `darwin-arm64` | macOS | Apple Silicon | `.tar.gz` |
| `windows-amd64` | Windows | x86_64 | `.zip` |

```bash
pnpm --filter @atlas/web build            # build static dashboard
node scripts/licenses.mjs                  # generate license inventory
node scripts/build.mjs                     # compile all 5 targets
node scripts/package.mjs                   # create release archives
node scripts/package-smoke.mjs             # verify native package
```

Each package includes the binary, dashboard, analyzer, adapters, license notices (237 components), and SHA-256 checksums.

---

## Benchmarks

24 deterministic synthetic cases covering contract breaks, compatible changes, textual conflicts, and edge cases. No API keys needed.

```bash
pnpm bench                                            # run all 24 cases
node benchmarks/run.mjs --repetitions 3               # averaged results
node benchmarks/run.mjs --cases rename-field,textual-conflict  # specific cases
```

With an approved verifier image:

```bash
ATLAS_BENCH_TEST_IMAGE=sha256:YOUR_IMAGE_ID node benchmarks/run.mjs
```

See [methodology and limits](docs/BENCHMARKS.md).

---

## Project Structure

```
atlas/
├── cmd/atlas/              # Go CLI entry point (694 lines, 20+ commands)
├── internal/
│   ├── agents/             # Agent process control and hooks
│   ├── api/                # REST API server (14+ endpoints)
│   ├── conflicts/          # Semantic conflict analyzer
│   ├── coordination/       # Lease-based multi-agent coordination
│   ├── gitops/             # Git operations and candidate preparation
│   ├── graph/              # Temporal Change Impact Graph
│   ├── ledger/             # SQLite persistence (WAL, migrations v4)
│   ├── sandbox/            # Container manifest and profile
│   ├── scratch/            # Scratch space and recovery
│   └── verification/       # Container execution and receipt generation
├── analyzers/typescript/   # TypeScript Compiler API analyzer (v5)
├── adapters/
│   ├── mcp/                # MCP server (stdio transport)
│   └── opencrawl/          # Optional read-only discovery
├── web/app/                # Next.js 16 dashboard and website
│   ├── dashboard/          # 12 live components
│   ├── experience/         # Interactive 6-scene demo
│   └── docs/               # 6 documentation pages
├── benchmarks/             # 24 synthetic test cases
├── pkg/protocol/           # JSON schemas for receipts, policies, boards
├── scripts/                # Build, test, CI, packaging tooling
└── docs/                   # Architecture, protocol, guides, evidence
```

---

## Test Suite

| Area | Tests | Status |
|------|-------|--------|
| Go packages | 11 packages, 60+ tests | CLI, API, conflicts, coordination, gitops, graph, ledger, scratch, verification, agents, archive |
| Node core | 26 tests | Analyzer, MCP adapter, OpenCrawl adapter, protocol schemas |
| Script tests | 10 tests | Packaging, licensing, scenario engine |
| Browser tests | 3 engines | Chromium, Firefox, WebKit (dashboard inspection) |
| Accessibility | axe-core + Lighthouse | Automated a11y audits |

```bash
go test ./...                              # Go tests
go vet ./...                               # Static analysis
pnpm test                                  # Node tests
pnpm --filter @atlas/web build             # Web build verification
pnpm bench                                 # Benchmark suite
```

CI runs on **Linux**, **macOS**, and **Windows** with Go 1.27, Node 22, pnpm 10, and optional Docker/Playwright.

---

## TypeScript Analyzer

The analyzer uses the TypeScript Compiler API to extract contracts from virtual Git snapshots:

- Exported types, interfaces, classes, functions, enums
- Signature hashes for change detection
- Cross-file dependency edges (imports, re-exports)
- Repository-root `tsconfig.json` with JSON inheritance and local aliases
- Project references with bounded local graph analysis
- Snapshot-provided configuration and type packages
- Deterministic: same input always produces same output

The analyzer never executes project code. It runs in a sandboxed Node worker reading virtual files from Git blob content.

---

## Security Model

| Layer | Protection |
|-------|-----------|
| **Policy** | Immutable Docker image ID, 1-16 approved check commands, explicit `--accept-execution` |
| **Container** | Read-only rootfs, no network, no capabilities, no host mounts, nonroot user, memory/PID limits |
| **Transport** | Tar archive into tmpfs, manifest integrity verification, no symlinks or submodules |
| **Landing** | Receipt digest re-derived, input refs re-checked, CAS atomic update, epoch-fenced claims |
| **API** | Bearer token, host/origin checks, rate limiting, constant-time auth comparison |
| **Dashboard** | Token in URL fragment (not sent to server), session storage, noindex headers |

Hooks and local receipt hashes cannot stop a same-user process bypassing ATLAS with Git directly. ATLAS is a verification gate, not an access control system.

---

## Agent Coordination

```
  ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
  │  Task        │────▶│  Intent     │────▶│  Claim      │
  │  "auth v2"   │     │  scope:auth │     │  lease:300s │
  └─────────────┘     │  op:modify  │     │  epoch:1    │
                      └─────────────┘     └─────────────┘
```

- **Tasks** track high-level objectives
- **Intents** declare what an agent plans to change and where
- **Claims** are lease-bound scope locks (1-3600s TTL, epoch-fenced)
- Clock backward jumps expire all active claims and fence epochs
- `intent conflicts` detects overlapping scopes across agents

---

## Documentation

| Document | Description |
|----------|-------------|
| [Architecture](docs/ARCHITECTURE.md) | Component design, data flow, security model |
| [Protocol](docs/PROTOCOL.md) | CLI semantics, exit codes, policy, API, MCP |
| [Implementation Status](docs/IMPLEMENTATION_STATUS.md) | Feature completion and evidence tracking |
| [Release Audit](docs/RELEASE_AUDIT.md) | 16-criterion release verification |
| [Benchmarks](docs/BENCHMARKS.md) | Methodology, fixtures, container comparison |
| [TypeScript Analyzer](docs/TYPESCRIPT_ANALYZER.md) | Supported scope, config, project references |
| [Board Notifications](docs/BOARD_NOTIFICATIONS.md) | Optional OpenCrawl board integration |
| [OpenCrawl](docs/OPENCRAWL.md) | Task context, sharing, privacy |
| [Dependency Import](docs/DEPENDENCY_IMPORT.md) | Package capture workflow |
| [Agent Adapters](docs/AGENT_ADAPTERS.md) | Claude hooks, Codex wrapper |
| [Website Deployment](docs/WEBSITE_DEPLOYMENT.md) | Static hosting and CI |
| [Security Update](docs/SECURITY_UPDATE_2026-12-05.md) | Patched dependencies |
| [Contributing](CONTRIBUTING.md) | How to contribute |

---

## Current Limitations

- Two local branches, one merge base (no N-way merge)
- TypeScript only (no Go, Python, Rust analyzer yet)
- Single-host SQLite (no distributed coordination)
- Advisory leases (a same-user process can bypass ATLAS via Git directly)
- No automatic OpenCrawl or external provider integration
- Bounded project-reference analysis (no outFile bundles)
- Missing evidence returns `UNKNOWN`, not false `PASS`

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

```bash
# Development workflow
go test ./...                     # run Go tests
pnpm test                         # run Node tests
pnpm --filter @atlas/web build    # verify web build
pnpm bench                        # run benchmarks
```

---

## Verification Receipt

Every verification produces an immutable receipt. Here is the structure:

```jsonc
{
  "id": "atlas-verify-a7f3c2d1",
  "target": "refs/heads/atlas/staging",
  "verdict": "PASS",                          // PASS | FAIL
  "executor_image_digest": "sha256:a3f8...",   // pinned image ID
  "policy_hash": "e9c4...",                    // approved policy digest
  "execution_profile": "atlas-linux-tmpfs-v1",
  "input_manifest_hash": "b2d1...",            // canonical input fingerprint
  "checks": [
    {
      "name": "typecheck",
      "argv": ["/usr/local/bin/node", "/opt/atlas/node_modules/typescript/bin/tsc", "--strict", "--noEmit"],
      "status": "PASS",
      "exit": 0,
      "duration_ms": 2340,
      "log": "...",
      "truncated": false
    }
  ],
  "report": {
    "repository": "/path/to/project",
    "refs": ["refs/heads/agent-a", "refs/heads/agent-b"],
    "heads": ["a1b2c3d...", "e4f5g6h..."],     // input commit OIDs
    "base_sha": "0001020...",                   // merge base
    "tree": "f7e8d9c...",                       // candidate tree OID
    "classification": "NO_DETECTED_CONFLICT",
    "gate": "PASS",
    "compiler_evidence": { ... }
  },
  "hash": "7a8b9c...",                          // receipt digest
  "created_at": "2026-12-08T10:30:00.000Z"
}
```

The `land` command re-derives the receipt digest, checks that input refs haven't moved, verifies the candidate tree matches, confirms the policy hash is still approved, and uses Git's compare-and-swap to atomically update the target ref. A tampered receipt is rejected before any ref update.

---

## Exit Codes

ATLAS uses structured exit codes across all commands:

| Code | Meaning | Example |
|------|---------|---------|
| **0** | Success, or no conflict detected | `preflight` finds compatible branches |
| **1** | Conflict detected, verification failed, or landing refused | `CONTRACT_BREAK`, `FAIL` verdict |
| **2** | Invalid invocation or configuration | Missing flags, bad policy, invalid branches |
| **3** | Unknown or unverified | Analyzer cannot determine, no approved policy |
| **4** | Execution or environment failure | Docker unavailable, Git error, timeout |

Exit 0 from `preflight` is not permission to land — it means no *detected* static conflict. Only a `PASS` receipt from `verify` authorizes landing.

---

## How ATLAS Differs

| Capability | Git Merge | CI Pipeline | ATLAS |
|-----------|-----------|-------------|-------|
| Textual conflict detection | Yes | No | Yes |
| Semantic conflict detection | No | Partial (post-merge) | Yes (pre-merge) |
| Cross-branch contract analysis | No | No | Yes |
| Isolated verification | No | Varies | Pinned container, no network |
| Immutable receipts | No | Build logs | Cryptographic, re-derivable |
| Agent coordination | No | No | Lease-based scope claims |
| Temporal dependency tracking | No | No | Full graph with staleness |
| Atomic staging merge | No | No | CAS with precondition checks |

ATLAS sits between your agents and your main branch. It doesn't replace CI — it prevents broken merges from reaching CI in the first place.

---

## Configuration

### Policy file (`.atlas/config.json`)

```json
{
  "version": 1,
  "image": "sha256:a3f8b2c1d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1",
  "checks": [
    {
      "name": "typecheck",
      "argv": ["/usr/local/bin/node", "/opt/atlas/node_modules/typescript/bin/tsc", "--strict", "--noEmit"],
      "timeout_seconds": 30
    }
  ]
}
```

**Rules:**
- Image must be a `sha256:` digest (64 hex chars) from `docker image inspect`
- 1-16 checks, each with a unique name
- Commands must use absolute executable paths
- Timeout: 1-600 seconds per check
- Policy must be explicitly approved with `atlas config approve --accept-execution`
- Editing the policy invalidates approval — re-approve after changes

### Environment variables

| Variable | Purpose |
|----------|---------|
| `ATLAS_GO` | Custom Go binary path |
| `ATLAS_BINARY` | Custom ATLAS binary path (for MCP) |
| `ATLAS_TEST_IMAGE` | Docker image ID for demo verification |
| `ATLAS_BENCH_TEST_IMAGE` | Docker image ID for benchmark verification |
| `ATLAS_VERSION` | Override version string in builds |
| `ATLAS_EVIDENCE_FILE` | Output path for demo evidence |
| `ATLAS_DASHBOARD_PORT` | Custom dashboard port (default: 7431) |
| `ATLAS_PUBLIC_ORIGIN` | Enable public canonical URLs for hosted site |
| `ATLAS_OPENCRAWL_TOKEN` | OpenCrawl API token |

---

## FAQ

<details>
<summary><strong>Does ATLAS require Docker?</strong></summary>

No. Docker is optional for static analysis (`preflight`) and required only for execution verification (`verify`). Without Docker, ATLAS still detects semantic conflicts — it just can't produce a verified receipt for landing.

</details>

<details>
<summary><strong>Can ATLAS work with non-TypeScript projects?</strong></summary>

The current analyzer supports TypeScript only. The architecture is designed for pluggable analyzers — the Go CLI orchestrates Git operations and verification, while language-specific analysis is delegated to Node workers. Additional language analyzers are planned.

</details>

<details>
<summary><strong>How does ATLAS handle more than two branches?</strong></summary>

Currently, ATLAS verifies exactly two branches against one merge base. For N-way verification, run pairwise preflight checks. The coordination system (intents, claims) helps manage which pairs to check.

</details>

<details>
<summary><strong>Is the SQLite ledger a bottleneck?</strong></summary>

SQLite WAL mode handles the single-host use case well. ATLAS is designed for a development machine or CI runner, not a distributed system. Multi-machine coordination is future work.

</details>

<details>
<summary><strong>Can an agent bypass ATLAS?</strong></summary>

Yes. ATLAS is a verification gate, not an access control system. Any process with Git write access can push directly. ATLAS provides evidence-based gating — it makes it *visible* when verification is skipped, not *impossible*.

</details>

<details>
<summary><strong>What happens if verification fails?</strong></summary>

The receipt records exactly what failed — which check, what exit code, the truncated log output. The `FAIL` receipt is stored in the ledger. The staging ref is not updated. Agents can inspect the receipt and fix their code.

</details>

<details>
<summary><strong>How fresh are temporal graph queries?</strong></summary>

The graph is updated in the same transaction as receipt storage. It reflects the last completed verification, not real-time file changes. There is no background filesystem watcher.

</details>

---

## Roadmap

- [ ] Additional language analyzers (Go, Python, Rust)
- [ ] N-way branch verification
- [ ] Distributed coordination (beyond single-host SQLite)
- [ ] GitHub App integration for automatic PR verification
- [ ] VS Code extension for inline conflict warnings
- [ ] Formal accessibility certification
- [ ] Signed release artifacts with provenance attestations

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

```bash
# Development workflow
go test ./...                     # run Go tests
pnpm test                         # run Node tests
pnpm --filter @atlas/web build    # verify web build
pnpm bench                        # run benchmarks
```

---

## License

[Apache License 2.0](LICENSE). Dependencies retain their [notices](THIRD_PARTY_NOTICES.md).
