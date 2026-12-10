import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import DocCard from '../components/DocCard.jsx';

const base = { id: '1', title: 'Plan', createdAt: '2026-01-01', updatedAt: '2026-01-02', owner: { id: 'o', name: 'Aman Demo', email: 'a@x.com' } };
const wrap = (doc, onDelete = vi.fn()) => render(<MemoryRouter><DocCard doc={doc} onDelete={onDelete} /></MemoryRouter>);

describe('DocCard', () => {
  it('owned docs show owner badge and a delete action', () => {
    wrap({ ...base, role: 'owner' });
    expect(screen.getByText('Owned by you')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete plan/i })).toBeInTheDocument();
  });
  it('viewer docs show the owner name, "View only", and no delete action', () => {
    wrap({ ...base, role: 'viewer' });
    expect(screen.getByText('View only')).toBeInTheDocument();
    expect(screen.getByText('Aman Demo')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete/i })).toBeNull();
  });
  it('editor docs are labelled "Can edit"', () => {
    wrap({ ...base, role: 'editor' });
    expect(screen.getByText('Can edit')).toBeInTheDocument();
  });
});
