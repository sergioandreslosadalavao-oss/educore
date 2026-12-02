/**
 * entidades.js — Definición de las seis colecciones de db.json.
 * Fuente única de verdad para columnas de tabla y campos de formulario.
 */

export const nombreCompleto = (p) => `${p?.nombres ?? ""} ${p?.apellidos ?? ""}`.trim();

const porId = (lista, id) => lista.find((x) => String(x.id) === String(id));

export function nombreAprendiz(state, id) {
  const a = porId(state.aprendices, id);
  return a ? nombreCompleto(a) : "—";
}

export function nombreCurso(state, id) {
  return porId(state.cursos, id)?.nombre ?? "—";
}

export function nombreInstructor(state, id) {
  const i = porId(state.instructores, id);
  return i ? nombreCompleto(i) : "Sin asignar";
}

export const ENTIDADES = {
  programas: {
    titulo: "Programas",
    singular: "programa",
    columnas: [
      { label: "Código", valor: (p) => p.codigo ?? "—" },
      { label: "Programa", valor: (p) => p.nombre },
      { label: "Nivel", valor: (p) => p.nivel ?? "—" },
      { label: "Duración", valor: (p) => `${p.duracion ?? "—"} meses` },
      { label: "Estado", valor: (p) => p.estado, tipo: "estado" },
    ],
    campos: [
      { name: "nombre", label: "Nombre", type: "text", required: true },
      { name: "codigo", label: "Código", type: "text", required: true },
      { name: "nivel", label: "Nivel", type: "text", required: true },
      { name: "duracion", label: "Duración (meses)", type: "number", required: true },
      {
        name: "estado",
        label: "Estado",
        type: "select",
        cast: "boolean",
        default: "true",
        options: [
          { v: "true", t: "Activo" },
          { v: "false", t: "Inactivo" },
        ],
      },
    ],
  },

  aprendices: {
    titulo: "Aprendices",
    singular: "aprendiz",
    columnas: [
      { label: "Documento", valor: (a) => a.documento },
      { label: "Nombre completo", valor: (a) => nombreCompleto(a) },
      { label: "Ciudad", valor: (a) => a.ciudad || "—" },
      { label: "Estado", valor: (a) => a.estado, tipo: "estado" },
    ],
    campos: [
      { name: "documento", label: "Documento", type: "text", required: true },
      { name: "nombres", label: "Nombres", type: "text", required: true },
      { name: "apellidos", label: "Apellidos", type: "text", required: true },
      { name: "correo", label: "Correo", type: "email", required: true },
      { name: "telefono", label: "Teléfono", type: "tel" },
      { name: "fechaNacimiento", label: "Fecha de nacimiento", type: "date" },
      { name: "ciudad", label: "Ciudad", type: "text" },
      {
        name: "estado",
        label: "Estado",
        type: "select",
        default: "Activo",
        options: [
          { v: "Activo", t: "Activo" },
          { v: "Inactivo", t: "Inactivo" },
        ],
      },
    ],
  },

  instructores: {
    titulo: "Instructores",
    singular: "instructor",
    columnas: [
      { label: "Documento", valor: (i) => i.documento },
      { label: "Nombre", valor: (i) => nombreCompleto(i) },
      { label: "Especialidad", valor: (i) => i.especialidad ?? "—" },
      { label: "Estado", valor: (i) => i.estado, tipo: "estado" },
    ],
    campos: [
      { name: "documento", label: "Documento", type: "text", required: true },
      { name: "nombres", label: "Nombres", type: "text", required: true },
      { name: "apellidos", label: "Apellidos", type: "text", required: true },
      { name: "correo", label: "Correo", type: "email", required: true },
      { name: "especialidad", label: "Especialidad", type: "text", required: true },
      {
        name: "estado",
        label: "Estado",
        type: "select",
        cast: "boolean",
        default: "true",
        options: [
          { v: "true", t: "Activo" },
          { v: "false", t: "Inactivo" },
        ],
      },
    ],
  },

  cursos: {
    titulo: "Cursos",
    singular: "curso",
    columnas: [
      { label: "Curso", valor: (c) => c.nombre },
      { label: "Intensidad horaria", valor: (c) => `${c.horas ?? "—"} horas` },
      { label: "Instructor", valor: (c, state) => nombreInstructor(state, c.instructorId) },
      { label: "Estado", valor: (c) => c.estado, tipo: "estado" },
    ],
    campos: [
      { name: "nombre", label: "Nombre", type: "text", required: true },
      { name: "descripcion", label: "Descripción", type: "text", required: true },
      { name: "horas", label: "Horas", type: "number", required: true },
      { name: "instructorId", label: "Instructor", type: "select-instructor", required: true },
      {
        name: "estado",
        label: "Estado",
        type: "select",
        default: "Disponible",
        options: [
          { v: "Disponible", t: "Disponible" },
          { v: "Cerrado", t: "Cerrado" },
        ],
      },
    ],
  },

  matriculas: {
    titulo: "Matrículas",
    singular: "matrícula",
    columnas: [
      { label: "Aprendiz", valor: (m, state) => nombreAprendiz(state, m.aprendizId) },
      { label: "Curso", valor: (m, state) => nombreCurso(state, m.cursoId) },
      { label: "Fecha", valor: (m) => m.fechaMatricula, tipo: "fecha" },
      { label: "Estado", valor: (m) => m.estado, tipo: "estado" },
    ],
    campos: [
      { name: "aprendizId", label: "Aprendiz", type: "select-aprendiz", required: true },
      { name: "cursoId", label: "Curso", type: "select-curso", required: true },
      { name: "fechaMatricula", label: "Fecha de matrícula", type: "date", required: true, default: "today" },
      {
        name: "estado",
        label: "Estado",
        type: "select",
        default: "Matriculado",
        options: [
          { v: "Matriculado", t: "Matriculado" },
          { v: "Retirado", t: "Retirado" },
          { v: "Finalizado", t: "Finalizado" },
        ],
      },
    ],
  },

  calificaciones: {
    titulo: "Calificaciones",
    singular: "calificación",
    columnas: [
      { label: "Aprendiz", valor: (c, state) => aprendizDeMatricula(state, c.matriculaId) },
      { label: "Curso", valor: (c, state) => cursoDeMatricula(state, c.matriculaId) },
      { label: "Nota", valor: (c) => c.nota, tipo: "nota" },
      { label: "Observación", valor: (c) => c.observacion ?? "—" },
      { label: "Fecha", valor: (c) => c.fecha, tipo: "fecha" },
    ],
    campos: [
      { name: "matriculaId", label: "Matrícula", type: "select-matricula", required: true },
      { name: "nota", label: "Nota (0.0 – 5.0)", type: "number", required: true, step: "0.1", min: "0", max: "5" },
      { name: "observacion", label: "Observación", type: "text", required: true },
      { name: "fecha", label: "Fecha", type: "date", required: true, default: "today" },
    ],
  },
};

export function aprendizDeMatricula(state, matriculaId) {
  const m = porId(state.matriculas, matriculaId);
  return m ? nombreAprendiz(state, m.aprendizId) : "—";
}

export function cursoDeMatricula(state, matriculaId) {
  const m = porId(state.matriculas, matriculaId);
  return m ? nombreCurso(state, m.cursoId) : "—";
}
