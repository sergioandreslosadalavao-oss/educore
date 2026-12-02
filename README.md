# EduCore · Gestión Académica

Cliente web (HTML, CSS y JavaScript sin framework) que consume una **API REST simulada con
`json-server`** para administrar las seis entidades del sistema académico: `programas`,
`aprendices`, `instructores`, `cursos`, `matriculas` y `calificaciones`.

El proyecto está dividido en capas para evitar el "código espagueti":

| Archivo | Responsabilidad |
| --- | --- |
| `public/index.html` | Estructura de las vistas (HTML semántico). |
| `public/estilos.css` | Presentación y estilos (sin lógica). |
| `public/api.js` | **Solo** consumo de la API REST (`fetch`, `HttpError`, endpoints). |
| `public/ui.js` | Renderizado en el DOM, alertas, badges y panel de protocolo HTTP. |
| `public/app.js` | Lógica de interfaz: estado, controladores y eventos. |
| `public/crud.js` | CRUD dinámico de las seis entidades (administración general). |

---

## 1. Requisitos

- [Node.js](https://nodejs.org/) 18 o superior (incluye `npm`).
- Un navegador moderno (Firefox, Chrome o Edge).

> ⚠️ El cliente usa **módulos ES** (`<script type="module">`), por lo que **no funciona abriendo
> `index.html` con `file://`**. Debe servirse por HTTP; el script `npm start` ya lo hace.

---

## 2. Instalación

```bash
# Desde la raíz del repositorio
npm install
```

Esto instala `json-server` (dependencia de desarrollo) en `node_modules/`.

---

## 3. Ejecución

### Opción recomendada: un solo proceso (cliente + API)

```bash
npm start
```

Equivale a:

```bash
json-server db.json --port 3000 --static public
```

`json-server` queda **en primer plano en el puerto 3000**, sirve el cliente estático desde
`public/` y **registra cada petición en la consola**, por ejemplo:

```text
GET /aprendices 200 8.317 ms - 838
POST /aprendices 201 14.192 ms - 243
GET /aprendices/id-inexistente-1796248956874 404 3.427 ms - 2
DELETE /aprendices/5q3HFUV 200 5.477 ms - 2
```

Abrir el cliente en: **<http://localhost:3000>**

### Opción de dos procesos (útil para ver ambos logs por separado)

```bash
# Terminal 1: solo la API REST
npm run start:api        # json-server db.json --port 3000

# Terminal 2: solo el cliente estático
npm run start:client     # python3 -m http.server 5500 --directory public
```

Abrir el cliente en: **<http://localhost:5500>**

### API alternativa en PHP (heredada, no requerida)

El repositorio conserva `api/*.php` como implementación alternativa de la API. Se puede levantar
con `npm run start:php` (`php -S localhost:8000 -t .`). La API evaluada en esta práctica es la de
`json-server` sobre `db.json`.

---

## 4. Base de datos simulada

Todos los datos viven en **`db.json`** (raíz del repositorio). Cada operación `POST`, `PUT`,
`PATCH` o `DELETE` que se realiza desde el cliente **se persiste inmediatamente** en ese archivo.

```json
{
  "programas": [ ... ],
  "aprendices": [ ... ],
  "instructores": [ ... ],
  "cursos": [ ... ],
  "matriculas": [ ... ],
  "calificaciones": [ ... ]
}
```

| Colección | Campos principales |
| --- | --- |
| `programas` | `id`, `nombre`, `codigo`, `nivel`, `duracion`, `estado` |
| `aprendices` | `id`, `documento`, `nombres`, `apellidos`, `correo`, `telefono`, `fechaNacimiento`, `ciudad`, `estado` |
| `instructores` | `id`, `documento`, `nombres`, `apellidos`, `correo`, `especialidad`, `estado` |
| `cursos` | `id`, `nombre`, `descripcion`, `horas`, `instructorId`, `estado` |
| `matriculas` | `id`, `aprendizId`, `cursoId`, `fechaMatricula`, `estado` |
| `calificaciones` | `id`, `matriculaId`, `nota`, `observacion`, `fecha` |

### Endpoints REST

Para cada colección se exponen las operaciones estándar:

| Método | Ruta | Acción | Código esperado |
| --- | --- | --- | --- |
| `GET` | `/aprendices` | Listar | `200 OK` |
| `GET` | `/aprendices/:id` | Consultar uno | `200 OK` / `404 Not Found` |
| `POST` | `/aprendices` | Crear | `201 Created` |
| `PUT` / `PATCH` | `/aprendices/:id` | Actualizar (total / parcial) | `200 OK` |
| `DELETE` | `/aprendices/:id` | Eliminar | `200 OK` |

(El mismo patrón aplica a `programas`, `instructores`, `cursos`, `matriculas` y `calificaciones`.)

---

## 5. Funcionalidades por fase

### Fase 1 · Servidor y estructura

- `json-server` en primer plano en el puerto **3000** monitoreando cada petición en consola.
- Separación estricta de responsabilidades (HTML / CSS / consumo de API / lógica de interfaz).
- Capa de servicio aislada en `api.js`, que normaliza la respuesta y lanza un `HttpError` tipado
  cuando el código no es `2xx`.

### Fase 2 · Operaciones sobre las entidades

**Aprendices**

- Tabla con `documento`, nombre completo, `ciudad` y `estado`.
- `POST` con **validación previa**: si el `documento` ya existe, se informa el error y **no se envía**
  la petición.
- `PATCH` por fila para alternar `Activo` ↔ `Inactivo`.
- `DELETE` con **confirmación previa** del usuario (`window.confirm`).

**Oferta académica**

- Tabla de `programas` con `duración` (meses).
- Tabla de `cursos` con `intensidad horaria` (`horas`) e instructor asignado.

**Matrículas**

- `POST` con listas desplegables (`<select>`) alimentadas dinámicamente desde `/aprendices` y
  `/cursos`.
- Validación previa para evitar matricular dos veces al mismo aprendiz en el mismo curso.

**Historial de notas**

- `GET` de `calificaciones` con su `observacion`.
- Las notas **inferiores a 3.0** se resaltan visualmente (badge y fila en rojo) y se cuenta el total
  de notas en riesgo.

### Fase 3 · Retroalimentación según el código HTTP

Cada operación refleja el código real devuelto por la API en una franja de estado y en el panel
inferior **“Registro de peticiones HTTP”**:

- `200 OK` → consultas y actualizaciones.
- `201 Created` → creación (`POST`).
- `400 Bad Request` → validaciones locales (documento o matrícula duplicados).
- `404 Not Found` → prueba controlada con el botón **“Probar 404”**, que consulta un identificador
  inexistente; la aplicación muestra una alerta amigable y **continúa funcionando**.

---

## 6. Evidencias

### Capturas del cliente

| Vista | Captura |
| --- | --- |
| Aprendices (GET + acciones) | ![Aprendices](capturas/01-aprendices.png) |
| Oferta académica | ![Oferta](capturas/02-oferta-academica.png) |
| Matrículas | ![Matrículas](capturas/03-matriculas.png) |
| Historial de notas (nota < 3.0 resaltada) | ![Notas](capturas/04-notas-bajas.png) |
| Administración general (CRUD de las 6 entidades) | ![Administración](capturas/05-administracion.png) |
| Error controlado `404 Not Found` | ![404](capturas/06-error-404.png) |
| Creación exitosa `201 Created` | ![201](capturas/07-post-201.png) |
| Validación de documento duplicado | ![Duplicado](capturas/08-documento-duplicado.png) |

### Consola del servidor

El archivo [`capturas/consola-servidor.log`](capturas/consola-servidor.log) contiene el log real de
`json-server` durante la ejecución de las capturas. Extracto:

```text
GET /aprendices 200 9.317 ms - 838
POST /aprendices 201 14.192 ms - 243
GET /aprendices/id-inexistente-1796248956874 404 3.427 ms - 2
DELETE /aprendices/5q3HFUV 200 5.477 ms - 2
```

Comparando este log con el panel “Registro de peticiones HTTP” del cliente se comprueba que **cada
acción de la interfaz genera la petición correspondiente** y que los códigos coinciden
(`200`, `201`, `404`).

### Persistencia

Para comprobarla: crear, editar o eliminar un registro desde el cliente y abrir `db.json`; el cambio
ya está escrito en disco. `json-server` reescribe el archivo en cada mutación.

---

## 7. Estructura del repositorio

```text
EduCore/
├── db.json                  # Base de datos de json-server (6 colecciones)
├── package.json             # Scripts de arranque y dependencia json-server
├── public/                  # Cliente web
│   ├── index.html           # Vistas
│   ├── estilos.css          # Presentación
│   ├── api.js               # Capa de consumo REST (fetch)
│   ├── ui.js                # Renderizado y mensajes
│   ├── app.js               # Controladores de la aplicación
│   └── crud.js              # CRUD dinámico de entidades
├── api/                     # API alternativa en PHP (heredada)
│   ├── api.php
│   ├── persistencia.php
│   └── respuesta.php
├── capturas/                # Evidencias (imágenes + log del servidor)
└── README.md
```

---

## 8. Historial de Git

El repositorio incluye un historial incremental por fase (`chore`, `feat(api)`, `feat(ui)`,
`feat(app)`, `test`, `docs`) para que cada etapa del desarrollo sea revisable por separado.
