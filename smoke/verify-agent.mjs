import { deepStrictEqual, match } from "node:assert/strict";
import { build } from "esbuild";
import { Miniflare } from "miniflare";

export async function verifyAgent(revision) {
  const bundle = await build({
    entryPoints: ["smoke/agent-fixture.mjs"], bundle: true, write: false,
    format: "esm", platform: "browser", target: "es2022", keepNames: true,
    conditions: ["workerd", "worker", "browser"], external: ["cloudflare:*", "node:*", "path"],
    // mime-types loads the Node path builtin through CommonJS.
    banner: { js: 'import { createRequire } from "node:module"; const require = createRequire("/agent.mjs");' },
    define: { "process.env.NODE_ENV": '"production"' }
  });
  const common = {
    modules: true, compatibilityDate: "2026-03-02", compatibilityFlags: ["nodejs_compat"]
  };
  const runtime = new Miniflare({
    workers: [{
      ...common, name: "agent-check", script: bundle.outputFiles[0].text,
      durableObjects: { ChatAgent: { className: "ChatAgent", useSQLite: true } },
      outboundService: "mcp-candidate"
    }, {
      ...common, name: "mcp-candidate", scriptPath: "dist/mcp-test/_worker.js"
    }]
  });
  try {
    const nonce = crypto.randomUUID();
    const res = await runtime.dispatchFetch("https://agent.test/", {
      method: "POST", body: JSON.stringify({ endpoint: "https://candidate.test/mcp", nonce })
    });
    const body = await res.text();
    if (!res.ok) throw new Error("Agent integration failed: " + body.slice(0, 500));
    match(revision, /^[0-9a-f]{40}$/);
    deepStrictEqual(JSON.parse(body), { nonce, revision, reply: "pong" });
    console.log("PASS ChatAgent connected, discovered, called and removed deployment_ping for", revision);
  } finally {
    await runtime.dispose();
  }
}
