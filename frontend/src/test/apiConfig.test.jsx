import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { resolveApiConfig } from '../api/client.js';
import ConfigError from '../components/ConfigError.jsx';

describe('resolveApiConfig', () => {
  it('uses VITE_API_URL when provided and trims trailing slashes', () => {
    expect(resolveApiConfig('https://api.example.com/api/', false)).toEqual({ url: 'https://api.example.com/api', error: null });
  });
  it('falls back to the dev proxy only in development', () => {
    expect(resolveApiConfig(undefined, true)).toEqual({ url: '/api', error: null });
  });
  it('reports an explicit error in production when the URL is missing or blank', () => {
    for (const v of [undefined, '', '   ']) {
      const r = resolveApiConfig(v, false);
      expect(r.url).toBe('');
      expect(r.error).toMatch(/VITE_API_URL/);
    }
  });
  it('ConfigError screen shows the message', () => {
    render(<ConfigError message="VITE_API_URL missing" />);
    expect(screen.getByRole('alert')).toHaveTextContent('VITE_API_URL missing');
  });
});
