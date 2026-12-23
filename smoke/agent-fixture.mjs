// Test-only entry point for Miniflare. Never included in the public output.
import { getAgentByName } from "agents";
import { ChatAgent as Starter } from "../src/server.ts";

export class ChatAgent extends Starter {
  async checkTool(url, nonce) {
    const { id } = await this.addServer("Deployment check", url);
    try {
      await this.mcp.waitForConnections({ timeout: 10000 });
      const tools = Object.entries(this.mcp.getAITools());
      if (tools.length !== 1 || !tools[0][0].endsWith("_deployment_ping"))
        throw new Error("Agent failed to discover the expected MCP tool");
      const result = await tools[0][1].execute({ nonce });
      return JSON.parse(result.content[0].text);
    } finally {
      await this.removeServer(id);
      if (Object.keys(this.mcp.getAITools()).length) throw new Error("Agent failed to disconnect");
    }
  }
}

export default {
  async fetch(request, env) {
    const agent = await getAgentByName(env.ChatAgent, "integration-test");
    const { endpoint, nonce } = await request.json();
    return Response.json(await agent.checkTool(endpoint, nonce));
  }
};
