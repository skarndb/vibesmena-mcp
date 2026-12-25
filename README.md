# vibesmena-mcp

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node.js >= 18](https://img.shields.io/badge/Node.js-%3E%3D18-339933)](package.json)
[![Website](https://img.shields.io/badge/Vibesmena-vibesmena.ru-5420bf)](https://vibesmena.ru/en/)

Zero-dependency, read-only **Model Context Protocol (MCP)** stdio server for **[Vibesmena](https://vibesmena.ru/en/)** — giving Claude Code, Cursor, OpenAI Codex, and Claude Desktop direct access to 38 practical vibe-coding guides (clean Markdown mirrors), live anonymized community stats, and `@VibechangeBot` matching details.

No API keys, no database credentials, no build step.

## Tools

| Tool | Read-Only | Description |
| --- | --- | --- |
| `search_vibesmena_guides` | Yes | Search Vibesmena's practical vibe-coding guides by topic or keyword (`AGENTS.md`, `Cursor`, `MVP`, `rage`, etc.). |
| `get_vibesmena_guide` | Yes | Retrieve the full clean Markdown (`index.md`) of any guide by slug. |
| `get_vibesmena_stats` | Yes | Fetch current anonymized community activity from `https://vibesmena.ru/stats.json`. |
| `get_vibesmena_bot_link` | Yes | Get the official Telegram link to `@VibechangeBot` and matching modes. |

## Resources

- `vibesmena://llms.txt` — Full `llms.txt` index of `vibesmena.ru`
- `vibesmena://stats.json` — Live anonymized stats JSON

## Quick Start

### Run directly via `npx` (no clone needed)

```json
{
  "mcpServers": {
    "vibesmena": {
      "command": "npx",
      "args": ["-y", "github:skarndb/vibesmena-mcp"]
    }
  }
}
```

### Claude Code CLI

```bash
claude mcp add vibesmena -- npx -y github:skarndb/vibesmena-mcp
```

### Local clone & self-test

```bash
git clone https://github.com/skarndb/vibesmena-mcp.git
cd vibesmena-mcp
npm test
```

## Links

- English overview: https://vibesmena.ru/en/
- Guides & Markdown mirrors: https://vibesmena.ru/guides/
- Telegram matching bot: https://t.me/VibechangeBot
- Companion Agent Skills: https://github.com/skarndb/vibesmena-skills
- Weekend Starter Template: https://github.com/skarndb/vibesmena-starter

## License

MIT
