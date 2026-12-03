/**
 * dashboard.js — Capa de presentación del panel.
 *
 * Recibe el estado y el historial, calcula con estadisticas.js y escribe el
 * HTML del dashboard. No hace peticiones ni modifica datos.
 */

import { escapeHtml } from "./ui.js";
import { ENTIDADES } from "./entidades.js";
import { calcularEstadisticas } from "./estadisticas.js";

const ACCIONES = {
  crear: { verbo: "Creó", clase: "badge-success" },
  editar: { verbo: "Editó", clase: "badge-info" },
  eliminar: { verbo: "Eliminó", clase: "badge-error" },
  estado: { verbo: "Cambió estado de", clase: "badge-warning" },
};

const fechaCorta = (iso) => {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  return fecha.toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" });
};

const plural = (cantidad, singular, plural) => `${cantidad} ${cantidad === 1 ? singular : plural}`;

function kpi(titulo, valor, detalle, clase = "text-primary") {
  return `<div class="stat rounded-box border border-base-200 bg-base-100 shadow-sm">
    <div class="stat-title">${escapeHtml(titulo)}</div>
    <div class="stat-value text-3xl ${clase}">${escapeHtml(String(valor))}</div>
    <div class="stat-desc">${escapeHtml(detalle)}</div>
  </div>`;
}

function tarjeta(titulo, cuerpo, extra = "") {
  return `<div class="card border border-base-200 bg-base-100 shadow-sm ${extra}">
    <div class="card-body gap-3">
      <h3 class="card-title text-base">${escapeHtml(titulo)}</h3>
      ${cuerpo}
    </div>
  </div>`;
}

function barras(lista, clase = "text-primary", formato = (valor) => valor) {
  if (!lista.length) return '<p class="text-sm text-base-content/60">Sin datos todavía.</p>';
  const maximo = Math.max(1, ...lista.map((item) => item.valor));
  return `<ul class="space-y-2.5">${lista
    .map(
      (item) => `<li class="space-y-1">
        <div class="flex items-baseline justify-between gap-3 text-xs">
          <span class="truncate">${escapeHtml(item.label)}</span>
          <span class="font-semibold tabular-nums">${escapeHtml(String(formato(item.valor)))}</span>
        </div>
        <div class="barra ${item.color ?? clase}">
          <span style="width:${Math.max(2, (item.valor / maximo) * 100).toFixed(1)}%"></span>
        </div>
      </li>`,
    )
    .join("")}</ul>`;
}

function anillo(valor, etiqueta) {
  const radio = 42;
  const circunferencia = 2 * Math.PI * radio;
  const avance = (Math.min(100, Math.max(0, valor)) / 100) * circunferencia;
  return `<div class="flex items-center gap-4">
    <svg viewBox="0 0 100 100" class="metric-ring h-24 w-24 text-success">
      <circle class="pista" cx="50" cy="50" r="${radio}"></circle>
      <circle class="valor" cx="50" cy="50" r="${radio}" stroke-dasharray="${avance} ${circunferencia}"></circle>
    </svg>
    <div>
      <p class="text-3xl font-bold tabular-nums">${valor.toFixed(0)}%</p>
      <p class="text-xs text-base-content/60">${escapeHtml(etiqueta)}</p>
    </div>
  </div>`;
}

function columnas(serie) {
  if (!serie.length) return '<p class="text-sm text-base-content/60">Sin fechas registradas.</p>';
  const maximo = Math.max(1, ...serie.map((mes) => mes.matriculas));
  return `<div class="flex items-end gap-2 pt-2">${serie
    .map(
      (mes) => `<div class="flex flex-1 flex-col items-center gap-1">
        <span class="text-[10px] font-semibold tabular-nums">${mes.matriculas}</span>
        <div class="flex h-28 w-full items-end">
          <div class="w-full rounded-t-lg bg-primary/80" style="height:${Math.max(
            3,
            (mes.matriculas / maximo) * 100,
          ).toFixed(1)}%" title="${mes.matriculas} matrículas en ${mes.etiqueta}"></div>
        </div>
        <span class="text-[10px] text-base-content/60">${escapeHtml(mes.etiqueta)}</span>
      </div>`,
    )
    .join("")}</div>`;
}

function actividadHtml(lista) {
  if (!lista.length) {
    return '<p class="text-sm text-base-content/60">Todavía no hay operaciones registradas en este navegador.</p>';
  }
  return `<ul class="divide-y divide-base-200">${lista
    .slice(0, 8)
    .map((registro) => {
      const accion = ACCIONES[registro.accion] ?? { verbo: "Operación", clase: "badge-ghost" };
      const entidad = ENTIDADES[registro.entidad]?.singular ?? registro.entidad ?? "registro";
      return `<li class="flex flex-wrap items-center gap-2 py-2 text-sm">
        <span class="badge badge-sm ${accion.clase}">${escapeHtml(accion.verbo)}</span>
        <span class="font-medium">${escapeHtml(entidad)}</span>
        <span class="text-base-content/60">${escapeHtml(registro.detalle ?? "")}</span>
        <span class="ml-auto text-xs text-base-content/50">${escapeHtml(fechaCorta(registro.fecha))}</span>
      </li>`;
    })
    .join("")}</ul>`;
}

function tablaMeses(serie) {
  if (!serie.length) return '<p class="text-sm text-base-content/60">Sin datos por mes.</p>';
  return `<div class="overflow-x-auto">
    <table class="table table-sm">
      <thead>
        <tr><th>Mes</th><th class="text-right">Matrículas</th><th class="text-right">Calificaciones</th><th class="text-right">Promedio</th></tr>
      </thead>
      <tbody>
        ${serie
          .map(
            (mes) => `<tr>
              <td class="font-medium">${escapeHtml(mes.etiqueta)}</td>
              <td class="text-right tabular-nums">${mes.matriculas}</td>
              <td class="text-right tabular-nums">${mes.calificaciones}</td>
              <td class="text-right tabular-nums">${
                mes.calificaciones ? mes.promedio.toFixed(2) : "—"
              }</td>
            </tr>`,
          )
          .join("")}
      </tbody>
    </table>
  </div>`;
}

export function renderDashboard(state, actividad = []) {
  const contenedor = document.getElementById("dashboard-content");
  if (!contenedor) return;

  const d = calcularEstadisticas(state, actividad);
  const totalCalificaciones = d.notas.total;

  const insights = d.insights.length
    ? `<div class="grid gap-2 md:grid-cols-2">${d.insights
        .map(
          (item) =>
            `<div class="alert alert-${item.tono} py-2 text-sm"><span>${escapeHtml(item.texto)}</span></div>`,
        )
        .join("")}</div>`
    : '<p class="text-sm text-base-content/60">Aún no hay datos suficientes para generar análisis.</p>';

  contenedor.innerHTML = `<div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="text-xl font-bold tracking-tight">Panel general</h2>
        <p class="text-sm text-base-content/60">
          Resumen cuantitativo de las seis colecciones de <code class="rounded bg-base-200 px-1">db.json</code>.
        </p>
      </div>
      <div class="flex flex-wrap gap-2 text-xs">
        <span class="badge badge-ghost">Programas: ${d.totales.programas}</span>
        <span class="badge badge-ghost">Instructores: ${d.totales.instructores}</span>
        <span class="badge badge-ghost">Cursos: ${d.totales.cursos}</span>
        <span class="badge badge-ghost">Matrículas: ${d.totales.matriculas}</span>
        <span class="badge badge-ghost">Calificaciones: ${d.totales.calificaciones}</span>
      </div>
    </div>

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      ${kpi("Aprendices", d.totales.aprendices, `${plural(d.aprendices.activos, "activo", "activos")} · ${plural(d.aprendices.inactivos, "inactivo", "inactivos")}`)}
      ${kpi("Promedio general", d.notas.promedio.toFixed(2), `${plural(d.notas.bajas, "nota", "notas")} por debajo de 3.0`, d.notas.bajas ? "text-warning" : "text-success")}
      ${kpi("Aprobación", `${d.notas.porcentajeAprobacion.toFixed(0)}%`, `${d.notas.aprobadas} de ${totalCalificaciones} calificaciones`, "text-success")}
      ${kpi("Matrículas", d.totales.matriculas, `${d.totales.cursos} cursos disponibles`, "text-secondary")}
    </div>

    <div class="card border border-base-200 bg-base-100 shadow-sm">
      <div class="card-body gap-3">
        <h3 class="card-title text-base">Análisis automático</h3>
        ${insights}
      </div>
    </div>

    <div class="grid gap-4 lg:grid-cols-3">
      ${tarjeta("Matrículas por mes", columnas(d.serieMeses), "lg:col-span-2")}
      ${tarjeta("Aprobación de calificaciones", anillo(d.notas.porcentajeAprobacion, "notas con 3.0 o más"))}
    </div>

    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      ${tarjeta("Distribución de notas", barras(d.rangos, "text-primary", (valor) => plural(valor, "nota", "notas")))}
      ${tarjeta("Matrículas por curso", barras(d.porCurso, "text-secondary"))}
      ${tarjeta("Promedio por curso", barras(d.promedioPorCurso, "text-success", (valor) => valor.toFixed(2)))}
      ${tarjeta("Aprendices por ciudad", barras(d.porCiudad, "text-info"))}
      ${tarjeta("Cursos por instructor", barras(d.porInstructor, "text-accent"))}
      ${tarjeta("Actividad reciente", actividadHtml(d.actividad))}
    </div>

    ${tarjeta("Historial cuantitativo por mes", tablaMeses(d.serieMeses))}
  </div>`;
}
