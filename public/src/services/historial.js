/**
 * historial.js — Registro local de operaciones.
 *
 * Guarda en localStorage las acciones realizadas desde este navegador para
 * mostrarlas en el dashboard. No reemplaza la persistencia de db.json: es un
 * historial de actividad de la interfaz.
 */

const CLAVE = "educore.historial.v1";
const MAXIMO = 50;

export function leer() {
  try {
    const valor = window.localStorage.getItem(CLAVE);
    const lista = valor ? JSON.parse(valor) : [];
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

export function registrar(evento) {
  const registro = { ...evento, fecha: new Date().toISOString() };
  const lista = [registro, ...leer()].slice(0, MAXIMO);
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(lista));
  } catch {
    // Almacenamiento lleno o bloqueado: la operación principal no se ve afectada.
  }
  return lista;
}

export function limpiar() {
  try {
    window.localStorage.removeItem(CLAVE);
  } catch {
    // Sin almacenamiento disponible no hay nada que limpiar.
  }
}
