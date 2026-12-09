# EduCore · Gestión Académica

Cliente web construido con **HTML, CSS modular (Bootstrap 5.3 + sistema de diseño propio en tonos naturales) y JavaScript sin framework** que consume una API REST simulada con **`json-server`**. No usa herramientas de compilación: `db.json` es la base de datos, las librerías de estilos, gráficas y fuentes quedan vendorizadas en `public/assets/vendor/` y la aplicación completa gira alrededor de sus seis colecciones.

---

## Versión actual: 3.1 — Bootstrap 5.3, navbar desplegable y tarjetas de programas

La 2.0 reorganizó el cliente alrededor del modelo de datos y agregó validación. La 3.0 incorporó el dashboard analítico. La **3.1** cambia la librería de estilos y mejora la navegación y lectura en cualquier pantalla:

- **Bootstrap 5.3 + paleta natural orgánica**: reemplaza Tabler UI por **Bootstrap 5.3** (`bootstrap.min.css` + `bootstrap.bundle.min.js`) con tonos sobrios de bosque, hoja, piedra y lino en modo claro y oscuro (`public/styles/tokens.css`).
- **Navbar desplegable**: barra superior adaptable con menú hamburguesa en celulares/tablets y menús desplegables (*Formación* y *Registro y Control*).
- **Tarjetas desplegables en Programas**: cada programa se presenta como una tarjeta interactiva que se despliega para mostrar código, nivel, duración, estado y acciones de edición o eliminación.
- **Adaptación a celulares y tablets**: tablas convertidas automáticamente en tarjetas apiladas en móvil (`table-mobile-cards`), buscador adaptable y modales desplazables.
- **Arquitectura modular**: estilos separados en `public/styles/` (`tokens.css`, `base.css`, `layout.css`, `components.css`, `responsive.css`, `main.css`) y lógica JS por capas en `public/src/` (`config/`, `services/`, `domain/`, `ui/`, `main.js`).
- **Todo local y sin compilación**: Bootstrap 5.3, ApexCharts 4, tipografía Inter variable e iconos SVG inline (`iconos.js`) servidos desde `public/assets/vendor/`.
- **Dashboard como vista inicial**: indicadores, análisis automático, distribución de notas, matrículas por curso y por mes, promedios y actividad reciente.
- **Validación de datos antes de enviar**: tipo, longitud, rango y fechas coherentes se comprueban en el cliente; el campo inválido se marca y el formulario explica el motivo.

### Qué cambió, en una tabla

| Aspecto | Versión 2.0 | Versión 3.0 |
| --- | --- | --- |
| Navegación | 6 pestañas por entidad | **Dashboard + 6 pestañas** |
| Estilo visual | Tailwind por CDN + CSS propio | **Tabler UI + Inter, todo vendorizado** |
| Dependencia de red | Requería CDN para estilos | **Sin CDN: todo se sirve desde el proyecto** |
| Gráficas | Barras y anillo dibujados a mano | **ApexCharts: barras, dona y barras horizontales** |
| Iconos | Lucide por CDN | **SVG inline de Tabler, sin peticiones** |
| Tema | Solo claro | **Claro y oscuro, con preferencia guardada** |
| Análisis | No existía | KPIs, promedios, distribución, series por mes e insights |
| Actividad | No se registraba | Historial local de operaciones de la interfaz |
| Vista inicial | Programas | Dashboard |

---

## 1. Requisitos

- **Node.js 18 o superior**.
- Un navegador moderno.

> El cliente usa módulos ES, por lo que debe servirse por HTTP. Abrir `public/index.html` con
> `file://` rompe las importaciones.
>
> Las librerías de estilos, iconos, gráficas y fuentes están en `public/assets/vendor/`, así que **no se
> necesita internet** para ver la interfaz. Tampoco hay paso de compilación.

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
├── db.json                        # Base de datos: seis colecciones
├── public/
│   ├── index.html                 # Estructura, dashboard y vistas
│   ├── assets/
│   │   └── vendor/                # Bootstrap 5.3, ApexCharts e Inter locales
│   ├── styles/                    # Sistema CSS modular (identidad naturaleza)
│   │   ├── main.css               # Punto de entrada CSS
│   │   ├── tokens.css             # Paleta verdosa claro/oscuro y variables
│   │   ├── base.css               # Tipografía, fondo orgánico y utilidades
│   │   ├── layout.css             # Navbar, barra lateral y pie
│   │   ├── components.css         # KPIs, tarjetas, tablas, modales y avisos
│   │   └── responsive.css         # Adaptación a tablets y celulares
│   └── src/                       # Módulos ES organizados por responsabilidad
│       ├── main.js                # Controlador principal: estado y eventos
│       ├── config/
│       │   └── entidades.js       # Modelo de vista: columnas, campos y reglas
│       ├── services/
│       │   ├── api.js             # Capa de servicio: fetch + HttpError
│       │   └── historial.js       # Actividad local (localStorage)
│       ├── domain/
│       │   ├── validacion.js      # Reglas de tipo, rango y fecha
│       │   └── estadisticas.js    # Cálculos del dashboard (funciones puras)
│       └── ui/
│           ├── ui.js              # Presentación: DOM, formularios, avisos
│           ├── dashboard.js       # Presentación del dashboard y gráficas
│           └── iconos.js          # Iconos de Tabler como SVG inline
├── api/                           # API alternativa en PHP (heredada)
├── capturas/                      # Evidencias de ejecución
├── package.json
└── README.md
```

El desacoplamiento es estricto y verificable:

| Archivo | Responsabilidad | No hace |
| --- | --- | --- |
| `src/services/api.js` | Construir peticiones `fetch`, validar `response.ok`, lanzar `HttpError` | No toca el DOM |
| `src/services/historial.js` | Guardar y leer actividad en `localStorage` | No reemplaza a `db.json` |
| `src/config/entidades.js` | Describir cada colección y resolver nombres relacionados | No tiene efectos |
| `src/domain/validacion.js` | Validar tipos, rangos y fechas; preparar el objeto para la API | No toca el DOM ni hace peticiones |
| `src/domain/estadisticas.js` | Calcular KPIs, promedios, distribuciones y series | No toca el DOM ni hace peticiones |
| `src/ui/ui.js` | Renderizar tablas, construir formularios, mostrar avisos y badges | No hace peticiones |
| `src/ui/dashboard.js` | Escribir el HTML del dashboard y renderizar ApexCharts | No hace peticiones |
| `src/ui/iconos.js` | Devolver el SVG inline de un icono de Tabler | No toca el estado ni el DOM global |
| `src/main.js` | Mantener el estado, escuchar eventos, decidir qué operación ejecutar | No escribe HTML |

Flujo de una operación:

```text
evento del usuario → src/main.js (controlador) → src/services/api.js (fetch) → json-server
                   ← src/ui/ui.js (render/aviso) ← respuesta + estado HTTP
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

### Dashboard

Es la vista inicial y se recalcula con los datos que devuelve la API cada vez que se guarda o
elimina un registro.

| Bloque | Qué muestra |
| --- | --- |
| Indicadores | Aprendices (activos/inactivos), promedio general, porcentaje de aprobación y matrículas |
| Análisis automático | Frases generadas a partir de los datos: proporción de activos, notas bajo 3.0, curso con más matrículas, mejor promedio, mes con más matrículas, instructor con más cursos y duración media |
| Matrículas por mes | Barras de los últimos seis meses con actividad |
| Distribución de notas | Dona de ApexCharts por rangos `0.0–2.9`, `3.0–3.9`, `4.0–4.4`, `4.5–5.0` |
| Promedio por curso | Barras horizontales en escala `0.0–5.0` |
| Rankings | Matrículas por curso, aprendices por ciudad y cursos por instructor |
| Actividad reciente | Últimas operaciones hechas desde este navegador |
| Historial por mes | Tabla con matrículas, calificaciones y promedio de cada mes |

Los cálculos viven en `estadisticas.js` y no tocan el DOM; `dashboard.js` solo transforma esas
métricas en HTML. El historial de actividad se guarda en `localStorage` (clave
`educore.historial.v1`, máximo 50 entradas): es trazabilidad de la interfaz, **no** persistencia de
negocio. La fuente de verdad sigue siendo `db.json`.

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
| `400` (simulado en cliente) | Validación previa: documento o matrícula duplicada | Aviso rojo; no se envía la petición, por eso no aparece en el log del servidor |
| `404` | Recurso inexistente (prueba controlada) | Aviso amigable; la app sigue funcionando |

### Prueba controlada de 404

La consulta a un recurso inexistente queda disponible por enlace directo, sin ocupar la interfaz:

```text
http://localhost:3000/?demo=404
```

Dispara un `GET` a un identificador que no existe, muestra el aviso de recurso no encontrado y deja
la aplicación operativa. El `404` también queda registrado en la consola del servidor.

### Persistencia

Cada `POST`, `PUT`, `PATCH` o `DELETE` reescribe **`db.json`** en disco. El botón de cambio de estado
de aprendices usa `PATCH /aprendices/:id` (`public/src/services/api.js`) y su evidencia está al final del log de
consola. Para comprobarlo, cree un registro desde la interfaz y abra el archivo:

```bash
grep -n "documento" db.json
```

---

## 6. Evidencias

| Vista | Captura |
| --- | --- |
| Dashboard analítico | ![Dashboard](capturas/12-dashboard.png) |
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
**un** `POST`: los intentos inválidos y el documento duplicado nunca llegaron al servidor. Al final
del archivo hay una sesión complementaria con el `PATCH` de cambio de estado: usa el mismo endpoint
que el botón de la interfaz (`api.js`, `cambiarEstadoAprendiz`).

Correspondencia entre la acción en el navegador y el registro en la consola:

| Acción en el navegador | Petición en la consola | Código |
| --- | --- | --- |
| Abrir el cliente | `GET /programas`, `/aprendices`, `/instructores`, `/cursos`, `/matriculas`, `/calificaciones` | 200 |
| Guardar un aprendiz nuevo | `POST /aprendices` | 201 |
| Alternar Activo/Inactivo | `PATCH /aprendices/:id` | 200 |
| Eliminar un aprendiz | `DELETE /aprendices/:id` | 200 |
| Enlace `?demo=404` | `GET /aprendices/id-inexistente-...` | 404 |

```text
POST /aprendices 201 12.351 ms - 243
DELETE /aprendices/zXXJFCd 200 6.134 ms - 2
GET /aprendices/id-inexistente-1796305705229 404 7.168 ms - 2
```

---

## 7. Historial de Git

El repositorio avanza por fases con commits descriptivos:

```text
docs: documentar la interfaz Tabler y el dashboard
test: recapturar evidencias con la interfaz Tabler
feat(ui): rediseñar la interfaz con Tabler, ApexCharts e iconos locales
docs: documentar la interfaz visual y el dashboard
test: recapturar evidencias con la interfaz visual y el dashboard
feat(ui): rediseño visual y dashboard analítico
feat: Mejora de sistema de insercion de datos para mas seguridad
docs: reestructurar el README para la version 2.0 centrada en entidades
docs: README alineado a la interfaz por entidades y a las nuevas capturas
test: recapturar las nueve vistas y el log real del servidor
refactor(ui): centrar la interfaz en las seis entidades de db.json
docs: README con instalación, endpoints, fases y evidencias
test: capturas del cliente y log real de la consola del servidor
feat(app): vistas de aprendices, oferta, matrículas y notas
feat(ui): renderizado, alertas por código HTTP y panel de peticiones
feat(api): capa de consumo REST desacoplada con HttpError
fix(api): adaptar la API PHP heredada a db.json y comparar ids numéricos
chore: migrar la API simulada a json-server y persistir en db.json
Delete author information from README
Initialize README with project details
feat: lanzamiento inicial de EduCore con CRUD dinámico y API REST
```

La lista reproduce los asuntos reales de `git log --oneline`. El historial también incluye cinco
commits automáticos `Agent host session ...` generados por la herramienta de sesión; no
corresponden a cambios del proyecto.

---

## 8. API alternativa en PHP

La carpeta `api/` conserva una implementación previa (`api.php`, `persistencia.php`,
`respuesta.php`) que lee y escribe el mismo `db.json`. No la usa el cliente actual; se
mantiene por compatibilidad. Para levantarla:

```bash
npm run start:php        # http://localhost:8000
```

---

## 9. Alcance

- Proyecto académico: no incluye autenticación, roles ni validación del lado del servidor.
- Las validaciones de unicidad son previas, en el cliente.
- `json-server` no aplica reglas de negocio; acepta cualquier `POST` que reciba.
- El historial del dashboard vive en `localStorage`: es actividad de este navegador, no un registro
  histórico del negocio. Borrar los datos del sitio lo reinicia.
