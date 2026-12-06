# Ghost MCP Server - Agent Guide

## Project Overview

Ghost MCP Server is a TypeScript-based Model Context Protocol (MCP) server that provides Claude and other LLM interfaces with comprehensive access to Ghost CMS via the Ghost Admin API. It uses JWT authentication through the official `@tryghost/admin-api` SDK.

## Architecture

```
MCP Client (stdio) → MCP Server (server.ts) → Ghost Admin API (JWT/HTTPS)
```

- **Transport:** stdio (not HTTP)
- **Auth:** JWT via `@tryghost/admin-api` using `GHOST_ADMIN_API_KEY` env var
- **Validation:** Zod schemas on all tool inputs
- **Error handling:** `ghostToolHandler` wrapper in `errors.ts` catches and formats all Ghost API errors
- **Dependency injection:** All tool/prompt registration functions accept `GhostApiClient` as a parameter for testability
- **Entry point:** `src/server.ts`

## Source Structure

```
src/
  config.ts        - Environment variable configuration (GHOST_API_URL, GHOST_ADMIN_API_KEY, GHOST_API_VERSION)
  server.ts        - MCP server initialization, tool/resource/prompt registration
  ghostApi.ts      - Ghost Admin API client singleton
  types.ts         - GhostApiClient and ResourceApi interfaces (used for DI and mocking)
  errors.ts        - Error formatting (formatGhostError) and tool handler wrapper (ghostToolHandler)
  models.ts        - TypeScript interfaces (Post, User, Member, Tier, Offer, Newsletter)
  resources.ts     - MCP resource handlers (currently placeholder implementations)
  prompts.ts       - MCP prompt definitions (summarize-post)
  test-helpers.ts  - createMockGhostClient() for unit tests
  tools/
    posts.ts       - Post CRUD (browse, read, add, edit, delete)
    members.ts     - Member CRUD
    users.ts       - User CRUD
    tags.ts        - Tag CRUD
    tiers.ts       - Tier CRUD
    offers.ts      - Offer CRUD
    newsletters.ts - Newsletter CRUD
    invites.ts     - Invite management (browse, add, delete)
    roles.ts       - Role read-only (browse, read)
    webhooks.ts    - Webhook management (add, edit, delete)
    site.ts        - Site info (site_read). Read-only; the deploy smoke test calls it.
```

## Key Patterns

- Each tool module exports a `registerXTools(server, ghostApiClient)` function
- Tool parameters are defined as Zod schemas inline
- Ghost API client is injected via function parameter (not imported directly in tool files)
- All tool handlers are wrapped with `ghostToolHandler()` for error handling
- Tool responses are JSON-stringified Ghost API responses

## Testing

**You must run `npm test` and ensure all tests pass before completing any task.**

- **Framework:** Vitest
- **Run tests:** `npm test` (runs `vitest run`)
- **Test files:** Co-located with source as `*.test.ts`
- **Mock helper:** `src/test-helpers.ts` provides `createMockGhostClient()` — returns a full `GhostApiClient` with vi.fn() stubs on every method
- **Test pattern:** Mock the `McpServer.tool()` method to capture registered handlers, then call them directly with mock client responses
- Tests are excluded from the TypeScript build via `tsconfig.json`

### What's tested
- `errors.test.ts` — Error formatting for Ghost API errors, network errors, edge cases; ghostToolHandler wrapper behavior
- `tools/posts.test.ts` — All 5 post operations, html/lexical source handling, slug/excerpt/tags metadata and tag normalization, error propagation
- `tools/members.test.ts` — All 5 member operations, filters, labels, newsletters
- `tools/tags.test.ts` — Browse, add, delete operations
- `tools/roles.test.ts` — Read-only operations (browse, read)
- `tools/webhooks.test.ts` — Add, edit, delete with required/optional fields
- `prompts.test.ts` — summarize-post prompt including error handling

## Known Issues and TODOs

- `posts_add` and `posts_edit` return the full post, including lexical and html. A long post (about 3,400 words) produced a 60,000-character response that overflowed the client's tool-result limit, though the post was created. Consider returning a compact summary (id, slug, status, url, updated_at) by default. Reported 2026-12-06 while publishing a less(friction) draft.

- Resource handlers in `resources.ts` are all placeholders returning dummy text
- Version in `server.ts` is hardcoded as "1.0.0" instead of reading from package.json
- No rate limiting on API calls
- Webhook `target_url` has no URL validation (potential SSRF vector)

## Development

- Build: `npm run build` (compiles TypeScript to `build/`)
- Test: `npm test` (runs vitest)
- Run: requires `GHOST_API_URL` and `GHOST_ADMIN_API_KEY` environment variables
- Dependencies: `@modelcontextprotocol/sdk`, `@tryghost/admin-api`, `zod`
- Dev dependencies: `typescript`, `vitest`

## Security Considerations

- Admin API key grants full CMS access — treat as a secret
- All user input is type-validated via Zod but not sanitized for content (HTML, XSS)
- Webhook target URLs are not validated against SSRF
- No audit logging of operations performed through MCP

## Deployment (pi-infra)

This fork runs on the Pi as service `publish` in [pi-infra](https://github.com/nspillson/pi-infra), which follows the same contract for every MCP server:

- pi-infra wraps the stdio server with supergateway, installed next to each release outside this package's dependencies. supergateway pulls in a newer MCP SDK that expects zod 4, and mixing it with this server's zod 3 schemas makes `tsc` hang.
- Streamable HTTP on `127.0.0.1:8004/mcp`. supergateway requires `Authorization: Bearer $MCP_AUTH_TOKEN` and leaves `GET /healthz` open.
- `site_read` is the read-only smoke tool. Keep `src/tools/site.ts` free of anything with side effects.
- CI passing on `main` triggers `.github/workflows/deliver.yml`, which needs the `PI_INFRA_TOKEN` secret.
- Secrets (`GHOST_API_URL`, `GHOST_ADMIN_API_KEY`, `MCP_AUTH_TOKEN`) live in `~/.config/ghost-mcp/mcp.env` on the Pi. This repo is public: never commit them.

The OAuth gateway at `https://publish.spillson.com/mcp` lives in pi-infra's `gateway/`.
