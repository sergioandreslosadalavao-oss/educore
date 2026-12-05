# Crimson Store — Tienda SENA personalizada (Ruta B)

Aplicación de ejemplo del curso **Despliegue de Aplicaciones y Servicios en Contenedores Docker** (SENA · CIES · Ficha 3663942). La tienda está personalizada con el nombre de Sergio Losada y cinco productos propios del Huila. Se despliega con Docker Compose en cuatro servicios: `web` (React + Vite servido por Nginx), `api` (Node.js + Express), `db` (MySQL 8.4) y `adminer` (cliente web de la base de datos).

```text
   Internet
      │
      ├── 8080 ──> web (Nginx) ──> api:3000 (Express) ──> db:3306 (MySQL)
      ├── 3000 ──> api
      └── 8081 ──> adminer ──────────────────────────> db

   db usa el volumen con nombre "datos" (/var/lib/mysql) y no publica su puerto.
```

## Requisitos

- Docker y Docker Compose
- Acceso a Docker Hub para publicar las imágenes

## Cómo desplegar

1. Clonar el repositorio: `git clone <URL-del-repositorio> && cd tienda-sena`
2. Copiar `.env.example` a `.env` y completar los valores: `cp .env.example .env`
3. Ejecutar: `docker compose up -d --build`
4. Abrir http://localhost:8080

Para verificar el despliegue:

```
docker compose config
docker compose up -d --build
docker compose ps
docker compose logs -f api
```

Los cuatro servicios deben quedar `Up` y la base de datos `(healthy)`.

## Persistencia de datos

Los productos viven en el volumen con nombre `datos`, así que sobreviven a un reinicio:

```
docker compose down
docker compose up -d
```

Los productos cargados desde la página siguen ahí. **No uses `docker compose down -v`**: eso borraría el volumen.

## Servicios y puertos

| Servicio | Imagen | Puerto host | Puerto contenedor |
|---|---|---|---|
| `web` | `elinsanodechecho/web-tienda:3.0` | 8080 | 80 |
| `api` | `elinsanodechecho/api-tienda:3.0` | 3000 | 3000 |
| `db` | `mysql:8.4` | no publicado | 3306 |
| `adminer` | `adminer:4.17.1` | 8081 | 8080 |

`api` y `db` se conectan por la red interna de Compose. El backend usa `DB_HOST=db` (nunca `localhost`), espera a que `db` esté `healthy` antes de arrancar y crea la tabla `productos` si no existe.

## Rutas de la API

- `GET /api/health` → estado, nombre del contenedor y tipo de almacenamiento
- `GET /api/productos` → lista de productos
- `POST /api/productos` → agrega un producto (`{ "nombre": "...", "precio": 1000 }`)

## Variables de entorno

- Backend: `PORT` (3000), `TIENDA_NOMBRE`, `DB_HOST` (db), `DB_PORT` (3306), `DB_USER` (root), `DB_PASSWORD`, `DB_NAME` (tienda).
- Frontend: `VITE_API_URL` (por defecto `http://localhost:3000`). Se pasa como argumento de construcción en `compose.yaml`; cámbiala si la API no está en `localhost`.

`.env` contiene los valores reales y **no se sube al repositorio** (está en `.gitignore`). `.env.example` sí se sube.

## Imágenes en Docker Hub

- https://hub.docker.com/r/elinsanodechecho/api-tienda
- https://hub.docker.com/r/elinsanodechecho/web-tienda

Para construir y publicar la versión final (etiqueta `3.0`), ejecuta estos comandos desde la raíz del proyecto:

```
docker build -t elinsanodechecho/api-tienda:3.0 ./backend
docker build -t elinsanodechecho/web-tienda:3.0 ./frontend
docker push elinsanodechecho/api-tienda:3.0
docker push elinsanodechecho/web-tienda:3.0
```

## Autor

Sergio Losada · Ficha 3663942
