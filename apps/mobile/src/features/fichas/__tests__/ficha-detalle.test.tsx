import { fireEvent, render, screen } from '@testing-library/react-native';

import type { DuracionObservada, PrestadorDetalle, ResenaFicha, Tarifa } from '@trekko/contracts';

import { t } from '@/core/i18n/es';

import type { FichaVista, OfertaLugar } from '../types';
import { TESTID, testIdTarifa } from '../types';

const mockBack = jest.fn();
const mockPush = jest.fn();
const mockAlternar = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'ficha-1' }),
  useRouter: () => ({ back: mockBack, push: mockPush }),
}));

jest.mock('@/core/conectividad/use-conectividad', () => ({
  useConectividad: () => ({ conectado: true }),
}));

const mockEstadoFicha = {
  ficha: null as FichaVista | null,
  tarifas: [] as Tarifa[],
  duracion: null as DuracionObservada | null,
  prestador: null as PrestadorDetalle | null,
  cargando: false,
  error: null as string | null,
  sinRed: false,
  noEncontrada: false,
  recargar: jest.fn(),
};

const mockUseFicha = jest.fn(() => mockEstadoFicha);
jest.mock('@/features/fichas/hooks/useFicha', () => ({
  useFicha: () => mockUseFicha(),
}));

const mockEstadoFavorito = {
  esFavorito: false,
  disponible: true,
  cargando: false,
  guardando: false,
  error: null as string | null,
  alternar: mockAlternar,
  limpiarError: jest.fn(),
};
jest.mock('@/features/fichas/hooks/useFavorito', () => ({
  useFavorito: () => mockEstadoFavorito,
}));

let mockResenas: ResenaFicha[] = [];
let mockOfertas: OfertaLugar[] = [];
jest.mock('@/features/fichas/hooks/useResenas', () => ({
  useResenas: () => ({
    resenas: mockResenas,
    cargando: false,
    error: null,
    sinRed: false,
    recargar: jest.fn(),
  }),
}));
jest.mock('@/features/fichas/hooks/useOfertasLugar', () => ({
  useOfertasLugar: () => ({
    ofertas: mockOfertas,
    cargando: false,
    error: null,
    sinRed: false,
    recargar: jest.fn(),
  }),
}));

import PantallaFicha from '../../../../app/ficha/[id]/index';

const FICHA: FichaVista = {
  id: 'ficha-1',
  tipo: 'servicio',
  nombre: 'Tour del centro',
  estado: 'publicado',
  esEjemplo: true,
  descripcion: 'Recorrido guiado por el centro histórico.',
  media: ['https://cdn.trekko.mx/tour.jpg'],
  contacto: { whatsapp: '+524491234567' },
  contactoOrigen: 'prestador',
  prestadorId: 'prestador-1',
  lugarId: 'lugar-1',
  puntoEncuentro: { lat: 21.88, lng: -102.29 },
  areaCobertura: null,
  duracionMin: 90,
  duracionMax: 120,
  clase: 'tour',
  modalidad: 'punto_encuentro',
  unidadPrecio: 'persona',
  precio: 250,
  capacidad: 12,
  idiomas: ['español'],
  incluye: ['guía'],
  requiereReserva: true,
  modo: null,
  dificultad: null,
  requiereEquipo: false,
  edadMin: null,
  puntoSeguro: false,
};

const TARIFA: Tarifa = {
  id: 'tarifa-1',
  fichaId: FICHA.id,
  nombre: 'Adulto',
  tipoPersona: 'adulto',
  precio: 250,
  moneda: 'MXN',
  unidad: 'persona',
  condiciones: null,
  vigenciaInicio: null,
  vigenciaFin: null,
  esBase: true,
};

const PRESTADOR: PrestadorDetalle = {
  id: 'prestador-1',
  tipo: 'persona',
  nombre: 'Guía local',
  descripcion: null,
  telefono: null,
  whatsapp: '+524491234567',
  correoContacto: null,
  sitioWeb: null,
  instagram: null,
  idiomas: ['español'],
  verificado: true,
  estado: 'activo',
  creadoEn: '2026-12-01T10:00:00.000Z',
  actualizadoEn: '2026-12-01T10:00:00.000Z',
  servicios: [],
};

const DURACION: DuracionObservada = {
  fichaId: FICHA.id,
  declaracion: { duracionMin: 90, duracionMax: 120 },
  fuentes: [
    {
      fuente: 'check_in',
      p50Min: 95,
      p90Min: 110,
      n: 4,
      actualizadoEn: '2026-12-01T10:00:00.000Z',
    },
  ],
};

describe('detalle público de ficha (OLA-2-B5 móvil)', () => {
  beforeEach(() => {
    mockBack.mockReset();
    mockPush.mockReset();
    mockAlternar.mockReset();
    mockResenas = [];
    mockOfertas = [];
    Object.assign(mockEstadoFicha, {
      ficha: FICHA,
      tarifas: [TARIFA],
      duracion: DURACION,
      prestador: PRESTADOR,
      cargando: false,
      error: null,
      sinRed: false,
      noEncontrada: false,
    });
  });

  it('muestra tarifas con la base marcada y el origen del contacto', async () => {
    await render(<PantallaFicha />);

    expect(screen.getByRole('header', { name: 'Tour del centro' })).toBeOnTheScreen();
    expect(screen.getByText('Recorrido guiado por el centro histórico.')).toBeOnTheScreen();
    expect(screen.getByText(t('ficha.base'))).toBeOnTheScreen();
    expect(screen.getByTestId(testIdTarifa(TARIFA.id))).toBeOnTheScreen();
    expect(screen.getByText(t('catalogo.contacto.origenPrestador'))).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.detalleEjemplo)).toBeOnTheScreen();
  });

  it('muestra el punto de encuentro y la duración observada', async () => {
    await render(<PantallaFicha />);

    expect(screen.getByText('21.88000, -102.29000')).toBeOnTheScreen();
    expect(screen.getByText(t('ficha.secciones.duracionObservada'))).toBeOnTheScreen();
    expect(screen.getByText(t('ficha.duracionFuentes.check_in'))).toBeOnTheScreen();
    expect(screen.getByText('4 muestras', { exact: false })).toBeOnTheScreen();
  });

  it('navega al prestador y al flujo de experiencia, y alterna el favorito', async () => {
    await render(<PantallaFicha />);

    await fireEvent.press(screen.getByTestId(TESTID.detallePrestador));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/prestador-publico/[id]',
      params: { id: 'prestador-1' },
    });

    await fireEvent.press(screen.getByTestId(TESTID.favorito));
    expect(mockAlternar).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByTestId(TESTID.yaEstuve));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/ficha/[id]/experiencia',
      params: { id: 'ficha-1' },
    });
  });

  it('marca las reseñas semilla como ejemplo', async () => {
    mockResenas = [
      {
        id: 'resena-1',
        calificacion: 4,
        texto: 'Muy buen recorrido.',
        origen: 'semilla',
        creadoEn: '2026-12-01T10:00:00.000Z',
        autor: { nombre: 'Equipo Trekko' },
      },
    ];
    await render(<PantallaFicha />);

    expect(screen.getByText('Equipo Trekko')).toBeOnTheScreen();
    expect(screen.getAllByText(t('ficha.ejemplo')).length).toBeGreaterThan(0);
    expect(screen.getByText(t('ficha.semillaAyuda'))).toBeOnTheScreen();
  });

  it('sin conexión muestra un estado vacío explícito', async () => {
    Object.assign(mockEstadoFicha, {
      ficha: null,
      tarifas: [],
      duracion: null,
      prestador: null,
      sinRed: true,
    });
    await render(<PantallaFicha />);

    expect(screen.getByText(t('comun.sinConexion'))).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.detalleVacia)).toBeOnTheScreen();
  });
});
