# EduCore · Gestión Académica

Cliente web (HTML, CSS y JavaScript sin framework) que consume una **API REST simulada con
`json-server`**. Toda la aplicación gira alrededor de las seis colecciones de `db.json`:
`programas`, `aprendices`, `instructores`, `cursos`, `matriculas` y `calificaciones`.

---

## 1. Requisitos

- Node.js 18 o superior.
- Un navegador moderno.

> El cliente usa módulos ES; debe abrirse por HTTP, no con `file://`.

---

## 2. Ejecución

```bash
npm install
npm start
```

`npm start` ejecuta `json-server db.json --port 3000 --static public`: levanta la API y sirve el
cliente en **<http://localhost:3000>**, registrando cada petición en la consola.

Modo de dos procesos (opcional):

```bash
npm run start:api        # API en :3000
npm run start:client     # cliente en :5500
```

---

## 3. Estructura

```text
EduCore/
├── db.json              # Seis colecciones (fuente de datos)
├── public/
│   ├── index.html       # Vistas y navegación
│   ├── estilos.css      # Presentación
│   ├── entidades.js     # Definición de columnas y campos por entidad
│   ├── api.js           # Consumo REST (fetch + HttpError)
│   ├── ui.js            # Renderizado, notificaciones y formularios
│   └── app.js           # Estado y controladores
├── api/                 # API alternativa en PHP (heredada)
├── capturas/            # Evidencias
└── README.md
```

La separación es estricta: `api.js` no toca el DOM, `ui.js` no hace peticiones y `app.js` solo
coordina estado y eventos.

---

## 4. Entidades y endpoints

| Entidad | Campos principales | Endpoint |
| --- | --- | --- |
| `programas` | `nombre`, `codigo`, `nivel`, `duracion`, `estado` | `/programas` |
| `aprendices` | `documento`, `nombres`, `apellidos`, `correo`, `telefono`, `fechaNacimiento`, `ciudad`, `estado` | `/aprendices` |
| `instructores` | `documento`, `nombres`, `apellidos`, `correo`, `especialidad`, `estado` | `/instructores` |
| `cursos` | `nombre`, `descripcion`, `horas`, `instructorId`, `estado` | `/cursos` |
| `matriculas` | `aprendizId`, `cursoId`, `fechaMatricula`, `estado` | `/matriculas` |
| `calificaciones` | `matriculaId`, `nota`, `observacion`, `fecha` | `/calificaciones` |

Cada colección soporta `GET`, `POST`, `PUT`/`PATCH` y `DELETE`.

---

## 5. Funcionalidad

- **Navegación por las seis entidades** de `db.json`, con búsqueda y alta/edición/eliminación.
- **Programas** con duración en meses; **cursos** con intensidad horaria e instructor.
- **Aprendices**: alta con validación de documento único, activar/inactivar por fila y eliminación
  con confirmación.
- **Matrículas**: formulario con listas desplegables alimentadas desde `/aprendices` y `/cursos`;
  evita duplicar la misma matrícula.
- **Calificaciones**: historial con observación y resaltado de notas inferiores a **3.0**.
- **Notificaciones** con el resultado de cada operación. El código HTTP aparece como una pista
  discreta (`200`, `201`, `400`, `404`), sin paneles de depuración.

### Prueba controlada de 404

La consulta a un recurso inexistente queda disponible por enlace directo, sin ocupar la interfaz:

```text
http://localhost:3000/?demo=404
```

Muestra un aviso amigable y la aplicación sigue funcionando.

### Persistencia

Cada `POST`, `PUT`, `PATCH` o `DELETE` reescribe **`db.json`**. Para comprobarlo, cree o elimine un
registro y abra `db.json`.

---

## 6. Evidencias

| Vista | Captura |
| --- | --- |
| Programas | ![Programas](capturas/01-programas.png) |
| Aprendices | ![Aprendices](capturas/02-aprendices.png) |
| Instructores | ![Instructores](capturas/03-instructores.png) |
| Cursos | ![Cursos](capturas/04-cursos.png) |
| Matrículas | ![Matrículas](capturas/05-matriculas.png) |
| Calificaciones (nota < 3.0) | ![Calificaciones](capturas/06-calificaciones.png) |
| Registro creado (`201`) | ![Registro](capturas/07-registro-201.png) |
| Documento duplicado (`400`) | ![Duplicado](capturas/08-duplicado-400.png) |
| Recurso inexistente (`404`) | ![404](capturas/09-error-404.png) |

El log real de la consola del servidor está en
[`capturas/consola-servidor.log`](capturas/consola-servidor.log):

```text
POST /aprendices 201 18.997 ms - 233
DELETE /aprendices/FB9Mu1S 200 9.824 ms - 2
GET /aprendices/id-inexistente-1796249854519 404 4.942 ms - 2
```

---

## 7. Historial de Git

Commits incrementales por fase: configuración de `json-server`, capa de API, capa de presentación,
controladores, evidencias y documentación.
