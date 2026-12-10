import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, basename, extname } from 'node:path';

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;

const VALID_TYPES = new Set(['book', 'article', 'other']);
const VALID_STATUSES = new Set(['to-read', 'reading', 'read']);

export function parseFrontmatter(content) {
  const match = content.match(FRONTMATTER_RE);
  if (!match) {
    return { data: {}, body: content };
  }
  const raw = match[1];
  const body = match[2];
  const data = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colon = trimmed.indexOf(':');
    if (colon === -1) continue;
    const key = trimmed.slice(0, colon).trim();
    let value = trimmed.slice(colon + 1).trim();
    if ((value.startsWith('[') && value.endsWith(']'))) {
      const inner = value.slice(1, -1).trim();
      value = inner ? inner.split(',').map((v) => v.trim().replace(/^"|"$|^'|'$/g, '')) : [];
    } else if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    data[key] = value;
  }
  return { data, body };
}

function slugify(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    || 'untitled';
}

export function parseItem(filePath, content) {
  const { data, body } = parseFrontmatter(content);
  const title = data.title || basename(filePath, extname(filePath));
  const type = VALID_TYPES.has(data.type) ? data.type : 'other';
  const status = VALID_STATUSES.has(data.status) ? data.status : 'to-read';
  const tags = Array.isArray(data.tags) ? data.tags : (data.tags ? String(data.tags).split(',').map((t) => t.trim()).filter(Boolean) : []);
  const id = data.id || slugify(title);
  return {
    id,
    title: String(title),
    type,
    status,
    author: data.author ? String(data.author) : undefined,
    date: data.date ? String(data.date) : undefined,
    tags,
    notes: body.trim(),
    file: filePath,
  };
}

export function loadReadingList(dir) {
  const items = [];
  function walk(directory) {
    let entries;
    try {
      entries = readdirSync(directory, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = join(directory, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (entry.isFile() && extname(entry.name).toLowerCase() === '.md') {
        try {
          const content = readFileSync(full, 'utf8');
          items.push(parseItem(full, content));
        } catch {
          // skip unreadable files
        }
      }
    }
  }
  walk(dir);
  items.sort((a, b) => a.title.localeCompare(b.title));
  return items;
}

export function findItemById(items, id) {
  return items.find((item) => item.id === id) || null;
}

export function filterItems(items, { status, type, query } = {}) {
  return items.filter((item) => {
    if (status && item.status !== status) return false;
    if (type && item.type !== type) return false;
    if (query) {
      const q = query.toLowerCase();
      const haystack = [item.id, item.title, item.author, item.notes, item.tags.join(' ')].join(' ').toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}
