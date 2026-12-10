import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { loadReadingList, findItemById, filterItems } from './parser.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_READING_LIST_DIR = join(__dirname, '..', 'data');
const READING_LIST_DIR = process.env.READING_LIST_DIR || DEFAULT_READING_LIST_DIR;

const ListReadingListArgs = z.object({
  status: z.enum(['to-read', 'reading', 'read']).optional(),
  type: z.enum(['book', 'article', 'other']).optional(),
  query: z.string().optional(),
});

const GetReadingItemArgs = z.object({
  id: z.string(),
});

let items = loadReadingList(READING_LIST_DIR);

function reload() {
  items = loadReadingList(READING_LIST_DIR);
}

const server = new Server(
  {
    name: 'mcp-reading-list-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'list_reading_list',
      description: 'List reading list items (books, articles) with optional status/type/query filters.',
      inputSchema: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: ['to-read', 'reading', 'read'], description: 'Filter by reading status' },
          type: { type: 'string', enum: ['book', 'article', 'other'], description: 'Filter by item type' },
          query: { type: 'string', description: 'Search title, author, notes, and tags' },
        },
        additionalProperties: false,
      },
    },
    {
      name: 'get_reading_item',
      description: 'Get a single reading list item by id.',
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Item id (slug)' },
        },
        required: ['id'],
        additionalProperties: false,
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === 'list_reading_list') {
    const parsed = ListReadingListArgs.safeParse(args ?? {});
    if (!parsed.success) {
      return { isError: true, content: [{ type: 'text', text: `Invalid arguments: ${parsed.error.message}` }] };
    }
    const results = filterItems(items, parsed.data);
    return {
      content: [{ type: 'text', text: JSON.stringify(results, null, 2) }],
    };
  }

  if (name === 'get_reading_item') {
    const parsed = GetReadingItemArgs.safeParse(args ?? {});
    if (!parsed.success) {
      return { isError: true, content: [{ type: 'text', text: `Invalid arguments: ${parsed.error.message}` }] };
    }
    const item = findItemById(items, parsed.data.id);
    if (!item) {
      return { isError: true, content: [{ type: 'text', text: `No reading list item with id "${parsed.data.id}"` }] };
    }
    return { content: [{ type: 'text', text: JSON.stringify(item, null, 2) }] };
  }

  return { isError: true, content: [{ type: 'text', text: `Unknown tool: ${name}` }] };
});

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: items.map((item) => ({
    uri: `reading-list://item/${encodeURIComponent(item.id)}`,
    name: item.title,
    description: `${item.type} \u2022 ${item.status}`,
    mimeType: 'application/json',
  })),
}));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;
  const match = uri.match(/^reading-list:\/\/item\/(.+)$/);
  if (!match) {
    return { contents: [] };
  }
  const id = decodeURIComponent(match[1]);
  const item = findItemById(items, id);
  if (!item) {
    return { contents: [] };
  }
  return {
    contents: [
      {
        uri,
        mimeType: 'application/json',
        text: JSON.stringify(item, null, 2),
      },
    ],
  };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  reload();
  // eslint-disable-next-line no-console
  console.error(`mcp-reading-list-server: loaded ${items.length} items from ${READING_LIST_DIR}`);
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('mcp-reading-list-server fatal:', error);
  process.exit(1);
});
