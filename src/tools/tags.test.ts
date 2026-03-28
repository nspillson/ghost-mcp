// src/tools/tags.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createMockGhostClient } from "../test-helpers";
import { registerTagTools } from "./tags";
import type { GhostApiClient } from "../types";

describe("Tag Tools", () => {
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
    registerTagTools(server, client);
  });

  it("registers all 5 tag tools", () => {
    expect(server.tool).toHaveBeenCalledTimes(5);
  });

  describe("tags_browse", () => {
    it("returns tags as JSON", async () => {
      const mockTags = [{ id: "t1", name: "News" }];
      (client.tags.browse as any).mockResolvedValue(mockTags);

      const handler = registeredTools.get("tags_browse")!;
      const result = await handler({}, {});

      expect(result.content[0].text).toContain("News");
    });
  });

  describe("tags_add", () => {
    it("creates tag", async () => {
      (client.tags.add as any).mockResolvedValue({ id: "t2", name: "Tech", slug: "tech" });

      const handler = registeredTools.get("tags_add")!;
      const result = await handler({ name: "Tech" }, {});

      expect(client.tags.add).toHaveBeenCalledWith({ name: "Tech" });
      expect(result.content[0].text).toContain("Tech");
    });
  });

  describe("tags_delete", () => {
    it("deletes tag", async () => {
      (client.tags.delete as any).mockResolvedValue(undefined);

      const handler = registeredTools.get("tags_delete")!;
      const result = await handler({ id: "t1" }, {});

      expect(result.content[0].text).toContain("t1");
    });
  });
});
