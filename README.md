# mcp-reading-list-server

A local-first MCP (Model Context Protocol) server that exposes a personal reading list — books, articles, status, and notes — read from local Markdown files, as context for AI assistants. No API keys, no network, nothing leaves your machine.

Built and maintained by **Asdale Dynamics, LLC** (Indiana). Plain English, step by step, never condescending — the same voice as *The Massive AI Manual* and dylanasdale.github.io.

## What it does

You keep reading notes scattered across Markdown files. This server reads them, parses the frontmatter (title, type, status, author, date, tags) plus the body notes, and exposes the list to AI assistants through two MCP tools:

- `list_reading_list` — list items, filter by status (`to-read`/`reading`/`read`), type (`book`/`article`/`other`), or search query.
- `get_reading_item` — get a single item by id.

It also exposes each item as an MCP resource at `reading-list://item/<id>`.

## Usage

Prerequisites: Node.js 18+ and npm.

### 1. Install dependencies

```bash
npm install
```

### 2. Add your reading list

Put Markdown files in `data/` (or point `READING_LIST_DIR` at another folder). Each file uses YAML frontmatter:

```markdown
---
title: The Massive AI Manual
type: book
status: read
author: Example Press
date: 2026-09-01
tags: [ai, beginner, llm]
---

Your notes go here.
```

Valid `type`: `book`, `article`, `other`. Valid `status`: `to-read`, `reading`, `read`.

### 3. Run the server

```bash
npm start
```

The server speaks stdio and is ready to connect from any MCP client (Claude Desktop, Cursor, etc.).

### 4. Connect an MCP client

Add this to your MCP client config (e.g. Claude Desktop `claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "reading-list": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-reading-list-server/src/index.js"],
      "env": {
        "READING_LIST_DIR": "/absolute/path/to/mcp-reading-list-server/data"
      }
    }
  }
}
```

Replace `/absolute/path/to/mcp-reading-list-server` with the real path on your machine.

### 5. Run the tests

```bash
npm test
```

All tests run offline against `node --test`.

## Example data

The `data/` folder contains sample reading list items (fictional, no personal data) so you can try it out immediately:

- `the-massive-ai-manual.md`
- `local-llm-setup.md`
- `beginners-guide-ai-agents-mcp.md`

## Local-first, no secrets

- Reads only local Markdown files you point it at.
- No network calls, no API keys, no telemetry.
- Nothing is ever sent anywhere. Your reading list stays on your machine.

## License

MIT License. Copyright (c) 2026 Asdale Dynamics, LLC. See LICENSE.

Credit: Built by **Asdale Dynamics, LLC** — beginner-friendly AI education, books, and practical local-first tools.
