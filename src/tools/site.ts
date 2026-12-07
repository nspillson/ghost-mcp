// src/tools/site.ts
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { GhostApiClient } from "../types";
import { ghostToolHandler } from "../errors";

// Read-only. pi-infra calls site_read after every deploy and on a schedule as the smoke test,
// so this file must never register a tool with side effects.
export function registerSiteTools(server: McpServer, ghostApiClient: GhostApiClient) {
  server.tool(
    "site_read",
    {},
    ghostToolHandler(async (_args, _extra) => {
      const site = await ghostApiClient.site.read();
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(site, null, 2),
          },
        ],
      };
    })
  );
}
