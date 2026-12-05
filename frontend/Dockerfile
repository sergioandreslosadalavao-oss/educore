# Etapa 1: compilar el frontend (React / Vite)
FROM node:20.19.6-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=http://localhost:3000
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# Etapa 2: servir solo el resultado con Nginx
FROM nginx:1.27.5-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
