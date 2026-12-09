/**
 * main.js — Lógica de interfaz (controladores).
 * Orquesta estado, eventos y peticiones para las seis entidades de db.json.
 */

import * as api from "./services/api.js";
import * as ui from "./ui/ui.js";
import * as historial from "./services/historial.js";
import { renderDashboard } from "./ui/dashboard.js";
import { ENTIDADES, nombreCompleto } from "./config/entidades.js";
import { validarCampo, validarEntidad, prepararPayload } from "./domain/validacion.js";

const state = {
  programas: [],
  aprendices: [],
  instructores: [],
  cursos: [],
  matriculas: [],
  calificaciones: [],
};

let vistaActual = "dashboard";
let editandoId = null;
let termino = "";

/* ------------------------------------------------------------------ */
/* Carga y render                                                      */
/* ------------------------------------------------------------------ */

async function cargarTodo() {
  ui.setConnectionState("pending", "Conectando...");
  try {
    const [programas, aprendices, instructores, cursos, matriculas, calificaciones] =
      await Promise.all([
        api.listarProgramas(),
        api.listarAprendices(),
        api.listarInstructores(),
        api.listarCursos(),
        api.listarMatriculas(),
        api.listarCalificaciones(),
      ]);

    Object.assign(state, {
      programas: programas.data,
      aprendices: aprendices.data,
      instructores: instructores.data,
      cursos: cursos.data,
      matriculas: matriculas.data,
      calificaciones: calificaciones.data,
    });

    render();
    ui.setConnectionState("ok", "En línea");
  } catch (error) {
    manejarError(error, "No se pudo cargar la información.");
  }
}

function normalizarTexto(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function valorColumnaTexto(columna, fila) {
  const valor = columna.valor(fila, state);
  if (columna.tipo === "estado") {
    return typeof valor === "boolean" ? (valor ? "Activo" : "Inactivo") : valor;
  }
  if (columna.tipo === "fecha") {
    return `${ui.formatDate(valor)} ${valor ?? ""}`;
  }
  if (columna.tipo === "nota") {
    const nota = Number(valor);
    return Number.isFinite(nota) ? `${nota.toFixed(1)} ${valor}` : valor;
  }
  return valor;
}

function textoBuscable(entidad, fila) {
  const def = ENTIDADES[entidad];
  const valoresColumnas = (def?.columnas ?? []).map((col) => valorColumnaTexto(col, fila));
  const valoresCrudos = Object.entries(fila)
    .filter(([clave]) => clave !== "id" && !clave.endsWith("Id"))
    .map(([, valor]) => valor);
  return normalizarTexto([...valoresColumnas, ...valoresCrudos].join(" "));
}

function filasVisibles() {
  const filas = state[vistaActual] ?? [];
  if (!termino) return filas;
  const t = normalizarTexto(termino);
  return filas.filter((fila) => textoBuscable(vistaActual, fila).includes(t));
}

function render() {
  if (vistaActual === "dashboard") {
    renderDashboard(state, historial.leer());
    return;
  }
  ui.renderTabla(vistaActual, filasVisibles(), state);
}

/* ------------------------------------------------------------------ */
/* Formulario                                                          */
/* ------------------------------------------------------------------ */

function leerFormulario() {
  const def = ENTIDADES[vistaActual];
  const form = document.getElementById("entity-form");
  const datos = {};

  def.campos.forEach((campo) => {
    const control = form.querySelector(`[name="${campo.name}"]`);
    datos[campo.name] = control ? control.value : "";
  });

  return datos;
}

function abrirNuevo() {
  editandoId = null;
  ui.construirFormulario(vistaActual, null, state);
  ui.abrirModal(`Nuevo ${ENTIDADES[vistaActual].singular}`);
}

function abrirEdicion(id) {
  const item = state[vistaActual].find((x) => String(x.id) === String(id));
  if (!item) return;
  editandoId = id;
  ui.construirFormulario(vistaActual, item, state);
  ui.abrirModal(`Editar ${ENTIDADES[vistaActual].singular}`);
}

/* ------------------------------------------------------------------ */
/* Validaciones previas                                                */
/* ------------------------------------------------------------------ */

function existeDuplicado(entidad, campo, valor) {
  const objetivo = String(valor ?? "").trim().toLowerCase();
  if (!objetivo) return false;
  return (state[entidad] ?? []).some(
    (item) =>
      String(item[campo] ?? "").trim().toLowerCase() === objetivo &&
      String(item.id) !== String(editandoId),
  );
}

function matriculaDuplicada(datos) {
  return state.matriculas.some(
    (m) =>
      String(m.aprendizId) === String(datos.aprendizId) &&
      String(m.cursoId) === String(datos.cursoId) &&
      String(m.id) !== String(editandoId),
  );
}

function validarUnicidad(entidad, datos) {
  if (entidad === "programas" && existeDuplicado("programas", "codigo", datos.codigo)) {
    return {
      campos: ["codigo"],
      mensaje: `El código ${datos.codigo} ya está registrado.`,
    };
  }

  if (entidad === "aprendices" || entidad === "instructores") {
    if (existeDuplicado(entidad, "documento", datos.documento)) {
      return {
        campos: ["documento"],
        mensaje: `El documento ${datos.documento} ya está registrado.`,
      };
    }
    if (existeDuplicado(entidad, "correo", datos.correo)) {
      return {
        campos: ["correo"],
        mensaje: `El correo ${datos.correo} ya está registrado.`,
      };
    }
  }

  if (entidad === "matriculas" && matriculaDuplicada(datos)) {
    return {
      campos: ["aprendizId", "cursoId"],
      mensaje: "Ese aprendiz ya tiene una matrícula en el curso seleccionado.",
    };
  }

  return null;
}

/* ------------------------------------------------------------------ */
/* Descripción legible de un registro (para el historial)              */
/* ------------------------------------------------------------------ */

function describir(entidad, item) {
  if (!item) return "";
  if (entidad === "programas") return `${item.codigo ?? ""} · ${item.nombre ?? ""}`.trim();
  if (entidad === "aprendices" || entidad === "instructores") return nombreCompleto(item);
  if (entidad === "cursos") return item.nombre ?? "";
  if (entidad === "matriculas") return `#${item.id}`;
  return `#${item.id}`;
}

/* ------------------------------------------------------------------ */
/* Mutaciones                                                          */
/* ------------------------------------------------------------------ */

async function guardar(evento) {
  evento.preventDefault();
  const crudos = leerFormulario();

  const errores = validarEntidad(vistaActual, crudos);
  if (errores.size) {
    ui.mostrarErroresFormulario(errores);
    ui.mostrarToast({
      variant: "error",
      message:
        errores.size === 1
          ? "Revise el campo marcado antes de guardar."
          : `Revise los ${errores.size} campos marcados antes de guardar.`,
    });
    return;
  }

  const datos = prepararPayload(vistaActual, crudos);

  const errorUnicidad = validarUnicidad(vistaActual, datos);
  if (errorUnicidad) {
    errorUnicidad.campos.forEach((nombreCampo) =>
      ui.marcarErrorCampo(nombreCampo, errorUnicidad.mensaje),
    );
    document.querySelector(`#entity-form [name="${errorUnicidad.campos[0]}"]`)?.focus();
    ui.mostrarToast({
      variant: "error",
      status: 400,
      message: `${errorUnicidad.mensaje} Validación local: no se envió la petición.`,
    });
    return;
  }

  ui.setGuardando(true);
  const editando = editandoId !== null;

  try {
    const respuesta = editando
      ? await api.actualizar(vistaActual, editandoId, datos)
      : await api.crear(vistaActual, datos);

    const guardado = respuesta.data ?? datos;
    historial.registrar({
      accion: editando ? "editar" : "crear",
      entidad: vistaActual,
      detalle: describir(vistaActual, guardado),
    });

    ui.cerrarModal();
    ui.mostrarToast({
      variant: "success",
      status: respuesta.status,
      message: editando
        ? `${capitalizar(ENTIDADES[vistaActual].singular)} actualizado.`
        : `${capitalizar(ENTIDADES[vistaActual].singular)} registrado.`,
    });
    await cargarTodo();
  } catch (error) {
    manejarError(error, "No se pudo guardar.");
  } finally {
    ui.setGuardando(false);
  }
}

async function eliminar(id) {
  const item = state[vistaActual].find((x) => String(x.id) === String(id));
  if (!item) return;

  const nombre = ENTIDADES[vistaActual].singular;
  if (!window.confirm(`¿Eliminar este ${nombre} definitivamente?`)) return;

  try {
    const respuesta = await api.eliminar(vistaActual, id);
    historial.registrar({
      accion: "eliminar",
      entidad: vistaActual,
      detalle: describir(vistaActual, item),
    });
    ui.mostrarToast({
      variant: "success",
      status: respuesta.status,
      message: `${capitalizar(nombre)} eliminado.`,
    });
    await cargarTodo();
  } catch (error) {
    manejarError(error, "No se pudo eliminar.");
  }
}

async function alternarEstado(id) {
  const aprendiz = state.aprendices.find((x) => String(x.id) === String(id));
  if (!aprendiz) return;
  const estado = aprendiz.estado === "Activo" ? "Inactivo" : "Activo";

  try {
    const respuesta = await api.actualizarParcial("aprendices", id, { estado });
    historial.registrar({
      accion: "estado",
      entidad: "aprendices",
      detalle: `${nombreCompleto(aprendiz)} → ${estado}`,
    });
    ui.mostrarToast({
      variant: "success",
      status: respuesta.status,
      message: `Estado actualizado a ${estado}.`,
    });
    await cargarTodo();
  } catch (error) {
    manejarError(error, "No se pudo cambiar el estado.");
  }
}

/* ------------------------------------------------------------------ */
/* Errores y prueba de 404                                             */
/* ------------------------------------------------------------------ */

function manejarError(error, contexto) {
  if (typeof error?.status === "number") {
    ui.mostrarToast({
      variant: "error",
      status: error.status,
      message: error.status === 404 ? "No se encontró el recurso solicitado." : contexto,
    });
    return;
  }
  ui.setConnectionState("error", "Sin conexión");
  ui.mostrarToast({
    variant: "error",
    message: "No se pudo contactar la API. Verifique que el servidor esté en ejecución.",
  });
}

async function probarRecursoInexistente() {
  try {
    await api.consultarRecursoInexistente();
    ui.mostrarToast({ variant: "info", message: "El recurso consultado existe." });
  } catch (error) {
    manejarError(error, "No se encontró el recurso solicitado.");
  }
}

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

const capitalizar = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

function aplicarTema(tema) {
  const oscuro = tema === "dark";
  document.documentElement.setAttribute("data-bs-theme", oscuro ? "dark" : "light");
  ui.actualizarBotonTema(oscuro);
  try {
    window.localStorage.setItem("educore.tema", oscuro ? "dark" : "light");
  } catch {
    // Sin almacenamiento disponible, el tema solo dura la sesión.
  }
}

function temaInicial() {
  let guardado = null;
  try {
    guardado = window.localStorage.getItem("educore.tema");
  } catch {
    guardado = null;
  }
  if (guardado === "dark" || guardado === "light") return guardado;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function irAVista(vista) {
  vistaActual = vista;
  editandoId = null;
  termino = "";
  const buscador = document.getElementById("search");
  if (buscador) buscador.value = "";
  ui.activarVista(vista);
  render();

  const url = new URL(window.location.href);
  if (vista === "dashboard") url.searchParams.delete("view");
  else url.searchParams.set("view", vista);
  window.history.replaceState({}, "", url);
}

/* ------------------------------------------------------------------ */
/* Eventos y arranque                                                  */
/* ------------------------------------------------------------------ */

function conectarEventos() {
  document.querySelectorAll(".tab, .navbar-brand[data-view]").forEach((el) => {
    el.addEventListener("click", (e) => {
      if (el.tagName === "A") e.preventDefault();
      irAVista(el.dataset.view);
    });
  });

  document.getElementById("btn-nuevo").addEventListener("click", abrirNuevo);

  const form = document.getElementById("entity-form");
  form.addEventListener("submit", guardar);

  // Evita caracteres inválidos en campos numéricos (e, E, +, negativos o decimales en enteros).
  form.addEventListener("keydown", (evento) => {
    const campo = ENTIDADES[vistaActual]?.campos.find((c) => c.name === evento.target?.name);
    if (!campo || campo.type !== "number") return;
    const bloqueados = ["e", "E", "+"];
    if (campo.min !== undefined && campo.min >= 0) bloqueados.push("-");
    if (campo.integer) bloqueados.push(".", ",");
    if (bloqueados.includes(evento.key)) evento.preventDefault();
  });

  // Normaliza entrada en tiempo real y limpia el error del campo mientras el usuario escribe.
  form.addEventListener("input", (evento) => {
    const campo = ENTIDADES[vistaActual]?.campos.find((c) => c.name === evento.target?.name);
    if (!campo) return;
    if (campo.soloDigitos) {
      const limpio = evento.target.value.replace(/\D+/g, "");
      if (limpio !== evento.target.value) {
        evento.target.value = campo.maxLength ? limpio.slice(0, campo.maxLength) : limpio;
      }
    } else if (campo.mayusculas) {
      const mayus = evento.target.value.toUpperCase();
      if (mayus !== evento.target.value) evento.target.value = mayus;
    }
    ui.limpiarErrorCampo(campo.name);
  });

  // Valida selects y fechas al cambiar su valor, y limpia otros errores.
  form.addEventListener("change", (evento) => {
    const campo = ENTIDADES[vistaActual]?.campos.find((c) => c.name === evento.target?.name);
    if (!campo) return;
    ui.limpiarErrorCampo(campo.name);
    if (campo.type === "date" || campo.type.startsWith("select")) {
      const mensaje = validarCampo(campo, evento.target.value);
      if (mensaje) ui.marcarErrorCampo(campo.name, mensaje);
    }
  });

  // Valida al salir del campo para avisar antes de intentar guardar.
  form.addEventListener("focusout", (evento) => {
    const campo = ENTIDADES[vistaActual]?.campos.find((c) => c.name === evento.target?.name);
    if (!campo) return;
    const mensaje = validarCampo(campo, evento.target.value);
    if (mensaje) ui.marcarErrorCampo(campo.name, mensaje);
  });
  document.getElementById("btn-cancelar").addEventListener("click", ui.cerrarModal);
  document.getElementById("btn-cerrar").addEventListener("click", ui.cerrarModal);
  document.getElementById("modal-backdrop").addEventListener("click", (e) => {
    if (e.target.id === "modal-backdrop") ui.cerrarModal();
  });

  document.getElementById("search").addEventListener("input", (e) => {
    termino = e.target.value.trim();
    render();
  });

  document.getElementById("theme-toggle")?.addEventListener("click", () => {
    const actual = document.documentElement.getAttribute("data-bs-theme");
    aplicarTema(actual === "dark" ? "light" : "dark");
    if (vistaActual === "dashboard") render();
  });

  document.getElementById("tbody").addEventListener("click", (evento) => {
    const boton = evento.target.closest("button[data-action]");
    if (!boton) return;
    const { action, id } = boton.dataset;
    if (action === "editar") abrirEdicion(id);
    if (action === "eliminar") eliminar(id);
    if (action === "toggle") alternarEstado(id);
  });

  const programasGrid = document.getElementById("programas-cards");
  programasGrid?.addEventListener("click", (evento) => {
    const accion = evento.target.closest("button[data-action]");
    if (accion) {
      const { action, id } = accion.dataset;
      if (action === "editar") abrirEdicion(id);
      if (action === "eliminar") eliminar(id);
      return;
    }

    const header = evento.target.closest(".programa-header");
    if (header) {
      const card = header.closest(".programa-card");
      if (card) {
        const abierto = card.classList.toggle("is-open");
        header.setAttribute("aria-expanded", abierto ? "true" : "false");
        const label = header.querySelector(".programa-toggle-text");
        if (label) label.textContent = abierto ? "Ocultar" : "Ver más";
      }
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") ui.cerrarModal();
  });
}

function vistaInicial() {
  const pedida = new URLSearchParams(window.location.search).get("view");
  return pedida && ENTIDADES[pedida] ? pedida : "dashboard";
}

function iniciar() {
  aplicarTema(temaInicial());
  ui.pintarIconos();
  vistaActual = vistaInicial();
  ui.activarVista(vistaActual);
  conectarEventos();
  cargarTodo();

  // La prueba controlada de 404 queda disponible por enlace directo
  // (`?demo=404`), sin ocupar espacio en la interfaz principal.
  if (new URLSearchParams(window.location.search).get("demo") === "404") {
    probarRecursoInexistente();
  }
}

iniciar();
