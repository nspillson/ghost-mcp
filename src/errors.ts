// src/errors.ts

interface GhostErrorDetail {
  message?: string;
  context?: string;
  type?: string;
}

export function formatGhostError(error: unknown): string {
  if (error instanceof Error) {
    // Axios/Ghost API errors with response data
    const err = error as any;
    if (err.response?.data?.errors) {
      const ghErrors = err.response.data.errors as GhostErrorDetail[];
      const status = err.response.status;
      const details = ghErrors
        .map((e) => {
          let msg = e.message || "Unknown error";
          if (e.context) msg += ` — ${e.context}`;
          if (e.type) msg += ` (${e.type})`;
          return msg;
        })
        .join("\n");
      return `Ghost API error (HTTP ${status}):\n${details}`;
    }

    // Network errors (ECONNREFUSED, ENOTFOUND, etc.)
    if (err.code === "ECONNREFUSED") {
      return `Cannot connect to Ghost at ${err.config?.url || "configured URL"} — is the server running?`;
    }
    if (err.code === "ENOTFOUND") {
      return `DNS lookup failed for Ghost API — check GHOST_API_URL is correct`;
    }
    if (err.code === "ETIMEDOUT" || err.code === "ECONNABORTED") {
      return `Ghost API request timed out — the server may be slow or unreachable`;
    }

    // Ghost SDK sometimes throws plain errors with a message
    return `Ghost API error: ${error.message}`;
  }

  return `Unexpected error: ${String(error)}`;
}

export function ghostToolHandler<T>(
  fn: (args: T, extra: any) => Promise<{ content: Array<{ type: "text"; text: string }> }>
) {
  return async (args: T, extra: any) => {
    try {
      return await fn(args, extra);
    } catch (error) {
      return {
        content: [{ type: "text" as const, text: formatGhostError(error) }],
        isError: true,
      };
    }
  };
}
