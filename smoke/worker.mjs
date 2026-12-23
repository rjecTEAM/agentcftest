import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/mcp") return env.ASSETS.fetch(request);
    const origin = request.headers.get("origin");
    if (origin && origin !== url.origin) return new Response(null, { status: 403 });
    if (request.method !== "POST") {
      return new Response(null, { status: 405, headers: { Allow: "POST" } });
    }
    if (Number(request.headers.get("content-length")) > 16384) {
      return new Response(null, { status: 413 });
    }
    const server = new McpServer({ name: "agentcftest", version: REVISION });
    server.registerTool("deployment_ping", {
      description: "Return this deployment's Git revision and the supplied test UUID.",
      inputSchema: { nonce: z.string().uuid() },
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false }
    }, async ({ nonce }) => ({
      content: [{ type: "text", text: JSON.stringify({ reply: "pong", nonce, revision: REVISION }) }]
    }));
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined, enableJsonResponse: true
    });
    await server.connect(transport);
    try {
      return await transport.handleRequest(request);
    } finally {
      await server.close();
    }
  }
};
