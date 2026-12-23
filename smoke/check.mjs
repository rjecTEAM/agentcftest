import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

export async function runCheck(endpoint, revision, report) {
  const client = new Client({ name: "agentcftest-check", version: "1.0.0" });
  const nonce = crypto.randomUUID();
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(endpoint)), { timeout: 12000 });
    const info = client.getServerVersion();
    if (info?.name !== "agentcftest" || info.version !== revision || !client.getServerCapabilities()?.tools)
      throw new Error("Unexpected server identity, revision or capabilities");
    report("connect", "Connected");
    await client.ping({ timeout: 10000 });
    report("ping", "Pong");
    const { tools } = await client.listTools({}, { timeout: 10000 });
    if (tools.length !== 1 || tools[0].name !== "deployment_ping") throw new Error("Unexpected tool list");
    report("list", tools[0].name);
    const result = await client.callTool({ name: tools[0].name, arguments: { nonce } }, undefined, { timeout: 10000 });
    if (result.isError) throw new Error("Tool returned an error");
    const data = JSON.parse(result.content[0].text);
    if (data.reply !== "pong" || data.nonce !== nonce || data.revision !== revision) throw new Error("Response did not match this call and commit");
    report("call", "Verified");
    return data;
  } finally {
    await client.close();
  }
}
