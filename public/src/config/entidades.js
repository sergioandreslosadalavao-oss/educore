/**
 * entidades.js — Modelo de vista de las seis colecciones de db.json.
 * Fuente única de verdad para columnas de tabla, campos de formulario,
 * relaciones y reglas de validación de cada campo.
 */

export const nombreCompleto = (p) => `${p?.nombres ?? ""} ${p?.apellidos ?? ""}`.trim();

const PATRON_PERSONA = /^(?=.*[A-Za-zÁÉÍÓÚÜÑáéíóúüñ])[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]+$/;
const MSG_PERSONA = "Solo letras, espacios, apóstrofes y guiones (al menos una letra).";
const PATRON_TEXTO_UTIL = /^(?=.*[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ]).+$/;
const MSG_TEXTO_UTIL = "Debe incluir al menos una letra o número.";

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
      {
        name: "nombre",
        label: "Nombre",
        type: "text",
        required: true,
        minLength: 3,
        maxLength: 80,
        pattern: PATRON_TEXTO_UTIL,
        patternMsg: MSG_TEXTO_UTIL,
      },
      {
        name: "codigo",
        label: "Código",
        type: "text",
        required: true,
        minLength: 2,
        maxLength: 10,
        pattern: /^[A-Za-z0-9-]+$/,
        patternMsg: "Solo letras, números y guiones, sin espacios.",
        mayusculas: true,
        placeholder: "ADSO",
      },
      {
        name: "nivel",
        label: "Nivel",
        type: "text",
        required: true,
        minLength: 2,
        maxLength: 40,
        pattern: PATRON_TEXTO_UTIL,
        patternMsg: MSG_TEXTO_UTIL,
      },
      {
        name: "duracion",
        label: "Duración (meses)",
        type: "number",
        required: true,
        integer: true,
        min: 1,
        max: 120,
        ayuda: "Entre 1 y 120 meses.",
      },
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
      { label: "Correo", valor: (a) => a.correo || "—" },
      { label: "Ciudad", valor: (a) => a.ciudad || "—" },
      { label: "Estado", valor: (a) => a.estado, tipo: "estado" },
    ],
    campos: [
      {
        name: "documento",
        label: "Documento",
        type: "text",
        required: true,
        maxLength: 12,
        soloDigitos: true,
        pattern: /^\d{6,12}$/,
        patternMsg: "Entre 6 y 12 dígitos numéricos, sin puntos ni espacios.",
        inputmode: "numeric",
        placeholder: "1001234567",
      },
      {
        name: "nombres",
        label: "Nombres",
        type: "text",
        required: true,
        minLength: 2,
        maxLength: 60,
        pattern: PATRON_PERSONA,
        patternMsg: MSG_PERSONA,
      },
      {
        name: "apellidos",
        label: "Apellidos",
        type: "text",
        required: true,
        minLength: 2,
        maxLength: 60,
        pattern: PATRON_PERSONA,
        patternMsg: MSG_PERSONA,
      },
      {
        name: "correo",
        label: "Correo",
        type: "email",
        required: true,
        maxLength: 120,
        placeholder: "nombre@dominio.com",
      },
      {
        name: "telefono",
        label: "Teléfono",
        type: "tel",
        maxLength: 10,
        soloDigitos: true,
        pattern: /^\d{7,10}$/,
        patternMsg: "Entre 7 y 10 dígitos numéricos.",
        inputmode: "numeric",
        placeholder: "3001234567",
      },
      {
        name: "fechaNacimiento",
        label: "Fecha de nacimiento",
        type: "date",
        required: true,
        edadMinima: 14,
        ayuda: "Edad mínima de ingreso al SENA: 14 años (Acuerdo 009 de 2024, art. 10.2).",
      },
      {
        name: "ciudad",
        label: "Ciudad",
        type: "text",
        minLength: 3,
        maxLength: 60,
        pattern: PATRON_PERSONA,
        patternMsg: MSG_PERSONA,
      },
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
      {
        name: "documento",
        label: "Documento",
        type: "text",
        required: true,
        maxLength: 12,
        soloDigitos: true,
        pattern: /^\d{6,12}$/,
        patternMsg: "Entre 6 y 12 dígitos numéricos, sin puntos ni espacios.",
        inputmode: "numeric",
      },
      {
        name: "nombres",
        label: "Nombres",
        type: "text",
        required: true,
        minLength: 2,
        maxLength: 60,
        pattern: PATRON_PERSONA,
        patternMsg: MSG_PERSONA,
      },
      {
        name: "apellidos",
        label: "Apellidos",
        type: "text",
        required: true,
        minLength: 2,
        maxLength: 60,
        pattern: PATRON_PERSONA,
        patternMsg: MSG_PERSONA,
      },
      {
        name: "fechaNacimiento",
        label: "Fecha de nacimiento",
        type: "date",
        required: true,
        edadMinima: 18,
        ayuda: "Mínimo 18 años según la regla local definida para este prototipo.",
      },
      {
        name: "correo",
        label: "Correo",
        type: "email",
        required: true,
        maxLength: 120,
        placeholder: "nombre@dominio.com",
      },
      {
        name: "especialidad",
        label: "Especialidad",
        type: "text",
        required: true,
        minLength: 3,
        maxLength: 80,
        pattern: PATRON_TEXTO_UTIL,
        patternMsg: MSG_TEXTO_UTIL,
      },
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
    titulo: "Cursos / Fichas",
    singular: "curso o ficha",
    columnas: [
      { label: "Curso", valor: (c) => c.nombre },
      { label: "Intensidad horaria", valor: (c) => `${c.horas ?? "—"} horas` },
      { label: "Instructor", valor: (c, state) => nombreInstructor(state, c.instructorId) },
      { label: "Estado", valor: (c) => c.estado, tipo: "estado" },
    ],
    campos: [
      {
        name: "nombre",
        label: "Nombre",
        type: "text",
        required: true,
        minLength: 3,
        maxLength: 80,
        pattern: PATRON_TEXTO_UTIL,
        patternMsg: MSG_TEXTO_UTIL,
      },
      {
        name: "descripcion",
        label: "Descripción",
        type: "text",
        required: true,
        minLength: 5,
        maxLength: 200,
        pattern: PATRON_TEXTO_UTIL,
        patternMsg: MSG_TEXTO_UTIL,
      },
      {
        name: "horas",
        label: "Horas",
        type: "number",
        required: true,
        integer: true,
        min: 1,
        max: 2000,
        ayuda: "Entre 1 y 2000 horas.",
      },
      {
        name: "instructorId",
        label: "Instructor",
        type: "select-instructor",
        cast: "number",
        required: true,
      },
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
      {
        name: "aprendizId",
        label: "Aprendiz",
        type: "select-aprendiz",
        cast: "number",
        required: true,
      },
      { name: "cursoId", label: "Curso", type: "select-curso", cast: "number", required: true },
      {
        name: "fechaMatricula",
        label: "Fecha de matrícula",
        type: "date",
        required: true,
        minFecha: "2000-01-01",
        maxHoy: true,
        default: "today",
        ayuda: "Entre el 2000 y hoy.",
      },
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
      {
        name: "matriculaId",
        label: "Matrícula",
        type: "select-matricula",
        cast: "number",
        required: true,
      },
      {
        name: "nota",
        label: "Nota (0.0 – 5.0)",
        type: "number",
        required: true,
        step: "0.1",
        min: 0,
        max: 5,
        maxDecimales: 1,
        ayuda: "Entre 0.0 y 5.0 (máximo 1 decimal).",
      },
      {
        name: "observacion",
        label: "Observación",
        type: "text",
        required: true,
        minLength: 3,
        maxLength: 200,
        pattern: PATRON_TEXTO_UTIL,
        patternMsg: MSG_TEXTO_UTIL,
      },
      {
        name: "fecha",
        label: "Fecha",
        type: "date",
        required: true,
        minFecha: "2000-01-01",
        maxHoy: true,
        default: "today",
        ayuda: "Entre el 2000 y hoy.",
      },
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
