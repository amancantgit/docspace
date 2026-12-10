import { describe, it, beforeAll, afterAll, beforeEach, expect } from 'vitest';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { startDb, stopDb, clearDb, register, authed } = require('./helpers');

beforeAll(startDb); afterAll(stopDb); beforeEach(clearDb);

const rich = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Hi' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'bold', marks: [{ type: 'bold' }, { type: 'underline' }] }] },
    { type: 'orderedList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'one' }] }] }] },
  ],
};

describe('documents CRUD', () => {
  it('creates, reads, renames, updates, lists and deletes; rich content persists exactly', async () => {
    const { token } = await register('Alice');
    const created = await authed('post', '/api/documents', token).send({ title: 'First' });
    expect(created.status).toBe(201);
    const id = created.body.document.id;
    expect(created.body.document.role).toBe('owner');

    const rename = await authed('patch', `/api/documents/${id}`, token).send({ title: 'Renamed' });
    expect(rename.status).toBe(200);
    expect(rename.body.document.title).toBe('Renamed');

    expect((await authed('patch', `/api/documents/${id}`, token).send({ content: rich })).status).toBe(200);
    const got = await authed('get', `/api/documents/${id}`, token);
    expect(got.body.document.title).toBe('Renamed');
    expect(got.body.document.content).toEqual(rich);

    const list = await authed('get', '/api/documents', token);
    expect(list.body.documents).toHaveLength(1);
    expect(list.body.documents[0].content).toBeUndefined(); // list stays light

    const found = await authed('get', '/api/documents/search?q=rename', token);
    expect(found.body.documents).toHaveLength(1);

    expect((await authed('delete', `/api/documents/${id}`, token)).status).toBe(200);
    expect((await authed('get', `/api/documents/${id}`, token)).status).toBe(404);
  });
  it('validates input', async () => {
    const { token } = await register('Alice');
    const { body } = await authed('post', '/api/documents', token).send({});
    const id = body.document.id;
    expect((await authed('patch', `/api/documents/${id}`, token).send({ title: '   ' })).status).toBe(400);
    expect((await authed('patch', `/api/documents/${id}`, token).send({ content: 'str' })).status).toBe(400);
    expect((await authed('patch', `/api/documents/${id}`, token).send({})).status).toBe(400);
    expect((await authed('get', '/api/documents/not-an-id', token)).status).toBe(404);
  });
});
