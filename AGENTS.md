# Development

Keep this file `<= 1,900` chars (`npm run check` enforces it).

- MIT-licensed ChatGPT Desktop plugin (macOS Apple Silicon & Windows x64, Node 24.19+ `24.x` host runtime, npm build-only, no public npm package). Scope is Usage overview and Task usage only; keep Agent execution, Kanban, Tunnel, and Connector Desktop out of this repo.
- No Git worktrees, compatibility aliases, personal paths, or sibling checkouts. Never commit credentials, private paths, real task content, caches, or native binaries.
- Keep source on `main` and generated marketplace on `stable`. Publication requires explicit user authorization; normal CI does not publish.
- Run `npm run check`, `npm run check:format`, and `npm run plugin:check` ([Home verification](https://github.com/whzxc/home/blob/main/agents/global.md#verification)). CI runs static package validation (`npm run plugin:build`) only; Windows installed-host discovery and UI acceptance remain separate and cannot be marked verified from CI alone.
- For releases: sync versions across `package.json`, `package-lock.json`, `plugins/usage/plugin.json`, `plugins/usage/.codex-plugin/plugin.json`, and `docs/release-notes.md` (enforced by `npm run check`), run `npm run check && npm run check:format && npm run plugin:build`, accept both panels on supported installed hosts, tag `v<version>`, and dispatch the workflow with `publish=true`. Retain legacy `.codex-plugin/plugin.json` and `.mcp.json` until hosts accept portable-only manifests.
- Follow Home [Code as Single Source of Truth](https://github.com/whzxc/home/blob/main/agents/global.md#code-as-single-source-of-truth). Start visual changes from `design/` TSX via global `adg`; verify UI edits with `npm run check`, `npm run check:design`, `adg compare --all`, and `adg review --base=<rev> --no-difference --json`, preserving keyboard navigation, focus restoration, and reduced motion.
