import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

const PERFIL_ADMIN = {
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
};

function json(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), { status });
}

function pagina<T>(data: T[], total = data.length) {
  return { data, meta: { page: 1, limit: 8, total } };
}

type Manejador = (url: string, init?: RequestInit) => Response | undefined;

/**
 * Instala un `fetch` de pruebas: resuelve el login y delega las rutas propias de
 * cada sección al manejador; el resto (métricas y listas no usadas) responde vacío.
 */
function instalarFetch(manejador: Manejador = () => undefined) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith('/auth/login')) return json(PERFIL_ADMIN);
    const respuesta = manejador(url, init);
    if (respuesta) return respuesta;
    if (url.includes('/admin/')) return json(pagina([], 0));
    throw new Error(`URL inesperada: ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function entrar() {
  render(<App />);
  fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'admin@example.test' } });
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'demo-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'Entrar al panel' }));
  await screen.findByRole('heading', { name: 'Tu destino, bajo control.' });
}

function irA(etiqueta: RegExp) {
  const navegacion = screen.getByRole('navigation', { name: 'Navegación principal' });
  fireEvent.click(within(navegacion).getByRole('button', { name: etiqueta }));
}

const PRESTADOR = {
  id: 'p1',
  tipo: 'persona' as const,
  nombre: 'Ana Guía',
  descripcion: 'Guía local',
  telefono: '4491234567',
  whatsapp: null,
  correoContacto: 'ana@example.test',
  sitioWeb: null,
  instagram: null,
  idiomas: ['es'],
  verificado: false,
  estado: 'activo' as const,
  creadoEn: '2026-09-01T12:00:00Z',
  actualizadoEn: '2026-09-01T12:00:00Z',
  usuarioId: 'u1',
};

const SERVICIO = {
  id: 'f-serv',
  tipo: 'servicio' as const,
  nombre: 'Tour de viñedos',
  estado: 'publicado' as const,
  esEjemplo: true,
  categoriaId: 2,
  categoriaSlug: 'tour',
  destinoId: 1,
  precioMin: 350,
  precioMax: 350,
  unidadPrecio: 'persona',
  creadoEn: '2026-09-10T12:00:00Z',
  actualizadoEn: '2026-09-10T12:00:00Z',
};

const LUGAR = {
  ...SERVICIO,
  id: 'f-lugar',
  tipo: 'lugar' as const,
  nombre: 'Mirador del pueblo',
  estado: 'borrador' as const,
  esEjemplo: false,
  categoriaSlug: 'atractivo',
  precioMin: null,
  precioMax: null,
  unidadPrecio: null,
};

const APORTE = {
  id: 'a1',
  fichaId: 'ficha-12345678',
  usuarioId: 'usuario-1234',
  tipo: 'duracion',
  texto: 'La visita me tomó dos horas',
  duracionMin: 120,
  fotos: [],
  estado: 'pendiente' as const,
  creadoEn: '2026-11-30T12:00:00Z',
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('sección de prestadores', () => {
  it('lista prestadores, filtra y actualiza la fila al verificar', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3000');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const solicitudes: string[] = [];
    const fetchMock = instalarFetch((url) => {
      if (url.includes('/admin/prestadores/p1')) return json({ ...PRESTADOR, verificado: true });
      if (url.includes('/admin/prestadores')) {
        solicitudes.push(url);
        const filtros = new URL(url).searchParams;
        if (filtros.get('estado') === 'suspendido' || filtros.get('verificado') === 'false') {
          return json(pagina([], 0));
        }
        return json(pagina([PRESTADOR], 1));
      }
      return undefined;
    });

    await entrar();
    irA(/Prestadores/);

    expect(await screen.findByText('Ana Guía')).toBeInTheDocument();
    expect(screen.getByText('4491234567')).toBeInTheDocument();
    expect(screen.getByText('Sin verificar', { selector: '.status-pill' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Verificar/ }));

    await waitFor(() => expect(screen.getByText('Verificado', { selector: '.status-pill' })).toBeInTheDocument());
    const llamada = fetchMock.mock.calls.find(([entrada]) => String(entrada).endsWith('/admin/prestadores/p1'));
    expect(llamada).toBeDefined();
    expect((llamada?.[1] as RequestInit).method).toBe('PATCH');
    expect(JSON.parse(String((llamada?.[1] as RequestInit).body))).toEqual({ verificado: true });

    fireEvent.change(screen.getByLabelText('Filtrar por verificación'), { target: { value: 'false' } });
    await waitFor(() => expect(solicitudes.some((url) => url.includes('verificado=false'))).toBe(true));
    expect(await screen.findByText('No hay prestadores')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filtrar por estado del prestador'), { target: { value: 'suspendido' } });
    await waitFor(() => expect(solicitudes.some((url) => url.includes('estado=suspendido'))).toBe(true));
  });
});

describe('sección de ofertas', () => {
  it('filtra por tipo y esEjemplo, muestra tarifas base y oculta una reseña semilla', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3000');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const solicitudes: string[] = [];
    const fetchMock = instalarFetch((url, init) => {
      if (url.includes('/fichas/f-serv/tarifas')) {
        return json([
          { id: 't1', fichaId: 'f-serv', nombre: 'General', tipoPersona: 'adulto', precio: 350, moneda: 'MXN', unidad: 'persona', condiciones: null, vigenciaInicio: null, vigenciaFin: null, esBase: true },
          { id: 't2', fichaId: 'f-serv', nombre: 'Niños', tipoPersona: 'nino', precio: 180, moneda: 'MXN', unidad: 'persona', condiciones: null, vigenciaInicio: null, vigenciaFin: null, esBase: false },
        ]);
      }
      if (url.includes('/fichas/f-serv/resenas')) {
        return json(pagina([
          { id: 'r1', calificacion: 5, texto: 'Excelente recorrido', origen: 'semilla', creadoEn: '2026-10-01T12:00:00Z', autor: { nombre: 'Sistema Trekko' } },
        ], 1));
      }
      if (url.includes('/admin/resenas/r1')) {
        expect((init as RequestInit).method).toBe('PATCH');
        expect(JSON.parse(String((init as RequestInit).body))).toEqual({ oculta: true });
        return json({ id: 'r1', fichaId: 'f-serv', usuarioId: 'u1', checkInId: null, calificacion: 5, texto: 'Excelente recorrido', origen: 'semilla', oculta: true, creadoEn: '2026-10-01T12:00:00Z' });
      }
      if (url.includes('/admin/fichas')) {
        solicitudes.push(url);
        const filtros = new URL(url).searchParams;
        if (filtros.get('tipo') === 'servicio' || filtros.get('esEjemplo') === 'true') {
          return json(pagina([SERVICIO], 1));
        }
        return json(pagina([SERVICIO, LUGAR], 2));
      }
      return undefined;
    });

    await entrar();
    irA(/Ofertas/);

    expect(await screen.findByText('Tour de viñedos')).toBeInTheDocument();
    expect(screen.getByText('Mirador del pueblo')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filtrar por tipo de oferta'), { target: { value: 'servicio' } });
    await waitFor(() => expect(solicitudes.some((url) => url.includes('tipo=servicio'))).toBe(true));
    await waitFor(() => expect(screen.queryByText('Mirador del pueblo')).not.toBeInTheDocument());

    fireEvent.change(screen.getByLabelText('Filtrar por origen del dato'), { target: { value: 'true' } });
    await waitFor(() => expect(solicitudes.some((url) => url.includes('esEjemplo=true'))).toBe(true));

    const fila = screen.getByText('Tour de viñedos').closest('tr');
    expect(fila).not.toBeNull();
    fireEvent.click(within(fila as HTMLElement).getByRole('button', { name: 'Tarifas' }));

    const panelTarifas = await screen.findByRole('region', { name: 'Tarifas de Tour de viñedos' });
    expect(await within(panelTarifas).findByText('Niños')).toBeInTheDocument();
    expect(within(panelTarifas).getByText('Base')).toBeInTheDocument();

    fireEvent.click(within(fila as HTMLElement).getByRole('button', { name: 'Reseñas' }));
    const panelResenas = await screen.findByRole('region', { name: 'Reseñas de Tour de viñedos' });
    expect(await within(panelResenas).findByText('Excelente recorrido')).toBeInTheDocument();
    expect(within(panelResenas).getByText('Ejemplo')).toBeInTheDocument();

    fireEvent.click(within(panelResenas).getByRole('button', { name: 'Ocultar reseña de Sistema Trekko' }));
    await waitFor(() =>
      expect(within(panelResenas).getByRole('button', { name: 'Mostrar reseña de Sistema Trekko' })).toBeInTheDocument(),
    );
    expect(within(panelResenas).getByText('Oculta')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([entrada]) => String(entrada).endsWith('/admin/resenas/r1'))).toBe(true);
  });
});

describe('sección de aportes', () => {
  it('lista pendientes y aprueba un aporte con recarga de la cola', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3000');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const solicitudes: string[] = [];
    const fetchMock = instalarFetch((url, init) => {
      if (url.includes('/admin/aportes/a1/moderar')) {
        expect((init as RequestInit).method).toBe('POST');
        expect(JSON.parse(String((init as RequestInit).body))).toEqual({ estado: 'aprobado' });
        return json({ ...APORTE, estado: 'aprobado' });
      }
      if (url.includes('/admin/aportes')) {
        const filtros = new URL(url).searchParams;
        if (filtros.get('limit') === '8') solicitudes.push(url);
        return json(pagina([APORTE], 1));
      }
      return undefined;
    });

    await entrar();
    irA(/Aportes/);

    expect(await screen.findByText('La visita me tomó dos horas')).toBeInTheDocument();
    expect(screen.getByText('120 min')).toBeInTheDocument();
    expect(solicitudes.some((url) => url.includes('estado=pendiente'))).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /Aprobar/ }));

    expect(await screen.findByText('Aporte aprobado correctamente.')).toBeInTheDocument();
    await waitFor(() => expect(solicitudes.length).toBeGreaterThanOrEqual(2));
    expect(fetchMock.mock.calls.some(([entrada]) => String(entrada).endsWith('/admin/aportes/a1/moderar'))).toBe(true);
  });

  it('muestra el error del API con role alert y mantiene la sección', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:3000');
    instalarFetch((url) => {
      if (url.includes('/admin/aportes') && new URL(url).searchParams.get('limit') === '8') {
        return json({ codigo: 'ERROR_INTERNO', mensaje: 'No se pudo cargar la cola de aportes.' }, 500);
      }
      return undefined;
    });

    await entrar();
    irA(/Aportes/);

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('No se pudo cargar la cola de aportes.');
    expect(screen.getByRole('heading', { name: 'Aportes' })).toBeInTheDocument();
    expect(within(alerta).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});
