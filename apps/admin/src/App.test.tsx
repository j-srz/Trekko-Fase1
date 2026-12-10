import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

afterEach(() => {
  cleanup();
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

      const total = url.includes('/admin/usuarios') ? 42
        : url.includes('/admin/pois') ? 18
        : url.includes('/admin/itinerarios') ? 76
        : url.includes('/admin/prestadores') ? 12
        : url.includes('/admin/fichas') ? 34
        : 9;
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
    expect(screen.getByText('12', { selector: '.metric-value' })).toBeInTheDocument();
    expect(screen.getByText('34', { selector: '.metric-value' })).toBeInTheDocument();
    expect(screen.getByText('9', { selector: '.metric-value' })).toBeInTheDocument();
    expect(screen.getByText('Prestadores', { selector: '.metric-title' })).toBeInTheDocument();
    expect(screen.getByText('Ofertas del catálogo')).toBeInTheDocument();
    expect(screen.getByText('Aportes pendientes')).toBeInTheDocument();
    expect(screen.getByText('Reportes abiertos')).toBeInTheDocument();
    expect(screen.getByText('Se habilitará al completar BACK-11')).toBeInTheDocument();
  });

  it('muestra el origen del dato y filtra lugares por esEjemplo (OLA-1)', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3000');
    const solicitudes: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      solicitudes.push(url);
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
      if (url.includes('/admin/pois')) {
        return new Response(JSON.stringify({
          data: [{
            id: 'poi-1',
            nombre: 'Lugar de ejemplo',
            categoria: { id: 1, slug: 'atractivo', nombre: 'Atractivo' },
            municipioId: 1,
            destinoId: 7,
            ubicacion: { lat: 21.88, lng: -102.3 },
            costoPromedio: 0,
            activo: true,
            esEjemplo: true,
          }],
          meta: { page: 1, limit: 8, total: 1 },
        }), { status: 200 });
      }
      return new Response(JSON.stringify({ data: [], meta: { page: 1, limit: 1, total: 0 } }), { status: 200 });
    }));

    render(<App />);
    fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'admin@example.test' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'demo-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar al panel' }));
    await screen.findByRole('heading', { name: 'Tu destino, bajo control.' });

    const navegacion = screen.getByRole('navigation', { name: 'Navegación principal' });
    fireEvent.click(within(navegacion).getByRole('button', { name: /Lugares/ }));

    expect(await screen.findByText('Ejemplo')).toBeInTheDocument();
    expect(screen.getByText('Destino 7')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filtrar por origen del dato'), {
      target: { value: 'false' },
    });
    await waitFor(() =>
      expect(solicitudes.some((url) => url.includes('esEjemplo=false'))).toBe(true),
    );
  });
});
