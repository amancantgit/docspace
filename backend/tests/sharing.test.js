import { describe, it, beforeAll, afterAll, beforeEach, expect } from 'vitest';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { startDb, stopDb, clearDb, register, authed } = require('./helpers');

beforeAll(startDb); afterAll(stopDb); beforeEach(clearDb);

async function setup() {
  const owner = await register('Owner');
  const bob = await register('Bob');
  const eve = await register('Eve');
  const doc = (await authed('post', '/api/documents', owner.token).send({ title: 'Secret' })).body.document;
  return { owner, bob, eve, id: doc.id };
}
const share = (id, token, email, permission) => authed('post', `/api/documents/${id}/share`, token).send({ email, permission });

describe('sharing & permissions', () => {
  it('blocks users with no access (404, no leak)', async () => {
    const { eve, id } = await setup();
    expect((await authed('get', `/api/documents/${id}`, eve.token)).status).toBe(404);
    expect((await authed('patch', `/api/documents/${id}`, eve.token).send({ title: 'x' })).status).toBe(404);
    expect((await authed('delete', `/api/documents/${id}`, eve.token)).status).toBe(404);
  });
  it('shares with a viewer who can read but not edit/delete/share', async () => {
    const { owner, bob, id } = await setup();
    const r = await share(id, owner.token, bob.email, 'viewer');
    expect(r.status).toBe(201);
    const got = await authed('get', `/api/documents/${id}`, bob.token);
    expect(got.status).toBe(200);
    expect(got.body.document.role).toBe('viewer');
    expect(got.body.document.owner.email).toBe(owner.email);
    expect((await authed('patch', `/api/documents/${id}`, bob.token).send({ title: 'hack' })).status).toBe(403);
    expect((await authed('delete', `/api/documents/${id}`, bob.token)).status).toBe(403);
    expect((await share(id, bob.token, 'x@example.com', 'viewer')).status).toBe(403);
    const shared = await authed('get', '/api/documents/shared', bob.token);
    expect(shared.body.documents).toHaveLength(1);
    expect(shared.body.documents[0].permission).toBe('viewer');
    expect((await authed('get', '/api/documents', bob.token)).body.documents).toHaveLength(0);
  });
  it('editor can edit but not delete or manage sharing', async () => {
    const { owner, bob, id } = await setup();
    await share(id, owner.token, bob.email, 'editor');
    const upd = await authed('patch', `/api/documents/${id}`, bob.token).send({ title: 'Edited by Bob' });
    expect(upd.status).toBe(200);
    expect((await authed('get', `/api/documents/${id}`, owner.token)).body.document.title).toBe('Edited by Bob');
    expect((await authed('delete', `/api/documents/${id}`, bob.token)).status).toBe(403);
  });
  it('rejects nonexistent recipient, duplicates, self-share and bad permission', async () => {
    const { owner, bob, id } = await setup();
    expect((await share(id, owner.token, 'ghost@example.com', 'viewer')).status).toBe(404);
    expect((await share(id, owner.token, owner.email, 'viewer')).status).toBe(400);
    expect((await share(id, owner.token, bob.email, 'admin')).status).toBe(400);
    expect((await share(id, owner.token, bob.email, 'viewer')).status).toBe(201);
    expect((await share(id, owner.token, bob.email, 'editor')).status).toBe(409);
  });
  it('lists collaborators, changes permission, and revoking removes access', async () => {
    const { owner, bob, id } = await setup();
    const s = (await share(id, owner.token, bob.email, 'viewer')).body.share;
    const list = await authed('get', `/api/documents/${id}/shares`, owner.token);
    expect(list.body.owner.email).toBe(owner.email);
    expect(list.body.shares).toHaveLength(1);

    const up = await authed('patch', `/api/documents/${id}/shares/${s.id}`, owner.token).send({ permission: 'editor' });
    expect(up.body.share.permission).toBe('editor');
    expect((await authed('patch', `/api/documents/${id}`, bob.token).send({ title: 'ok' })).status).toBe(200);

    expect((await authed('delete', `/api/documents/${id}/shares/${s.id}`, bob.token)).status).toBe(403);
    expect((await authed('delete', `/api/documents/${id}/shares/${s.id}`, owner.token)).status).toBe(200);
    expect((await authed('get', `/api/documents/${id}`, bob.token)).status).toBe(404);
    expect((await authed('get', '/api/documents/shared', bob.token)).body.documents).toHaveLength(0);
  });
  it('deleting a document removes its shares', async () => {
    const { owner, bob, id } = await setup();
    await share(id, owner.token, bob.email, 'viewer');
    await authed('delete', `/api/documents/${id}`, owner.token);
    expect((await authed('get', '/api/documents/shared', bob.token)).body.documents).toHaveLength(0);
  });
});
