import { describe, it, expect } from "vitest";

describe("ghostApi", () => {
  it("should import @tryghost/admin-api without crashing", async () => {
    // This test verifies that the admin-api module and its dependency chain
    // (jsonwebtoken -> jwa -> buffer-equal-constant-time) can be loaded
    // without errors on the current Node.js version.
    const module = await import("@tryghost/admin-api");
    expect(module).toBeDefined();
  });

  it("should be able to construct a GhostAdminAPI client", async () => {
    const { default: GhostAdminAPI } = await import("@tryghost/admin-api");
    const client = new GhostAdminAPI({
      url: "https://example.ghost.io",
      key: "0000000000000000000000000000:0000000000000000000000000000000000000000000000000000000000000000",
      version: "v5.0",
    });
    expect(client).toBeDefined();
    expect(client.posts).toBeDefined();
  });
});
