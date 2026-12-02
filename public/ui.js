/**
 * ui.js — Capa de presentación dinámica (DOM).
 *
 * Responsabilidad única: transformar datos en HTML y reflejar mensajes de estado.
 * No realiza peticiones HTTP ni decide reglas de negocio.
 */

const STATUS_TEXT = {
  200: "OK",
  201: "Created",
  204: "No Content",
  304: "Not Modified",
  400: "Bad Request",
  404: "Not Found",
  405: "Method Not Allowed",
  500: "Internal Server Error",
};

/** Texto legible de un código HTTP: "201 Created". */
export function describeStatus(status) {
  return `${status} ${STATUS_TEXT[status] ?? "Respuesta"}`;
}

/** Escapa texto antes de inyectarlo en el DOM. */
export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return entities[char];
  });
}

/** Formatea "2026-11-15" como "15/11/2026". */
export function formatDate(isoDate) {
  if (!isoDate) return "—";
  const [year, month, day] = String(isoDate).split("-");
  if (!year || !month || !day) return String(isoDate);
  return `${day}/${month}/${year}`;
}

/** Badge de estado activo/inactivo a partir de un texto o booleano. */
export function estadoBadge(estado) {
  const activo =
    estado === true ||
    estado === "Activo" ||
    estado === "Disponible" ||
    estado === "Matriculado";
  return `<span class="badge ${activo ? "badge-activo" : "badge-inactivo"}">${escapeHtml(
    typeof estado === "boolean" ? (estado ? "Activo" : "Inactivo") : estado,
  )}</span>`;
}

/* ------------------------------------------------------------------ */
/* Mensajes globales                                                   */
/* ------------------------------------------------------------------ */

/**
 * Muestra la franja de retroalimentación con el resultado de una operación.
 * @param {{variant:"success"|"error"|"info", message:string, status?:number|null}} options
 */
export function mostrarAlerta({ variant = "info", message, status = null }) {
  const box = document.getElementById("alert-box");
  if (!box) return;
  const codigo = status === null ? "" : `<span class="alert-code">${escapeHtml(describeStatus(status))}</span>`;
  box.className = `alert alert-${variant}`;
  box.innerHTML = `${codigo}<span class="alert-message">${escapeHtml(message)}</span>`;
}

export function ocultarAlerta() {
  const box = document.getElementById("alert-box");
  if (box) box.className = "alert hidden";
}

/** Indicador de conexión con la API. */
export function setConnectionState(state, text) {
  const badge = document.getElementById("connection-status");
  if (!badge) return;
  badge.className = `connection connection-${state}`;
  badge.innerHTML = `<span class="dot"></span>${escapeHtml(text)}`;
}

/* ------------------------------------------------------------------ */
/* Aprendices                                                          */
/* ------------------------------------------------------------------ */

export function renderAprendices(aprendices) {
  const tbody = document.getElementById("aprendices-body");
  const tabla = document.getElementById("aprendices-table");
  const vacio = document.getElementById("aprendices-empty");
  if (!tbody) return;

  if (!aprendices.length) {
    tbody.innerHTML = "";
    tabla.classList.add("hidden");
    vacio.classList.remove("hidden");
    return;
  }

  vacio.classList.add("hidden");
  tabla.classList.remove("hidden");

  tbody.innerHTML = aprendices
    .map((aprendiz) => {
      const nombre = `${aprendiz.nombres ?? ""} ${aprendiz.apellidos ?? ""}`.trim();
      return `
        <tr>
          <td class="mono">${escapeHtml(aprendiz.documento)}</td>
          <td>${escapeHtml(nombre)}</td>
          <td>${escapeHtml(aprendiz.ciudad || "—")}</td>
          <td>${estadoBadge(aprendiz.estado)}</td>
          <td class="actions">
            <button class="btn btn-sm btn-secondary" data-action="toggle" data-id="${escapeHtml(aprendiz.id)}">
              ${aprendiz.estado === "Activo" ? "Inactivar" : "Activar"}
            </button>
            <button class="btn btn-sm btn-danger" data-action="delete" data-id="${escapeHtml(aprendiz.id)}">
              Eliminar
            </button>
          </td>
        </tr>`;
    })
    .join("");
}

export function renderAprendicesStats(aprendices) {
  const total = aprendices.length;
  const activos = aprendices.filter((a) => a.estado === "Activo").length;
  document.getElementById("stat-total").textContent = total;
  document.getElementById("stat-activos").textContent = activos;
}

/* ------------------------------------------------------------------ */
/* Oferta académica                                                    */
/* ------------------------------------------------------------------ */

export function renderOferta({ programas, cursos, instructores }) {
  const instructoresPorId = new Map(instructores.map((i) => [String(i.id), i]));

  const programasBody = document.getElementById("programas-body");
  programasBody.innerHTML = programas.length
    ? programas
        .map(
          (programa) => `
        <tr>
          <td class="mono">${escapeHtml(programa.codigo || "—")}</td>
          <td>${escapeHtml(programa.nombre)}</td>
          <td>${escapeHtml(programa.nivel || "—")}</td>
          <td>${escapeHtml(programa.duracion ?? "—")} meses</td>
          <td>${estadoBadge(Boolean(programa.estado))}</td>
        </tr>`,
        )
        .join("")
    : `<tr><td colspan="5" class="muted">Sin programas registrados.</td></tr>`;

  const cursosBody = document.getElementById("cursos-body");
  cursosBody.innerHTML = cursos.length
    ? cursos
        .map((curso) => {
          const instructor = instructoresPorId.get(String(curso.instructorId));
          const nombreInstructor = instructor
            ? `${instructor.nombres} ${instructor.apellidos}`
            : "Sin asignar";
          return `
        <tr>
          <td>${escapeHtml(curso.nombre)}</td>
          <td class="muted">${escapeHtml(curso.descripcion || "—")}</td>
          <td>${escapeHtml(curso.horas ?? "—")} horas</td>
          <td>${escapeHtml(nombreInstructor)}</td>
          <td>${estadoBadge(curso.estado)}</td>
        </tr>`;
        })
        .join("")
    : `<tr><td colspan="5" class="muted">Sin cursos registrados.</td></tr>`;
}

/* ------------------------------------------------------------------ */
/* Matrículas                                                          */
/* ------------------------------------------------------------------ */

function crearMapa(items) {
  return new Map(items.map((item) => [String(item.id), item]));
}

export function renderMatriculas(matriculas, { aprendices, cursos }) {
  const aprendicesPorId = crearMapa(aprendices);
  const cursosPorId = crearMapa(cursos);
  const tbody = document.getElementById("matriculas-body");

  if (!matriculas.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="muted">Sin matrículas registradas.</td></tr>`;
    return;
  }

  tbody.innerHTML = matriculas
    .map((matricula) => {
      const aprendiz = aprendicesPorId.get(String(matricula.aprendizId));
      const curso = cursosPorId.get(String(matricula.cursoId));
      const nombreAprendiz = aprendiz
        ? `${aprendiz.nombres} ${aprendiz.apellidos}`
        : `Aprendiz #${matricula.aprendizId}`;
      const nombreCurso = curso ? curso.nombre : `Curso #${matricula.cursoId}`;
      return `
        <tr>
          <td>${escapeHtml(nombreAprendiz)}</td>
          <td>${escapeHtml(nombreCurso)}</td>
          <td class="mono">${escapeHtml(formatDate(matricula.fechaMatricula))}</td>
          <td>${estadoBadge(matricula.estado)}</td>
        </tr>`;
    })
    .join("");
}

export function llenarSelectAprendices(aprendices) {
  const select = document.getElementById("matricula-aprendiz");
  const opciones = aprendices.map(
    (a) =>
      `<option value="${escapeHtml(a.id)}">${escapeHtml(
        `${a.nombres} ${a.apellidos} — ${a.documento}`,
      )}</option>`,
  );
  select.innerHTML = `<option value="">Seleccione un aprendiz...</option>${opciones.join("")}`;
}

export function llenarSelectCursos(cursos) {
  const select = document.getElementById("matricula-curso");
  const opciones = cursos.map(
    (c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(`${c.nombre} (${c.horas} h)`)}</option>`,
  );
  select.innerHTML = `<option value="">Seleccione un curso...</option>${opciones.join("")}`;
}

/* ------------------------------------------------------------------ */
/* Calificaciones                                                      */
/* ------------------------------------------------------------------ */

const UMBRAL_APROBACION = 3.0;

export function renderCalificaciones(calificaciones, { matriculas, aprendices, cursos }) {
  const matriculasPorId = crearMapa(matriculas);
  const aprendicesPorId = crearMapa(aprendices);
  const cursosPorId = crearMapa(cursos);
  const tbody = document.getElementById("calificaciones-body");
  const resumen = document.getElementById("notas-resumen");

  if (!calificaciones.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="muted">Sin calificaciones registradas.</td></tr>`;
    if (resumen) resumen.textContent = "";
    return;
  }

  let reprobadas = 0;

  tbody.innerHTML = calificaciones
    .map((calificacion) => {
      const matricula = matriculasPorId.get(String(calificacion.matriculaId));
      const aprendiz = matricula ? aprendicesPorId.get(String(matricula.aprendizId)) : null;
      const curso = matricula ? cursosPorId.get(String(matricula.cursoId)) : null;
      const nombreAprendiz = aprendiz ? `${aprendiz.nombres} ${aprendiz.apellidos}` : "—";
      const nombreCurso = curso ? curso.nombre : "—";
      const nota = Number(calificacion.nota);
      const baja = nota < UMBRAL_APROBACION;
      if (baja) reprobadas += 1;

      return `
        <tr class="${baja ? "fila-riesgo" : ""}">
          <td>${escapeHtml(nombreAprendiz)}</td>
          <td>${escapeHtml(nombreCurso)}</td>
          <td><span class="nota ${baja ? "nota-baja" : "nota-ok"}">${escapeHtml(nota.toFixed(1))}</span></td>
          <td>${escapeHtml(calificacion.observacion || "—")}</td>
          <td class="mono">${escapeHtml(formatDate(calificacion.fecha))}</td>
        </tr>`;
    })
    .join("");

  if (resumen) {
    resumen.innerHTML =
      `Total de calificaciones: <strong>${calificaciones.length}</strong> · ` +
      `Notas inferiores a ${UMBRAL_APROBACION.toFixed(1)}: <strong class="riesgo">${reprobadas}</strong>`;
  }
}

/* ------------------------------------------------------------------ */
/* Registro de peticiones (evidencia del protocolo HTTP)               */
/* ------------------------------------------------------------------ */

const httpLog = [];

export function registrarPeticion({ method, url, status, statusText, ok }) {  httpLog.unshift({
    method,
    url,
    status,
    statusText,
    ok,
    hora: new Date().toLocaleTimeString(),
  });
  httpLog.splice(8);

  const contenedor = document.getElementById("http-log");
  if (!contenedor) return;

  contenedor.innerHTML = httpLog
    .map(
      (item) => `
      <li class="http-entry ${item.ok ? "http-ok" : "http-error"}">
        <span class="http-time">${escapeHtml(item.hora)}</span>
        <span class="http-method">${escapeHtml(item.method)}</span>
        <span class="http-url">${escapeHtml(item.url)}</span>
        <span class="http-status">${escapeHtml(`${item.status} ${item.statusText ?? ""}`.trim())}</span>
      </li>`,
    )
    .join("");
}

/* ------------------------------------------------------------------ */
/* Reporte centralizado de resultados HTTP                             */
/* ------------------------------------------------------------------ */

/** Registra una respuesta exitosa en el panel de protocolo. */
export function registrarExito(resultado) {
  if (!resultado) return;
  registrarPeticion({
    method: resultado.method,
    url: resultado.url,
    status: resultado.status,
    statusText: resultado.statusText,
    ok: resultado.status < 400,
  });
}

/**
 * Informa un fallo de comunicación sin bloquear la aplicación.
 * Distingue un error HTTP (4xx/5xx) de una caída de red.
 */
export function manejarError(error, contexto) {
  const esHttp = typeof error?.status === "number" && typeof error?.method === "string";

  if (esHttp) {
    registrarPeticion({
      method: error.method,
      url: error.url,
      status: error.status,
      statusText: error.statusText,
      ok: false,
    });

    const detalle =
      error.status === 404
        ? "El recurso solicitado no existe en la API (404 Not Found)."
        : error.status >= 500
          ? "El servidor reportó un error interno. Intente nuevamente."
          : "La solicitud no pudo completarse.";

    mostrarAlerta({ variant: "error", status: error.status, message: `${contexto} ${detalle}` });
    return;
  }

  setConnectionState("error", "Sin conexión con la API");
  mostrarAlerta({
    variant: "error",
    message:
      `${contexto} No fue posible contactar la API en http://localhost:3000. ` +
      "Verifique que json-server esté en ejecución en el puerto 3000.",
  });
}

/* ------------------------------------------------------------------ */
/* Modal de creación de aprendices                                     */
/* ------------------------------------------------------------------ */

export function abrirModal() {
  const backdrop = document.getElementById("modal-backdrop");
  document.getElementById("form-aprendiz").reset();
  document.getElementById("field-estado").value = "Activo";
  backdrop.classList.remove("hidden");
  document.getElementById("field-documento").focus();
}

export function cerrarModal() {
  const backdrop = document.getElementById("modal-backdrop");
  if (backdrop) backdrop.classList.add("hidden");
}

export function setGuardando(guardando) {
  const boton = document.getElementById("btn-guardar-aprendiz");
  if (!boton) return;
  boton.disabled = guardando;
  boton.textContent = guardando ? "Guardando..." : "Guardar aprendiz";
}

/* ------------------------------------------------------------------ */
/* Navegación por pestañas                                             */
/* ------------------------------------------------------------------ */

export function activarVista(nombre) {
  document.querySelectorAll(".tab").forEach((tab) => {
    const activo = tab.dataset.view === nombre;
    tab.classList.toggle("active", activo);
    tab.setAttribute("aria-selected", activo ? "true" : "false");
  });
  document.querySelectorAll(".view").forEach((vista) => {
    vista.classList.toggle("hidden", vista.id !== `view-${nombre}`);
  });
}
