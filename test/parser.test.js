import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { parseFrontmatter, parseItem, loadReadingList, findItemById, filterItems } from '../src/parser.js';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');

function dirname(p) {
  return p.slice(0, p.lastIndexOf('/'));
}

test('parseFrontmatter extracts YAML-like frontmatter and body', () => {
  const content = '---\ntitle: Hello World\nstatus: read\ntags: [a, b]\n---\n\nThis is the body.\n';
  const { data, body } = parseFrontmatter(content);
  assert.equal(data.title, 'Hello World');
  assert.equal(data.status, 'read');
  assert.deepEqual(data.tags, ['a', 'b']);
  assert.equal(body.trim(), 'This is the body.');
});

test('parseFrontmatter returns empty data when no frontmatter', () => {
  const { data, body } = parseFrontmatter('Just a plain markdown file.');
  assert.deepEqual(data, {});
  assert.equal(body, 'Just a plain markdown file.');
});

test('parseItem builds a reading item from a markdown file', () => {
  const item = parseItem('data/the-massive-ai-manual.md', '---\ntitle: The Massive AI Manual\ntype: book\nstatus: read\nauthor: Example Press\ntags: [ai, beginner]\n---\n\nBody notes here.\n');
  assert.equal(item.id, 'the-massive-ai-manual');
  assert.equal(item.title, 'The Massive AI Manual');
  assert.equal(item.type, 'book');
  assert.equal(item.status, 'read');
  assert.equal(item.author, 'Example Press');
  assert.deepEqual(item.tags, ['ai', 'beginner']);
  assert.equal(item.notes, 'Body notes here.');
  assert.equal(item.file, 'data/the-massive-ai-manual.md');
});

test('parseItem defaults missing fields', () => {
  const item = parseItem('data/plain.md', 'No frontmatter here.');
  assert.equal(item.id, 'plain');
  assert.equal(item.title, 'plain');
  assert.equal(item.type, 'other');
  assert.equal(item.status, 'to-read');
  assert.deepEqual(item.tags, []);
  assert.equal(item.author, undefined);
});

test('loadReadingList loads all markdown files in a directory', () => {
  const items = loadReadingList(DATA_DIR);
  assert.ok(items.length >= 3);
  const ids = items.map((i) => i.id);
  assert.ok(ids.includes('the-massive-ai-manual'));
  assert.ok(ids.includes('running-a-local-llm-on-consumer-hardware'));
  assert.ok(ids.includes('beginner-s-guide-to-ai-agents-and-mcp'));
  for (const item of items) {
    assert.ok(item.id);
    assert.ok(item.title);
    assert.ok(['book', 'article', 'other'].includes(item.type));
    assert.ok(['to-read', 'reading', 'read'].includes(item.status));
  }
});

test('findItemById returns null for missing id', () => {
  const items = loadReadingList(DATA_DIR);
  assert.equal(findItemById(items, 'does-not-exist'), null);
  assert.equal(findItemById(items, 'the-massive-ai-manual').title, 'The Massive AI Manual');
});

test('filterItems filters by status, type, and query', () => {
  const items = loadReadingList(DATA_DIR);
  const reading = filterItems(items, { status: 'reading' });
  assert.equal(reading.length, 1);
  assert.equal(reading[0].id, 'running-a-local-llm-on-consumer-hardware');

  const books = filterItems(items, { type: 'book' });
  assert.ok(books.length >= 1);
  for (const b of books) assert.equal(b.type, 'book');

  const found = filterItems(items, { query: 'local llm' });
  assert.ok(found.length >= 1);
  assert.ok(found.some((i) => i.id === 'running-a-local-llm-on-consumer-hardware'));
});
