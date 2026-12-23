import { verifyAgent } from "./verify-agent.mjs";
import { build } from "esbuild";
import { copyFile, mkdir } from "node:fs/promises";
const revision = process.env.CF_PAGES_COMMIT_SHA;
if (!/^[0-9a-f]{40}$/.test(revision)) throw new Error("Missing Cloudflare Git revision");
const out = "dist/mcp-test";
await mkdir(out, { recursive: true });
await copyFile("smoke/index.html", out + "/index.html");
for (const [entry, name] of [["worker", "_worker"], ["browser", "check"]]) {
  await build({
    entryPoints: ["smoke/" + entry + ".mjs"], outfile: out + "/" + name + ".js",
    bundle: true, format: "esm", platform: "browser", target: "es2022", minify: true,
    conditions: entry === "worker" ? ["workerd","worker","browser"] : ["browser"],
    external: entry === "worker" ? ["node:*"] : [],
    define: { REVISION: JSON.stringify(revision), "process.env.NODE_ENV": '"production"' }
  });
}
console.log("Built isolated MCP test for", revision);
await verifyAgent(revision);
