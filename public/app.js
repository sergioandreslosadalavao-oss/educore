// ============================================================
// RESPONSABILIDAD: lógica de la interfaz (CRUD dinámico)
// ============================================================

// ---------- CONFIGURACIÓN DE CADA ENTIDAD ----------
const CONFIG = {
    programas: {
        campos: [
            { name: 'nombre',   type: 'text',   label: 'Nombre',   required: true },
            { name: 'codigo',   type: 'text',   label: 'Código',   required: true },
            { name: 'nivel',    type: 'text',   label: 'Nivel',    required: true },
            { name: 'duracion', type: 'number', label: 'Duración', required: true },
            { name: 'estado',   type: 'select', label: 'Estado',   required: true,
              options: [
                { value: 'true',  text: 'Activo' },
                { value: 'false', text: 'Inactivo' }
              ] }
        ],
        columnas: ['id', 'nombre', 'codigo', 'nivel', 'duracion', 'estado']
    },
    aprendices: {
        campos: [
            { name: 'documento',       type: 'text',  label: 'Documento',  required: true },
            { name: 'nombres',         type: 'text',  label: 'Nombres',    required: true },
            { name: 'apellidos',       type: 'text',  label: 'Apellidos',  required: true },
            { name: 'correo',          type: 'email', label: 'Correo',     required: true },
            { name: 'telefono',        type: 'text',  label: 'Teléfono',   required: true },
            { name: 'fechaNacimiento', type: 'date',  label: 'Nacimiento', required: true },
            { name: 'ciudad',          type: 'text',  label: 'Ciudad',     required: true },
            { name: 'estado',          type: 'select', label: 'Estado', required: true,
              options: [
                { value: 'Activo',   text: 'Activo' },
                { value: 'Inactivo', text: 'Inactivo' }
              ] }
        ],
        columnas: ['id', 'documento', 'nombres', 'apellidos', 'correo', 'telefono', 'fechaNacimiento', 'ciudad', 'estado']
    },
    instructores: {
        campos: [
            { name: 'documento',    type: 'text',  label: 'Documento',    required: true },
            { name: 'nombres',      type: 'text',  label: 'Nombres',      required: true },
            { name: 'apellidos',    type: 'text',  label: 'Apellidos',    required: true },
            { name: 'correo',       type: 'email', label: 'Correo',       required: true },
            { name: 'especialidad', type: 'text',  label: 'Especialidad', required: true },
            { name: 'estado',       type: 'select', label: 'Estado', required: true,
              options: [
                { value: 'true',  text: 'Activo' },
                { value: 'false', text: 'Inactivo' }
              ] }
        ],
        columnas: ['id', 'documento', 'nombres', 'apellidos', 'correo', 'especialidad', 'estado']
    },
    cursos: {
        campos: [
            { name: 'nombre',       type: 'text',   label: 'Nombre',       required: true },
            { name: 'descripcion',  type: 'text',   label: 'Descripción',  required: true },
            { name: 'horas',        type: 'number', label: 'Horas',        required: true },
            { name: 'instructorId', type: 'number', label: 'ID Instructor', required: true },
            { name: 'estado',       type: 'select', label: 'Estado', required: true,
              options: [
                { value: 'Disponible', text: 'Disponible' },
                { value: 'Cerrado',    text: 'Cerrado' }
              ] }
        ],
        columnas: ['id', 'nombre', 'descripcion', 'horas', 'instructorId', 'estado']
    },
    matriculas: {
        campos: [
            { name: 'aprendizId',     type: 'number', label: 'ID Aprendiz', required: true },
            { name: 'cursoId',        type: 'number', label: 'ID Curso',    required: true },
            { name: 'fechaMatricula', type: 'date',   label: 'Fecha Matrícula', required: true },
            { name: 'estado',         type: 'select', label: 'Estado', required: true,
              options: [
                { value: 'Matriculado', text: 'Matriculado' },
                { value: 'Retirado',    text: 'Retirado' },
                { value: 'Finalizado',  text: 'Finalizado' }
              ] }
        ],
        columnas: ['id', 'aprendizId', 'cursoId', 'fechaMatricula', 'estado']
    },
    calificaciones: {
        campos: [
            { name: 'matriculaId', type: 'number', label: 'ID Matrícula', required: true },
            { name: 'nota',        type: 'number', label: 'Nota (0-5)',   required: true },
            { name: 'observacion', type: 'text',   label: 'Observación',  required: true },
            { name: 'fecha',       type: 'date',   label: 'Fecha',        required: true }
        ],
        columnas: ['id', 'matriculaId', 'nota', 'observacion', 'fecha']
    }
};

// ---------- ESTADO GLOBAL ----------
let recursoActual = 'programas';
let idEdicion = null;
let cache = [];

// ---------- REFERENCIAS AL DOM ----------
const selectRecurso    = document.getElementById('recurso');
const form             = document.getElementById('form');
const thead            = document.getElementById('thead');
const tbody            = document.getElementById('tbody');
const detalle          = document.getElementById('detalle');
const detalleContenido = document.getElementById('detalleContenido');
const btnCerrarDetalle = document.getElementById('btnCerrarDetalle');

// ============================================================
// FUNCIONES
// ============================================================

/** Cambia de entidad y recarga todo. */
function cambiarEntidad() {
    recursoActual = selectRecurso.value;
    idEdicion = null;
    detalle.hidden = true;
    construirFormulario();
    cargarTabla();
}

/** Construye el formulario según los campos de la entidad actual. */
function construirFormulario() {
    form.innerHTML = '';

    CONFIG[recursoActual].campos.forEach(campo => {
        let input;

        if (campo.type === 'select') {
            const opciones = campo.options
                .map(op => `<option value="${op.value}">${op.text}</option>`)
                .join('');
            input = `<select name="${campo.name}" ${campo.required ? 'required' : ''}>${opciones}</select>`;
        } else {
            input = `<input name="${campo.name}" type="${campo.type}" placeholder="${campo.label}" ${campo.required ? 'required' : ''} />`;
        }

        form.innerHTML += input;
    });

    // Botones
    form.innerHTML += `
        <button type="submit">${idEdicion ? 'Actualizar' : 'Guardar'}</button>
        <button type="button" class="btn-cancel" id="btnCancelar">Cancelar</button>
    `;

    document.getElementById('btnCancelar').addEventListener('click', cancelarEdicion);

    // Si estamos editando, rellenar campos
    if (idEdicion !== null) {
        const item = cache.find(x => x.id === idEdicion);
        if (item) rellenarFormulario(item);
    }
}

/** Construye los encabezados de la tabla. */
function construirTabla() {
    const columnas = CONFIG[recursoActual].columnas;

    thead.innerHTML = '<tr>' +
        columnas.map(col => `<th>${col}</th>`).join('') +
        '<th>Acciones</th></tr>';
}

/** Guarda (POST si es nuevo, PUT si es edición). */
async function guardar(e) {
    e.preventDefault();

    const datos = {};

    CONFIG[recursoActual].campos.forEach(campo => {
        let valor = form.querySelector(`[name="${campo.name}"]`).value;

        if (campo.type === 'number') valor = Number(valor);

        if ((recursoActual === 'programas' || recursoActual === 'instructores') && campo.name === 'estado') {
            valor = valor === 'true';
        }

        datos[campo.name] = valor;
    });

    const base = `../api/api.php?recurso=${recursoActual}`;
    const url = idEdicion ? `${base}&id=${idEdicion}` : base;
    const metodo = idEdicion ? 'PUT' : 'POST';

    await fetch(url, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos)
    });

    cancelarEdicion();
    cargarTabla();
}

/** Carga la tabla con los datos actuales. */
async function cargarTabla() {
    const res = await fetch(`../api/api.php?recurso=${recursoActual}`);
    cache = await res.json();

    construirTabla();
    tbody.innerHTML = '';

    cache.forEach(item => {
        const fila = CONFIG[recursoActual].columnas
            .map(col => `<td>${item[col]}</td>`)
            .join('');

        tbody.innerHTML += `
            <tr>
                ${fila}
                <td class="acciones">
                    <button class="btn-ver"    data-id="${item.id}">Ver</button>
                    <button class="btn-edit"   data-id="${item.id}">Editar</button>
                    <button class="btn-danger" data-id="${item.id}">Eliminar</button>
                </td>
            </tr>`;
    });

    // Asignar eventos a los botones generados
    tbody.querySelectorAll('.btn-ver').forEach(btn => {
        btn.addEventListener('click', () => ver(Number(btn.dataset.id)));
    });
    tbody.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', () => editar(Number(btn.dataset.id)));
    });
    tbody.querySelectorAll('.btn-danger').forEach(btn => {
        btn.addEventListener('click', () => eliminar(Number(btn.dataset.id)));
    });
}

/** Consulta un registro individual y lo muestra en el detalle. */
async function ver(id) {
    const res = await fetch(`../api/api.php?recurso=${recursoActual}&id=${id}`);
    const item = await res.json();

    detalleContenido.textContent = JSON.stringify(item, null, 2);
    detalle.hidden = false;
    detalle.scrollIntoView({ behavior: 'smooth' });
}

/** Activa el modo edición para un registro. */
function editar(id) {
    idEdicion = id;
    construirFormulario();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** Rellena el formulario con los datos del registro. */
function rellenarFormulario(item) {
    CONFIG[recursoActual].campos.forEach(campo => {
        const input = form.querySelector(`[name="${campo.name}"]`);
        if (!input) return;

        let valor = item[campo.name];

        if ((recursoActual === 'programas' || recursoActual === 'instructores') && campo.name === 'estado') {
            valor = valor ? 'true' : 'false';
        }

        input.value = valor;
    });
}

/** Cancela la edición y limpia el formulario. */
function cancelarEdicion() {
    idEdicion = null;
    construirFormulario();
}

/** Elimina un registro. */
async function eliminar(id) {
    if (!confirm('¿Eliminar este registro?')) return;

    await fetch(`../api/api.php?recurso=${recursoActual}&id=${id}`, {
        method: 'DELETE'
    });

    cargarTabla();
}

// ============================================================
// EVENTOS GLOBALES
// ============================================================
selectRecurso.addEventListener('change', cambiarEntidad);
form.addEventListener('submit', guardar);
btnCerrarDetalle.addEventListener('click', () => {
    detalle.hidden = true;
});

// ============================================================
// ARRANQUE
// ============================================================
construirFormulario();
cargarTabla();