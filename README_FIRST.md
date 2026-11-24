# Start building ATLAS with Claude Code and Codex

1. Create or open an **ATLAS** Git repository (ideally in WSL2 Ubuntu if your development PC is Windows).
2. Put `ATLAS_MASTER_BUILD_PROMPT.md` in the repository root. Keep `ATLAS_LAUNCH_PROMPTS.md` for reference.
3. Open Claude Code **or** Codex from that repository directory. Paste **Build prompt** in `ATLAS_LAUNCH_PROMPTS.md`. It references the local master file.
4. The agent should implement and test, beginning with offline CLI + two-branch failure fixture. Inspect actual build output and `docs/IMPLEMENTATION_STATUS.md` regularly.
5. Use the **Continue prompt** in later sessions; don't re-paste the 6,000-word spec each time.
6. Use the other coding agent in a **separate Git worktree** with the **Independent review prompt**. Integrate tested code via a controlled review.
7. Only after core engine is working, use the **Website prompt**; finally use the **Release audit prompt**.

No cloud keys or OpenCrawl account are required for the offline-first core. Authorize optional OpenCrawl integration, provider API costs, or deployments only when needed.

The product is not complete merely because the agent says it is. The ultimate standard is the executable acceptance checklist in the master document.
