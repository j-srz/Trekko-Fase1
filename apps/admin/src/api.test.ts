import { afterEach, describe, expect, it, vi } from 'vitest';
import { crearClienteAdmin, iniciarSesion, type RespuestaAuth } from './api';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('autenticación administrativa', () => {
  it('rechaza una sesión que no tiene el rol admin', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3000');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        usuario: { id: 'u1', nombre: 'Explorador', correo: 'persona@example.test', roles: ['explorador'] },
        tokens: { accessToken: 'access', refreshToken: 'refresh', accessExpiraEn: '2026-12-07T10:00:00Z' },
      }), { status: 200 }),
    ));

    await expect(iniciarSesion('persona@example.test', 'una-clave-segura'))
      .rejects.toMatchObject({ status: 403, code: 'SIN_PERMISO' });
  });

  it('comparte un único refresh entre solicitudes concurrentes', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3000');
    const sesion: RespuestaAuth = {
      usuario: {
        id: 'admin-1',
        nombre: 'Admin',
        correo: 'admin@example.test',
        roles: ['admin'],
        modoActivo: 'admin',
        perfilVerificado: true,
      },
      tokens: { accessToken: 'vencido', refreshToken: 'refresh-1', accessExpiraEn: '' },
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/auth/refresh')) {
        return new Response(JSON.stringify({
          ...sesion,
          tokens: { accessToken: 'nuevo', refreshToken: 'refresh-2', accessExpiraEn: '' },
        }), { status: 200 });
      }
      if (url.includes('/admin/')) {
        if (fetchMock.mock.calls.filter(([llamada]) => String(llamada).includes('/admin/')).length <= 2) {
          return new Response(JSON.stringify({ codigo: 'TOKEN_EXPIRADO', mensaje: 'Token vencido' }), { status: 401 });
        }
        return new Response(JSON.stringify({ data: [], meta: { page: 1, limit: 1, total: 0 } }), { status: 200 });
      }
      throw new Error(`URL inesperada: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    const cliente = crearClienteAdmin(sesion, vi.fn(), vi.fn());

    await Promise.all([
      cliente.solicitar('/admin/usuarios'),
      cliente.solicitar('/admin/pois'),
    ]);

    expect(fetchMock.mock.calls.filter(([llamada]) => String(llamada).endsWith('/auth/refresh'))).toHaveLength(1);
  });
});
