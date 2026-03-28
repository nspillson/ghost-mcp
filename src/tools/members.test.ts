// src/tools/members.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createMockGhostClient } from "../test-helpers";
import { registerMemberTools } from "./members";
import type { GhostApiClient } from "../types";

describe("Member Tools", () => {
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
    registerMemberTools(server, client);
  });

  it("registers all 5 member tools", () => {
    expect(server.tool).toHaveBeenCalledTimes(5);
    expect(registeredTools.has("members_browse")).toBe(true);
    expect(registeredTools.has("members_read")).toBe(true);
    expect(registeredTools.has("members_add")).toBe(true);
    expect(registeredTools.has("members_edit")).toBe(true);
    expect(registeredTools.has("members_delete")).toBe(true);
  });

  describe("members_browse", () => {
    it("passes filter and pagination args", async () => {
      const mockMembers = [{ id: "m1", email: "test@example.com" }];
      (client.members.browse as any).mockResolvedValue(mockMembers);

      const handler = registeredTools.get("members_browse")!;
      const result = await handler({ filter: "status:free", limit: 5 }, {});

      expect(client.members.browse).toHaveBeenCalledWith({ filter: "status:free", limit: 5 });
      expect(result.content[0].text).toContain("test@example.com");
    });
  });

  describe("members_read", () => {
    it("reads by email", async () => {
      const mock = { id: "m1", email: "user@test.com", name: "User" };
      (client.members.read as any).mockResolvedValue(mock);

      const handler = registeredTools.get("members_read")!;
      const result = await handler({ email: "user@test.com" }, {});

      expect(client.members.read).toHaveBeenCalledWith({ email: "user@test.com" });
      expect(result.content[0].text).toContain("User");
    });
  });

  describe("members_add", () => {
    it("creates member with labels and newsletters", async () => {
      const args = {
        email: "new@test.com",
        name: "New User",
        labels: [{ name: "VIP" }],
        newsletters: [{ id: "nl-1" }],
      };
      (client.members.add as any).mockResolvedValue({ id: "m2", ...args });

      const handler = registeredTools.get("members_add")!;
      const result = await handler(args, {});

      expect(client.members.add).toHaveBeenCalledWith(args);
      expect(result.content[0].text).toContain("new@test.com");
    });
  });

  describe("members_edit", () => {
    it("updates member fields", async () => {
      (client.members.edit as any).mockResolvedValue({ id: "m1", name: "Updated" });

      const handler = registeredTools.get("members_edit")!;
      const result = await handler({ id: "m1", name: "Updated" }, {});

      expect(client.members.edit).toHaveBeenCalledWith({ id: "m1", name: "Updated" });
      expect(result.content[0].text).toContain("Updated");
    });
  });

  describe("members_delete", () => {
    it("deletes and returns confirmation", async () => {
      (client.members.delete as any).mockResolvedValue(undefined);

      const handler = registeredTools.get("members_delete")!;
      const result = await handler({ id: "m1" }, {});

      expect(client.members.delete).toHaveBeenCalledWith({ id: "m1" });
      expect(result.content[0].text).toContain("m1");
      expect(result.content[0].text).toContain("deleted");
    });
  });
});
