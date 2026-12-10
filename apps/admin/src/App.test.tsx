import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('panel administrativo', () => {
  it('inicia con cuenta admin y muestra métricas persistidas con reportes diferidos', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3000');
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/auth/login')) {
        return new Response(JSON.stringify({
          usuario: {
            id: 'admin-1',
            nombre: 'Admin Demo',
            correo: 'admin@example.test',
            roles: ['admin'],
            modoActivo: 'admin',
            perfilVerificado: true,
          },
          tokens: {
            accessToken: 'access',
            refreshToken: 'refresh',
            accessExpiraEn: '2026-12-07T10:00:00Z',
          },
        }), { status: 200 });
      }

      const total = url.includes('/admin/usuarios') ? 42 : url.includes('/admin/pois') ? 18 : 76;
      return new Response(JSON.stringify({ data: [], meta: { page: 1, limit: 1, total } }), { status: 200 });
    }));

    render(<App />);
    fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'admin@example.test' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'demo-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar al panel' }));

    expect(await screen.findByRole('heading', { name: 'Tu destino, bajo control.' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('42', { selector: '.metric-value' })).toBeInTheDocument());
    expect(screen.getByText('18', { selector: '.metric-value' })).toBeInTheDocument();
    expect(screen.getByText('76', { selector: '.metric-value' })).toBeInTheDocument();
    expect(screen.getByText('Reportes abiertos')).toBeInTheDocument();
    expect(screen.getByText('Se habilitará al completar BACK-11')).toBeInTheDocument();
  });
});
