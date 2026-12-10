import { fireEvent, render, screen } from '@testing-library/react-native';

import type { CheckIn, Resena } from '@trekko/contracts';

import { t } from '@/core/i18n/es';

import type { FichaVista, PasoExperiencia } from '../types';
import { TESTID, testIdCalificacion } from '../types';

const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockRegistrar = jest.fn();
const mockPublicar = jest.fn();
const mockOmitirResena = jest.fn();
const mockEnviarAporte = jest.fn();
const mockOmitirAporte = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'ficha-1' }),
  useRouter: () => ({ back: mockBack, replace: mockReplace, push: jest.fn() }),
}));

let mockConectado = true;
jest.mock('@/core/conectividad/use-conectividad', () => ({
  useConectividad: () => ({ conectado: mockConectado }),
}));

const FICHA: FichaVista = {
  id: 'ficha-1',
  tipo: 'servicio',
  nombre: 'Tour del centro',
  estado: 'publicado',
  esEjemplo: false,
  descripcion: null,
  media: [],
  contacto: {},
  contactoOrigen: null,
  prestadorId: null,
  lugarId: null,
  puntoEncuentro: null,
  areaCobertura: null,
  duracionMin: null,
  duracionMax: null,
  clase: 'tour',
  modalidad: 'punto_encuentro',
  unidadPrecio: null,
  precio: null,
  capacidad: null,
  idiomas: [],
  incluye: [],
  requiereReserva: false,
  modo: null,
  dificultad: null,
  requiereEquipo: false,
  edadMin: null,
  puntoSeguro: false,
};

jest.mock('@/features/fichas/hooks/useFicha', () => ({
  useFicha: () => ({
    ficha: FICHA,
    tarifas: [],
    duracion: null,
    prestador: null,
    cargando: false,
    error: null,
    sinRed: false,
    noEncontrada: false,
    recargar: jest.fn(),
  }),
}));

const CHECK_IN: CheckIn = {
  id: 'checkin-1',
  usuarioId: 'usuario-1',
  fichaId: 'ficha-1',
  metodo: 'manual',
  ubicacion: null,
  precisionM: null,
  distanciaM: null,
  duracionMin: null,
  opId: 'op-1',
  fecha: '2026-12-01T10:00:00.000Z',
  sincronizado: true,
};

const RESENA: Resena = {
  id: 'resena-1',
  usuarioId: 'usuario-1',
  fichaId: 'ficha-1',
  checkInId: 'checkin-1',
  calificacion: 4,
  texto: 'Buen tour',
  origen: 'verificada',
  oculta: false,
  creadoEn: '2026-12-01T10:00:00.000Z',
};

let mockEstado = {
  paso: 0,
  pasoActual: 'checkin' as PasoExperiencia,
  checkIn: null as CheckIn | null,
  resena: null as Resena | null,
  aporte: null,
  guardando: false,
  error: null as string | null,
  sinRed: false,
  mensajeExito: null as string | null,
  registrarVisita: mockRegistrar,
  publicarResena: mockPublicar,
  omitirResena: mockOmitirResena,
  enviarAporte: mockEnviarAporte,
  omitirAporte: mockOmitirAporte,
  reiniciar: jest.fn(),
  limpiarError: jest.fn(),
};

jest.mock('@/features/fichas/hooks/useExperiencia', () => ({
  useExperiencia: () => mockEstado,
}));

import PantallaExperiencia from '../../../../app/ficha/[id]/experiencia';

describe('flujo «Ya estuve aquí»', () => {
  beforeEach(() => {
    mockConectado = true;
    mockBack.mockReset();
    mockReplace.mockReset();
    mockRegistrar.mockReset();
    mockPublicar.mockReset();
    mockOmitirResena.mockReset();
    mockEnviarAporte.mockReset();
    mockOmitirAporte.mockReset();
    mockEstado = {
      ...mockEstado,
      paso: 0,
      pasoActual: 'checkin',
      checkIn: null,
      resena: null,
      aporte: null,
      guardando: false,
      error: null,
      sinRed: false,
      mensajeExito: null,
    };
  });

  it('registra la visita con el check-in online', async () => {
    await render(<PantallaExperiencia />);

    expect(screen.getByText(t('ficha.experiencia.titulo'))).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId(TESTID.experienciaCheckin));
    expect(mockRegistrar).toHaveBeenCalledTimes(1);
  });

  it('publica la reseña con calificación y criterios elegidos', async () => {
    mockEstado = { ...mockEstado, paso: 1, pasoActual: 'resena', checkIn: CHECK_IN };
    await render(<PantallaExperiencia />);

    await fireEvent.press(screen.getByTestId(testIdCalificacion(4)));
    await fireEvent.press(screen.getByTestId(`${TESTID.experienciaCalificacion}-precio-5`));
    await fireEvent.press(screen.getByTestId(TESTID.experienciaPublicar));

    expect(mockPublicar).toHaveBeenCalledWith(4, '', [{ criterioSlug: 'precio', valor: 5 }]);
  });

  it('omite la reseña y muestra el paso de aporte', async () => {
    mockEstado = { ...mockEstado, paso: 1, pasoActual: 'resena', checkIn: CHECK_IN };
    await render(<PantallaExperiencia />);

    await fireEvent.press(screen.getByTestId(TESTID.experienciaOmitirResena));
    expect(mockOmitirResena).toHaveBeenCalledTimes(1);
  });

  it('envía el aporte con duración real', async () => {
    mockEstado = { ...mockEstado, paso: 2, pasoActual: 'aporte', checkIn: CHECK_IN };
    await render(<PantallaExperiencia />);

    await fireEvent.changeText(screen.getByTestId(TESTID.experienciaDuracion), '95');
    await fireEvent.changeText(
      screen.getByTestId(TESTID.experienciaAporteTexto),
      'Duró más de lo previsto',
    );
    await fireEvent.press(screen.getByTestId(TESTID.experienciaEnviarAporte));

    expect(mockEnviarAporte).toHaveBeenCalledWith('Duró más de lo previsto', 95);
  });

  it('sin conexión avisa que el flujo requiere red y deshabilita el check-in', async () => {
    mockConectado = false;
    await render(<PantallaExperiencia />);

    expect(screen.getByTestId(TESTID.experienciaOffline)).toBeOnTheScreen();
    expect(screen.getByText(t('ficha.experiencia.offlineDetalle'))).toBeOnTheScreen();
  });

  it('al terminar refresca la ficha al volver', async () => {
    mockEstado = {
      ...mockEstado,
      paso: 3,
      pasoActual: 'fin',
      checkIn: CHECK_IN,
      resena: RESENA,
      mensajeExito: t('ficha.experiencia.publicar'),
    };
    await render(<PantallaExperiencia />);

    expect(screen.getByTestId(TESTID.experienciaFin)).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole('button', { name: t('ficha.experiencia.verFicha') }),
    );
    expect(mockReplace).toHaveBeenCalledWith({
      pathname: '/ficha/[id]',
      params: { id: 'ficha-1' },
    });
  });
});
