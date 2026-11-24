import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * Prueba de carga básica (BACK-07 tarea 9, RNF-01).
 *
 * 50 usuarios simultáneos durante 2 minutos contra GET /pois/cercanos.
 * Umbral: p95 < 1 s y menos del 1 % de peticiones fallidas.
 *
 * Uso:
 *   k6 run -e BASE_URL=https://trekko.example.org infra/k6/pois-cercanos.js
 * o con Docker (ver infra/scripts/prueba-carga-k6.sh).
 */
export const options = {
  scenarios: {
    pois_cercanos: {
      executor: 'constant-vus',
      vus: Number(__ENV.K6_VUS || 50),
      duration: __ENV.K6_DURACION || '2m',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1000'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:3000';
const LAT = __ENV.LAT || '21.8798228';
const LNG = __ENV.LNG || '-102.2960467';
const RADIO_M = __ENV.RADIO_M || '5000';

/**
 * El catálogo exige JWT (decisión de BACK-03). Se registra un usuario efímero
 * y se hace login UNA vez; los 50 VUs reutilizan el access token (15 min).
 * La BD de la prueba es temporal y se elimina al terminar.
 */
export function setup() {
  const correo = `k6-${Date.now()}@trekko.test`;
  const password = 'K6-Carga-2026';
  const cabeceras = { 'Content-Type': 'application/json' };

  const registro = http.post(
    `${BASE_URL}/auth/register`,
    JSON.stringify({
      nombre: 'Carga K6',
      correo,
      password,
      aceptaAviso: true,
    }),
    { headers: cabeceras },
  );
  check(registro, { 'registro k6 (201)': (r) => r.status === 201 });

  const login = http.post(
    `${BASE_URL}/auth/login`,
    JSON.stringify({ correo, password }),
    { headers: cabeceras },
  );
  check(login, { 'login k6 (200)': (r) => r.status === 200 });

  return { accessToken: login.json('tokens.accessToken') };
}

export default function (datos) {
  const url = `${BASE_URL}/pois/cercanos?lat=${LAT}&lng=${LNG}&radioM=${RADIO_M}&limit=20&page=1`;
  const respuesta = http.get(url, {
    headers: { Authorization: `Bearer ${datos.accessToken}` },
  });

  check(respuesta, {
    'HTTP 200': (r) => r.status === 200,
    'respuesta paginada': (r) => {
      try {
        const cuerpo = r.json();
        return Array.isArray(cuerpo.data) && typeof cuerpo.meta?.total === 'number';
      } catch {
        return false;
      }
    },
  });

  // Pausa corta: evita un bucle cerrado irreal y mantiene 50 usuarios activos.
  sleep(0.5);
}
