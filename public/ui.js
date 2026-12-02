/**
 * ui.js — Capa de presentación (DOM).
 * Transforma datos en HTML y muestra mensajes. No realiza peticiones HTTP.
 */

import { ENTIDADES, nombreCompleto } from "./entidades.js";

const STATUS_TEXT = {
  200: "OK",
  201: "Creado",
  400: "Solicitud inválida",
  404: "No encontrado",
  500: "Error interno",
};

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return entities[char];
  });
}

export function formatDate(isoDate) {
  if (!isoDate) return "—";
  const [year, month, day] = String(isoDate).split("-");
  if (!year || !month || !day) return String(isoDate);
  return `${day}/${month}/${year}`;
}

export function estadoBadge(estado) {
  const activo =
    estado === true ||
    estado === "Activo" ||
    estado === "Disponible" ||
    estado === "Matriculado";
  const texto = typeof estado === "boolean" ? (estado ? "Activo" : "Inactivo") : estado;
  return `<span class="badge ${activo ? "badge-activo" : "badge-inactivo"}">${escapeHtml(texto)}</span>`;
}

/* ------------------------------------------------------------------ */
/* Mensajes y estado de conexión                                       */
/* ------------------------------------------------------------------ */

/**
 * Muestra una notificación breve. El código HTTP se agrega como pista
 * discreta al final, sin convertirse en el centro del mensaje.
 */
export function mostrarToast({ variant = "info", message, status = null }) {
  const box = document.getElementById("toast");
  if (!box) return;
  const pista = status === null ? "" : `<span class="status-hint" title="Código HTTP">${status} ${STATUS_TEXT[status] ?? ""}</span>`;
  box.className = `toast toast-${variant}`;
  box.innerHTML = `<span>${escapeHtml(message)}</span>${pista}`;
  clearTimeout(mostrarToast._timer);
  mostrarToast._timer = setTimeout(() => box.classList.add("hidden"), 4200);
}

export function ocultarToast() {
  document.getElementById("toast")?.classList.add("hidden");
}

export function setConnectionState(state, text) {
  const badge = document.getElementById("connection-status");
  if (!badge) return;
  badge.className = `connection connection-${state}`;
  badge.innerHTML = `<span class="dot"></span>${escapeHtml(text)}`;
}

/* ------------------------------------------------------------------ */
/* Tabla                                                               */
/* ------------------------------------------------------------------ */

export function renderTabla(entidad, filas, state) {
  const def = ENTIDADES[entidad];
  const thead = document.getElementById("thead");
  const tbody = document.getElementById("tbody");
  const empty = document.getElementById("empty");
  const table = document.getElementById("tabla");

  thead.innerHTML = `<tr>${def.columnas.map((c) => `<th>${escapeHtml(c.label)}</th>`).join("")}<th class="actions-col"></th></tr>`;

  document.getElementById("count").textContent = filas.length;

  if (!filas.length) {
    table.classList.add("hidden");
    empty.classList.remove("hidden");
    empty.textContent = `No hay ${def.titulo.toLowerCase()} registrados todavía.`;
    tbody.innerHTML = "";
    return;
  }

  empty.classList.add("hidden");
  table.classList.remove("hidden");

  tbody.innerHTML = filas
    .map((fila) => {
      const celdas = def.columnas
        .map((col) => {
          const valor = col.valor(fila, state);
          if (col.tipo === "estado") return `<td>${estadoBadge(valor)}</td>`;
          if (col.tipo === "fecha") return `<td class="mono">${escapeHtml(formatDate(valor))}</td>`;
          if (col.tipo === "nota") {
            const nota = Number(valor);
            const baja = nota < 3;
            return `<td><span class="nota ${baja ? "nota-baja" : "nota-ok"}">${nota.toFixed(1)}</span></td>`;
          }
          return `<td>${escapeHtml(valor)}</td>`;
        })
        .join("");

      const enRiesgo = entidad === "calificaciones" && Number(fila.nota) < 3;
      const toggle =
        entidad === "aprendices"
          ? `<button class="btn-state" data-action="toggle" data-id="${escapeHtml(fila.id)}">${
              fila.estado === "Activo" ? "Inactivar" : "Activar"
            }</button>`
          : "";

      return `<tr class="${enRiesgo ? "fila-riesgo" : ""}">
        ${celdas}
        <td class="acciones">
          ${toggle}
          <button class="btn-edit" data-action="editar" data-id="${escapeHtml(fila.id)}">Editar</button>
          <button class="btn-danger" data-action="eliminar" data-id="${escapeHtml(fila.id)}">Eliminar</button>
        </td>
      </tr>`;
    })
    .join("");
}

/* ------------------------------------------------------------------ */
/* Formulario                                                          */
/* ------------------------------------------------------------------ */

function opcionesSelect(campo, state) {
  if (campo.type === "select") return campo.options;
  if (campo.type === "select-aprendiz") {
    return state.aprendices.map((a) => ({ v: a.id, t: `${a.documento} — ${nombreCompleto(a)}` }));
  }
  if (campo.type === "select-curso") {
    return state.cursos.map((c) => ({ v: c.id, t: `${c.nombre} (${c.horas} h)` }));
  }
  if (campo.type === "select-instructor") {
    return state.instructores.map((i) => ({ v: i.id, t: nombreCompleto(i) }));
  }
  if (campo.type === "select-matricula") {
    return state.matriculas.map((m) => {
      const aprendiz = state.aprendices.find((a) => String(a.id) === String(m.aprendizId));
      const curso = state.cursos.find((c) => String(c.id) === String(m.cursoId));
      return {
        v: m.id,
        t: `${aprendiz ? nombreCompleto(aprendiz) : "Aprendiz"} · ${curso ? curso.nombre : "Curso"}`,
      };
    });
  }
  return [];
}

function valorInicial(campo, item) {
  if (item && item[campo.name] !== undefined && item[campo.name] !== null) {
    return typeof item[campo.name] === "boolean" ? String(item[campo.name]) : item[campo.name];
  }
  if (campo.default === "today") return new Date().toISOString().slice(0, 10);
  return campo.default ?? "";
}

export function construirFormulario(entidad, item, state) {
  const def = ENTIDADES[entidad];
  const form = document.getElementById("entity-form");
  const esSelect = (tipo) => tipo.startsWith("select");

  form.innerHTML = def.campos
    .map((campo) => {
      const valor = valorInicial(campo, item);
      let control;

      if (esSelect(campo.type)) {
        const placeholder = '<option value="">Seleccione...</option>';
        const opciones = opcionesSelect(campo, state)
          .map(
            (op) =>
              `<option value="${escapeHtml(op.v)}" ${String(op.v) === String(valor) ? "selected" : ""}>${escapeHtml(op.t)}</option>`,
          )
          .join("");
        control = `<select name="${campo.name}" ${campo.required ? "required" : ""}>${placeholder}${opciones}</select>`;
      } else {
        const extra = [
          campo.step ? `step="${campo.step}"` : "",
          campo.min !== undefined ? `min="${campo.min}"` : "",
          campo.max !== undefined ? `max="${campo.max}"` : "",
        ]
          .filter(Boolean)
          .join(" ");
        control = `<input name="${campo.name}" type="${campo.type}" value="${escapeHtml(valor)}" ${extra} ${
          campo.required ? "required" : ""
        } />`;
      }

      return `<label class="field"><span>${escapeHtml(campo.label)}${campo.required ? " *" : ""}</span>${control}</label>`;
    })
    .join("");
}

/* ------------------------------------------------------------------ */
/* Modal                                                               */
/* ------------------------------------------------------------------ */

export function abrirModal(titulo) {
  document.getElementById("modal-title").textContent = titulo;
  document.getElementById("modal-backdrop").classList.remove("hidden");
  setTimeout(() => document.querySelector("#entity-form input, #entity-form select")?.focus(), 30);
}

export function cerrarModal() {
  document.getElementById("modal-backdrop")?.classList.add("hidden");
}

export function setGuardando(guardando) {
  const boton = document.getElementById("btn-guardar");
  if (!boton) return;
  boton.disabled = guardando;
  boton.textContent = guardando ? "Guardando..." : "Guardar";
}

/* ------------------------------------------------------------------ */
/* Navegación                                                          */
/* ------------------------------------------------------------------ */

export function activarVista(entidad) {
  document.querySelectorAll(".tab").forEach((tab) => {
    const activo = tab.dataset.entity === entidad;
    tab.classList.toggle("active", activo);
    tab.setAttribute("aria-selected", activo ? "true" : "false");
  });
  document.getElementById("view-title").textContent = ENTIDADES[entidad].titulo;
}
