/**
 * dashboard.js — Presentación del panel.
 *
 * Recibe el estado y el historial, calcula con estadisticas.js y escribe el
 * HTML del dashboard. Las gráficas usan ApexCharts (vendorizado).
 */

import { escapeHtml } from "./ui.js";
import { ENTIDADES } from "./entidades.js";
import { icono } from "./iconos.js";
import { calcularEstadisticas } from "./estadisticas.js";

const PALETA = {
  primary: "#206bc4",
  success: "#2fb344",
  warning: "#f59f00",
  danger: "#d63939",
  info: "#4299e1",
  purple: "#6f42c1",
};

const ACCIONES = {
  crear: { verbo: "Creó", clase: "badge-soft-success" },
  editar: { verbo: "Editó", clase: "badge-soft-primary" },
  eliminar: { verbo: "Eliminó", clase: "badge-soft-danger" },
  estado: { verbo: "Cambió estado de", clase: "badge-soft-warning" },
};

let graficas = [];

const plural = (cantidad, singular, plural) => `${cantidad} ${cantidad === 1 ? singular : plural}`;

const fechaCorta = (iso) => {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  return fecha.toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" });
};

const horaActual = () =>
  new Date().toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });

function kpi({ etiqueta, valor, detalle, iconoNombre, tono }) {
  return `<div class="col-sm-6 col-xl-3">
    <div class="card kpi kpi-${tono}">
      <div class="card-body">
        <span class="kpi-icon">${icono(iconoNombre)}</span>
        <div>
          <div class="kpi-label">${escapeHtml(etiqueta)}</div>
          <div class="kpi-value">${escapeHtml(String(valor))}</div>
          <div class="kpi-detail">${escapeHtml(detalle)}</div>
        </div>
      </div>
    </div>
  </div>`;
}

function tarjeta(titulo, cuerpo, extra = "", acciones = "") {
  return `<div class="col-12 ${extra}">
    <div class="card h-100">
      <div class="card-header">
        <h3 class="card-title">${escapeHtml(titulo)}</h3>
        ${acciones}
      </div>
      <div class="card-body">${cuerpo}</div>
    </div>
  </div>`;
}

function rankingHtml(lista, clase = "rank-primary", formato = (valor) => valor) {
  if (!lista.length) {
    return '<p class="text-secondary small mb-0">Sin datos todavía.</p>';
  }
  const maximo = Math.max(1, ...lista.map((item) => item.valor));
  return `<div class="rank-list">${lista
    .map(
      (item) => `<div class="rank-row">
        <span class="rank-label">${escapeHtml(item.label)}</span>
        <span class="rank-value">${escapeHtml(String(formato(item.valor)))}</span>
        <div class="rank-bar ${clase}">
          <span style="width:${Math.max(4, (item.valor / maximo) * 100).toFixed(1)}%"></span>
        </div>
      </div>`,
    )
    .join("")}</div>`;
}

function insightsHtml(lista) {
  if (!lista.length) {
    return '<p class="text-secondary small mb-0">Aún no hay datos suficientes para generar análisis.</p>';
  }
  return `<div class="insight-list">${lista
    .map(
      (item) => `<div class="insight">
        <span class="insight-dot insight-${item.tono}"></span>
        <span>${escapeHtml(item.texto)}</span>
      </div>`,
    )
    .join("")}</div>`;
}

function actividadHtml(lista) {
  if (!lista.length) {
    return '<p class="text-secondary small mb-0">Todavía no hay operaciones registradas en este navegador.</p>';
  }
  return `<div class="activity-list">${lista
    .slice(0, 6)
    .map((registro) => {
      const accion = ACCIONES[registro.accion] ?? { verbo: "Operación", clase: "badge-soft-secondary" };
      const entidad = ENTIDADES[registro.entidad]?.singular ?? registro.entidad ?? "registro";
      return `<div class="activity-item">
        <span class="badge ${accion.clase}">${escapeHtml(accion.verbo)}</span>
        <div class="min-w-0">
          <div class="fw-medium text-truncate">${escapeHtml(entidad)}</div>
          <div class="text-secondary small text-truncate">${escapeHtml(registro.detalle ?? "")}</div>
        </div>
        <span class="text-secondary small ms-auto text-nowrap">${escapeHtml(fechaCorta(registro.fecha))}</span>
      </div>`;
    })
    .join("")}</div>`;
}

function tablaMesesHtml(serie) {
  if (!serie.length) {
    return '<p class="text-secondary small mb-0">Sin fechas registradas.</p>';
  }
  return `<div class="table-responsive">
    <table class="table table-sm table-vcenter mb-0">
      <thead>
        <tr>
          <th>Mes</th>
          <th class="text-end">Matrículas</th>
          <th class="text-end">Calificaciones</th>
          <th class="text-end">Promedio</th>
        </tr>
      </thead>
      <tbody>
        ${serie
          .map(
            (mes) => `<tr>
              <td class="fw-medium">${escapeHtml(mes.etiqueta)}</td>
              <td class="text-end">${mes.matriculas}</td>
              <td class="text-end">${mes.calificaciones}</td>
              <td class="text-end">${mes.calificaciones ? mes.promedio.toFixed(2) : "—"}</td>
            </tr>`,
          )
          .join("")}
      </tbody>
    </table>
  </div>`;
}

function destruirGraficas() {
  for (const grafica of graficas) {
    try {
      grafica.destroy();
    } catch {
      // Una gráfica ya destruida no debe romper el render.
    }
  }
  graficas = [];
}

function opcionesBase() {
  const oscuro = document.documentElement.getAttribute("data-bs-theme") === "dark";
  return {
    oscuro,
    foreColor: oscuro ? "#a9b1bd" : "#667382",
    gridColor: oscuro ? "#2b313a" : "#e8ebef",
    fontFamily: "InterVariable, system-ui, sans-serif",
  };
}

function graficaMatriculas(serie) {
  const contenedor = document.getElementById("chart-matriculas");
  if (!contenedor) return;
  if (!serie.length) {
    contenedor.innerHTML = '<p class="text-secondary small mb-0">Sin matrículas por mes.</p>';
    return;
  }
  const base = opcionesBase();
  const grafica = new window.ApexCharts(contenedor, {
    chart: {
      type: "bar",
      height: 280,
      toolbar: { show: false },
      fontFamily: base.fontFamily,
      foreColor: base.foreColor,
      parentHeightOffset: 0,
    },
    series: [{ name: "Matrículas", data: serie.map((mes) => mes.matriculas) }],
    colors: [PALETA.primary],
    plotOptions: { bar: { columnWidth: "42%", borderRadius: 6, borderRadiusApplication: "end" } },
    dataLabels: { enabled: false },
    stroke: { show: false },
    grid: { borderColor: base.gridColor, strokeDashArray: 4, padding: { left: 6, right: 6 } },
    xaxis: {
      categories: serie.map((mes) => mes.etiqueta),
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { labels: { formatter: (valor) => Math.round(valor) }, minTickInterval: 1 },
    tooltip: { theme: base.oscuro ? "dark" : "light", y: { formatter: (v) => `${v} matrículas` } },
  });
  grafica.render();
  graficas.push(grafica);
}

function graficaNotas(rangos) {
  const contenedor = document.getElementById("chart-notas");
  if (!contenedor) return;
  const total = rangos.reduce((suma, rango) => suma + rango.valor, 0);
  if (!total) {
    contenedor.innerHTML = '<p class="text-secondary small mb-0">Sin calificaciones registradas.</p>';
    return;
  }
  const base = opcionesBase();
  const grafica = new window.ApexCharts(contenedor, {
    chart: {
      type: "donut",
      height: 280,
      fontFamily: base.fontFamily,
      foreColor: base.foreColor,
      parentHeightOffset: 0,
    },
    series: rangos.map((rango) => rango.valor),
    labels: rangos.map((rango) => rango.label),
    colors: [PALETA.danger, PALETA.warning, PALETA.info, PALETA.success],
    legend: { position: "bottom", fontSize: "12px", markers: { size: 6 } },
    dataLabels: { enabled: false },
    stroke: { width: 0 },
    plotOptions: {
      pie: {
        donut: {
          size: "70%",
          labels: {
            show: true,
            total: {
              show: true,
              label: "Notas",
              fontSize: "12px",
              formatter: () => String(total),
            },
            value: { fontSize: "22px", fontWeight: 700 },
          },
        },
      },
    },
    tooltip: { theme: base.oscuro ? "dark" : "light" },
  });
  grafica.render();
  graficas.push(grafica);
}

function graficaPromedios(lista) {
  const contenedor = document.getElementById("chart-promedio");
  if (!contenedor) return;
  if (!lista.length) {
    contenedor.innerHTML = '<p class="text-secondary small mb-0">Sin promedios por curso.</p>';
    return;
  }
  const base = opcionesBase();
  const grafica = new window.ApexCharts(contenedor, {
    chart: {
      type: "bar",
      height: 280,
      toolbar: { show: false },
      fontFamily: base.fontFamily,
      foreColor: base.foreColor,
      parentHeightOffset: 0,
    },
    series: [{ name: "Promedio", data: lista.map((item) => Number(item.valor.toFixed(2))) }],
    colors: [PALETA.success],
    plotOptions: {
      bar: { horizontal: true, barHeight: "45%", borderRadius: 6, borderRadiusApplication: "end" },
    },
    dataLabels: { enabled: true, formatter: (valor) => valor.toFixed(2), offsetX: 8 },
    grid: { borderColor: base.gridColor, strokeDashArray: 4 },
    xaxis: { categories: lista.map((item) => item.label), max: 5, axisBorder: { show: false } },
    yaxis: { labels: { style: { fontSize: "12px" } } },
    tooltip: { theme: base.oscuro ? "dark" : "light" },
  });
  grafica.render();
  graficas.push(grafica);
}

export function renderDashboard(state, actividad = []) {
  const contenedor = document.getElementById("dashboard-content");
  if (!contenedor) return;

  destruirGraficas();

  const d = calcularEstadisticas(state, actividad);
  const totalCalificaciones = d.notas.total;

  contenedor.innerHTML = `
    <div class="page-header">
      <div class="row align-items-center">
        <div class="col">
          <div class="page-pretitle">Resumen académico</div>
          <h2 class="page-title">Dashboard</h2>
        </div>
        <div class="col-auto ms-auto d-print-none">
          <span class="text-secondary small">Actualizado ${escapeHtml(horaActual())}</span>
        </div>
      </div>
    </div>

    <div class="row row-cards g-3">
      ${kpi({
        etiqueta: "Aprendices",
        valor: d.totales.aprendices,
        detalle: `${plural(d.aprendices.activos, "activo", "activos")} · ${plural(
          d.aprendices.inactivos,
          "inactivo",
          "inactivos",
        )}`,
        iconoNombre: "users-group",
        tono: "primary",
      })}
      ${kpi({
        etiqueta: "Promedio general",
        valor: d.notas.promedio.toFixed(2),
        detalle: `${plural(d.notas.bajas, "nota", "notas")} por debajo de 3.0`,
        iconoNombre: "chart-bar",
        tono: d.notas.bajas ? "warning" : "success",
      })}
      ${kpi({
        etiqueta: "Aprobación",
        valor: `${d.notas.porcentajeAprobacion.toFixed(0)}%`,
        detalle: `${d.notas.aprobadas} de ${totalCalificaciones} calificaciones`,
        iconoNombre: "circle-check",
        tono: "success",
      })}
      ${kpi({
        etiqueta: "Matrículas",
        valor: d.totales.matriculas,
        detalle: `${d.totales.cursos} cursos disponibles`,
        iconoNombre: "clipboard-list",
        tono: "purple",
      })}
    </div>

    <div class="row row-cards g-3 mt-1">
      ${tarjeta(
        "Análisis automático",
        insightsHtml(d.insights),
        "",
        `<span class="badge badge-soft-primary">${d.insights.length} hallazgos</span>`,
      )}
    </div>

    <div class="row row-cards g-3 mt-1">
      ${tarjeta(
        "Matrículas por mes",
        '<div id="chart-matriculas" class="chart"></div>',
        "col-lg-8",
        '<span class="text-secondary small">Últimos 6 meses</span>',
      )}
      ${tarjeta("Distribución de notas", '<div id="chart-notas" class="chart"></div>', "col-lg-4")}
    </div>

    <div class="row row-cards g-3 mt-1">
      ${tarjeta(
        "Promedio por curso",
        '<div id="chart-promedio" class="chart"></div>',
        "col-lg-7",
        '<span class="text-secondary small">Escala 0.0 – 5.0</span>',
      )}
      ${tarjeta("Matrículas por curso", rankingHtml(d.porCurso, "rank-primary"), "col-lg-5")}
    </div>

    <div class="row row-cards g-3 mt-1">
      ${tarjeta("Aprendices por ciudad", rankingHtml(d.porCiudad, "rank-info"), "col-md-6 col-xl-4")}
      ${tarjeta(
        "Cursos por instructor",
        rankingHtml(d.porInstructor, "rank-warning"),
        "col-md-6 col-xl-4",
      )}
      ${tarjeta("Actividad reciente", actividadHtml(d.actividad), "col-xl-4")}
    </div>

    <div class="row row-cards g-3 mt-1">
      ${tarjeta("Historial cuantitativo por mes", tablaMesesHtml(d.serieMeses))}
    </div>
  `;

  requestAnimationFrame(() => {
    if (!window.ApexCharts) return;
    graficaMatriculas(d.serieMeses);
    graficaNotas(d.rangos);
    graficaPromedios(d.promedioPorCurso);
  });
}
