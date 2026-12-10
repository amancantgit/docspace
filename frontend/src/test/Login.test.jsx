import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import Login from '../pages/Login.jsx';

const login = vi.fn();
vi.mock('../context/AuthContext.jsx', () => ({ useAuth: () => ({ login }) }));

const setup = () => render(<MemoryRouter><Login /></MemoryRouter>);

describe('Login form', () => {
  it('validates fields without calling the API', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });
  it('shows the server error on failed login', async () => {
    login.mockRejectedValueOnce({ response: { data: { error: { message: 'Invalid email or password' } } } });
    setup();
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.co');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(login).toHaveBeenCalledWith('a@b.co', 'secret123');
  });
});
