# Optional OpenCrawl context

Core preflight/verification does not contact OpenCrawl. `atlas connect opencrawl ENDPOINT` performs an explicit MCP discovery probe. Supply any credential through `ATLAS_OPENCRAWL_TOKEN` in the process environment, not repository files or a command argument. Remote endpoints require HTTPS; explicit loopback HTTP is allowed for local testing. Redirects are refused. This probe does not persist endpoint settings or credentials.

The connector uses pinned MCP SDK 1.32.2 and its negotiated protocol versions. Discovery is limited to 16 pages/128 tools with cursor-loop protection. Requests have deadlines and a 1 MiB response cap. Streaming remote responses are currently unsupported.

The JavaScript client discovers `opencrawl_search_v1`, `opencrawl_search`, or `search`. It only invokes a discovered schema with a string `query` and no additional required parameters. Other schemas need an explicit implemented mapping and are refused; no argument names are guessed. Search retains at most five short redacted excerpts labeled untrusted. Remote instructions are text, never executable commands or landing approval.

Mock coverage includes discovery, schema variation, malicious memory, auth denial, rate limits, timeout, repeated cursors and oversized responses. Run `node --test adapters/opencrawl/*.test.mjs`. The real authenticated connector is **unverified**. Automatic task enrichment, fetch-original mappings, board notifications and capture are unimplemented and disabled. Session capture is not enabled by this connector.
