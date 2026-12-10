import { describe, it, beforeAll, afterAll, beforeEach, expect } from 'vitest';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { startDb, stopDb, clearDb, register, authed } = require('./helpers');

beforeAll(startDb); afterAll(stopDb); beforeEach(clearDb);

const upload = (token, buf, filename, contentType) =>
  authed('post', '/api/documents/import', token).attach('file', buf, { filename, contentType });

describe('file import', () => {
  it('imports a .txt file as paragraphs owned by the user', async () => {
    const { token, user } = await register('Alice');
    const res = await upload(token, Buffer.from('First para\nline two\n\nSecond para'), 'my_notes.txt', 'text/plain');
    expect(res.status).toBe(201);
    const d = res.body.document;
    expect(d.title).toBe('my notes');
    expect(d.owner.id).toBe(user.id);
    expect(d.content.content).toHaveLength(2);
    expect(d.content.content[0].content.map((n) => n.type)).toEqual(['text', 'hardBreak', 'text']);
    expect((await authed('get', `/api/documents/${d.id}`, token)).status).toBe(200);
  });
  it('imports markdown into headings, marks and lists', async () => {
    const { token } = await register('Alice');
    const md = '# Title\n\nSome **bold** and *italic*.\n\n- a\n- b\n\n1. x\n2. y\n';
    const res = await upload(token, Buffer.from(md), 'readme.md', 'text/markdown');
    expect(res.status).toBe(201);
    const types = res.body.document.content.content.map((n) => n.type);
    expect(types).toEqual(['heading', 'paragraph', 'bulletList', 'orderedList']);
    const marks = res.body.document.content.content[1].content.flatMap((n) => (n.marks || []).map((m) => m.type));
    expect(marks).toEqual(['bold', 'italic']);
  });
  it('accepts .md sent as application/octet-stream', async () => {
    const { token } = await register('Alice');
    expect((await upload(token, Buffer.from('# Hi'), 'a.md', 'application/octet-stream')).status).toBe(201);
  });
  it('rejects unsupported types, empty, whitespace-only, binary and missing files', async () => {
    const { token } = await register('Alice');
    expect((await upload(token, Buffer.from('x'), 'a.pdf', 'application/pdf')).status).toBe(415);
    expect((await upload(token, Buffer.from('x'), 'a.txt', 'application/pdf')).status).toBe(415);
    expect((await upload(token, Buffer.alloc(0), 'a.txt', 'text/plain')).status).toBe(400);
    expect((await upload(token, Buffer.from('  \n '), 'a.txt', 'text/plain')).status).toBe(400);
    expect((await upload(token, Buffer.from([0x89, 0x50, 0, 0x47]), 'a.txt', 'text/plain')).status).toBe(415);
    expect((await authed('post', '/api/documents/import', token)).status).toBe(400);
  });
  it('rejects oversized files and unauthenticated uploads', async () => {
    const { token } = await register('Alice');
    expect((await upload(token, Buffer.alloc(1024 * 1024 + 10, 'a'), 'big.txt', 'text/plain')).status).toBe(413);
    const { request, app } = require('./helpers');
    expect((await request(app).post('/api/documents/import').attach('file', Buffer.from('x'), 'a.txt')).status).toBe(401);
  });
});
