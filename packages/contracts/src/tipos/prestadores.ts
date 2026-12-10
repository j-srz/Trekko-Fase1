/** Contratos del prestador (E-47 / E-56). */
import type { ServicioResumen } from './servicios';

/** `prestador.tipo`. */
export type TipoPrestador = 'persona' | 'empresa' | 'cooperativa';

/** `prestador.estado`. */
export type EstadoPrestador = 'activo' | 'suspendido';

/** POST /prestadores: el dueño sale del token, nunca del cuerpo. */
export interface CrearPrestadorPeticion {
  tipo: TipoPrestador;
  nombre: string;
  descripcion?: string;
  telefono?: string;
  whatsapp?: string;
  correoContacto?: string;
  sitioWeb?: string;
  instagram?: string;
  idiomas?: string[];
}

/**
 * PATCH /prestadores/mio. `verificado` y `estado` son de administración y no se
 * aceptan aquí.
 */
export interface ActualizarPrestadorPeticion {
  tipo?: TipoPrestador;
  nombre?: string;
  descripcion?: string | null;
  telefono?: string | null;
  whatsapp?: string | null;
  correoContacto?: string | null;
  sitioWeb?: string | null;
  instagram?: string | null;
  idiomas?: string[];
}

/** Perfil público del prestador (E-56). */
export interface PrestadorPublico {
  id: string;
  tipo: TipoPrestador;
  nombre: string;
  descripcion: string | null;
  telefono: string | null;
  whatsapp: string | null;
  correoContacto: string | null;
  sitioWeb: string | null;
  instagram: string | null;
  idiomas: string[];
  verificado: boolean;
  estado: EstadoPrestador;
  creadoEn: string;
  actualizadoEn: string;
}

/** Perfil propio (GET /prestadores/mio): incluye la cuenta vinculada. */
export interface PrestadorPropio extends PrestadorPublico {
  usuarioId: string | null;
}

/** GET /prestadores/:id: perfil + servicios publicados resumidos. */
export interface PrestadorDetalle extends PrestadorPublico {
  servicios: ServicioResumen[];
}

/** PATCH /admin/prestadores/:id: verificación y suspensión. */
export interface ActualizarPrestadorAdminPeticion {
  verificado?: boolean;
  estado?: EstadoPrestador;
}
