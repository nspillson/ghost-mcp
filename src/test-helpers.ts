// src/test-helpers.ts
import { vi } from "vitest";
import { GhostApiClient, ResourceApi } from "./types";

function createMockResourceApi(): ResourceApi {
  return {
    browse: vi.fn(),
    read: vi.fn(),
    add: vi.fn(),
    edit: vi.fn(),
    delete: vi.fn(),
  };
}

export function createMockGhostClient(): GhostApiClient {
  return {
    posts: createMockResourceApi(),
    members: createMockResourceApi(),
    users: createMockResourceApi(),
    tags: createMockResourceApi(),
    tiers: createMockResourceApi(),
    offers: createMockResourceApi(),
    newsletters: createMockResourceApi(),
    invites: createMockResourceApi(),
    roles: createMockResourceApi(),
    webhooks: createMockResourceApi(),
    site: { read: vi.fn() },
  };
}
