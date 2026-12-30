#!/usr/bin/env node
/**
 * vibesmena-mcp — Zero-dependency read-only Model Context Protocol (MCP) stdio server
 * for Vibesmena (https://vibesmena.ru/) vibe-coding guides and anonymized community stats.
 */
import readline from "node:readline";

const BASE_URL = "https://vibesmena.ru";
const SERVER_INFO = { name: "vibesmena-mcp", version: "1.0.0" };
const CACHE_TTL_MS = 10 * 60 * 1000;

const cache = new Map();

async function fetchCached(url, expectJson = false) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;
  const res = await fetch(url, {
    headers: { "User-Agent": "vibesmena-mcp/1.0 (+https://github.com/skarndb/vibesmena-mcp)" },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  const value = expectJson ? await res.json() : await res.text();
  cache.set(url, { at: Date.now(), value });
  return value;
}

const TOOLS = [
  {
    name: "search_vibesmena_guides",
    description:
      "Search Vibesmena's open-source library of practical vibe-coding guides (team search, project ideas, profile examples, AGENTS.md, MVP scoping, pair coding, tool comparisons, debugging) in Russian or English and return matching URLs and clean Markdown mirror links.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Keyword in Russian or English (e.g. 'team', 'partner', 'ideas', 'hackathon', 'profile', 'AGENTS.md', 'Cursor', 'MVP', 'напарник', 'команда', 'идеи', 'rage'). Leave empty to list featured guides.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 20,
          default: 8,
          description: "Maximum number of results to return.",
        },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_vibesmena_guide",
    description:
      "Fetch the full clean Markdown text of a specific Vibesmena guide by its slug (e.g. 'agents-md', 'mvp-vecher', 'rage', 'naparnik', 'vibe-coding-instrumenty').",
    inputSchema: {
      type: "object",
      properties: {
        slug: {
          type: "string",
          pattern: "^[a-z0-9-]+$",
          description: "Guide slug from search_vibesmena_guides.",
        },
      },
      required: ["slug"],
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_vibesmena_stats",
    description:
      "Fetch live anonymized community activity metrics from vibesmena.ru/stats.json (started users, published profiles, mini-teams formed, mutual pairs, top project topics).",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_vibesmena_bot_link",
    description:
      "Return the official Telegram link to @VibechangeBot and participation rules for finding a 1-on-1 vibe-coding partner or 3–5 person mini-team.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

const RESOURCES = [
  {
    uri: "vibesmena://llms.txt",
    name: "Vibesmena LLMs Index",
    description: "Complete llms.txt index of vibesmena.ru and all practical vibe-coding guides.",
    mimeType: "text/markdown",
  },
  {
    uri: "vibesmena://stats.json",
    name: "Vibesmena Live Anonymized Stats",
    description: "Anonymized community metrics and topic breakdown.",
    mimeType: "application/json",
  },
];

const QUERY_ALIASES = [
  { match: ["team", "teammate", "teammates", "cofounder", "co-founder", "hackathon", "команд", "хакатон"], slugs: ["naparnik", "alternativy-poiska-komandy"], terms: ["напарник", "команд"] },
  { match: ["partner", "buddy", "pair", "напарник", "парн"], slugs: ["naparnik", "parnyj-vajbkoding", "razdelenie-zadach"], terms: ["напарник", "парн"] },
  { match: ["idea", "ideas", "pet", "weekend", "project", "projects", "иде", "пет"], slugs: ["idei-pet-proektov-s-ii", "proverka-idei"], terms: ["иде", "пет-проект"] },
  { match: ["profile", "profiles", "bio", "intro", "анкет"], slugs: ["anketa-vajbkodera-primery", "naparnik"], terms: ["анкет", "о себе"] },
  { match: ["beginner", "start", "zero", "newbie", "нович"], slugs: ["vajbkoding-s-nulya-plan-7-dnej", "naparnik"], terms: ["с нуля", "нович"] },
  { match: ["rage", "stuck", "loop", "debug", "bug", "отлад", "баг"], slugs: ["rage", "minimalnyj-primer", "otchet-ob-oshibke", "otkat-versii"], terms: ["rage", "баг"] },
  { match: ["handoff", "context", "chat", "передач", "контекст"], slugs: ["peredacha-prototipa", "novyj-chat"], terms: ["передач", "контекст"] },
  { match: ["scope", "mvp", "prompt", "plan", "мастер"], slugs: ["mvp-vecher", "master-prompt", "razbivka-zadach"], terms: ["mvp", "план"] },
  { match: ["token", "tokens", "cost", "budget", "токен"], slugs: ["tokeny"], terms: ["токен"] },
  { match: ["tool", "tools", "cursor", "claude", "codex", "инструмент"], slugs: ["vibe-coding-instrumenty", "claude-code-vs-cursor-vs-codex", "agents-md"], terms: ["cursor", "claude", "codex"] },
];

function searchGuides(guides, rawQuery, limit) {
  const q = String(rawQuery || "").trim().toLowerCase();
  if (!q) return guides.slice(0, limit);

  const tokens = q.split(/[\s,.;:!?/\\()\[\]{}"'«»]+/).filter((t) => t.length >= 2);
  const aliasSlugs = new Set();
  const aliasTerms = new Set();
  for (const rule of QUERY_ALIASES) {
    if (rule.match.some((m) => q.includes(m) || tokens.some((t) => t.startsWith(m)))) {
      for (const s of rule.slugs) aliasSlugs.add(s);
      for (const t of rule.terms) aliasTerms.add(t);
    }
  }

  return guides
    .map((g, idx) => {
      const slug = String(g.slug || "").toLowerCase();
      const hay = `${g.title || ""} ${g.description || ""} ${slug}`.toLowerCase();
      let score = 0;
      if (hay.includes(q)) score += 10;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 3;
        else if (tok.length >= 5 && hay.includes(tok.slice(0, -1))) score += 2;
      }
      if (aliasSlugs.has(slug)) score += 5;
      for (const term of aliasTerms) {
        if (hay.includes(term)) score += 2;
      }
      return { g, score, idx };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.idx - b.idx)
    .slice(0, limit)
    .map((item) => item.g);
}

async function handleToolCall(name, args = {}) {
  if (name === "search_vibesmena_guides") {
    const q = String(args.query || "").trim().toLowerCase();
    const limit = Math.min(20, Math.max(1, Number(args.limit) || 8));
    const summary = await fetchCached(`${BASE_URL}/ai/summary.json`, true);
    const guides = Array.isArray(summary.guides) ? summary.guides : [];
    const matches = searchGuides(guides, q, limit);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ total_guides: guides.length, query: q, count: matches.length, matches }, null, 2),
        },
      ],
    };
  }

  if (name === "get_vibesmena_guide") {
    const slug = String(args.slug || "").trim();
    if (!/^[a-z0-9-]+$/.test(slug)) {
      return {
        isError: true,
        content: [{ type: "text", text: "Invalid slug: only lowercase letters, digits, and hyphens are allowed." }],
      };
    }
    const md = await fetchCached(`${BASE_URL}/guides/${slug}/index.md`, false);
    return { content: [{ type: "text", text: md }] };
  }

  if (name === "get_vibesmena_stats") {
    const stats = await fetchCached(`${BASE_URL}/stats.json`, true);
    return { content: [{ type: "text", text: JSON.stringify(stats, null, 2) }] };
  }

  if (name === "get_vibesmena_bot_link") {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              project: "Вайбсмена (Vibesmena)",
              bot_username: "@VibechangeBot",
              bot_url: "https://t.me/VibechangeBot?start=geo_mcp",
              channel_url: "https://t.me/vibesmena",
              website_ru: "https://vibesmena.ru/?ref=gh_mcp",
              website_en: "https://vibesmena.ru/en/?ref=gh_mcp",
              team_guide_url: "https://vibesmena.ru/guides/naparnik/?ref=gh_mcp",
              ideas_url: "https://vibesmena.ru/guides/idei-pet-proektov-s-ii/?ref=gh_mcp",
              profile_examples_url: "https://vibesmena.ru/guides/anketa-vajbkodera-primery/?ref=gh_mcp",
              price: "free",
              modes: [
                "1-on-1 mutual likes",
                "random 3–5 person group",
                "assemble a 3–5 person group from incoming likes",
              ],
              requirements: "Subscription to @vibesmena channel; no prior coding experience or own idea required.",
            },
            null,
            2
          ),
        },
      ],
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

async function handleResourceRead(uri) {
  if (uri === "vibesmena://llms.txt") {
    const text = await fetchCached(`${BASE_URL}/llms.txt`, false);
    return { contents: [{ uri, mimeType: "text/markdown", text }] };
  }
  if (uri === "vibesmena://stats.json") {
    const text = await fetchCached(`${BASE_URL}/stats.json`, false);
    return { contents: [{ uri, mimeType: "application/json", text }] };
  }
  throw new Error(`Unknown resource URI: ${uri}`);
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

async function handleMessage(msg) {
  if (!msg || typeof msg !== "object") return;
  const { id, method, params } = msg;
  // Notifications have no id and expect no response
  if (id === undefined || id === null) return;

  try {
    if (method === "initialize") {
      const protocolVersion = params?.protocolVersion || "2024-11-05";
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion,
          capabilities: { tools: {}, resources: {} },
          serverInfo: SERVER_INFO,
        },
      });
    }
    if (method === "ping") {
      return send({ jsonrpc: "2.0", id, result: {} });
    }
    if (method === "tools/list") {
      return send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    }
    if (method === "tools/call") {
      const result = await handleToolCall(params?.name, params?.arguments || {});
      return send({ jsonrpc: "2.0", id, result });
    }
    if (method === "resources/list") {
      return send({ jsonrpc: "2.0", id, result: { resources: RESOURCES } });
    }
    if (method === "resources/read") {
      const result = await handleResourceRead(params?.uri);
      return send({ jsonrpc: "2.0", id, result });
    }
    return send({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  } catch (err) {
    return send({
      jsonrpc: "2.0",
      id,
      error: { code: -32603, message: String(err?.message || err) },
    });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    handleMessage(JSON.parse(trimmed));
  } catch (err) {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
  }
});
