/**
 * api.js — Capa de consumo de servicios.
 *
 * Responsabilidad única: comunicarse por HTTP con la API REST simulada.
 * No conoce el DOM, ni el estado de la interfaz, ni los eventos del usuario.
 */

// Usa el mismo origen cuando json-server sirve los estáticos (local o vía túnel),
// y mantiene localhost:3000 cuando el cliente corre por separado (p. ej. puerto 5500 u 8000).
const esClienteSeparado =
  window.location.protocol === "file:" ||
  ["5500", "8000"].includes(window.location.port);

export const API_BASE_URL = esClienteSeparado
  ? "http://localhost:3000"
  : window.location.origin;

/** Colecciones expuestas por db.json. */
export const RECURSOS = [
  "programas",
  "aprendices",
  "instructores",
  "cursos",
  "matriculas",
  "calificaciones",
];

/**
 * Error tipado para respuestas HTTP no exitosas (4xx / 5xx).
 * Expone el código de estado para que la interfaz decida cómo informarlo.
 */
export class HttpError extends Error {
  constructor({ status, statusText, method, url, detail }) {
    super(`HTTP ${status} ${statusText} — ${method} ${url}`);
    this.name = "HttpError";
    this.status = status;
    this.statusText = statusText;
    this.method = method;
    this.url = url;
    this.detail = detail;
  }
}

function construirUrl(recurso, id) {
  if (!RECURSOS.includes(recurso)) {
    throw new TypeError(`Recurso no válido: ${recurso}`);
  }
  return id === undefined || id === null
    ? `/${recurso}`
    : `/${recurso}/${encodeURIComponent(id)}`;
}

/**
 * Ejecuta una petición fetch y normaliza la respuesta.
 * @returns {Promise<{method:string,url:string,status:number,statusText:string,data:any}>}
 * @throws {HttpError} cuando el código de respuesta no es 2xx.
 */
async function request(method, recurso, id, body) {
  const url = `${API_BASE_URL}${construirUrl(recurso, id)}`;
  // `cache: "no-store"` evita respuestas 304 Not Modified: cada consulta
  // debe reflejar el código real de la operación (200 OK en GET).
  const options = { method, cache: "no-store", headers: { Accept: "application/json" } };

  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);
  const raw = await response.text();

  let data = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = raw;
    }
  }

  const resultado = {
    method,
    url,
    status: response.status,
    statusText: response.statusText,
    data,
  };

  if (!response.ok) {
    throw new HttpError({ ...resultado, detail: data });
  }

  return resultado;
}

/* ------------------------------------------------------------------ */
/* Operaciones genéricas (CRUD sobre cualquier colección)              */
/* ------------------------------------------------------------------ */

export const listar = (recurso) => request("GET", recurso);
export const obtener = (recurso, id) => request("GET", recurso, id);
export const crear = (recurso, datos) => request("POST", recurso, undefined, datos);
export const actualizar = (recurso, id, datos) => request("PUT", recurso, id, datos);
export const actualizarParcial = (recurso, id, datos) => request("PATCH", recurso, id, datos);
export const eliminar = (recurso, id) => request("DELETE", recurso, id);

/* ------------------------------------------------------------------ */
/* Operaciones específicas usadas por los módulos de la interfaz       */
/* ------------------------------------------------------------------ */

export const listarProgramas = () => listar("programas");
export const listarAprendices = () => listar("aprendices");
export const listarInstructores = () => listar("instructores");
export const listarCursos = () => listar("cursos");
export const listarMatriculas = () => listar("matriculas");
export const listarCalificaciones = () => listar("calificaciones");

export const crearAprendiz = (datos) => crear("aprendices", datos);
export const cambiarEstadoAprendiz = (id, estado) =>
  actualizarParcial("aprendices", id, { estado });
export const eliminarAprendiz = (id) => eliminar("aprendices", id);
export const crearMatricula = (datos) => crear("matriculas", datos);

/**
 * Consulta un recurso inexistente para demostrar el manejo de 404 Not Found.
 * La interfaz debe capturar el error y continuar funcionando.
 */
export const consultarRecursoInexistente = () =>
  request("GET", "aprendices", `id-inexistente-${Date.now()}`);
