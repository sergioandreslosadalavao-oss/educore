/**
 * estadisticas.js — Cálculos del panel.
 *
 * Funciones puras: reciben el estado de la aplicación y devuelven métricas.
 * No tocan el DOM ni hacen peticiones.
 */

import { nombreCurso, nombreInstructor } from "../config/entidades.js";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const aNumero = (valor) => {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
};

const etiquetaMes = (clave) => {
  const [anio, mes] = String(clave).split("-");
  const indice = Number(mes) - 1;
  return `${MESES[indice] ?? mes} ${anio}`;
};

function ranking(mapa, limite = 5) {
  return [...mapa.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limite)
    .map(([label, valor]) => ({ label, valor }));
}

function contarPor(lista, obtenerClave) {
  const mapa = new Map();
  for (const item of lista) {
    const clave = obtenerClave(item);
    if (!clave) continue;
    mapa.set(clave, (mapa.get(clave) ?? 0) + 1);
  }
  return mapa;
}

export function calcularEstadisticas(state, actividad = []) {
  const programas = state.programas ?? [];
  const aprendices = state.aprendices ?? [];
  const instructores = state.instructores ?? [];
  const cursos = state.cursos ?? [];
  const matriculas = state.matriculas ?? [];
  const calificaciones = state.calificaciones ?? [];

  const activos = aprendices.filter((a) => a.estado === "Activo").length;
  const inactivos = aprendices.length - activos;
  const notas = calificaciones.map((c) => aNumero(c.nota));
  const sumaNotas = notas.reduce((total, nota) => total + nota, 0);
  const promedio = notas.length ? sumaNotas / notas.length : 0;
  const aprobadas = notas.filter((nota) => nota >= 3).length;
  const bajas = notas.length - aprobadas;
  const porcentajeAprobacion = notas.length ? (aprobadas / notas.length) * 100 : 0;

  const rangos = [
    { label: "0.0 – 2.9", desde: 0, hasta: 3, color: "text-error" },
    { label: "3.0 – 3.9", desde: 3, hasta: 4, color: "text-warning" },
    { label: "4.0 – 4.4", desde: 4, hasta: 4.5, color: "text-info" },
    { label: "4.5 – 5.0", desde: 4.5, hasta: 5.01, color: "text-success" },
  ].map((rango) => ({
    ...rango,
    valor: notas.filter((nota) => nota >= rango.desde && nota < rango.hasta).length,
  }));

  const matriculasPorCurso = contarPor(matriculas, (m) => nombreCurso(state, m.cursoId));
  const aprendicesPorCiudad = contarPor(aprendices, (a) => a.ciudad || "Sin ciudad");
  const cursosPorInstructor = contarPor(cursos, (c) => nombreInstructor(state, c.instructorId));

  const notasPorCurso = new Map();
  for (const calificacion of calificaciones) {
    const matricula = matriculas.find((m) => String(m.id) === String(calificacion.matriculaId));
    if (!matricula) continue;
    const curso = nombreCurso(state, matricula.cursoId);
    const acumulado = notasPorCurso.get(curso) ?? { suma: 0, total: 0 };
    acumulado.suma += aNumero(calificacion.nota);
    acumulado.total += 1;
    notasPorCurso.set(curso, acumulado);
  }
  const promedioPorCurso = [...notasPorCurso.entries()]
    .map(([label, valores]) => ({ label, valor: valores.suma / valores.total, total: valores.total }))
    .sort((a, b) => b.valor - a.valor);

  const meses = new Map();
  const asegurarMes = (clave) => {
    if (!/^\d{4}-\d{2}$/.test(clave)) return null;
    if (!meses.has(clave)) {
      meses.set(clave, { clave, matriculas: 0, calificaciones: 0, sumaNotas: 0 });
    }
    return meses.get(clave);
  };

  for (const matricula of matriculas) {
    const registro = asegurarMes(String(matricula.fechaMatricula ?? "").slice(0, 7));
    if (registro) registro.matriculas += 1;
  }
  for (const calificacion of calificaciones) {
    const registro = asegurarMes(String(calificacion.fecha ?? "").slice(0, 7));
    if (!registro) continue;
    registro.calificaciones += 1;
    registro.sumaNotas += aNumero(calificacion.nota);
  }

  const serieMeses = [...meses.values()]
    .sort((a, b) => a.clave.localeCompare(b.clave))
    .slice(-6)
    .map((registro) => ({
      ...registro,
      etiqueta: etiquetaMes(registro.clave),
      promedio: registro.calificaciones ? registro.sumaNotas / registro.calificaciones : 0,
    }));

  const porCurso = ranking(matriculasPorCurso);
  const porCiudad = ranking(aprendicesPorCiudad);
  const porInstructor = ranking(cursosPorInstructor);
  const mejorCurso = promedioPorCurso[0] ?? null;
  const mesMasMatriculas = [...serieMeses].sort((a, b) => b.matriculas - a.matriculas)[0] ?? null;

  const duracionPromedio = programas.length
    ? programas.reduce((total, p) => total + aNumero(p.duracion), 0) / programas.length
    : 0;

  const insights = [];

  if (aprendices.length) {
    insights.push({
      tono: activos >= inactivos ? "success" : "warning",
      texto: `${activos} de ${aprendices.length} aprendices están activos (${Math.round(
        (activos / aprendices.length) * 100,
      )}%).`,
    });
  }
  if (notas.length) {
    insights.push({
      tono: bajas ? "warning" : "success",
      texto: `Promedio general ${promedio.toFixed(2)}; ${bajas} ${
        bajas === 1 ? "calificación queda" : "calificaciones quedan"
      } por debajo de 3.0.`,
    });
  }
  if (porCurso[0]) {
    insights.push({ tono: "info", texto: `Curso con más matrículas: ${porCurso[0].label} (${porCurso[0].valor}).` });
  }
  if (mejorCurso) {
    insights.push({
      tono: "success",
      texto: `Mejor promedio por curso: ${mejorCurso.label} con ${mejorCurso.valor.toFixed(2)}.`,
    });
  }
  if (mesMasMatriculas && mesMasMatriculas.matriculas > 0) {
    insights.push({
      tono: "info",
      texto: `Mes con más matrículas: ${mesMasMatriculas.etiqueta} (${mesMasMatriculas.matriculas}).`,
    });
  }
  if (porInstructor[0]) {
    insights.push({
      tono: "info",
      texto: `Instructor con más cursos: ${porInstructor[0].label} (${porInstructor[0].valor}).`,
    });
  }
  if (programas.length) {
    insights.push({
      tono: "info",
      texto: `Duración media de los programas: ${duracionPromedio.toFixed(0)} meses.`,
    });
  }

  return {
    totales: {
      programas: programas.length,
      aprendices: aprendices.length,
      instructores: instructores.length,
      cursos: cursos.length,
      matriculas: matriculas.length,
      calificaciones: calificaciones.length,
    },
    aprendices: { activos, inactivos },
    notas: {
      promedio,
      aprobadas,
      bajas,
      porcentajeAprobacion,
      total: notas.length,
    },
    rangos,
    porCurso,
    porCiudad,
    porInstructor,
    promedioPorCurso,
    serieMeses,
    insights,
    actividad,
  };
}
