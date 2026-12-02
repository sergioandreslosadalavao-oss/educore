/**
 * app.js — Lógica de interfaz (controladores).
 * Orquesta estado, eventos y peticiones para las seis entidades de db.json.
 */

import * as api from "./api.js";
import * as ui from "./ui.js";
import { ENTIDADES } from "./entidades.js";

const state = {
  programas: [],
  aprendices: [],
  instructores: [],
  cursos: [],
  matriculas: [],
  calificaciones: [],
};

let entidadActual = "programas";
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

function filasVisibles() {
  const filas = state[entidadActual] ?? [];
  if (!termino) return filas;
  const t = termino.toLowerCase();
  return filas.filter((fila) => JSON.stringify(fila).toLowerCase().includes(t));
}

function render() {
  ui.renderTabla(entidadActual, filasVisibles(), state);
}

/* ------------------------------------------------------------------ */
/* Formulario                                                          */
/* ------------------------------------------------------------------ */

function leerFormulario() {
  const def = ENTIDADES[entidadActual];
  const form = document.getElementById("entity-form");
  const datos = {};

  def.campos.forEach((campo) => {
    const control = form.querySelector(`[name="${campo.name}"]`);
    const valor = control ? control.value : "";
    if (campo.cast === "boolean") datos[campo.name] = valor === "true";
    else if (campo.type === "number") datos[campo.name] = Number(valor);
    else datos[campo.name] = valor;
  });

  return datos;
}

function abrirNuevo() {
  editandoId = null;
  ui.construirFormulario(entidadActual, null, state);
  ui.abrirModal(`Nuevo ${ENTIDADES[entidadActual].singular}`);
}

function abrirEdicion(id) {
  const item = state[entidadActual].find((x) => String(x.id) === String(id));
  if (!item) return;
  editandoId = id;
  ui.construirFormulario(entidadActual, item, state);
  ui.abrirModal(`Editar ${ENTIDADES[entidadActual].singular}`);
}

/* ------------------------------------------------------------------ */
/* Validaciones previas                                                */
/* ------------------------------------------------------------------ */

function documentoDuplicado(datos) {
  return state.aprendices.some(
    (a) =>
      String(a.documento).trim() === String(datos.documento).trim() &&
      String(a.id) !== String(editandoId),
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

/* ------------------------------------------------------------------ */
/* Mutaciones                                                          */
/* ------------------------------------------------------------------ */

async function guardar(evento) {
  evento.preventDefault();
  const datos = leerFormulario();

  if (entidadActual === "aprendices" && documentoDuplicado(datos)) {
    ui.mostrarToast({
      variant: "error",
      status: 400,
      message: `El documento ${datos.documento} ya está registrado.`,
    });
    return;
  }

  if (entidadActual === "matriculas" && matriculaDuplicada(datos)) {
    ui.mostrarToast({
      variant: "error",
      status: 400,
      message: "Ese aprendiz ya tiene una matrícula en el curso seleccionado.",
    });
    return;
  }

  ui.setGuardando(true);
  const editando = editandoId !== null;

  try {
    const respuesta = editando
      ? await api.actualizar(entidadActual, editandoId, datos)
      : await api.crear(entidadActual, datos);

    ui.cerrarModal();
    ui.mostrarToast({
      variant: "success",
      status: respuesta.status,
      message: editando
        ? `${capitalizar(ENTIDADES[entidadActual].singular)} actualizado.`
        : `${capitalizar(ENTIDADES[entidadActual].singular)} registrado.`,
    });
    await cargarTodo();
  } catch (error) {
    manejarError(error, "No se pudo guardar.");
  } finally {
    ui.setGuardando(false);
  }
}

async function eliminar(id) {
  const item = state[entidadActual].find((x) => String(x.id) === String(id));
  if (!item) return;

  const nombre = ENTIDADES[entidadActual].singular;
  if (!window.confirm(`¿Eliminar este ${nombre} definitivamente?`)) return;

  try {
    const respuesta = await api.eliminar(entidadActual, id);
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

/* ------------------------------------------------------------------ */
/* Eventos y arranque                                                  */
/* ------------------------------------------------------------------ */

function conectarEventos() {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      entidadActual = tab.dataset.entity;
      editandoId = null;
      termino = "";
      document.getElementById("search").value = "";
      ui.activarVista(entidadActual);
      render();
    });
  });

  document.getElementById("btn-nuevo").addEventListener("click", abrirNuevo);
  document.getElementById("entity-form").addEventListener("submit", guardar);
  document.getElementById("btn-cancelar").addEventListener("click", ui.cerrarModal);
  document.getElementById("btn-cerrar").addEventListener("click", ui.cerrarModal);
  document.getElementById("modal-backdrop").addEventListener("click", (e) => {
    if (e.target.id === "modal-backdrop") ui.cerrarModal();
  });

  document.getElementById("search").addEventListener("input", (e) => {
    termino = e.target.value.trim();
    render();
  });

  document.getElementById("tbody").addEventListener("click", (evento) => {
    const boton = evento.target.closest("button[data-action]");
    if (!boton) return;
    const { action, id } = boton.dataset;
    if (action === "editar") abrirEdicion(id);
    if (action === "eliminar") eliminar(id);
    if (action === "toggle") alternarEstado(id);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") ui.cerrarModal();
  });
}

function iniciar() {
  ui.activarVista(entidadActual);
  conectarEventos();
  cargarTodo();

  // La prueba controlada de 404 queda disponible por enlace directo
  // (`?demo=404`), sin ocupar espacio en la interfaz principal.
  if (new URLSearchParams(window.location.search).get("demo") === "404") {
    probarRecursoInexistente();
  }
}

iniciar();
