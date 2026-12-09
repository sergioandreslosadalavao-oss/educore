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
| `instructores` | `documento`, `nombres`, `apellidos`, `fechaNacimiento`, `correo`, `especialidad`, `estado` | `/instructores` |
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
- **Aprendices**: documento único (validación previa antes del `POST`), edad mínima de 14 años
  conforme al Acuerdo SENA 009 de 2024, art. 10.2; activar/inactivar por fila con `PATCH`, y eliminación con confirmación.
- **Instructores**: datos de contacto y especialidad.
- **Cursos**: intensidad horaria e instructor asignado mediante lista desplegable.
- **Matrículas**: aprendiz y curso se eligen de listas alimentadas desde `/aprendices` y `/cursos`;
  se evita duplicar la misma pareja aprendiz–curso.
- **Calificaciones**: nota entre 0.0 y 5.0, observación y fecha. Toda nota **inferior a 3.0** se
  resalta en rojo, tanto la celda como la fila.

### Fundamento normativo y alcance de los campos

EduCore es un prototipo académico, no un sistema oficial del SENA ni una declaración de
cumplimiento normativo. La Ley 119 de 1994 fija la misión y los objetivos institucionales del SENA
([arts. 2 y 3][ley-119]). El Reglamento vigente consultado es el Acuerdo 009 de 2024, que adoptó el
Reglamento del Aprendiz y derogó el Acuerdo 007 de 2012 ([arts. 1–3][reglamento-aprendiz]). El
Acuerdo 002 de 2026 modifica el artículo 48 sobre equipos que valoran medidas y sanciones; no cambia
la edad mínima de ingreso del artículo 10 ([Acuerdo 002 de 2026][modificacion-reglamento]). Ninguna
de esas referencias convierte automáticamente todos los campos, límites de caracteres, escalas o
códigos de este prototipo en requisitos legales.

La Ley 1581 de 2012 sí es transversal cuando se registran personas: exige finalidad, libertad,
veracidad, transparencia, acceso restringido, seguridad y confidencialidad ([art. 4][ley-1581]);
además establece protección reforzada para los datos de niños, niñas y adolescentes (art. 7) y
regula la autorización y sus excepciones (arts. 9–10). Por tanto, tener un campo en el prototipo no
demuestra que sea necesario ni autoriza a recopilarlo en una operación real.

| Entidad y campos de `db.json` | Justificación de modelado | Sustentación y límite |
| --- | --- | --- |
| `programas`: `nombre`, `codigo`, `nivel`, `duracion`, `estado` | Describen y distinguen una oferta formativa; el estado permite representar si el prototipo la ofrece. | La existencia de una oferta se contrasta con el catálogo del SENA ([oferta oficial][oferta-sena]) y con la misión de formación del SENA ([Ley 119, arts. 2–3][ley-119]). `codigo` único, el formato alfanumérico, `duracion` en meses, el rango de 1–120 y `estado` booleano son decisiones técnicas: no se presentan como mandatos del Reglamento. La oferta consultada presenta cursos con duraciones en horas; no se debe comparar una duración en meses con otra en horas sin modelar unidad, modalidad y etapa. |
| `aprendices`: `documento`, `nombres`, `apellidos`, `fechaNacimiento`, `correo`, `telefono`, `ciudad`, `estado` | Permiten identificar al aprendiz, asociarlo con su formación y mantener datos de contacto y estado. | La edad mínima de ingreso de 14 años sí está expresamente dispuesta para programas de formación profesional integral por el Acuerdo 009 de 2024, art. 10.2 [reglamento-aprendiz]. El art. 10 también exige consentimiento informado de padre/madre/acudiente/apoderado y asentimiento del aprendiz para menores; el art. 12.3 dispone autorización del representante para tratamiento de datos del aspirante menor. Los arts. 8.4 y 11 fundamentan mantener datos básicos y de contacto veraces, actualizados y ligados a una identificación válida; no justifican recopilar todo dato posible. Aplican además finalidad y minimización de la Ley 1581, art. 4 [ley-1581]. |
| `instructores`: `documento`, `nombres`, `apellidos`, `fechaNacimiento`, `correo`, `especialidad`, `estado` | Identifican al instructor que el prototipo asigna a un curso. | El Reglamento define a los instructores como parte de la comunidad educativa (art. 1.2), pero no regula aquí su expediente laboral. Rigen los principios de datos personales (Ley 1581, art. 4 [ley-1581]). La edad mínima de 18 años es una regla local del prototipo, no un requisito general de vinculación del SENA. Revisar si hace falta conservar `fechaNacimiento`; para asignar cursos suele bastar una referencia interna y la especialidad. |
| `cursos`: `nombre`, `descripcion`, `horas`, `instructorId`, `estado` | Describen un contenido formativo y relacionan al responsable asignado. | El catálogo oficial sirve para validar nombre, nivel, modalidad y duración reales [oferta-sena]. El art. 1.5 del Reglamento define el **grupo** como aprendices del mismo centro, programa y jornada, con fechas de inicio/fin e identificador en el sistema; los registros actuales no contienen ese grupo. Los rangos 1–2000, el nombre libre, la relación con instructor y los estados son reglas del prototipo, no topes normativos. |
| `matriculas`: `aprendizId`, `cursoId`, `fechaMatricula`, `estado` | Registran la relación aprendiz–oferta y permiten seguir su estado en la aplicación. | El Acuerdo 009, art. 15, trata la matrícula como formalización necesaria antes de asistir al programa; sus arts. 17–18 describen novedades académicas, entre ellas retiro voluntario, aplazamiento, reintegro y traslado [reglamento-aprendiz]. La pareja única y los estados actuales son simplificaciones técnicas, no sustituyen esos trámites ni prueban matrícula oficial. El modelo debería relacionar al aprendiz con un programa/grupo real, no solo con un curso temático. |
| `calificaciones`: `matriculaId`, `nota`, `observacion`, `fecha` | Guardan un resultado y una explicación asociada a una matrícula. | El Reglamento define evaluación cualitativa frente a resultados de aprendizaje y criterios (art. 32), evidencias de conocimiento/desempeño/producto (art. 33) y juicios **APROBADO / NO APROBADO** (art. 36) [reglamento-aprendiz]. Por tanto, `0–5`, un decimal y aprobación desde `3.0` son convenciones didácticas, no escala oficial. Para alinearlo, cada resultado debe asociarse al resultado de aprendizaje, criterio, evidencia, juicio evaluativo y responsable. |

El registro en el sistema SENA es único, personal e intransferible, usa los datos de identificación del
documento vigente y exige mantener datos básicos y de contacto actualizados (Acuerdo 009 de 2024,
arts. 8.4 y 11). La fecha de nacimiento en este prototipo permite validar el mínimo de ingreso; no
debe convertirse por defecto en dato público ni en sustituto de verificación documental.

#### Lectura de los registros iniciales de `db.json`

Los siguientes son registros semilla de demostración, no constancias de registros oficiales del SENA.
La justificación explica su función en el prototipo; no afirma que las personas, programas u ofertas
coincidan con registros reales.

| Registros semilla | Lectura y validaciones observables |
| --- | --- |
| Programa `id=1` | Ejemplo de oferta activa ADSO, duración almacenada como 24 meses. Permite probar código único y presentación de nivel/duración; validar el nombre, código y unidad/duración con la [oferta oficial][oferta-sena] antes de considerarlo oferta real. El campo no queda exigido en esa forma por la Ley 119 ni por el Reglamento. |
| Programa `id=2` | Ejemplo de oferta activa DSI, duración 15 meses. Aporta un segundo registro para probar unicidad y listados; el nombre y la duración no se acreditan como oferta oficial y deben contrastarse con el catálogo [SENA][oferta-sena]. |
| Aprendiz `id=1` | Perfil de demostración activo; su fecha de nacimiento cumple el mínimo de ingreso del Acuerdo 009, art. 10.2. Sirve para probar el vínculo con dos cursos/matrículas. El registro único y la correspondencia con identificación vigente se apoyan en el art. 11; no publicar su documento/teléfono como si fueran datos ficticios sin verificarlos ([Ley 1581][ley-1581]). |
| Aprendiz `id=2` | Segundo perfil activo y mayor de 14 años; su matrícula separada sirve para probar que un mismo curso puede asociarse con más de un aprendiz. Se aplican las mismas cautelas de identificación y privacidad (Acuerdo 009, arts. 10–12; [Ley 1581][ley-1581]). |
| Aprendiz `id=3` | Perfil inactivo y mayor de 14 años; combinado con una matrícula retirada permite mostrar historial sin borrar al aprendiz. Es un estado propio del prototipo, no una novedad reglamentaria por sí solo (Acuerdo 009, arts. 17–18). |
| Instructor `id=1` | Perfil activo asignado a los cursos 1 y 3 por su especialidad. Comprueba asignación 1:N; no acredita contrato ni cargo SENA. La edad de 18 es regla local; evaluar si hace falta conservar fecha de nacimiento y reemplazar datos identificables antes de divulgar ([Ley 1581][ley-1581]). |
| Instructor `id=2` | Segundo perfil activo, asignado al curso 2. Comprueba una asignación distinta; la especialidad y el estado son datos de demostración, no prueba de vinculación institucional. Aplican las mismas cautelas de finalidad y minimización ([Ley 1581][ley-1581]). |
| Curso `id=1` | “Fundamentos de Java”, 60 horas, referencia al instructor 1 existente. Prueba relación e intensidad horaria; no es una ficha/grupo SENA ni consta enlazado al programa 1 o 2. |
| Curso `id=2` | “Bases de Datos SQL”, 48 horas, referencia al instructor 2 existente. Prueba otra duración/asignación; su denominación y horas son ilustrativas y no se deben presentar como oferta oficial sin contrastar el catálogo [SENA][oferta-sena]. |
| Curso `id=3` | “Desarrollo Web con React”, 60 horas, referencia al instructor 1 existente. Se usa para probar el estado retirado de la matrícula 4; tampoco tiene relación con una entidad `programa` en el JSON. |
| Matrícula `id=1` | Relaciona aprendiz 1 con curso 1, fecha 2026-11-01, estado `Matriculado`; ambas claves foráneas existen. Es una relación interna demostrativa, no evidencia de matrícula SENA formalizada (Acuerdo 009, art. 15). |
| Matrícula `id=2` | Relaciona aprendiz 1 con curso 2, fecha 2026-11-02, estado `Matriculado`. Prueba que se permiten varias matrículas del mismo aprendiz; el JSON no modela inscripción/selección ni verifica restricciones de una convocatoria. |
| Matrícula `id=3` | Relaciona aprendiz 2 con curso 1, fecha 2026-11-03, estado `Matriculado`. Reutiliza un curso con otro aprendiz, manteniendo referencias válidas. |
| Matrícula `id=4` | Relaciona aprendiz 3 con curso 3, fecha 2026-11-04, estado `Retirado`. Conserva un ejemplo de novedad histórica; el estado no contiene la solicitud, decisión, fecha efectiva o soporte que exige un trámite real (Acuerdo 009, arts. 17–18). |
| Calificación `id=1` | Apunta a matrícula 1, fecha posterior a la matrícula y nota 4.5. Válida en la escala técnica `0–5`, pero no representa por sí misma juicio SENA. |
| Calificación `id=2` | Apunta a matrícula 2, fecha posterior a la matrícula y nota 3.8. Prueba otra asociación; no incluye resultado de aprendizaje, evidencia ni criterio evaluado (Acuerdo 009, arts. 32–36). |
| Calificación `id=3` | Apunta a matrícula 3, fecha posterior a la matrícula y nota 2.5; activa la alerta local por debajo de 3.0. No equivale al juicio reglamentario **NO APROBADO** sin evaluar resultados, criterios y evidencias (Acuerdo 009, arts. 32–36). |

En las tres calificaciones las matrículas referenciadas existen; no hay una calificación para la
matrícula retirada `id=4`. Las fechas de matrícula y evaluación están en formato ISO y las fechas de
evaluación son posteriores a las matrículas asociadas.

#### Hallazgos técnicos que condicionan la fidelidad al SENA

1. **Cursos frente a fichas:** los cursos actuales son asignaturas temáticas y tienen nombre, descripción,
   horas e instructor. Una ficha/grupo de formación requiere representar una oferta concreta y su
   ejecución; conviene separar catálogo de programa, grupo/ficha, instructor, ambiente/cupo, fechas y
   matrículas, validándolo con los datos públicos de la [oferta oficial][oferta-sena].
2. **Evaluación:** el Acuerdo 009 de 2024, arts. 32–36, establece evaluación cualitativa basada en
   criterios, resultados de aprendizaje y evidencias; sus juicios son APROBADO y NO APROBADO. El art.
   36 solo menciona una valoración cuantitativa para equivalencias de movilidad educativa. Una nota
   global de `0–5` no tiene esa estructura. Mantener el umbral `3.0` como regla del dashboard es
   válido para la demostración, pero no debe presentarse como reglamento o escala SENA.
3. **Integridad:** los identificadores aparecen como texto en unas colecciones y números en otras;
   las relaciones funcionan hoy porque parte del código compara sus representaciones como texto.
   Estandarizar tipos y reforzar referencias en el servidor antes de convertir esto en sistema de
   registro.
4. **Estados:** `programas` e `instructores` usan booleanos, mientras aprendices y cursos usan
   etiquetas de texto. Definir vocabularios explícitos por entidad y transiciones permitidas reduce
   estados ambiguos; no asumir que “inactivo”, “cerrado” y “retirado” significan lo mismo.
5. **Menores y datos personales:** el Acuerdo 009 de 2024, art. 10, requiere consentimiento informado
   del representante y asentimiento del aprendiz menor para iniciar y desarrollar formación; el art.
   12.3 exige además la autorización del representante para tratar sus datos personales. El formulario
   actual no captura ni verifica esos documentos. `db.json` se sirve desde una API de demostración sin
   autenticación ni control de acceso del lado del servidor (ver [alcance](#9-alcance)): no usarla para
   menores reales ni para información real de aprendices/instructores hasta implementar controles y el
   flujo documental correspondiente ([Ley 1581, arts. 4 y 7][ley-1581]).
6. **Borrado e integridad referencial:** la interfaz permite eliminar entidades aunque existan cursos,
   matrículas o calificaciones relacionadas, y la API de demostración no impone claves foráneas. Una
   aplicación real debe bloquear eliminaciones con dependencias o registrar novedades conservando la
   historia académica; el Reglamento prevé trámites y estados formales para esas novedades (arts.
   15–18 [reglamento-aprendiz]).

La edad mínima de ingreso de 14 años sí tiene sustento institucional expreso en el Acuerdo 009 de
2024, art. 10.2. Su parágrafo permite que una regulación especial aplicable a ciertos oficios u
ocupaciones exija requisitos superiores; por eso también deben validarse las condiciones de la
convocatoria/oferta concreta. La edad para estudiar no debe confundirse con la edad mínima para
trabajar, materia distinta regulada, entre otras normas, por la Ley 1098 de 2006, art. 35
([texto legal][ley-1098]).

**Fuentes primarias**

- [Ley 119 de 1994, arts. 2–3][ley-119] — misión y objetivos del SENA.
- [Reglamento del Aprendiz SENA, Acuerdo 009 de 2024][reglamento-aprendiz] — arts. 1.2 y 1.5; 8.4; 10; 11–12; 15; 17–18; 32–36.
- [Acuerdo 002 de 2026][modificacion-reglamento] — modifica el art. 48 del Acuerdo 009 de 2024.
- [Ley 1581 de 2012, arts. 4, 7 y 9–10][ley-1581] — principios, protección de menores y autorización/excepciones en tratamiento de datos.
- [Ley 1098 de 2006, art. 35][ley-1098] — edad mínima para trabajar; su ámbito no equivale a admisión académica.
- [Oferta educativa del SENA][oferta-sena] — requisitos y duraciones de cada oferta publicada.

[ley-119]: https://normograma.sena.edu.co/compilacion/docs/ley_0119_1994.htm
[reglamento-aprendiz]: https://normograma.sena.edu.co/compilacion/docs/acuerdo_sena_0009_2024.htm
[modificacion-reglamento]: https://normograma.sena.edu.co/compilacion/docs/acuerdo_sena_0002_2026.htm
[ley-1581]: https://normograma.sena.edu.co/compilacion/docs/ley_1581_2012.htm
[ley-1098]: https://normograma.sena.edu.co/compilacion/docs/ley_1098_2006.htm
[oferta-sena]: https://betowa.sena.edu.co/oferta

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
| Fecha de nacimiento | Aprendiz: mínimo 14 años según Acuerdo 009 de 2024, art. 10.2; instructor: mínimo 18 por regla local. El selector aplica la fecha máxima calculada y no fija una edad máxima. |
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
