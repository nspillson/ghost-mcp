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
// Shared mutable post fields — accepted by both posts_add and posts_edit.
// Mirrors the Ghost Admin API post resource:
// https://ghost.org/docs/admin-api/#the-post-object
// Tags can be given as plain names or as objects. Ghost creates any tag that
// doesn't exist yet.
const tagRef = z.union([
  z.string(),
  z.object({
    id: z.string().optional(),
    slug: z.string().optional(),
    name: z.string().optional(),
  }),
]);
const authorRef = z.union([
  z.string(),
  z.object({
    id: z.string().optional(),
    slug: z.string().optional(),
    email: z.string().optional(),
  }),
]);
const postMutableFields = {
  html: z.string().optional(),
  lexical: z.string().optional(),
  status: z.string().optional(),
  slug: z.string().optional().describe("URL slug, e.g. 'on-the-loop'. Ghost generates one from the title if omitted."),
  visibility: z.string().optional(),
  featured: z.boolean().optional(),
  email_only: z.boolean().optional(),
  published_at: z.string().optional(),
  custom_excerpt: z.string().optional().describe("Excerpt shown in post cards, feeds and meta descriptions."),
  feature_image: z.string().optional(),
  feature_image_alt: z.string().optional(),
  feature_image_caption: z.string().optional(),
  meta_title: z.string().optional(),
  meta_description: z.string().optional(),
  og_title: z.string().optional(),
  og_description: z.string().optional(),
  og_image: z.string().optional(),
  twitter_title: z.string().optional(),
  twitter_description: z.string().optional(),
  twitter_image: z.string().optional(),
  codeinjection_head: z.string().optional(),
  codeinjection_foot: z.string().optional(),
  canonical_url: z.string().optional(),
  tags: z
    .array(tagRef)
    .optional()
    .describe("Tag names or { id, slug, name } objects. On edit, this replaces the post's full tag list."),
  authors: z.array(authorRef).optional(),
};
const addParams = {
  title: z.string(),
  ...postMutableFields,
};
const editParams = {
  id: z.string(),
  updated_at: z.string(),
  title: z.string().optional(),
  ...postMutableFields,
};
const deleteParams = {
  id: z.string(),
};

type TagInput = z.infer<typeof tagRef>;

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