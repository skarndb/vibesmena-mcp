import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import readline from "node:readline";

const child = spawn(process.execPath, ["index.js"], { stdio: ["pipe", "pipe", "inherit"] });
const rl = readline.createInterface({ input: child.stdout });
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

  const tools = await rpc("tools/list");
  assert.equal(tools.result.tools.length, 4);

  const search = await rpc("tools/call", { name: "search_vibesmena_guides", arguments: { query: "Cursor", limit: 5 } });
  const searchData = JSON.parse(search.result.content[0].text);
  assert.ok(searchData.matches.length >= 1, "Expected >=1 Cursor guide match");

  const guide = await rpc("tools/call", { name: "get_vibesmena_guide", arguments: { slug: "agents-md" } });
  assert.ok(guide.result.content[0].text.includes("AGENTS.md"), "Expected AGENTS.md markdown content");

  const badSlug = await rpc("tools/call", { name: "get_vibesmena_guide", arguments: { slug: "../etc/passwd" } });
  assert.equal(badSlug.result.isError, true);

  const stats = await rpc("tools/call", { name: "get_vibesmena_stats" });
  const statsData = JSON.parse(stats.result.content[0].text);
  assert.ok(typeof statsData.metrics.started_total === "number");

  const bot = await rpc("tools/call", { name: "get_vibesmena_bot_link" });
  assert.ok(bot.result.content[0].text.includes("@VibechangeBot"));

  const resList = await rpc("resources/list");
  assert.equal(resList.result.resources.length, 2);

  console.log("ALL MCP TESTS PASSED:", {
    tools: tools.result.tools.map((t) => t.name),
    cursorMatches: searchData.matches.length,
    liveStarts: statsData.metrics.started_total,
  });
} finally {
  child.kill();
}
