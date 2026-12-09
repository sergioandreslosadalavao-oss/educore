/**
 * validacion.js — Reglas de dominio del formulario.
 *
 * Responsabilidad única: decidir si los valores ingresados son válidos y
 * preparar el objeto que se envía a la API. No toca el DOM ni hace peticiones.
 */

import { ENTIDADES } from "../config/entidades.js";

const PATRON_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;
const PATRON_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const dosDigitos = (n) => String(n).padStart(2, "0");

/** Fecha local en formato ISO (YYYY-MM-DD), sin desfase de zona horaria. */
export const isoLocal = (fecha) =>
  `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`;

export const hoyISO = () => isoLocal(new Date());

/** Normaliza texto: recorta extremos y colapsa espacios internos. */
export function normalizarTexto(valor) {
  return String(valor ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Formatea una fecha ISO como DD/MM/AAAA para los mensajes. */
export function formatearFecha(iso) {
  if (!iso) return "";
  const [anio, mes, dia] = String(iso).split("-");
  if (!anio || !mes || !dia) return String(iso);
  return `${dia}/${mes}/${anio}`;
}

function fechaValida(texto) {
  const partes = PATRON_FECHA.exec(texto);
  if (!partes) return false;
  const anio = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  const fecha = new Date(anio, mes - 1, dia);
  return (
    fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia
  );
}

/** Cota inferior de una fecha, calculada según la regla del campo. */
export function fechaMinima(campo) {
  if (campo.edadMaxima) {
    const hoy = new Date();
    return isoLocal(new Date(hoy.getFullYear() - campo.edadMaxima, hoy.getMonth(), hoy.getDate()));
  }
  return campo.minFecha ?? null;
}

/** Cota superior de una fecha, calculada según la regla del campo. */
export function fechaMaxima(campo) {
  if (campo.edadMinima) {
    const hoy = new Date();
    return isoLocal(new Date(hoy.getFullYear() - campo.edadMinima, hoy.getMonth(), hoy.getDate()));
  }
  if (campo.maxHoy) return hoyISO();
  return campo.maxFecha ?? null;
}

/**
 * Valida un campo aislado.
 * @returns {string|null} Mensaje de error, o null si el valor es aceptable.
 */
export function validarCampo(campo, valorBruto) {
  const esTexto =
    campo.cast !== "boolean" &&
    campo.cast !== "number" &&
    campo.type !== "number" &&
    campo.type !== "date";
  const valor = esTexto
    ? normalizarTexto(valorBruto)
    : typeof valorBruto === "string"
      ? valorBruto.trim()
      : valorBruto;
  const vacio = valor === "" || valor === null || valor === undefined;

  if (vacio) return campo.required ? "Este campo es obligatorio." : null;
  if (campo.cast === "boolean") return null;

  if (campo.cast === "number" || campo.type === "number") {
    const numero = Number(valor);
    if (!Number.isFinite(numero)) return "Debe ser un número válido.";
    if (campo.integer && !Number.isInteger(numero)) return "Debe ser un número entero.";
    if (campo.maxDecimales !== undefined) {
      const factor = 10 ** campo.maxDecimales;
      if (Math.abs(Math.round(numero * factor) - numero * factor) > 1e-9) {
        return `Máximo ${campo.maxDecimales} ${campo.maxDecimales === 1 ? "decimal" : "decimales"}.`;
      }
    }
    if (campo.min !== undefined && numero < campo.min) {
      return `Debe ser mayor o igual a ${campo.min}.`;
    }
    if (campo.max !== undefined && numero > campo.max) {
      return `Debe ser menor o igual a ${campo.max}.`;
    }
    return null;
  }

  if (campo.type === "date") {
    if (!fechaValida(valor)) return "La fecha no es válida.";
    const minimo = fechaMinima(campo);
    if (minimo && valor < minimo) {
      return `La fecha no puede ser anterior a ${formatearFecha(minimo)}.`;
    }
    const maximo = fechaMaxima(campo);
    if (maximo && valor > maximo) {
      return campo.edadMinima
        ? `La fecha no puede ser posterior a ${formatearFecha(maximo)} (edad mínima ${campo.edadMinima} años).`
        : `La fecha no puede ser posterior a ${formatearFecha(maximo)}.`;
    }
    return null;
  }

  if (campo.type === "email" && !PATRON_CORREO.test(valor)) {
    return "Ingrese un correo válido (usuario@dominio.com).";
  }

  if (campo.minLength && valor.length < campo.minLength) {
    return `Debe tener al menos ${campo.minLength} caracteres.`;
  }
  if (campo.maxLength && valor.length > campo.maxLength) {
    return `No puede superar ${campo.maxLength} caracteres.`;
  }
  if (campo.pattern && !campo.pattern.test(valor)) {
    return campo.patternMsg ?? "El formato no es válido.";
  }

  return null;
}

/**
 * Valida todos los campos de una entidad.
 * @returns {Map<string,string>} nombre del campo → mensaje de error.
 */
export function validarEntidad(entidad, datos) {
  const errores = new Map();
  for (const campo of ENTIDADES[entidad].campos) {
    const mensaje = validarCampo(campo, datos[campo.name]);
    if (mensaje) errores.set(campo.name, mensaje);
  }
  return errores;
}

/**
 * Convierte los valores del formulario al tipo que corresponde antes de
 * enviarlos: booleanos, números y texto normalizado. Los campos opcionales
 * vacíos se omiten.
 */
export function prepararPayload(entidad, datos) {
  const salida = {};

  for (const campo of ENTIDADES[entidad].campos) {
    const bruto = datos[campo.name] ?? "";

    if (campo.cast === "boolean") {
      salida[campo.name] = bruto === "true" || bruto === true;
      continue;
    }

    if (campo.cast === "number" || campo.type === "number") {
      if (bruto === "" && !campo.required) {
        salida[campo.name] = null;
        continue;
      }
      salida[campo.name] = Number(bruto);
      continue;
    }

    let texto = normalizarTexto(bruto);
    if (campo.mayusculas) texto = texto.toUpperCase();
    if (campo.type === "email") texto = texto.toLowerCase();
    salida[campo.name] = texto;
  }

  return salida;
}
