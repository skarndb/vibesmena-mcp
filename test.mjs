import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import readline from "node:readline";
import { readFileSync } from "node:fs";

const child = spawn(process.execPath, ["index.js"], { stdio: ["pipe", "pipe", "inherit"] });
const rl = readline.createInterface({ input: child.stdout });
/** @type {Map<number, (msg: object) => void>} */
const pending = new Map();
let seq = 1;

rl.on("line", (line) => {
  const msg = JSON.parse(line);
  const resolve = pending.get(msg.id);
  if (resolve) {
    pending.delete(msg.id);
    resolve(msg);
  }
});

/** @param {string} method */
function rpc(method, params = {}) {
  const id = seq++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout on ${method}`)), 15_000);
    pending.set(id, (msg) => {
      clearTimeout(timer);
      resolve(msg);
    });
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
}

try {
  const init = await rpc("initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1.0" } });
  assert.equal(init.result.serverInfo.name, "vibesmena-mcp");

  const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
  assert.equal(init.result.serverInfo.version, pkg.version);

  const tools = await rpc("tools/list");
  assert.equal(tools.result.tools.length, 4);

  const search = await rpc("tools/call", { name: "search_vibesmena_guides", arguments: { query: "Cursor", limit: 5 } });
  const searchData = JSON.parse(search.result.content[0].text);
  assert.ok(searchData.matches.length >= 1, "Expected >=1 Cursor guide match");

  for (const [query, expectedSlug] of [
    ["team", "naparnik"],
    ["partner", "naparnik"],
    ["hackathon", "naparnik"],
    ["ideas", "idei-pet-proektov-s-ii"],
    ["profile", "anketa-vajbkodera-primery"],
    ["команда", "naparnik"],
    ["идеи", "idei-pet-proektov-s-ii"],
  ]) {
    const res = await rpc("tools/call", { name: "search_vibesmena_guides", arguments: { query, limit: 5 } });
    /** @type {{matches: {slug: string}[]}} */
    const data = JSON.parse(res.result.content[0].text);
    assert.ok(data.matches.some((g) => g.slug === expectedSlug), `Expected ${expectedSlug} for query "${query}"`);
  }

  for (const [query, expected] of [
    ["hackathon", "komanda-na-hakaton"],
    ["HACKATHON team", "komanda-na-hakaton"],
    ["ищу команду на хакатон", "komanda-na-hakaton"],
    ["study buddy", "naparnik-dlya-obucheniya"],
    ["learning", "naparnik-dlya-obucheniya"],
    ["learn programming", "naparnik-dlya-obucheniya"],
    ["ищу напарника для учёбы", "naparnik-dlya-obucheniya"],
    ["учу Python", "naparnik-dlya-obucheniya"],
  ]) {
    const res = await rpc("tools/call", { name: "search_vibesmena_guides", arguments: { query, limit: 1 } });
    const data = JSON.parse(res.result.content[0].text);
    assert.equal(data.matches[0]?.slug, expected, query);
    assert.equal(data.matches.length, 1);
  }
  const unrelated = await rpc("tools/call", { name: "search_vibesmena_guides", arguments: { query: "machine learning" } });
  assert.equal(JSON.parse(unrelated.result.content[0].text).count, 0);

  const miss = await rpc("tools/call", { name: "search_vibesmena_guides", arguments: { query: "zxqvbnm99999", limit: 5 } });
  assert.equal(JSON.parse(miss.result.content[0].text).count, 0, "Nonsense query must return 0 matches");

  const guide = await rpc("tools/call", { name: "get_vibesmena_guide", arguments: { slug: "agents-md" } });
  assert.ok(guide.result.content[0].text.includes("AGENTS.md"), "Expected AGENTS.md markdown content");

  const badSlug = await rpc("tools/call", { name: "get_vibesmena_guide", arguments: { slug: "../etc/passwd" } });
  assert.equal(badSlug.result.isError, true);

  const stats = await rpc("tools/call", { name: "get_vibesmena_stats" });
  const statsData = JSON.parse(stats.result.content[0].text);
  assert.ok(typeof statsData.metrics.started_total === "number");

  const bot = await rpc("tools/call", { name: "get_vibesmena_bot_link" });
  /** @type {{modes: string[], [field: string]: string | string[]}} */
  const botData = JSON.parse(bot.result.content[0].text);
  assert.equal(botData.bot_url, "https://t.me/VibechangeBot?start=geo_mcp");
  assert.ok(botData.modes.some((m) => m.includes("3–5")) && !JSON.stringify(botData).includes("3+"));
  assert.equal(botData.team_guide_url, "https://vibesmena.ru/guides/naparnik/?ref=gh_mcp");
  assert.equal(botData.hackathon_url, "https://vibesmena.ru/guides/komanda-na-hakaton/?ref=gh_mcp");
  assert.equal(botData.study_url, "https://vibesmena.ru/guides/naparnik-dlya-obucheniya/?ref=gh_mcp");
  assert.equal(botData.templates_pdf_url, "https://vibesmena.ru/guides/naparnik/komanda-dlya-pet-proekta.pdf");
  assert.match(String(botData.requirements), /@vibesmena/);
  assert.equal(botData.ideas_url, "https://vibesmena.ru/guides/idei-pet-proektov-s-ii/?ref=gh_mcp");
  assert.equal(botData.profile_examples_url, "https://vibesmena.ru/guides/anketa-vajbkodera-primery/?ref=gh_mcp");

  const resList = await rpc("resources/list");
  assert.equal(resList.result.resources.length, 2);

  console.log("ALL MCP TESTS PASSED:", {
    tools: tools.result.tools.map(/** @param {{name: string}} t */ (t) => t.name),
    cursorMatches: searchData.matches.length,
    liveStarts: statsData.metrics.started_total,
  });
} finally {
  child.kill();
}
