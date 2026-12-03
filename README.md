# Tienda SENA v2 — aplicación de ejemplo con base de datos

Aplicación de ejemplo del curso **Despliegue de Aplicaciones y Servicios en Contenedores Docker** (SENA · CIES · Ficha 3663942).

| Carpeta | Qué es | Tecnología | Puerto |
|---|---|---|---|
| `backend/` | API REST de productos | Node.js 20 + Express | 3000 |
| `frontend/` | Página web que consume la API | React + Vite (se publica con Nginx) | 80 dentro del contenedor |

## Rutas de la API

- `GET /api/health` → estado del servicio y nombre del contenedor que responde
- `GET /api/productos` → lista de productos
- `POST /api/productos` → agrega un producto (`{ "nombre": "...", "precio": 1000 }`)

## Novedades de la versión 2 (Semana 3)

- El backend guarda los productos en **MySQL** cuando se define la variable `DB_HOST`. Si no se define, los guarda en memoria como la versión 1.
- Al arrancar, la API **espera a MySQL** (reintenta cada 3 segundos) y crea la tabla `productos` si no existe.
- `/api/health` indica dónde se guardan los datos (campo `almacenamiento`).
- Ya incluye los `Dockerfile` y `.dockerignore` de la semana 2.

## Variables de entorno

- Backend: `PORT` (3000), `TIENDA_NOMBRE`, `DB_HOST`, `DB_PORT` (3306), `DB_USER` (root), `DB_PASSWORD`, `DB_NAME` (tienda).
- Frontend: `VITE_API_URL` (por defecto `http://localhost:3000`). Se aplica al construir la imagen.

## Construir las imágenes

```
cd backend
docker build -t api-tienda:2.0 .
cd ../frontend
docker build -t web-tienda:1.0 .
```

Sigue la guía de la Práctica 3 de la Semana 3 para conectarla con MySQL.
