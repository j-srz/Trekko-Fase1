import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { cadenas } from '@/core/i18n/es';

import { crearPoiVista } from '../../../../test/helpers/fakes-catalogo';
import { TESTID } from '../../catalogo/types';

const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'fonda' }),
  useRouter: () => ({ back: mockBack, push: jest.fn() }),
}));

let mockEstadoPoi = {
  poi: null as ReturnType<typeof crearPoiVista> | null,
  cargando: false,
  actualizando: false,
  sinRed: false,
  error: null as string | null,
  recargar: jest.fn(),
};

jest.mock('@/features/catalogo/hooks/usePoi', () => ({
  usePoi: () => mockEstadoPoi,
}));

import PantallaPoi from '../../../../app/poi/[id]';

const DETALLE = crearPoiVista({
  id: 'fonda',
  nombre: 'Fonda La Esquina',
  categoria: { id: 1, slug: 'comida', nombre: 'Restaurante' },
  ubicacion: { lat: 21.8798228, lng: -102.2960467 },
  costoPromedio: 120,
  descripcion: 'Comida casera de Aguascalientes.',
  direccion: 'Calle Colón 123',
  horario: {
    lun: [['09:00', '18:00']],
    mar: [['10:00', '20:00']],
    mie: [],
    jue: [],
    vie: [],
    sab: [],
    dom: [],
  },
  duracionVisitaMin: 45,
  puntoSeguro: true,
  enlaces: {
    whatsapp: 'https://wa.me/523312345678',
    llamada: 'tel:+523312345678',
  },
  fotos: ['https://cdn.trekko.mx/fonda.jpg'],
});

describe('ficha de POI (FRONT-04 tarea 4)', () => {
  beforeEach(() => {
    mockBack.mockReset();
    mockEstadoPoi = {
      poi: DETALLE,
      cargando: false,
      actualizando: false,
      sinRed: false,
      error: null,
      recargar: jest.fn(),
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('muestra nombre, horario, costo, dirección, fotos y reseñas con transparencia', async () => {
    await render(<PantallaPoi />);

    expect(
      screen.getByRole('header', { name: 'Fonda La Esquina' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('Comida casera de Aguascalientes.')).toBeOnTheScreen();
    expect(screen.getByText('09:00–18:00')).toBeOnTheScreen();
    expect(screen.getByText(cadenas.catalogo.sinResenas)).toBeOnTheScreen();
    expect(screen.getByText('120 pesos')).toBeOnTheScreen();
    expect(screen.getByText('Calle Colón 123')).toBeOnTheScreen();
    expect(screen.getByLabelText(`${cadenas.catalogo.fotoDe} Fonda La Esquina`)).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.botonWhatsapp)).toBeOnTheScreen();
    expect(screen.getByTestId(TESTID.botonLlamar)).toBeOnTheScreen();
  });

  it('abre "Cómo llegar" con la URL universal de Google Maps', async () => {
    const abrir = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<PantallaPoi />);

    await fireEvent.press(screen.getByTestId(TESTID.fichaComoLlegar));

    await waitFor(() =>
      expect(abrir).toHaveBeenCalledWith(
        'https://www.google.com/maps/dir/?api=1&destination=21.879823,-102.296047',
      ),
    );
  });

  it('sin detalle cacheado muestra estados explícitos y el aviso offline', async () => {
    mockEstadoPoi = {
      ...mockEstadoPoi,
      // El API devuelve `''` cuando el dato no existe.
      poi: crearPoiVista({
        nombre: 'Kiosco',
        descripcion: '',
        direccion: '',
        horario: null,
        fotos: [],
      }),
      sinRed: true,
    };
    await render(<PantallaPoi />);

    expect(screen.getByText(cadenas.comun.sinConexion)).toBeOnTheScreen();
    expect(screen.getByText(cadenas.catalogo.sinDescripcion)).toBeOnTheScreen();
    expect(screen.getByText(cadenas.catalogo.sinDireccion)).toBeOnTheScreen();
    // Aparece en el estado de la cabecera y en la sección de horario.
    expect(screen.getAllByText(cadenas.catalogo.horarioNoDisponible).length).toBeGreaterThan(0);
  });

  it('si el POI no existe muestra el estado vacío y permite volver', async () => {
    mockEstadoPoi = { ...mockEstadoPoi, poi: null };
    await render(<PantallaPoi />);

    expect(screen.getByText(cadenas.catalogo.fichaNoEncontrada)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId(TESTID.fichaVolver));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('mientras carga muestra el indicador accesible', async () => {
    mockEstadoPoi = { ...mockEstadoPoi, poi: null, cargando: true };
    await render(<PantallaPoi />);

    expect(screen.getByTestId(TESTID.fichaCargando)).toBeOnTheScreen();
  });

  it('muestra el badge de datos de ejemplo y el origen del contacto (OLA-1)', async () => {
    mockEstadoPoi = {
      ...mockEstadoPoi,
      poi: crearPoiVista({ ...DETALLE, esEjemplo: true, contactoOrigen: 'negocio' }),
    };
    await render(<PantallaPoi />);

    expect(screen.getByText(cadenas.catalogo.datosEjemplo)).toBeOnTheScreen();
    expect(screen.getByText(cadenas.catalogo.contacto.origenNegocio)).toBeOnTheScreen();
  });
});
