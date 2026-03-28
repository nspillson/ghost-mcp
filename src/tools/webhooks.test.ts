// src/tools/webhooks.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createMockGhostClient } from "../test-helpers";
import { registerWebhookTools } from "./webhooks";
import type { GhostApiClient } from "../types";

describe("Webhook Tools", () => {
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
    registerWebhookTools(server, client);
  });

  it("registers all 3 webhook tools", () => {
    expect(server.tool).toHaveBeenCalledTimes(3);
    expect(registeredTools.has("webhooks_add")).toBe(true);
    expect(registeredTools.has("webhooks_edit")).toBe(true);
    expect(registeredTools.has("webhooks_delete")).toBe(true);
  });

  describe("webhooks_add", () => {
    it("creates webhook with required fields", async () => {
      const args = { event: "post.published", target_url: "https://example.com/hook" };
      (client.webhooks.add as any).mockResolvedValue({ id: "wh1", ...args });

      const handler = registeredTools.get("webhooks_add")!;
      const result = await handler(args, {});

      expect(client.webhooks.add).toHaveBeenCalledWith(args);
      expect(result.content[0].text).toContain("post.published");
    });

    it("creates webhook with optional fields", async () => {
      const args = {
        event: "member.added",
        target_url: "https://example.com/hook",
        name: "My Hook",
        secret: "s3cret",
      };
      (client.webhooks.add as any).mockResolvedValue({ id: "wh2", ...args });

      const handler = registeredTools.get("webhooks_add")!;
      const result = await handler(args, {});

      expect(client.webhooks.add).toHaveBeenCalledWith(args);
      expect(result.content[0].text).toContain("My Hook");
    });
  });

  describe("webhooks_edit", () => {
    it("updates webhook", async () => {
      const args = { id: "wh1", name: "Updated Hook" };
      (client.webhooks.edit as any).mockResolvedValue(args);

      const handler = registeredTools.get("webhooks_edit")!;
      const result = await handler(args, {});

      expect(client.webhooks.edit).toHaveBeenCalledWith(args);
      expect(result.content[0].text).toContain("Updated Hook");
    });
  });

  describe("webhooks_delete", () => {
    it("deletes and returns confirmation", async () => {
      (client.webhooks.delete as any).mockResolvedValue(undefined);

      const handler = registeredTools.get("webhooks_delete")!;
      const result = await handler({ id: "wh1" }, {});

      expect(client.webhooks.delete).toHaveBeenCalledWith({ id: "wh1" });
      expect(result.content[0].text).toContain("wh1");
      expect(result.content[0].text).toContain("deleted");
    });
  });
});
