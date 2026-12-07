// src/tools/posts.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createMockGhostClient } from "../test-helpers";
import { registerPostTools } from "./posts";
import type { GhostApiClient } from "../types";

describe("Post Tools", () => {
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
    registerPostTools(server, client);
  });

  it("registers all 5 post tools", () => {
    expect(server.tool).toHaveBeenCalledTimes(5);
    expect(registeredTools.has("posts_browse")).toBe(true);
    expect(registeredTools.has("posts_read")).toBe(true);
    expect(registeredTools.has("posts_add")).toBe(true);
    expect(registeredTools.has("posts_edit")).toBe(true);
    expect(registeredTools.has("posts_delete")).toBe(true);
  });

  describe("posts_browse", () => {
    it("returns posts as JSON", async () => {
      const mockPosts = [{ id: "1", title: "Hello" }];
      (client.posts.browse as any).mockResolvedValue(mockPosts);

      const handler = registeredTools.get("posts_browse")!;
      const result = await handler({ limit: 10 }, {});

      expect(client.posts.browse).toHaveBeenCalledWith({ limit: 10 });
      expect(result.content[0].text).toBe(JSON.stringify(mockPosts, null, 2));
    });

    it("returns error on failure", async () => {
      (client.posts.browse as any).mockRejectedValue(new Error("Network error"));

      const handler = registeredTools.get("posts_browse")!;
      const result = await handler({}, {});

      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain("Network error");
    });
  });

  describe("posts_read", () => {
    it("reads post by id", async () => {
      const mockPost = { id: "abc", title: "Test Post" };
      (client.posts.read as any).mockResolvedValue(mockPost);

      const handler = registeredTools.get("posts_read")!;
      const result = await handler({ id: "abc" }, {});

      expect(client.posts.read).toHaveBeenCalledWith({ id: "abc" });
      expect(result.content[0].text).toContain("Test Post");
    });

    it("reads post by slug", async () => {
      const mockPost = { id: "abc", title: "Test Post", slug: "test-post" };
      (client.posts.read as any).mockResolvedValue(mockPost);

      const handler = registeredTools.get("posts_read")!;
      await handler({ slug: "test-post" }, {});

      expect(client.posts.read).toHaveBeenCalledWith({ slug: "test-post" });
    });
  });

  describe("posts_add", () => {
    it("creates post with title only", async () => {
      const mockPost = { id: "new", title: "New Post" };
      (client.posts.add as any).mockResolvedValue(mockPost);

      const handler = registeredTools.get("posts_add")!;
      const result = await handler({ title: "New Post" }, {});

      expect(client.posts.add).toHaveBeenCalledWith({ title: "New Post" }, undefined);
      expect(result.content[0].text).toContain("New Post");
    });

    it("passes source: html when html is provided", async () => {
      (client.posts.add as any).mockResolvedValue({ id: "new" });

      const handler = registeredTools.get("posts_add")!;
      await handler({ title: "Post", html: "<p>Content</p>" }, {});

      expect(client.posts.add).toHaveBeenCalledWith(
        { title: "Post", html: "<p>Content</p>" },
        { source: "html" }
      );
    });

    it("does not pass source when using lexical", async () => {
      (client.posts.add as any).mockResolvedValue({ id: "new" });

      const handler = registeredTools.get("posts_add")!;
      await handler({ title: "Post", lexical: "{}" }, {});

      expect(client.posts.add).toHaveBeenCalledWith(
        { title: "Post", lexical: "{}" },
        undefined
      );
    });
  });

  describe("posts_edit", () => {
    it("passes source: html when html is provided", async () => {
      (client.posts.edit as any).mockResolvedValue({ id: "1" });

      const handler = registeredTools.get("posts_edit")!;
      await handler({ id: "1", html: "<p>Updated</p>", updated_at: "2024-01-01" }, {});

      expect(client.posts.edit).toHaveBeenCalledWith(
        { id: "1", html: "<p>Updated</p>", updated_at: "2024-01-01" },
        { source: "html" }
      );
    });
  });

  describe("post metadata (slug, custom_excerpt, tags)", () => {
    it("passes slug and custom_excerpt through on add", async () => {
      (client.posts.add as any).mockResolvedValue({ id: "new" });

      const handler = registeredTools.get("posts_add")!;
      await handler(
        { title: "Is, In, On", slug: "on-the-loop", custom_excerpt: "Three words." },
        {}
      );

      expect(client.posts.add).toHaveBeenCalledWith(
        { title: "Is, In, On", slug: "on-the-loop", custom_excerpt: "Three words." },
        undefined
      );
    });

    it("normalizes string tags to { name } objects on add", async () => {
      (client.posts.add as any).mockResolvedValue({ id: "new" });

      const handler = registeredTools.get("posts_add")!;
      await handler(
        { title: "Post", tags: ["ai", { name: "Agentic Craftsmanship", slug: "agentic-craftsmanship" }] },
        {}
      );

      expect(client.posts.add).toHaveBeenCalledWith(
        {
          title: "Post",
          tags: [{ name: "ai" }, { name: "Agentic Craftsmanship", slug: "agentic-craftsmanship" }],
        },
        undefined
      );
    });

    it("updates slug, excerpt and tags on edit without html", async () => {
      (client.posts.edit as any).mockResolvedValue({ id: "1" });

      const handler = registeredTools.get("posts_edit")!;
      await handler(
        {
          id: "1",
          updated_at: "2026-12-06T04:29:20.000Z",
          slug: "on-the-loop",
          custom_excerpt: "Three words.",
          tags: ["ai"],
        },
        {}
      );

      expect(client.posts.edit).toHaveBeenCalledWith(
        {
          id: "1",
          updated_at: "2026-12-06T04:29:20.000Z",
          slug: "on-the-loop",
          custom_excerpt: "Three words.",
          tags: [{ name: "ai" }],
        },
        undefined
      );
    });

    it("leaves args untouched when no tags are given", async () => {
      (client.posts.edit as any).mockResolvedValue({ id: "1" });

      const handler = registeredTools.get("posts_edit")!;
      await handler({ id: "1", updated_at: "x", slug: "s" }, {});

      expect(client.posts.edit).toHaveBeenCalledWith({ id: "1", updated_at: "x", slug: "s" }, undefined);
    });
  });

  describe("post schema (fields merged from upstream 0.2.0)", () => {
    const shapeOf = (name: string) => {
      const call = (server.tool as any).mock.calls.find((c: any[]) => c[0] === name);
      return z.object(call[1]);
    };

    it.each(["posts_add", "posts_edit"])("%s accepts SEO, social and author fields", (name) => {
      const base = name === "posts_edit" ? { id: "1", updated_at: "2026-01-01T00:00:00.000Z" } : { title: "T" };
      const input = {
        ...base,
        meta_title: "M",
        og_image: "https://example.com/a.png",
        canonical_url: "https://example.com/p",
        featured: true,
        published_at: "2026-01-01T00:00:00.000Z",
        authors: ["a@example.com", { slug: "nate" }],
        tags: ["News", { id: "t1" }, { name: "Dev", slug: "dev" }],
      };
      expect(shapeOf(name).parse(input)).toEqual(input);
    });

    it("keeps the descriptions on slug, custom_excerpt and tags", () => {
      const shape = shapeOf("posts_add").shape as Record<string, z.ZodTypeAny>;
      for (const field of ["slug", "custom_excerpt", "tags"]) {
        expect(shape[field].description, field).toBeTruthy();
      }
    });
  });

  describe("posts_delete", () => {
    it("deletes and returns confirmation", async () => {
      (client.posts.delete as any).mockResolvedValue(undefined);

      const handler = registeredTools.get("posts_delete")!;
      const result = await handler({ id: "123" }, {});

      expect(client.posts.delete).toHaveBeenCalledWith({ id: "123" });
      expect(result.content[0].text).toContain("123");
      expect(result.content[0].text).toContain("deleted");
    });

    it("returns error when delete fails", async () => {
      const error: any = new Error("Not found");
      error.response = {
        status: 404,
        data: { errors: [{ message: "Post not found", type: "NotFoundError" }] },
      };
      (client.posts.delete as any).mockRejectedValue(error);

      const handler = registeredTools.get("posts_delete")!;
      const result = await handler({ id: "bad-id" }, {});

      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain("404");
    });
  });
});
