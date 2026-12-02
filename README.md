# EduCore

<div align="center">

**El núcleo de la gestión académica.**

Solución Full Stack (API REST + Frontend dinámico) para la administración de programas, aprendices, instructores, cursos, matrículas y calificaciones.

[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/es/docs/Web/JavaScript)

</div>

---

## 1. Descripción del proyecto

**EduCore** es una aplicación web desarrollada para gestionar las diferentes entidades de un entorno educativo.

El sistema cuenta con una arquitectura que separa las responsabilidades del backend, frontend y almacenamiento de datos. Utiliza persistencia mediante archivos JSON y una interfaz dinámica que permite administrar seis entidades diferentes desde un único formulario y una única tabla, cuyos campos y columnas se adaptan automáticamente según la entidad seleccionada.

### Objetivos del proyecto

- Implementar un CRUD completo (Crear, Leer, Actualizar y Eliminar).
- Utilizar correctamente los métodos HTTP: `GET`, `POST`, `PUT` y `DELETE`.
- Simular una base de datos NoSQL mediante persistencia en archivos.
- Separar las responsabilidades entre backend, frontend y almacenamiento de datos.
- Implementar una interfaz dinámica para administrar las seis entidades del sistema.

---

## 2. Tecnologías utilizadas

| Tecnología | Descripción |
|---|---|
| Node.js | Entorno de ejecución del backend. |
| Express | Framework utilizado para gestionar el servidor y la API REST. |
| JavaScript | Lenguaje utilizado para la lógica del backend y frontend. |
| JSON | Formato utilizado para almacenar la información. |
| HTML | Estructura de la interfaz de usuario. |
| CSS | Estilos y diseño visual de la aplicación. |
| Fetch API | Comunicación entre el frontend y el backend. |

---

## 3. Estructura del proyecto

El proyecto está organizado bajo el principio de **Responsabilidad Única (SRP)**, procurando que cada archivo tenga una función específica dentro de la aplicación.

```text
educore/
│
├── data/
│   └── database.json       # Almacenamiento de datos
│
├── public/                 # Frontend (capa de presentación)
│   ├── app.html            # Estructura de la interfaz
│   ├── estilos.css         # Estilos y diseño visual
│   └── app.js              # Lógica del cliente
│
├── server.js               # Servidor Express y API REST
├── package.json            # Dependencias del proyecto
└── README.md               # Documentación del proyecto
```

---

## 4. Descripción de archivos y funciones

### 4.1. `server.js` — Backend

Es el archivo principal de la aplicación. Utiliza Node.js y Express para iniciar el servidor, gestionar las peticiones HTTP y ejecutar las operaciones correspondientes de la API.

**Funciones principales:**

- **`leerDB()`**: Lee el archivo `data/database.json`, convierte su contenido en un objeto de JavaScript y lo devuelve. Si el archivo no existe, retorna un objeto vacío.

- **`guardarDB(data)`**: Recibe un objeto con los datos actualizados y reescribe el archivo `database.json`, utilizando `JSON.stringify` para almacenar la información con un formato legible.

- **Ruta `/api/api.php` (`app.all`)**: Funciona como enrutador principal de la API. Recibe las peticiones HTTP y evalúa, mediante condicionales, el método HTTP (`req.method`) y el parámetro `recurso` (`req.query.recurso`) para ejecutar las operaciones CRUD correspondientes y responder en formato JSON.

### 4.2. `public/app.html` — Estructura del frontend

Contiene la estructura HTML de la interfaz de usuario.

Sus elementos principales son:

- Un elemento `<select>` para seleccionar la entidad que se desea administrar.
- Un `<form>` vacío que se completa dinámicamente mediante JavaScript.
- Una `<table>` para mostrar los registros.
- Un `<div>` oculto para visualizar los detalles de un registro individual.

Este archivo contiene únicamente la estructura de la interfaz, sin lógica JavaScript ni estilos CSS embebidos.

### 4.3. `public/estilos.css` — Estilos del frontend

Contiene los estilos visuales de la aplicación.

Se encarga de definir:

- Paleta de colores.
- Tipografías.
- Márgenes y espaciados.
- Diseño de tablas.
- Apariencia de botones y formularios.
- Diseño responsivo de la interfaz.

### 4.4. `public/app.js` — Lógica del frontend

Es el archivo encargado de gestionar la interactividad de la aplicación y la comunicación con el backend.

Utiliza el objeto `CONFIG` para definir cómo deben construirse los formularios y las tablas de cada entidad.

**Funciones y elementos principales:**

- **`const CONFIG`**: Objeto que contiene la configuración de las seis entidades. Define los campos (`campos`) que debe tener cada formulario y las columnas (`columnas`) que se muestran en las tablas.

- **`cambiarEntidad()`**: Se ejecuta cuando cambia la entidad seleccionada en el elemento `<select>`. Actualiza la variable global `recursoActual` y reconstruye el formulario y la tabla.

- **`construirFormulario()`**: Limpia el formulario actual y genera dinámicamente los elementos `<input>` y `<select>` correspondientes a la entidad seleccionada, utilizando su configuración en `CONFIG`.

- **`cargarTabla()`**: Realiza una petición `GET` mediante Fetch API para obtener los registros del servidor. Posteriormente, genera las filas de la tabla y asigna los botones de visualizar, editar y eliminar.

- **`guardar(event)`**: Captura el envío del formulario, recoge los datos, realiza las conversiones de tipos necesarias (números y booleanos) y envía la información al servidor. Utiliza `POST` para crear registros y `PUT` para actualizar registros existentes.

- **`ver(id)`**: Realiza una petición `GET` utilizando el identificador del registro y muestra su información en formato JSON dentro del contenedor de detalles.

- **`editar(id)`**: Recupera los datos de la caché, los coloca en los campos correspondientes del formulario y modifica el estado de la aplicación para que, al guardar, se utilice el método `PUT`.

- **`eliminar(id)`**: Solicita confirmación mediante `confirm()`. Si el usuario acepta, realiza una petición `DELETE` al servidor y actualiza la tabla.

---

## 5. Instalación y ejecución

Para ejecutar EduCore en un entorno local, sigue los pasos descritos a continuación.

### 5.1. Requisitos previos

Antes de comenzar, asegúrate de contar con:

- **Node.js:** versión 14 o superior.
- **Git:** opcional, necesario si deseas clonar el repositorio.

### 5.2. Clonar el repositorio

Abre una terminal y ejecuta los siguientes comandos:

```bash
git clone https://github.com/TU_USUARIO/educore.git
cd educore
```

### 5.3. Instalar dependencias

Instala las dependencias necesarias para ejecutar el proyecto. Este proceso instalará Express, el único paquete requerido.

```bash
npm install
```

### 5.4. Iniciar el servidor

Ejecuta el siguiente comando desde el directorio principal del proyecto:

```bash
node server.js
```

Si el servidor inicia correctamente, aparecerá el siguiente mensaje en la consola:

```text
Servidor corriendo en http://localhost:3000/app.html
```

### 5.5. Acceder a la aplicación

Una vez iniciado el servidor, abre tu navegador e ingresa a la siguiente dirección:

**http://localhost:3000/app.html**

---

## 6. Autor

**[Tu Nombre Completo]**

GitHub: [@TU_USUARIO](https://github.com/TU_USUARIO)

---

<div align="center">

**EduCore — El núcleo de la gestión académica.**

</div>


