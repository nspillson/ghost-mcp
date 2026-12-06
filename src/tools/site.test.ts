// src/tools/site.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createMockGhostClient } from "../test-helpers";
import { registerSiteTools } from "./site";
import type { GhostApiClient } from "../types";

describe("Site Tools", () => {
  let server: McpServer;
  let client: GhostApiClient;
  let registeredTools: Map<string, Function>;

  beforeEach(() => {
    registeredTools = new Map();
    server = {
      tool: vi.fn((name: string, _params: any, handler: Function) => {
        registeredTools.set(name, handler);
      }),
    } as any;
    client = createMockGhostClient();
    registerSiteTools(server, client);
  });

  it("registers only site_read (read-only, safe for smoke tests)", () => {
    expect(server.tool).toHaveBeenCalledTimes(1);
    expect(registeredTools.has("site_read")).toBe(true);
  });

  it("returns the site's title, url and version", async () => {
    (client.site.read as any).mockResolvedValue({
      title: "Less Friction",
      url: "https://lessfriction.dev/",
      version: "6.3",
    });

    const result = await registeredTools.get("site_read")!({}, {});

    expect(client.site.read).toHaveBeenCalledTimes(1);
    expect(result.content[0].text).toContain("Less Friction");
    expect(result.content[0].text).toContain("https://lessfriction.dev/");
    expect(result.isError).toBeFalsy();
  });

  it("reports a Ghost failure as a tool error", async () => {
    (client.site.read as any).mockRejectedValue(new Error("Ghost is down"));

    const result = await registeredTools.get("site_read")!({}, {});

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("Ghost is down");
  });
});
