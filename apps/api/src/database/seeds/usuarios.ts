import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import type { EntityManager } from 'typeorm';

/**
 * DB-03 — Usuarios base de Fase 1 (§4).
 *
 * - `admin`: credenciales SOLO desde `.env` local (`ADMIN_SEED_*`), nunca en el
 *   repositorio. Hash bcrypt con costo 12 (configurable por `BCRYPT_COST`).
 * - `sistema`: autor de Trekko Originals; sin login posible porque el valor
 *   aleatorio hasheado se descarta al terminar la ejecución.
 *
 * Idempotencia: `ON CONFLICT (correo) DO NOTHING`. Re-ejecutar el seed NO
 * sobrescribe la contraseña de un admin existente (decisión DB03-04).
 */

export interface CredencialesAdmin {
  correo: string;
  password: string;
  costoBcrypt: number;
}

export interface ResultadoUsuarios {
  admin: 'creado' | 'existente';
  sistema: 'creado' | 'existente';
  /** Perfiles de rol distintos de admin/sistema creados en esta corrida. */
  perfiles: number;
}

export const CORREO_SISTEMA = 'sistema@trekko.local';

/** Los seis perfiles de desarrollo (docs/sistema/10_DATOS_SEEDS_OPERACION.md). */
export const PERFILES_DEV: readonly {
  correo: string;
  nombre: string;
  roles: string[];
  modo: string;
}[] = [
  { correo: 'explorador@trekko.local', nombre: 'Perfil Explorador', roles: ['explorador'], modo: 'explorador' },
  { correo: 'creador@trekko.local', nombre: 'Perfil Creador', roles: ['explorador', 'creador'], modo: 'creador' },
  { correo: 'anfitrion@trekko.local', nombre: 'Perfil Anfitrion', roles: ['explorador', 'anfitrion'], modo: 'anfitrion' },
  { correo: 'institucional@trekko.local', nombre: 'Perfil Institucional', roles: ['explorador', 'institucional'], modo: 'institucional' },
];

const COSTO_BCRYPT_POR_DEFECTO = 12;
const COSTO_MINIMO = 10;
const COSTO_MAXIMO = 15;
const PASSWORD_MINIMA = 8;
/** bcrypt ignora silenciosamente lo que exceda 72 bytes. */
const PASSWORD_MAXIMA_BYTES = 72;

/**
 * Valida las credenciales del admin antes de abrir conexión o hashear, para
 * que un `.env` incompleto falle con un mensaje claro y sin tocar la BD.
 */
export function leerCredencialesAdmin(
  ambiente: NodeJS.ProcessEnv = process.env,
): CredencialesAdmin {
  const correo = ambiente.ADMIN_SEED_CORREO?.trim();
  const password = ambiente.ADMIN_SEED_PASSWORD ?? '';

  if (!correo) {
    throw new Error(
      'Falta ADMIN_SEED_CORREO en el entorno. DB-03 no inventa credenciales de administrador.',
    );
  }

  if (password.length < PASSWORD_MINIMA) {
    throw new Error(
      `ADMIN_SEED_PASSWORD falta o tiene menos de ${PASSWORD_MINIMA} caracteres. ` +
        'Defínela en apps/api/.env (archivo ignorado por git).',
    );
  }

  if (Buffer.byteLength(password, 'utf8') > PASSWORD_MAXIMA_BYTES) {
    throw new Error(
      `ADMIN_SEED_PASSWORD supera ${PASSWORD_MAXIMA_BYTES} bytes; bcrypt truncaría el resto.`,
    );
  }

  const costoConfigurado = Number.parseInt(ambiente.BCRYPT_COST ?? '', 10);
  const costoBcrypt = Number.isNaN(costoConfigurado)
    ? COSTO_BCRYPT_POR_DEFECTO
    : costoConfigurado;

  if (costoBcrypt < COSTO_MINIMO || costoBcrypt > COSTO_MAXIMO) {
    throw new Error(
      `BCRYPT_COST debe estar entre ${COSTO_MINIMO} y ${COSTO_MAXIMO} (recibido: ${costoBcrypt}).`,
    );
  }

  return { correo, password, costoBcrypt };
}

async function existeCorreo(manager: EntityManager, correo: string): Promise<boolean> {
  const filas = await manager.query<Array<{ existe: boolean }>>(
    'SELECT EXISTS (SELECT 1 FROM usuario WHERE correo = $1) AS existe',
    [correo],
  );
  return filas[0]?.existe === true;
}

/**
 * Crea el admin y el usuario de sistema si no existen.
 * Comprueba primero para no gastar dos hashes bcrypt en cada corrida; el
 * `ON CONFLICT DO NOTHING` cubre una posible carrera entre procesos.
 */
export async function sembrarUsuarios(
  manager: EntityManager,
  credenciales: CredencialesAdmin,
): Promise<ResultadoUsuarios> {
  let admin: ResultadoUsuarios['admin'] = 'existente';
  if (!(await existeCorreo(manager, credenciales.correo))) {
    const hash = await bcrypt.hash(credenciales.password, credenciales.costoBcrypt);
    await manager.query(
      `
        INSERT INTO usuario (nombre, correo, hash_password, roles, modo_activo, acepto_aviso_en)
        VALUES ($1, $2, $3, ARRAY['explorador', 'admin']::rol_usuario[], 'admin', now())
        ON CONFLICT (correo) DO NOTHING
      `,
      ['Administrador Trekko', credenciales.correo, hash],
    );
    admin = 'creado';
  }

  let sistema: ResultadoUsuarios['sistema'] = 'existente';
  if (!(await existeCorreo(manager, CORREO_SISTEMA))) {
    // Hash de un valor aleatorio que se descarta: la cuenta no puede iniciar
    // sesión, pero cumple `ck_usuario_password` para proveedor local.
    const descartado = randomBytes(32).toString('hex');
    const hash = await bcrypt.hash(descartado, credenciales.costoBcrypt);
    await manager.query(
      `
        INSERT INTO usuario (nombre, correo, hash_password, acepto_aviso_en)
        VALUES ($1, $2, $3, now())
        ON CONFLICT (correo) DO NOTHING
      `,
      ['Sistema Trekko', CORREO_SISTEMA, hash],
    );
    sistema = 'creado';
  }

  // Perfiles de desarrollo con la misma contraseña configurada para el admin.
  // `ON CONFLICT DO NOTHING` conserva cualquier contraseña ya existente.
  const hashPerfiles = await bcrypt.hash(credenciales.password, credenciales.costoBcrypt);
  let perfiles = 0;
  for (const perfil of PERFILES_DEV) {
    const creadas = await manager.query<Array<{ id: string }>>(
      `
        INSERT INTO usuario (nombre, correo, hash_password, roles, modo_activo, acepto_aviso_en)
        VALUES ($1, $2, $3, $4::rol_usuario[], $5::rol_usuario, now())
        ON CONFLICT (correo) DO NOTHING
        RETURNING id
      `,
      [perfil.nombre, perfil.correo, hashPerfiles, perfil.roles, perfil.modo],
    );
    perfiles += creadas.length;
  }

  return { admin, sistema, perfiles };
}
