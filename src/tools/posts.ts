// src/tools/posts.ts
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { GhostApiClient } from "../types";
import { ghostToolHandler } from "../errors";

// Parameter schemas as ZodRawShape (object literals)
const browseParams = {
  filter: z.string().optional(),
  limit: z.number().optional(),
  page: z.number().optional(),
  order: z.string().optional(),
};
const readParams = {
  id: z.string().optional(),
  slug: z.string().optional(),
};
// Tags can be given as plain names or as { name, slug } objects. Ghost creates
// any tag that doesn't exist yet.
const tagInput = z.union([
  z.string(),
  z.object({ name: z.string(), slug: z.string().optional() }),
]);

// Post metadata shared by add and edit.
const metadataParams = {
  slug: z.string().optional().describe("URL slug, e.g. 'on-the-loop'. Ghost generates one from the title if omitted."),
  custom_excerpt: z.string().optional().describe("Excerpt shown in post cards, feeds and meta descriptions."),
  tags: z
    .array(tagInput)
    .optional()
    .describe("Tag names or { name, slug } objects. On edit, this replaces the post's full tag list."),
};

const addParams = {
  title: z.string(),
  html: z.string().optional(),
  lexical: z.string().optional(),
  status: z.string().optional(),
  ...metadataParams,
};
const editParams = {
  id: z.string(),
  title: z.string().optional(),
  html: z.string().optional(),
  lexical: z.string().optional(),
  status: z.string().optional(),
  ...metadataParams,
  updated_at: z.string(),
};
const deleteParams = {
  id: z.string(),
};

type TagInput = z.infer<typeof tagInput>;

// Ghost's Admin API expects tag objects; accept bare names for convenience.
function normalizeTags<T extends { tags?: TagInput[] }>(args: T): T {
  if (!args.tags) return args;
  return {
    ...args,
    tags: args.tags.map((tag) => (typeof tag === "string" ? { name: tag } : tag)),
  };
}

export function registerPostTools(server: McpServer, ghostApiClient: GhostApiClient) {
  // Browse posts
  server.tool(
    "posts_browse",
    browseParams,
    ghostToolHandler(async (args, _extra) => {
      const posts = await ghostApiClient.posts.browse(args);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(posts, null, 2),
          },
        ],
      };
    })
  );

  // Read post
  server.tool(
    "posts_read",
    readParams,
    ghostToolHandler(async (args, _extra) => {
      const post = await ghostApiClient.posts.read(args);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(post, null, 2),
          },
        ],
      };
    })
  );

  // Add post
  server.tool(
    "posts_add",
    addParams,
    ghostToolHandler(async (args, _extra) => {
      // If html is present, use source: "html" to ensure Ghost uses the html content
      const options = args.html ? { source: "html" } : undefined;
      const post = await ghostApiClient.posts.add(normalizeTags(args), options);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(post, null, 2),
          },
        ],
      };
    })
  );

  // Edit post
  server.tool(
    "posts_edit",
    editParams,
    ghostToolHandler(async (args, _extra) => {
      // If html is present, use source: "html" to ensure Ghost uses the html content for updates
      const options = args.html ? { source: "html" } : undefined;
      const post = await ghostApiClient.posts.edit(normalizeTags(args), options);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(post, null, 2),
          },
        ],
      };
    })
  );

  // Delete post
  server.tool(
    "posts_delete",
    deleteParams,
    ghostToolHandler(async (args, _extra) => {
      await ghostApiClient.posts.delete(args);
      return {
        content: [
          {
            type: "text",
            text: `Post with id ${args.id} deleted.`,
          },
        ],
      };
    })
  );
}