// src/errors.test.ts
import { describe, it, expect } from "vitest";
import { formatGhostError, ghostToolHandler } from "./errors";

describe("formatGhostError", () => {
  it("formats Ghost API errors with response data", () => {
    const error: any = new Error("Request failed");
    error.response = {
      status: 404,
      data: {
        errors: [
          {
            message: "Resource not found",
            context: "Post not found.",
            type: "NotFoundError",
          },
        ],
      },
    };

    const result = formatGhostError(error);
    expect(result).toContain("Ghost API error (HTTP 404)");
    expect(result).toContain("Resource not found");
    expect(result).toContain("Post not found.");
    expect(result).toContain("NotFoundError");
  });

  it("formats multiple Ghost API errors", () => {
    const error: any = new Error("Validation failed");
    error.response = {
      status: 422,
      data: {
        errors: [
          { message: "Title is required", type: "ValidationError" },
          { message: "Slug is too long", type: "ValidationError" },
        ],
      },
    };

    const result = formatGhostError(error);
    expect(result).toContain("HTTP 422");
    expect(result).toContain("Title is required");
    expect(result).toContain("Slug is too long");
  });

  it("formats ECONNREFUSED errors", () => {
    const error: any = new Error("connect ECONNREFUSED");
    error.code = "ECONNREFUSED";
    error.config = { url: "https://myblog.com" };

    const result = formatGhostError(error);
    expect(result).toContain("Cannot connect to Ghost");
    expect(result).toContain("is the server running?");
  });

  it("formats ENOTFOUND errors", () => {
    const error: any = new Error("getaddrinfo ENOTFOUND");
    error.code = "ENOTFOUND";

    const result = formatGhostError(error);
    expect(result).toContain("DNS lookup failed");
    expect(result).toContain("GHOST_API_URL");
  });

  it("formats ETIMEDOUT errors", () => {
    const error: any = new Error("timeout");
    error.code = "ETIMEDOUT";

    const result = formatGhostError(error);
    expect(result).toContain("timed out");
  });

  it("formats ECONNABORTED errors", () => {
    const error: any = new Error("aborted");
    error.code = "ECONNABORTED";

    const result = formatGhostError(error);
    expect(result).toContain("timed out");
  });

  it("formats plain Error objects", () => {
    const result = formatGhostError(new Error("Something went wrong"));
    expect(result).toBe("Ghost API error: Something went wrong");
  });

  it("formats non-Error values", () => {
    const result = formatGhostError("string error");
    expect(result).toBe("Unexpected error: string error");
  });

  it("formats null/undefined", () => {
    expect(formatGhostError(null)).toBe("Unexpected error: null");
    expect(formatGhostError(undefined)).toBe("Unexpected error: undefined");
  });

  it("handles Ghost errors with missing fields", () => {
    const error: any = new Error("fail");
    error.response = {
      status: 500,
      data: {
        errors: [{ message: undefined, context: undefined, type: undefined }],
      },
    };

    const result = formatGhostError(error);
    expect(result).toContain("HTTP 500");
    expect(result).toContain("Unknown error");
  });
});

describe("ghostToolHandler", () => {
  it("passes through successful results", async () => {
    const handler = ghostToolHandler(async () => ({
      content: [{ type: "text" as const, text: "success" }],
    }));

    const result = await handler({}, {});
    expect(result.content[0].text).toBe("success");
    expect(result).not.toHaveProperty("isError");
  });

  it("catches errors and returns isError response", async () => {
    const handler = ghostToolHandler(async () => {
      throw new Error("API is down");
    });

    const result = await handler({}, {});
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("API is down");
  });

  it("passes args and extra through to the handler", async () => {
    const handler = ghostToolHandler(async (args: any, extra: any) => ({
      content: [{ type: "text" as const, text: `${args.id}-${extra.ctx}` }],
    }));

    const result = await handler({ id: "123" }, { ctx: "test" });
    expect(result.content[0].text).toBe("123-test");
  });

  it("formats Ghost API errors in the response", async () => {
    const handler = ghostToolHandler(async () => {
      const error: any = new Error("fail");
      error.response = {
        status: 401,
        data: { errors: [{ message: "Invalid token", type: "UnauthorizedError" }] },
      };
      throw error;
    });

    const result = await handler({}, {});
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("HTTP 401");
    expect(result.content[0].text).toContain("Invalid token");
  });
});
