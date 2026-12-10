# STATUS

## What was built

`mcp-reading-list-server` — a local-first MCP (Model Context Protocol) server that exposes a personal reading list (books, articles, status, notes) read from local Markdown files as context for AI assistants.

Files:
- `src/parser.js` — Markdown frontmatter parser + reading-list loader/filter.
- `src/index.js` — MCP stdio server exposing `list_reading_list`, `get_reading_item`, and `reading-list://item/<id>` resources.
- `data/*.md` — sample reading list items (fictional, no personal data).
- `test/parser.test.js` — automated tests for list parsing (7 tests).
- `package.json` — Node project, `npm test` runs `node --test`, `npm start` runs the server.
- `LICENSE` — MIT, Copyright (c) 2026 Asdale Dynamics, LLC.
- `README.md` — usage with copy-paste commands, credits Asdale Dynamics, LLC.
- `STATUS.md` — this file.
- `idea.md` — idea record, VERDICT: BUILD.

## How to run it

```bash
# 1. Install dependencies
npm install

# 2. Add Markdown reading-list files to data/ (frontmatter: title, type, status, author, date, tags)

# 3. Run the server (stdio)
npm start

# 4. Run the tests (offline)
npm test

# 5. Connect an MCP client by pointing it at src/index.js,
#    optionally setting READING_LIST_DIR to your Markdown folder.
```

## Verification results

- `npm test`: 7 tests, 7 pass, 0 fail (offline, `node --test`).
- Server starts and loads items from `data/` without errors.
- No `.github/workflows` files added. No secrets, API keys, or personal data in any file.
- LICENSE copyright line is exactly: `Copyright (c) 2026 Asdale Dynamics, LLC`.
- README credits Asdale Dynamics, LLC and includes a Usage section with runnable copy-paste commands.

## Known gaps

- `npm start` prints a startup line to stderr and keeps the stdio transport open; intended for MCP clients, not interactive use.
- Item `id` is slugified from the title, so two items with the same title collide. Use explicit `id` in frontmatter to avoid.
- Frontmatter parser is a small hand-rolled YAML subset (handles scalar values, bracketed tag lists, quoted strings); complex YAML is not supported.
- No file watcher: the server loads the list once at startup; changes to Markdown files require a restart (or set READING_LIST_DIR and restart).
- Sample data is fictional; replace `data/` with your own reading list.
