# GitHub to Cloudflare MCP test

The test branch deploys a stateless MCP server and a small browser client. This is separate from the chat app on main. No AI calls, app credentials, or customer data are involved.

Run `npm ci`, then `CF_PAGES_COMMIT_SHA=$(git rev-parse HEAD) node smoke/build.mjs` from the repository root. The repository lockfile pins the MCP SDK, esbuild and Miniflare through the app's dependencies.

The build runs the original ChatAgent in a local Workers runtime. Its outbound HTTP requests go only to the candidate MCP Worker. The check verifies tool discovery, an exact nonce and revision match, and disconnection. A failure stops publication. Only `dist/mcp-test` is published. The agent fixture and chat UI stay out of that directory.

After publication, open the project's home page and run the test. The browser connects to `/mcp` with the MCP client SDK and checks the server identity, protocol ping, tool list, and a fresh `deployment_ping` response. Compare the displayed commit with the branch head. Only the test branch is configured for automatic publication.
