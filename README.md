# EduCore · Gestión Académica

Cliente web construido con **HTML, CSS (Tailwind CSS + hoja de estilos propia), Lucide Icons y JavaScript sin framework** que consume una API REST simulada con **`json-server`**. No usa Bootstrap ni herramientas de compilación: `db.json` es la base de datos y la aplicación completa gira alrededor de sus seis colecciones.

---

## Versión actual: 2.0 — interfaz por entidades

La versión anterior tenía cuatro vistas fijas y un panel de depuración con el historial de
peticiones. La 2.0 reorganiza todo el cliente alrededor del modelo de datos:

- **Una pestaña por colección** de `db.json`: Programas, Aprendices, Instructores, Cursos,
  Matrículas y Calificaciones.
- **`public/entidades.js`** define, para cada entidad, sus columnas de tabla, campos de formulario
  y relaciones. La tabla y el modal se generan desde esa única definición; no hay HTML repetido.
- **Se retiró el panel “Registro de peticiones HTTP”** y el botón visible de prueba. El cliente ya
  no muestra herramientas de depuración.
- **El código HTTP es una pista discreta** dentro de la notificación (`201 Creado`), no el centro
  de la interfaz.
- **`crud.js` desapareció**: sus responsabilidades quedaron en `app.js`.
- **La prueba de 404** se movió a un enlace directo documentado, sin ocupar pantalla.
- **`db.json` contiene solo las seis colecciones**, sin metadatos residuales.
- **Validación de datos antes de enviar**: tipo, longitud, rango y fechas coherentes se comprueban
  en el cliente; el campo inválido se marca y el formulario explica el motivo.

### Qué cambió, en una tabla

| Aspecto | Versión anterior | Versión 2.0 |
| --- | --- | --- |
| Navegación | 4 vistas fijas | 6 pestañas con iconos (`Lucide`), una por entidad |
| Estilo visual | CSS plano | **Tailwind CSS** + **Lucide Icons** + **Plus Jakarta Sans** (sin Bootstrap) |
| Definición de tablas y formularios | HTML y JS duplicados por vista | `entidades.js` como fuente única |
| Panel de peticiones | Visible en la interfaz | Eliminado |
| Prueba de 404 | Botón en pantalla | Enlace `?demo=404` |
| Código HTTP | Protagonista del mensaje | Pista discreta al final |
| CRUD genérico | `crud.js` | Integrado en `app.js` |
| Validación | Solo `required` de HTML | Control de tipo en tiempo real, rangos, fechas (`min`/`max`) y unicidad al crear o editar |

---

## 1. Requisitos

- **Node.js 18 o superior**.
- Un navegador moderno.

> El cliente usa módulos ES, por lo que debe servirse por HTTP. Abrir `public/index.html` con
> `file://` rompe las importaciones.

`json-server` está fijado en **0.17.4** porque esa versión registra cada petición en la consola del
servidor; la rama 1.x beta no lo hace y se perdería la evidencia de la Fase 1.

---

## 2. Puesta en marcha

```bash
npm install
npm start
```

`npm start` ejecuta `json-server db.json --port 3000 --static public`: levanta la API y sirve el
cliente en **<http://localhost:3000>**.

La terminal queda ocupada mostrando cada petición:

```text
GET /aprendices 200 4.120 ms - 812
POST /aprendices 201 18.997 ms - 233
```

Para detener el servidor: `Ctrl + C`.

### Modo de dos procesos (opcional)

```bash
npm run start:api        # API en http://localhost:3000
npm run start:client     # cliente en http://localhost:5500
```

También existe `npm run start:php` para la API alternativa en PHP descrita al final.

---

## 3. Arquitectura

```text
EduCore/
├── db.json                  # Base de datos: seis colecciones
├── public/
│   ├── index.html           # Estructura y vistas
│   ├── estilos.css          # Presentación
│   ├── entidades.js         # Modelo de vista: columnas, campos y relaciones
│   ├── validacion.js        # Reglas de tipo, rango y fecha
│   ├── api.js               # Capa de servicio: fetch + HttpError
│   ├── ui.js                # Capa de presentación: DOM, formularios, avisos
│   └── app.js               # Lógica de interfaz: estado, eventos, controladores
├── api/                     # API alternativa en PHP (heredada)
├── capturas/                # Evidencias de ejecución
├── package.json
└── README.md
```

El desacoplamiento es estricto y verificable:

| Archivo | Responsabilidad | No hace |
| --- | --- | --- |
| `api.js` | Construir peticiones `fetch`, validar `response.ok`, lanzar `HttpError` | No toca el DOM |
| `ui.js` | Renderizar tablas, construir formularios, mostrar avisos y badges | No hace peticiones |
| `app.js` | Mantener el estado, escuchar eventos, decidir qué operación ejecutar | No escribe HTML |
| `entidades.js` | Describir cada colección y resolver nombres relacionados | No tiene efectos |
| `validacion.js` | Validar tipos, rangos y fechas; preparar el objeto para la API | No toca el DOM ni hace peticiones |

Flujo de una operación:

```text
evento del usuario → app.js (controlador) → api.js (fetch) → json-server
                   ← ui.js (render/aviso) ← respuesta + estado HTTP
```

---

## 4. Modelo de datos

### Colecciones

| Entidad | Campos principales | Endpoint |
| --- | --- | --- |
| `programas` | `nombre`, `codigo`, `nivel`, `duracion`, `estado` | `/programas` |
| `aprendices` | `documento`, `nombres`, `apellidos`, `correo`, `telefono`, `fechaNacimiento`, `ciudad`, `estado` | `/aprendices` |
| `instructores` | `documento`, `nombres`, `apellidos`, `correo`, `especialidad`, `estado` | `/instructores` |
| `cursos` | `nombre`, `descripcion`, `horas`, `instructorId`, `estado` | `/cursos` |
| `matriculas` | `aprendizId`, `cursoId`, `fechaMatricula`, `estado` | `/matriculas` |
| `calificaciones` | `matriculaId`, `nota`, `observacion`, `fecha` | `/calificaciones` |

Cada colección soporta `GET`, `POST`, `PUT`/`PATCH` y `DELETE`.

### Relaciones

```text
instructores ──1:N──▶ cursos
aprendices  ──1:N──▶ matriculas ◀──N:1── cursos
                          │
                          └──1:N──▶ calificaciones
```

La interfaz resuelve estas relaciones en lectura: un curso muestra el nombre de su instructor, una
matrícula muestra aprendiz y curso, y una calificación muestra el aprendiz y el curso de su
matrícula.

---

## 5. Funcionalidad

### Navegación y búsqueda

Cada pestaña lista su colección con un contador de registros y un buscador que filtra sobre los
valores visibles. Alta y edición usan el mismo formulario modal; la eliminación pide confirmación.

### Reglas por entidad

- **Programas**: nombre, código, nivel y duración en meses.
- **Aprendices**: documento único (validación previa antes del `POST`), activar/inactivar por fila
  con `PATCH`, y eliminación con confirmación.
- **Instructores**: datos de contacto y especialidad.
- **Cursos**: intensidad horaria e instructor asignado mediante lista desplegable.
- **Matrículas**: aprendiz y curso se eligen de listas alimentadas desde `/aprendices` y `/cursos`;
  se evita duplicar la misma pareja aprendiz–curso.
- **Calificaciones**: nota entre 0.0 y 5.0, observación y fecha. Toda nota **inferior a 3.0** se
  resalta en rojo, tanto la celda como la fila.

### Validación y control de datos

El formulario controla la entrada **en tiempo real** y valida **antes de cualquier petición**, tanto al crear como al modificar registros. Cada campo declara sus reglas en `entidades.js`, `ui.js` aplica restricciones HTML (`min`, `max`, `maxlength`, `inputmode`) y `validacion.js` verifica los tipos y rangos antes de guardar. Si algo falla, el campo se marca en rojo, el mensaje aparece debajo y el foco va al primer error.

| Campo | Regla y control de entrada |
| --- | --- |
| Documento | 6 a 12 dígitos (`soloDigitos`, `maxlength="12"`); único en aprendices e instructores |
| Nombres, apellidos y ciudad | 2 a 60 caracteres (ciudad opcional, 3 a 60); solo letras, espacios, apóstrofes y guiones (al menos una letra) |
| Textos descriptivos (`nombre`, `nivel`, `especialidad`, `descripcion`, `observacion`) | Deben incluir al menos una letra o número (no acepta solo símbolos como `---`) |
| Código de programa | 2 a 10 caracteres alfanuméricos o guiones; conversión automática a mayúsculas y único |
| Correo | Formato `usuario@dominio.com`, hasta 120 caracteres, guardado en minúsculas y único |
| Teléfono | Opcional; 7 a 10 dígitos (`soloDigitos`, `maxlength="10"`) |
| Fecha de nacimiento | Restringida en selector (`min`/`max`) y validación entre `01/01/1950` y hoy menos 14 años |
| Duración de programa y horas de curso | Entero positivo (`1–120` meses / `1–2000` horas); bloquea `e`, `+`, `-` y decimales al escribir |
| Nota | Entre `0.0` y `5.0`, máximo 1 decimal |
| Fechas de matrícula y calificación | Entre `01/01/2000` y hoy (zona horaria local) |
| Listas de selección | Instructor, aprendiz, curso y matrícula son obligatorios; matrícula única por pareja aprendiz–curso |

Además, `prepararPayload` normaliza lo que se envía al crear o editar: recorta extremos, colapsa espacios internos, convierte booleanos y números a su tipo real, y conserva `""` cuando se limpia un campo opcional al modificar. Los duplicados (código de programa, documento o correo en aprendices/instructores, y pareja aprendiz–curso en matrículas) se comprueban antes de enviar la petición.

### Códigos HTTP

| Código | Cuándo | Cómo se muestra |
| --- | --- | --- |
| `200 OK` | GET, PATCH/PUT y DELETE exitosos | Aviso verde con la pista `200 OK` |
| `201 Created` | POST exitoso | Aviso verde con la pista `201 Creado` |
| `400` | Validación previa: documento o matrícula duplicada | Aviso rojo; no se envía la petición |
| `404` | Recurso inexistente (prueba controlada) | Aviso amigable; la app sigue funcionando |

### Prueba controlada de 404

La consulta a un recurso inexistente queda disponible por enlace directo, sin ocupar la interfaz:

```text
http://localhost:3000/?demo=404
```

Dispara un `GET` a un identificador que no existe, muestra el aviso de recurso no encontrado y deja
la aplicación operativa. El `404` también queda registrado en la consola del servidor.

### Persistencia

Cada `POST`, `PUT`, `PATCH` o `DELETE` reescribe **`db.json`** en disco. Para comprobarlo, cree un
registro desde la interfaz y abra el archivo:

```bash
grep -n "documento" db.json
```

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
| Validación de datos por campo | ![Validación](capturas/10-validacion-datos.png) |
| Validación de rangos numéricos | ![Rangos](capturas/11-validacion-rango.png) |

El log real de la consola del servidor está en
[`capturas/consola-servidor.log`](capturas/consola-servidor.log). Obsérvese que solo se registra
**un** `POST`: los intentos inválidos y el documento duplicado nunca llegaron al servidor.

```text
POST /aprendices 201 18.737 ms - 243
DELETE /aprendices/94sMNTy 200 5.533 ms - 2
GET /aprendices/id-inexistente-1796250477833 404 5.252 ms - 2
```

---

## 7. Historial de Git

El repositorio avanza por fases con commits descriptivos:

```text
feat: lanzamiento inicial de EduCore con CRUD dinámico y API REST
chore: migrar la API simulada a json-server y persistir en db.json
fix(api): adaptar la API PHP heredada a db.json
feat(api): capa de consumo REST desacoplada con HttpError
feat(ui): renderizado, alertas por código HTTP y panel de peticiones
feat(app): vistas de aprendices, oferta, matrículas y notas
test: capturas del cliente y log real de la consola del servidor
docs: README con instalación, endpoints, fases y evidencias
refactor(ui): centrar la interfaz en las seis entidades de db.json
test: recapturar las nueve vistas y el log real del servidor
docs: README alineado a la interfaz por entidades y a las nuevas capturas
```

---

## 8. API alternativa en PHP

La carpeta `api/` conserva una implementación previa (`api.php`, `persistencia.php`,
`respuesta.php`) que lee y escribe el mismo `db.json`. No la usa el cliente de la versión 2.0; se
mantiene por compatibilidad. Para levantarla:

```bash
npm run start:php        # http://localhost:8000
```

---

## 9. Alcance

- Proyecto académico: no incluye autenticación, roles ni validación del lado del servidor.
- Las validaciones de unicidad son previas, en el cliente.
- `json-server` no aplica reglas de negocio; acepta cualquier `POST` que reciba.
