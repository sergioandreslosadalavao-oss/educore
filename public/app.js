/**
 * app.js — Lógica de interfaz (controladores).
 *
 * Orquesta el estado de la aplicación, reacciona a los eventos del usuario
 * y decide qué mostrar según la respuesta de la API.
 */

import * as api from "./api.js";
import * as ui from "./ui.js";
import { iniciarCrud, recargarCrud } from "./crud.js";

/* ------------------------------------------------------------------ */
/* Estado de la aplicación                                             */
/* ------------------------------------------------------------------ */

const state = {
  aprendices: [],
  programas: [],
  cursos: [],
  instructores: [],
  matriculas: [],
  calificaciones: [],
};

/* ------------------------------------------------------------------ */
/* Carga y renderizado                                                 */
/* ------------------------------------------------------------------ */

function renderTodo() {
  ui.renderAprendices(aplicarFiltro());
  ui.renderAprendicesStats(state.aprendices);
  ui.renderOferta(state);
  ui.llenarSelectAprendices(state.aprendices);
  ui.llenarSelectCursos(state.cursos);
  ui.renderMatriculas(state.matriculas, state);
  ui.renderCalificaciones(state.calificaciones, state);
}

async function cargarTodo({ mostrarAlerta = false } = {}) {
  ui.setConnectionState("pending", "Conectando con la API...");

  try {
    const [aprendices, programas, cursos, instructores, matriculas, calificaciones] =
      await Promise.all([
        api.listarAprendices(),
        api.listarProgramas(),
        api.listarCursos(),
        api.listarInstructores(),
        api.listarMatriculas(),
        api.listarCalificaciones(),
      ]);

    [aprendices, programas, cursos, instructores, matriculas, calificaciones].forEach(
      ui.registrarExito,
    );

    state.aprendices = aprendices.data;
    state.programas = programas.data;
    state.cursos = cursos.data;
    state.instructores = instructores.data;
    state.matriculas = matriculas.data;
    state.calificaciones = calificaciones.data;

    renderTodo();
    ui.setConnectionState("ok", "API conectada · puerto 3000");

    if (mostrarAlerta) {
      ui.mostrarAlerta({
        variant: "success",
        status: 200,
        message: "Datos actualizados desde la API correctamente.",
      });
    }
  } catch (error) {
    ui.manejarError(error, "No se pudo cargar la información inicial.");
  }
}

/** Recarga aprendices tras una mutación (evidencia de persistencia real). */
async function recargarAprendices() {
  const respuesta = await api.listarAprendices();
  ui.registrarExito(respuesta);
  state.aprendices = respuesta.data;
  ui.renderAprendices(aplicarFiltro());
  ui.renderAprendicesStats(state.aprendices);
  ui.llenarSelectAprendices(state.aprendices);
}

async function recargarMatriculas() {
  const respuesta = await api.listarMatriculas();
  ui.registrarExito(respuesta);
  state.matriculas = respuesta.data;
  ui.renderMatriculas(state.matriculas, state);
}

/* ------------------------------------------------------------------ */
/* Filtro de búsqueda                                                  */
/* ------------------------------------------------------------------ */

const normalizar = (texto) =>
  String(texto ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

function aplicarFiltro() {
  const entrada = document.getElementById("search-input");
  const termino = normalizar(entrada?.value.trim());
  if (!termino) return state.aprendices;

  return state.aprendices.filter((aprendiz) =>
    normalizar(
      `${aprendiz.documento} ${aprendiz.nombres} ${aprendiz.apellidos} ${aprendiz.ciudad} ${aprendiz.correo}`,
    ).includes(termino),
  );
}

/* ------------------------------------------------------------------ */
/* Aprendices: POST, PATCH y DELETE                                    */
/* ------------------------------------------------------------------ */

async function registrarAprendiz(evento) {
  evento.preventDefault();

  const documento = document.getElementById("field-documento").value.trim();
  const datos = {
    documento,
    nombres: document.getElementById("field-nombres").value.trim(),
    apellidos: document.getElementById("field-apellidos").value.trim(),
    correo: document.getElementById("field-correo").value.trim(),
    telefono: document.getElementById("field-telefono").value.trim(),
    fechaNacimiento: document.getElementById("field-fechaNacimiento").value,
    ciudad: document.getElementById("field-ciudad").value.trim(),
    estado: document.getElementById("field-estado").value,
  };

  ui.setGuardando(true);
  try {
    // Validación previa: el documento no puede estar registrado.
    // Se compara contra la colección completa (json-server no filtra por campos numéricos).
    const existentes = await api.listarAprendices();
    ui.registrarExito(existentes);

    const duplicado = existentes.data.some(
      (aprendiz) => String(aprendiz.documento).trim() === documento,
    );

    if (duplicado) {
      ui.mostrarAlerta({
        variant: "error",
        status: 400,
        message: `El documento ${documento} ya está registrado. La petición POST no fue enviada.`,
      });
      return;
    }

    const creado = await api.crearAprendiz(datos);
    ui.registrarExito(creado);
    ui.mostrarAlerta({
      variant: "success",
      status: creado.status,
      message: `Aprendiz ${datos.nombres} ${datos.apellidos} registrado correctamente (POST).`,
    });
    ui.cerrarModal();
    await recargarAprendices();
  } catch (error) {
    ui.manejarError(error, "No se pudo registrar el aprendiz.");
  } finally {
    ui.setGuardando(false);
  }
}

async function alternarEstadoAprendiz(id) {
  const aprendiz = state.aprendices.find((item) => String(item.id) === String(id));
  if (!aprendiz) return;

  const nuevoEstado = aprendiz.estado === "Activo" ? "Inactivo" : "Activo";
  try {
    const respuesta = await api.cambiarEstadoAprendiz(id, nuevoEstado);
    ui.registrarExito(respuesta);
    ui.mostrarAlerta({
      variant: "success",
      status: respuesta.status,
      message: `Estado de ${aprendiz.nombres} ${aprendiz.apellidos} actualizado a ${nuevoEstado} (PATCH).`,
    });
    await recargarAprendices();
  } catch (error) {
    ui.manejarError(error, "No se pudo actualizar el estado del aprendiz.");
  }
}

async function eliminarAprendiz(id) {
  const aprendiz = state.aprendices.find((item) => String(item.id) === String(id));
  if (!aprendiz) return;

  const confirmado = window.confirm(
    `¿Eliminar definitivamente a ${aprendiz.nombres} ${aprendiz.apellidos} (documento ${aprendiz.documento})?`,
  );
  if (!confirmado) {
    ui.mostrarAlerta({ variant: "info", message: "Eliminación cancelada por el usuario." });
    return;
  }

  try {
    const respuesta = await api.eliminarAprendiz(id);
    ui.registrarExito(respuesta);
    ui.mostrarAlerta({
      variant: "success",
      status: respuesta.status,
      message: `Aprendiz ${aprendiz.nombres} ${aprendiz.apellidos} eliminado correctamente (DELETE).`,
    });
    await recargarAprendices();
  } catch (error) {
    ui.manejarError(error, "No se pudo eliminar el aprendiz.");
  }
}

/* ------------------------------------------------------------------ */
/* Matrículas                                                          */
/* ------------------------------------------------------------------ */

async function registrarMatricula(evento) {
  evento.preventDefault();

  const aprendizId = document.getElementById("matricula-aprendiz").value;
  const cursoId = document.getElementById("matricula-curso").value;
  const fechaMatricula = document.getElementById("matricula-fecha").value;

  if (!aprendizId || !cursoId) {
    ui.mostrarAlerta({
      variant: "error",
      status: 400,
      message: "Debe seleccionar un aprendiz y un curso.",
    });
    return;
  }

  try {
    const existentes = await api.listarMatriculas();
    ui.registrarExito(existentes);

    const duplicada = existentes.data.some(
      (matricula) =>
        String(matricula.aprendizId) === String(aprendizId) &&
        String(matricula.cursoId) === String(cursoId),
    );

    if (duplicada) {
      ui.mostrarAlerta({
        variant: "error",
        status: 400,
        message: "El aprendiz ya tiene una matrícula en ese curso. La petición POST no fue enviada.",
      });
      return;
    }

    const creada = await api.crearMatricula({
      aprendizId,
      cursoId,
      fechaMatricula,
      estado: "Matriculado",
    });
    ui.registrarExito(creada);
    ui.mostrarAlerta({
      variant: "success",
      status: creada.status,
      message: "Matrícula registrada correctamente (POST).",
    });

    evento.target.reset();
    document.getElementById("matricula-fecha").value = new Date().toISOString().slice(0, 10);
    await recargarMatriculas();
    await recargarCrud();
  } catch (error) {
    ui.manejarError(error, "No se pudo registrar la matrícula.");
  }
}

/* ------------------------------------------------------------------ */
/* Prueba controlada de 404 Not Found                                  */
/* ------------------------------------------------------------------ */

async function probarRecursoInexistente() {
  try {
    const respuesta = await api.consultarRecursoInexistente();
    ui.registrarExito(respuesta);
    ui.mostrarAlerta({ variant: "info", status: respuesta.status, message: "El recurso consultado existe." });
  } catch (error) {
    ui.manejarError(
      error,
      "Prueba controlada de error:",
    );
  }
}

/* ------------------------------------------------------------------ */
/* Eventos y arranque                                                  */
/* ------------------------------------------------------------------ */

function conectarEventos() {
  document.getElementById("btn-recargar").addEventListener("click", () => cargarTodo({ mostrarAlerta: true }));
  document.getElementById("btn-nuevo-aprendiz").addEventListener("click", ui.abrirModal);
  document.getElementById("btn-cerrar-modal").addEventListener("click", ui.cerrarModal);
  document.getElementById("btn-cancelar-modal").addEventListener("click", ui.cerrarModal);
  document.getElementById("modal-backdrop").addEventListener("click", (evento) => {
    if (evento.target.id === "modal-backdrop") ui.cerrarModal();
  });
  document.getElementById("form-aprendiz").addEventListener("submit", registrarAprendiz);
  document.getElementById("form-matricula").addEventListener("submit", registrarMatricula);
  document.getElementById("btn-probar-404").addEventListener("click", probarRecursoInexistente);

  document.getElementById("search-input").addEventListener("input", () => {
    ui.renderAprendices(aplicarFiltro());
  });

  // Delegación de eventos para las acciones de cada fila.
  document.getElementById("aprendices-body").addEventListener("click", (evento) => {
    const boton = evento.target.closest("button[data-action]");
    if (!boton) return;
    const { action, id } = boton.dataset;
    if (action === "toggle") alternarEstadoAprendiz(id);
    if (action === "delete") eliminarAprendiz(id);
  });

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      ui.activarVista(tab.dataset.view);
      if (tab.dataset.view === "admin") recargarCrud();
    });
  });

  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") ui.cerrarModal();
  });
}

/** Pestaña solicitada por enlace directo (`?view=notas`), si es válida. */
function vistaInicial() {
  const permitidas = ["aprendices", "oferta", "matriculas", "notas", "admin"];
  const solicitada = new URLSearchParams(window.location.search).get("view");
  return permitidas.includes(solicitada) ? solicitada : "aprendices";
}

function iniciar() {
  document.getElementById("matricula-fecha").value = new Date().toISOString().slice(0, 10);
  document.getElementById("api-base-url").textContent = api.API_BASE_URL;
  conectarEventos();

  const vista = vistaInicial();
  ui.activarVista(vista);
  iniciarCrud();
  if (vista === "admin") recargarCrud();
  cargarTodo();
}

iniciar();
