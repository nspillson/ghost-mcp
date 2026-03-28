// src/prompts.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createMockGhostClient } from "./test-helpers";
import { registerPrompts } from "./prompts";
import type { GhostApiClient } from "./types";

describe("Prompts", () => {
  let server: McpServer;
  let client: GhostApiClient;
  let registeredPrompts: Map<string, Function>;

  beforeEach(() => {
    registeredPrompts = new Map();
    server = {
      prompt: vi.fn((name: string, _params: any, handler: Function) => {
        registeredPrompts.set(name, handler);
      }),
    } as any;
    client = createMockGhostClient();
    registerPrompts(server, client);
  });

  it("registers the summarize-post prompt", () => {
    expect(server.prompt).toHaveBeenCalledTimes(1);
    expect(registeredPrompts.has("summarize-post")).toBe(true);
  });

  describe("summarize-post", () => {
    it("fetches post and returns summary prompt", async () => {
      (client.posts.read as any).mockResolvedValue({
        title: "My Great Post",
        excerpt: "A short excerpt",
        html: "<p>This is the full content of the post which is quite long...</p>",
      });

      const handler = registeredPrompts.get("summarize-post")!;
      const result = await handler({ postId: "post-1" });

      expect(client.posts.read).toHaveBeenCalledWith({ id: "post-1" });
      expect(result.messages).toHaveLength(1);
      expect(result.messages[0].role).toBe("user");
      expect(result.messages[0].content.text).toContain("My Great Post");
      expect(result.messages[0].content.text).toContain("A short excerpt");
      expect(result.messages[0].content.text).toContain("Summarize");
    });

    it("handles missing fields gracefully", async () => {
      (client.posts.read as any).mockResolvedValue({});

      const handler = registeredPrompts.get("summarize-post")!;
      const result = await handler({ postId: "post-2" });

      expect(result.messages[0].content.text).toContain("Title:");
    });

    it("returns error message on API failure", async () => {
      const error: any = new Error("fail");
      error.response = {
        status: 404,
        data: { errors: [{ message: "Post not found", type: "NotFoundError" }] },
      };
      (client.posts.read as any).mockRejectedValue(error);

      const handler = registeredPrompts.get("summarize-post")!;
      const result = await handler({ postId: "bad-id" });

      expect(result.messages[0].content.text).toContain("Error fetching post");
      expect(result.messages[0].content.text).toContain("404");
    });
  });
});
