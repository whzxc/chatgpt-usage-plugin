# ChatGPT Usage Plugin

Two usage panels for **ChatGPT Desktop**: an overview of readable Codex history and a detailed view of one task.

- Tokens, estimated cost, cache hits, model mix and usage trends for today, 7 days or 30 days.
- Searchable tasks, turn timelines, recorded responses, tool calls and context observations.
- Account quota from the native Codex login, separate from log statistics.
- Host theme integration and Chinese interface, keyboard controls and reduced motion.

The TypeScript backend and React UI are bundled. Installed packages reuse a compatible ChatGPT/Codex host Node; users do not need to install Node, npm or Rust. This depends on host internals and is limited to the layouts in [runtime support](#runtime-support). The plugin does not create or modify tasks. It reports readable Codex history on this device, not all ChatGPT conversations or account-wide billing.

## Installation

The repository maintains both source and marketplace distribution:

| Branch   | Contents                                                                      |
| -------- | ----------------------------------------------------------------------------- |
| `main`   | Source, documentation, build and verification tools                           |
| `stable` | Generated installable marketplace, created by an explicitly published release |

Once a release is published, install with the CLI supplied by your ChatGPT Desktop host:

```sh
codex plugin marketplace add whzxc/chatgpt-usage-plugin --ref stable
codex plugin add usage@chatgpt-usage
```

For a development build, use a locally built package or the platform ZIP from the manually triggered [Plugin workflow](https://github.com/whzxc/chatgpt-usage-plugin/actions/workflows/plugin.yml). Extract the ZIP, register its root with `codex plugin marketplace add <directory>`, then install `usage@chatgpt-usage`. Do not register the source checkout: it contains no built server bundle.

Open **Usage overview** from the host explorer/sidebar (`global`, fullscreen preference) or **Task usage** from a task's additional tools (`thread`, conversation side panel). You can also select a task in the overview. A host that cannot bind a local task may require selecting it in the overview. Cloud or other-device history is outside this plugin's scope.

Update with `codex plugin marketplace upgrade chatgpt-usage`, then reload the plugin and reopen its panels. The host owns installation and updates; no desktop application synchronizes or replaces the plugin.

## Privacy

Usage reads local Codex logs without modifying them. Task text, tool arguments and output stay in the local index and panel; opening an entrypoint sends the model only one short summary sentence plus scope/index-state fields. Initial detail lives in tool-result `_meta`; the six data tools are app-only and do not add their results to model context. The panel does not send messages or update model context.

The plugin writes disposable index/cache files in its own state directory. Quota is fetched through the host CLI using its existing login; public price feeds receive no task records or credentials. This is not an offline-only plugin. Only readable local JSONL history is covered; compressed `.jsonl.zst` archives and other devices are excluded.

## Runtime support

Installed packages bundle JavaScript and OS launchers and require a host-managed Node `24.19+` (`24.x` line) with SQLite, worker threads and `fetch`, without falling back to `node` on `PATH`:

- **macOS Apple Silicon**: looks for `ChatGPT.app` or `Codex.app` in `/Applications` and `~/Applications` (`Contents/Resources/cua_node/bin/node`).
- **Windows x64**: looks for the user’s `OpenAI.Codex` Store package (copying Store executables into a user-owned plugin cache) or the desktop-managed runtime at `%USERPROFILE%/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node.exe`. Windows installed-host discovery is implemented but has not yet been verified on an installed Windows host.
- **Environment variables**: `CHATGPT_USAGE_NODE` selects an explicit Node binary for development, CI or diagnostics (still validated against 24.19+ `24.x`). `CODEX_HOME` selects the native history/login directory. `CHATGPT_USAGE_STATE_DIR` overrides the disposable cache directory (default `~/.local/state/chatgpt-usage-plugin` on macOS, `%LOCALAPPDATA%/chatgpt-usage-plugin` on Windows). `HTTP_PROXY`, `HTTPS_PROXY` and `NO_PROXY` apply to public price feed refreshes.

## Development

Use Node 24.19+ (`24.x`) and npm on Apple Silicon macOS or Windows x64:

```sh
npm ci
adg check --json
npm run check && npm run check:format && npm run build
npm run dev           # loopback browser preview using real MCP backend
npm run plugin:dev    # isolated usage@chatgpt-usage-dev host install
npm run plugin:build  # bundle, package, and validate static artifact
npm run plugin:check  # accept built MCP launcher and read-only overview
```

Run `npm run check` and `npm run plugin:check` under the [Home verification rules](https://github.com/whzxc/home/blob/main/agents/global.md#verification) (browser preview is not installed-host acceptance). The GitHub Actions workflow is manual-only; `publish=true` on a matching version tag advances `stable` and publishes release archives. Design sources live under `design/` using the global `adg` CLI (`npm run check:design`, `npm run dev:design`).

## Estimates and caveats

Model prices use bundled snapshots and public feed refreshes (no task records or credentials are sent). Cost figures and context-category breakdowns are estimates: cached input and reasoning output are subsets, and missing fields remain unknown. Account quota and local history have different coverage and cannot establish exact per-task billing. Original logs, login files and tasks remain read-only; stopping the plugin terminates only its own background workers.

## License

MIT. Extracted usage functionality from [ChatGPT Local Connector](https://github.com/whzxc/chatgpt-local-connector). Pricing data adaptations retain their [OpenUsage license](shared/pricing/LICENSE.OpenUsage).
