// src/tools/roles.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createMockGhostClient } from "../test-helpers";
import { registerRoleTools } from "./roles";
import type { GhostApiClient } from "../types";

describe("Role Tools", () => {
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
    registerRoleTools(server, client);
  });

  it("registers only browse and read (no write operations)", () => {
    expect(server.tool).toHaveBeenCalledTimes(2);
    expect(registeredTools.has("roles_browse")).toBe(true);
    expect(registeredTools.has("roles_read")).toBe(true);
  });

  describe("roles_browse", () => {
    it("returns roles", async () => {
      const mockRoles = [{ id: "r1", name: "Admin" }, { id: "r2", name: "Editor" }];
      (client.roles.browse as any).mockResolvedValue(mockRoles);

      const handler = registeredTools.get("roles_browse")!;
      const result = await handler({}, {});

      expect(result.content[0].text).toContain("Admin");
      expect(result.content[0].text).toContain("Editor");
    });
  });

  describe("roles_read", () => {
    it("reads role by id", async () => {
      (client.roles.read as any).mockResolvedValue({ id: "r1", name: "Admin" });

      const handler = registeredTools.get("roles_read")!;
      const result = await handler({ id: "r1" }, {});

      expect(client.roles.read).toHaveBeenCalledWith({ id: "r1" });
      expect(result.content[0].text).toContain("Admin");
    });
  });
});
