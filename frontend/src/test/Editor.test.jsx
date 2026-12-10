import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// TipTap needs real browser layout APIs; the save/navigation logic under test doesn't, so stub the editor.
vi.mock('@tiptap/react', () => ({ useEditor: () => null, EditorContent: () => null, useEditorState: () => ({}) }));
vi.mock('../api/client.js', () => ({
  default: { get: vi.fn(), patch: vi.fn() },
  API_URL: '/api',
  tokenStore: { get: () => 't' },
  errorMessage: (e) => e?.response?.data?.error?.message || e?.message || 'error',
}));

import api from '../api/client.js';
import Editor from '../pages/Editor.jsx';

const doc = {
  id: 'd1', title: 'My doc', role: 'owner', updatedAt: '2026-01-01T00:00:00Z',
  owner: { id: 'u', name: 'Aman', email: 'a@x.com' },
  content: { type: 'doc', content: [{ type: 'paragraph' }] },
};

const renderEditor = () =>
  render(
    <MemoryRouter initialEntries={['/docs/d1']}>
      <Routes>
        <Route path="/docs/:id" element={<Editor />} />
        <Route path="/" element={<div>DASHBOARD PAGE</div>} />
      </Routes>
    </MemoryRouter>
  );

const serverError = () => Object.assign(new Error('boom'), { response: { status: 500, data: { error: { message: 'Server exploded' } } } });

describe('Editor Back button with failing saves', () => {
  beforeEach(() => { vi.clearAllMocks(); api.get.mockResolvedValue({ data: { document: doc } }); });

  it('stays on the page, shows an error and keeps the unsaved title; retry then lets the user leave', async () => {
    api.patch.mockRejectedValue(serverError());
    renderEditor();
    const title = await screen.findByLabelText('Document title');
    fireEvent.change(title, { target: { value: 'Unsaved new title' } });

    fireEvent.click(screen.getByLabelText('Back to dashboard'));

    const alert = await screen.findByText(/couldn’t be saved/);
    expect(alert).toHaveTextContent('Server exploded');
    expect(screen.queryByText('DASHBOARD PAGE')).toBeNull();            // did not navigate away
    expect(screen.getByLabelText('Document title')).toHaveValue('Unsaved new title'); // content preserved
    expect(api.patch).toHaveBeenCalledWith('/documents/d1', { title: 'Unsaved new title' });

    // server recovers → Retry succeeds, banner disappears, Back now works
    api.patch.mockResolvedValue({ data: { document: { updatedAt: '2026-01-02T00:00:00Z' } } });
    fireEvent.click(screen.getByRole('button', { name: 'Retry save' }));
    await waitFor(() => expect(screen.queryByText(/couldn’t be saved/)).toBeNull());
    fireEvent.click(screen.getByLabelText('Back to dashboard'));
    expect(await screen.findByText('DASHBOARD PAGE')).toBeInTheDocument();
  });

  it('navigates immediately when there is nothing to save (no request sent)', async () => {
    renderEditor();
    await screen.findByLabelText('Document title');
    fireEvent.click(screen.getByLabelText('Back to dashboard'));
    expect(await screen.findByText('DASHBOARD PAGE')).toBeInTheDocument();
    expect(api.patch).not.toHaveBeenCalled();
  });

  it('"Leave without saving" asks for confirmation; Cancel stays, confirming discards without another save attempt', async () => {
    api.patch.mockRejectedValue(serverError());
    renderEditor();
    fireEvent.change(await screen.findByLabelText('Document title'), { target: { value: 'x' } });
    fireEvent.click(screen.getByLabelText('Back to dashboard'));
    fireEvent.click(await screen.findByRole('button', { name: 'Leave without saving' }));

    // confirmation explains the consequence; nothing happens until confirmed
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent(/permanently lost/);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('DASHBOARD PAGE')).toBeNull();

    const callsBefore = api.patch.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Leave without saving' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Discard and leave' }));
    expect(await screen.findByText('DASHBOARD PAGE')).toBeInTheDocument();
    expect(api.patch.mock.calls.length).toBe(callsBefore); // discarded: no background save on the way out
  });
});
