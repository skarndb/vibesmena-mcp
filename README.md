# vibesmena-mcp

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node.js >= 18](https://img.shields.io/badge/Node.js-%3E%3D18-339933)](package.json)
[![Website](https://img.shields.io/badge/Vibesmena-vibesmena.ru-5420bf)](https://vibesmena.ru/en/?ref=gh_mcp)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-skarndb-vibesmena-mcp-c9a81ab0/badge.svg)](https://www.tensorblock.co/mcp/servers/github-skarndb-vibesmena-mcp-c9a81ab0)


This read-only **Model Context Protocol (MCP)** server lets you search [Vibesmena](https://vibesmena.ru/en/?ref=gh_mcp) from Claude Code, Cursor, OpenAI Codex or Claude Desktop. Read the Russian-language guides in Markdown, check community stats or find out how `@VibechangeBot` matches people.

The server uses stdio and has no external dependencies. You can run it without an API key or a build step.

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

## Try a project search

After connecting the server, ask your client to run the following search.

> Use `search_vibesmena_guides` to look for “идеи”. Read `idei-pet-proektov-s-ii` with `get_vibesmena_guide`. Pick one project, split it between two people and suggest a test we can run this evening.

You can also [browse the 12 ideas in Russian](https://vibesmena.ru/guides/idei-pet-proektov-s-ii/?ref=gh_mcp). If you need a Russian-speaking partner, [open @VibechangeBot in Telegram](https://t.me/VibechangeBot?start=gh_mcp). Matching is free. Join the [Vibesmena channel](https://t.me/vibesmena) to publish a profile and meet others.

### Найти напарника для учёбы или хакатона

Попробуйте запрос «учу Python» или «ищу команду на хакатон». Попросите помощника открыть первый результат и составить анкету до 240 знаков. Укажите, что умеете делать и когда у вас есть час. Вы сами решаете, где поделиться текстом.

[Упражнение на Python для двоих](https://vibesmena.ru/guides/naparnik-dlya-obucheniya/?ref=gh_mcp#python) · [Роли на хакатоне](https://vibesmena.ru/guides/komanda-na-hakaton/?ref=gh_mcp) · [Шаблоны в PDF](https://vibesmena.ru/guides/naparnik/komanda-dlya-pet-proekta.pdf)

## Links

- [English overview](https://vibesmena.ru/en/?ref=gh_mcp)
- [Guides and Markdown versions](https://vibesmena.ru/guides/?ref=gh_mcp)
- Companion Agent Skills: https://github.com/skarndb/vibesmena-skills
- Weekend Starter Template: https://github.com/skarndb/vibesmena-starter

## License

MIT
