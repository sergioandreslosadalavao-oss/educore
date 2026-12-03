/**
 * ui.js — Capa de presentación (DOM).
 * Transforma datos en HTML y muestra mensajes. No realiza peticiones HTTP.
 * Los estilos vienen de Tailwind + daisyUI; estilos.css solo cubre estados.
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
  return `<span class="badge badge-soft ${activo ? "badge-success" : "badge-error"}">${escapeHtml(texto)}</span>`;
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
  const estilos = { success: "alert-success", error: "alert-error", info: "alert-info" };
  const pista =
    status === null
      ? ""
      : `<span class="status-hint" title="Código HTTP">${status} ${STATUS_TEXT[status] ?? ""}</span>`;

  box.className = `alert ${estilos[variant] ?? "alert-info"} shadow-lg`;
  box.innerHTML = `<span>${escapeHtml(message)}</span>${pista}`;
  box.classList.remove("hidden");
  clearTimeout(mostrarToast._timer);
  mostrarToast._timer = setTimeout(() => box.classList.add("hidden"), 4200);
}

export function ocultarToast() {
  document.getElementById("toast")?.classList.add("hidden");
}

export function setConnectionState(state, text) {
  const badge = document.getElementById("connection-status");
  if (!badge) return;
  const estilos = { ok: "badge-success", pending: "badge-warning", error: "badge-error" };
  badge.className = `badge badge-soft connection ${estilos[state] ?? "badge-ghost"}`;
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

  thead.innerHTML = `<tr>${def.columnas
    .map(
      (columna) =>
        `<th class="text-[11px] font-semibold uppercase tracking-wide text-base-content/50">${escapeHtml(
          columna.label,
        )}</th>`,
    )
    .join("")}<th class="w-px"></th></tr>`;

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
        .map((columna) => {
          const valor = columna.valor(fila, state);
          if (columna.tipo === "estado") return `<td>${estadoBadge(valor)}</td>`;
          if (columna.tipo === "fecha") {
            return `<td class="font-mono text-xs text-base-content/70">${escapeHtml(formatDate(valor))}</td>`;
          }
          if (columna.tipo === "nota") {
            const nota = Number(valor);
            const baja = nota < 3;
            return `<td><span class="badge badge-soft ${
              baja ? "badge-error" : "badge-success"
            } nota font-bold tabular-nums">${nota.toFixed(1)}</span></td>`;
          }
          return `<td>${escapeHtml(valor)}</td>`;
        })
        .join("");

      const enRiesgo = entidad === "calificaciones" && Number(fila.nota) < 3;
      const toggle =
        entidad === "aprendices"
          ? `<button class="btn btn-xs btn-outline btn-secondary" data-action="toggle" data-id="${escapeHtml(
              fila.id,
            )}">${fila.estado === "Activo" ? "Inactivar" : "Activar"}</button>`
          : "";

      return `<tr class="${enRiesgo ? "fila-riesgo" : ""}">
        ${celdas}
        <td class="text-right">
          <div class="flex justify-end gap-1">
            ${toggle}
            <button class="btn btn-xs btn-outline btn-warning" data-action="editar" data-id="${escapeHtml(
              fila.id,
            )}">Editar</button>
            <button class="btn btn-xs btn-outline btn-error" data-action="eliminar" data-id="${escapeHtml(
              fila.id,
            )}">Eliminar</button>
          </div>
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

function atributosEntrada(campo) {
  const attrs = [];
  if (campo.maxLength) attrs.push(`maxlength="${campo.maxLength}"`);
  if (campo.type === "number") {
    if (campo.min !== undefined) attrs.push(`min="${campo.min}"`);
    if (campo.max !== undefined) attrs.push(`max="${campo.max}"`);
    if (campo.step) attrs.push(`step="${campo.step}"`);
    attrs.push(`inputmode="${campo.inputmode ?? "decimal"}"`);
  } else if (campo.inputmode) {
    attrs.push(`inputmode="${campo.inputmode}"`);
  }
  if (campo.placeholder) attrs.push(`placeholder="${escapeHtml(campo.placeholder)}"`);
  return attrs.join(" ");
}

export function construirFormulario(entidad, item, state) {
  const def = ENTIDADES[entidad];
  const form = document.getElementById("entity-form");
  const esSelect = (tipo) => tipo.startsWith("select");

  form.innerHTML = def.campos
    .map((campo) => {
      const valor = valorInicial(campo, item);
      const id = `campo-${campo.name}`;
      const descrito = `aria-describedby="err-${campo.name}"`;
      let control;

      if (esSelect(campo.type)) {
        const placeholder = '<option value="">Seleccione...</option>';
        const opciones = opcionesSelect(campo, state)
          .map(
            (op) =>
              `<option value="${escapeHtml(op.v)}" ${
                String(op.v) === String(valor) ? "selected" : ""
              }>${escapeHtml(op.t)}</option>`,
          )
          .join("");
        control = `<select name="${campo.name}" id="${id}" class="select select-bordered w-full" ${
          campo.required ? "required" : ""
        } ${descrito}>${placeholder}${opciones}</select>`;
      } else {
        control = `<input name="${campo.name}" id="${id}" type="${campo.type}" value="${escapeHtml(
          valor,
        )}" class="input input-bordered w-full" ${atributosEntrada(campo)} ${
          campo.required ? "required" : ""
        } ${descrito} />`;
      }

      const ayuda = campo.ayuda
        ? `<small class="field-hint">${escapeHtml(campo.ayuda)}</small>`
        : "";

      return `<label class="form-control w-full" for="${id}">
        <span class="label-text mb-1 text-xs font-semibold text-base-content/60">${escapeHtml(
          campo.label,
        )}${campo.required ? " *" : ""}</span>
        ${control}
        ${ayuda}
        <small class="field-error" id="err-${campo.name}" data-error-for="${campo.name}" role="alert"></small>
      </label>`;
    })
    .join("");
}

/* ------------------------------------------------------------------ */
/* Errores de formulario                                               */
/* ------------------------------------------------------------------ */

export function marcarErrorCampo(name, mensaje) {
  const control = document.querySelector(`#entity-form [name="${name}"]`);
  const error = document.querySelector(`#err-${name}`);
  if (!control || !error) return;

  if (mensaje) {
    error.textContent = mensaje;
    control.setAttribute("aria-invalid", "true");
    control.classList.add("campo-invalido");
  } else {
    error.textContent = "";
    control.removeAttribute("aria-invalid");
    control.classList.remove("campo-invalido");
  }
}

export function limpiarErrorCampo(name) {
  marcarErrorCampo(name, null);
}

export function limpiarErroresFormulario() {
  document.querySelectorAll("#entity-form .field-error").forEach((el) => {
    el.textContent = "";
  });
  document.querySelectorAll("#entity-form [aria-invalid]").forEach((control) => {
    control.removeAttribute("aria-invalid");
    control.classList.remove("campo-invalido");
  });
}

export function mostrarErroresFormulario(errores) {
  limpiarErroresFormulario();
  let primero = null;
  for (const [name, mensaje] of errores) {
    marcarErrorCampo(name, mensaje);
    if (!primero) primero = name;
  }
  if (primero) {
    document.querySelector(`#entity-form [name="${primero}"]`)?.focus();
  }
}

/* ------------------------------------------------------------------ */
/* Modal                                                               */
/* ------------------------------------------------------------------ */

export function abrirModal(titulo) {
  document.getElementById("modal-title").textContent = titulo;
  const backdrop = document.getElementById("modal-backdrop");
  backdrop.classList.remove("hidden");
  backdrop.classList.add("modal-open");
  setTimeout(() => document.querySelector("#entity-form input, #entity-form select")?.focus(), 30);
}

export function cerrarModal() {
  const backdrop = document.getElementById("modal-backdrop");
  if (!backdrop) return;
  backdrop.classList.add("hidden");
  backdrop.classList.remove("modal-open");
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

export function activarVista(vista) {
  const esDashboard = vista === "dashboard";

  document.querySelectorAll(".tab").forEach((tab) => {
    const activo = tab.dataset.view === vista;
    tab.classList.toggle("tab-active", activo);
    tab.setAttribute("aria-selected", activo ? "true" : "false");
  });

  document.getElementById("panel-dashboard")?.classList.toggle("hidden", !esDashboard);
  document.getElementById("panel-entidad")?.classList.toggle("hidden", esDashboard);

  if (!esDashboard && ENTIDADES[vista]) {
    document.getElementById("view-title").textContent = ENTIDADES[vista].titulo;
  }
}
