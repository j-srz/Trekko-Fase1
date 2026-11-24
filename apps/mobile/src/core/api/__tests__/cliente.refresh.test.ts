import { ClienteApi, type Fetcher, type SesionCliente } from '@/core/api/cliente';

function respuesta(status: number, cuerpo: unknown) {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: () => Promise.resolve(JSON.stringify(cuerpo)),
  };
}

function crearSesion(sobre: { refreshFalla?: boolean; alCerrar?: () => void } = {}): {
  sesion: SesionCliente;
  fetcher: Fetcher;
  refrescos: () => number;
} {
  let tokenActual: string | null = 'viejo';
  let refrescos = 0;

  const sesion: SesionCliente = {
    obtenerAccessToken: async () => tokenActual,
    obtenerRefreshToken: async () => 'refresh-1',
    aplicarTokens: async (tokens) => {
      tokenActual = tokens.accessToken;
    },
    cerrarSesion: async () => {
      tokenActual = null;
      sobre.alCerrar?.();
    },
  };

  const fetcher: Fetcher = async (url, init) => {
    if (url.endsWith('/auth/refresh')) {
      refrescos += 1;
      if (sobre.refreshFalla) {
        return respuesta(401, {
          statusCode: 401,
          codigo: 'NO_AUTENTICADO',
          mensaje: 'Refresh inválido.',
          requestId: 'req-2',
        });
      }
      return respuesta(200, {
        usuario: {
          id: 'u1',
          nombre: 'Ana',
          correo: 'ana@trekko.test',
          roles: ['explorador'],
          modoActivo: 'explorador',
          perfilVerificado: false,
        },
        tokens: {
          accessToken: 'nuevo',
          refreshToken: 'refresh-2',
          accessExpiraEn: '2026-11-24T13:00:00.000Z',
        },
      });
    }
    if (init?.headers?.Authorization === 'Bearer viejo') {
      return respuesta(401, {
        statusCode: 401,
        codigo: 'TOKEN_EXPIRADO',
        mensaje: 'El token expiró.',
        requestId: 'req-1',
      });
    }
    return respuesta(200, { ok: true });
  };

  return { sesion, fetcher, refrescos: () => refrescos };
}

describe('ClienteApi — refresh transparente con mutex', () => {
  it('hace un solo refresh ante 3 peticiones concurrentes con token expirado', async () => {
    const { sesion, fetcher, refrescos } = crearSesion();
    const cliente = new ClienteApi({ baseUrl: 'http://test', sesion, fetcher });

    const [a, b, c] = await Promise.all([
      cliente.get('/a'),
      cliente.get('/b'),
      cliente.get('/c'),
    ]);

    expect(refrescos()).toBe(1);
    expect(a).toEqual({ ok: true });
    expect(b).toEqual({ ok: true });
    expect(c).toEqual({ ok: true });
  });

  it('cierra la sesión limpiamente cuando el refresh falla', async () => {
    let cerradas = 0;
    const { sesion, fetcher } = crearSesion({ refreshFalla: true, alCerrar: () => (cerradas += 1) });
    const cliente = new ClienteApi({ baseUrl: 'http://test', sesion, fetcher });

    await expect(cliente.get('/a')).rejects.toMatchObject({
      statusCode: 401,
      codigo: 'NO_AUTENTICADO',
    });
    expect(cerradas).toBe(1);
  });
});
