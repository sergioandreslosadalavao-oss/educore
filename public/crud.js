/**
 * crud.js — Módulo de administración general.
 *
 * Conserva el CRUD dinámico de las seis entidades sobre la API REST.
 * Es lógica de interfaz: delega el consumo HTTP en api.js y el renderizado base en ui.js.
 */

import * as api from "./api.js";
import * as ui from "./ui.js";

/* ------------------------------------------------------------------ */
/* Configuración de cada entidad                                       */
/* ------------------------------------------------------------------ */

const CONFIG = {
  programas: {
    campos: [
      { name: "nombre", type: "text", label: "Nombre", required: true },
      { name: "codigo", type: "text", label: "Código", required: true },
      { name: "nivel", type: "text", label: "Nivel", required: true },
      { name: "duracion", type: "number", label: "Duración (meses)", required: true },
      {
        name: "estado",
        type: "select",
        label: "Estado",
        required: true,
        options: [
          { value: "true", text: "Activo" },
          { value: "false", text: "Inactivo" },
        ],
      },
    ],
    columnas: ["id", "nombre", "codigo", "nivel", "duracion", "estado"],
  },
  aprendices: {
    campos: [
      { name: "documento", type: "text", label: "Documento", required: true },
      { name: "nombres", type: "text", label: "Nombres", required: true },
      { name: "apellidos", type: "text", label: "Apellidos", required: true },
      { name: "correo", type: "email", label: "Correo", required: true },
      { name: "telefono", type: "text", label: "Teléfono", required: true },
      { name: "fechaNacimiento", type: "date", label: "Nacimiento", required: true },
      { name: "ciudad", type: "text", label: "Ciudad", required: true },
      {
        name: "estado",
        type: "select",
        label: "Estado",
        required: true,
        options: [
          { value: "Activo", text: "Activo" },
          { value: "Inactivo", text: "Inactivo" },
        ],
      },
    ],
    columnas: ["id", "documento", "nombres", "apellidos", "correo", "telefono", "fechaNacimiento", "ciudad", "estado"],
  },
  instructores: {
    campos: [
      { name: "documento", type: "text", label: "Documento", required: true },
      { name: "nombres", type: "text", label: "Nombres", required: true },
      { name: "apellidos", type: "text", label: "Apellidos", required: true },
      { name: "correo", type: "email", label: "Correo", required: true },
      { name: "especialidad", type: "text", label: "Especialidad", required: true },
      {
        name: "estado",
        type: "select",
        label: "Estado",
        required: true,
        options: [
          { value: "true", text: "Activo" },
          { value: "false", text: "Inactivo" },
        ],
      },
    ],
    columnas: ["id", "documento", "nombres", "apellidos", "correo", "especialidad", "estado"],
  },
  cursos: {
    campos: [
      { name: "nombre", type: "text", label: "Nombre", required: true },
      { name: "descripcion", type: "text", label: "Descripción", required: true },
      { name: "horas", type: "number", label: "Horas", required: true },
      { name: "instructorId", type: "number", label: "ID Instructor", required: true },
      {
        name: "estado",
        type: "select",
        label: "Estado",
        required: true,
        options: [
          { value: "Disponible", text: "Disponible" },
          { value: "Cerrado", text: "Cerrado" },
        ],
      },
    ],
    columnas: ["id", "nombre", "descripcion", "horas", "instructorId", "estado"],
  },
  matriculas: {
    campos: [
      { name: "aprendizId", type: "select-dinamico", label: "Aprendiz", required: true },
      { name: "cursoId", type: "select-dinamico", label: "Curso", required: true },
      { name: "fechaMatricula", type: "date", label: "Fecha matrícula", required: true },
      {
        name: "estado",
        type: "select",
        label: "Estado",
        required: true,
        options: [
          { value: "Matriculado", text: "Matriculado" },
          { value: "Retirado", text: "Retirado" },
          { value: "Finalizado", text: "Finalizado" },
        ],
      },
    ],
    columnas: ["id", "aprendizId", "cursoId", "fechaMatricula", "estado"],
  },
  calificaciones: {
    campos: [
      { name: "matriculaId", type: "number", label: "ID Matrícula", required: true },
      { name: "nota", type: "number", label: "Nota (0-5)", required: true },
      { name: "observacion", type: "text", label: "Observación", required: true },
      { name: "fecha", type: "date", label: "Fecha", required: true },
    ],
    columnas: ["id", "matriculaId", "nota", "observacion", "fecha"],
  },
};

/* ------------------------------------------------------------------ */
/* Estado del módulo                                                   */
/* ------------------------------------------------------------------ */

let recursoActual = "programas";
let idEdicion = null;
let cache = [];
let cacheAprendices = [];
let cacheCursos = [];

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */

const form = () => document.getElementById("crud-form");
const tbody = () => document.getElementById("crud-tbody");

function construirFormulario() {
  const campos = CONFIG[recursoActual].campos;

  form().innerHTML = campos
    .map((campo) => {
      let control;

      if (campo.type === "select") {
        const opciones = campo.options
          .map((op) => `<option value="${ui.escapeHtml(op.value)}">${ui.escapeHtml(op.text)}</option>`)
          .join("");
        control = `<select name="${campo.name}" ${campo.required ? "required" : ""}>${opciones}</select>`;
      } else if (campo.type === "select-dinamico") {
        let opciones = '<option value="">Seleccione...</option>';

        if (campo.name === "aprendizId") {
          opciones += cacheAprendices
            .map(
              (a) =>
                `<option value="${ui.escapeHtml(a.id)}">${ui.escapeHtml(
                  `${a.documento} - ${a.nombres} ${a.apellidos}`,
                )}</option>`,
            )
            .join("");
        } else if (campo.name === "cursoId") {
          opciones += cacheCursos
            .map((c) => `<option value="${ui.escapeHtml(c.id)}">${ui.escapeHtml(c.nombre)}</option>`)
            .join("");
        }

        control = `<select name="${campo.name}" ${campo.required ? "required" : ""}>${opciones}</select>`;
      } else {
        control = `<input name="${campo.name}" type="${campo.type}" placeholder="${ui.escapeHtml(
          campo.label,
        )}" ${campo.required ? "required" : ""} />`;
      }

      return `<label class="crud-field"><span>${ui.escapeHtml(campo.label)}${
        campo.required ? " *" : ""
      }</span>${control}</label>`;
    })
    .join("");

  form().insertAdjacentHTML(
    "beforeend",
    `<div class="crud-actions">
       <button type="submit" class="btn">${idEdicion ? "Actualizar" : "Guardar"}</button>
       <button type="button" class="btn-cancel" id="crud-cancelar">Cancelar</button>
     </div>`,
  );

  document.getElementById("crud-cancelar").addEventListener("click", cancelarEdicion);

  if (idEdicion !== null) {
    const item = cache.find((x) => String(x.id) === String(idEdicion));
    if (item) rellenarFormulario(item);
  }
}

function construirTabla() {
  let columnas = CONFIG[recursoActual].columnas;
  if (recursoActual === "aprendices") columnas = [...columnas, "Acción Estado"];

  document.getElementById("crud-thead").innerHTML =
    "<tr>" +
    columnas.map((col) => `<th>${ui.escapeHtml(col)}</th>`).join("") +
    "<th>Acciones</th></tr>";
}

function formatearCelda(columna, valor) {
  if (columna === "estado") return ui.estadoBadge(valor);
  if (typeof valor === "boolean") return valor ? "Sí" : "No";
  if (columna === "fechaNacimiento" || columna === "fechaMatricula" || columna === "fecha") {
    return ui.escapeHtml(ui.formatDate(valor));
  }
  if (valor === null || valor === undefined || valor === "") return "—";
  return ui.escapeHtml(valor);
}

async function cargarTabla() {
  try {
    const respuesta = await api.listar(recursoActual);
    ui.registrarExito(respuesta);
    cache = respuesta.data;
  } catch (error) {
    ui.manejarError(error, "No se pudo cargar la tabla.");
    return;
  }

  construirTabla();
  tbody().innerHTML = "";

  if (!cache.length) {
    tbody().innerHTML = `<tr><td colspan="12" class="muted">Sin registros.</td></tr>`;
    return;
  }

  tbody().innerHTML = cache
    .map((item) => {
      const celdas = CONFIG[recursoActual].columnas
        .map((col) => `<td>${formatearCelda(col, item[col])}</td>`)
        .join("");

      const botonEstado =
        recursoActual === "aprendices"
          ? `<td><button class="btn-state" data-action="estado" data-id="${ui.escapeHtml(item.id)}">Poner ${
              item.estado === "Activo" ? "Inactivo" : "Activo"
            }</button></td>`
          : "";

      return `<tr>
          ${celdas}
          ${botonEstado}
          <td class="acciones">
            <button class="btn-ver"    data-action="ver"     data-id="${ui.escapeHtml(item.id)}">Ver</button>
            <button class="btn-edit"   data-action="editar"  data-id="${ui.escapeHtml(item.id)}">Editar</button>
            <button class="btn-danger" data-action="eliminar" data-id="${ui.escapeHtml(item.id)}">Eliminar</button>
          </td>
        </tr>`;
    })
    .join("");
}

/* ------------------------------------------------------------------ */
/* Acciones                                                            */
/* ------------------------------------------------------------------ */

async function cambiarEntidad() {
  recursoActual = document.getElementById("crud-recurso").value;
  idEdicion = null;
  document.getElementById("crud-detalle").hidden = true;
  ui.ocultarAlerta();

  try {
    if (recursoActual === "matriculas") {
      const [aprendices, cursos] = await Promise.all([
        api.listarAprendices(),
        api.listarCursos(),
      ]);
      ui.registrarExito(aprendices);
      ui.registrarExito(cursos);
      cacheAprendices = aprendices.data;
      cacheCursos = cursos.data;
    }

    construirFormulario();
    await cargarTabla();
  } catch (error) {
    ui.manejarError(error, "No se pudieron cargar los datos de la entidad.");
  }
}

async function guardar(evento) {
  evento.preventDefault();
  const datos = {};

  CONFIG[recursoActual].campos.forEach((campo) => {
    let valor = form().querySelector(`[name="${campo.name}"]`).value;

    if (campo.type === "number") valor = Number(valor);
    if (campo.type === "select-dinamico") valor = valor === "" ? null : valor;
    if ((recursoActual === "programas" || recursoActual === "instructores") && campo.name === "estado") {
      valor = valor === "true";
    }

    datos[campo.name] = valor;
  });

  const editando = idEdicion !== null;

  if (recursoActual === "aprendices" && !editando) {
    try {
      const lista = await api.listarAprendices();
      ui.registrarExito(lista);
      const existe = lista.data.some(
        (a) => String(a.documento).trim() === String(datos.documento).trim(),
      );
      if (existe) {
        ui.mostrarAlerta({
          variant: "error",
          status: 400,
          message: "El número de documento ya está registrado. La petición POST no fue enviada.",
        });
        return;
      }
    } catch (error) {
      ui.manejarError(error, "No se pudo validar el documento.");
      return;
    }
  }

  try {
    const respuesta = editando
      ? await api.actualizar(recursoActual, idEdicion, datos)
      : await api.crear(recursoActual, datos);

    ui.registrarExito(respuesta);
    ui.mostrarAlerta({
      variant: "success",
      status: respuesta.status,
      message: editando ? "Registro actualizado correctamente (PUT)." : "Registro creado correctamente (POST).",
    });
    cancelarEdicion();
    await cargarTabla();
  } catch (error) {
    ui.manejarError(error, "No se pudo guardar el registro.");
  }
}

async function cambiarEstado(id, nuevoEstado) {
  try {
    const respuesta = await api.cambiarEstadoAprendiz(id, nuevoEstado);
    ui.registrarExito(respuesta);
    ui.mostrarAlerta({
      variant: "success",
      status: respuesta.status,
      message: `Estado actualizado a ${nuevoEstado} (PATCH).`,
    });
    await cargarTabla();
  } catch (error) {
    ui.manejarError(error, "No se pudo actualizar el estado.");
  }
}

async function ver(id) {
  try {
    const respuesta = await api.obtener(recursoActual, id);
    ui.registrarExito(respuesta);
    document.getElementById("crud-detalle-contenido").textContent = JSON.stringify(respuesta.data, null, 2);
    document.getElementById("crud-detalle").hidden = false;
    document.getElementById("crud-detalle").scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    document.getElementById("crud-detalle").hidden = true;
    ui.manejarError(error, "No se pudo consultar el registro.");
  }
}

function editar(id) {
  idEdicion = id;
  construirFormulario();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function rellenarFormulario(item) {
  CONFIG[recursoActual].campos.forEach((campo) => {
    const input = form().querySelector(`[name="${campo.name}"]`);
    if (!input) return;

    let valor = item[campo.name];
    if ((recursoActual === "programas" || recursoActual === "instructores") && campo.name === "estado") {
      valor = valor ? "true" : "false";
    }
    input.value = valor ?? "";
  });
}

function cancelarEdicion() {
  idEdicion = null;
  construirFormulario();
}

async function eliminar(id) {
  if (!window.confirm("¿Eliminar este registro definitivamente?")) return;

  try {
    const respuesta = await api.eliminar(recursoActual, id);
    ui.registrarExito(respuesta);
    ui.mostrarAlerta({
      variant: "success",
      status: respuesta.status,
      message: "Registro eliminado correctamente (DELETE).",
    });
    await cargarTabla();
  } catch (error) {
    ui.manejarError(error, "No se pudo eliminar el registro.");
  }
}

/* ------------------------------------------------------------------ */
/* Inicialización                                                      */
/* ------------------------------------------------------------------ */

export function iniciarCrud() {
  document.getElementById("crud-recurso").addEventListener("change", cambiarEntidad);
  form().addEventListener("submit", guardar);
  document.getElementById("btn-cerrar-detalle").addEventListener("click", () => {
    document.getElementById("crud-detalle").hidden = true;
  });

  tbody().addEventListener("click", (evento) => {
    const boton = evento.target.closest("button[data-action]");
    if (!boton) return;
    const { action, id } = boton.dataset;

    if (action === "ver") ver(id);
    if (action === "editar") editar(id);
    if (action === "eliminar") eliminar(id);
    if (action === "estado") {
      const item = cache.find((x) => String(x.id) === String(id));
      if (item) cambiarEstado(id, item.estado === "Activo" ? "Inactivo" : "Activo");
    }
  });

  cambiarEntidad();
}

/** Vuelve a consultar la entidad actual (por ejemplo, al entrar a la pestaña). */
export function recargarCrud() {
  return cargarTabla();
}
