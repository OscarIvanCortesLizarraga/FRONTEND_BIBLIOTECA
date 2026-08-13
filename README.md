# Biblioteca - Entradas y Salidas

Aplicación en React con Vite y un backend en Node.js + Express para registrar entradas y salidas en MySQL.

## Estructura

- `Frontend_Biblioteca/`: interfaz React
- `Backend/`: API Express y script SQL para importar en Workbench

## Backend

1. Importa `Backend/database.sql` en MySQL Workbench.
2. Crea un archivo `.env` en `Backend/` con tus credenciales.
3. Instala dependencias con `npm install` dentro de `Backend/`.
4. Ejecuta `npm run dev` en `Backend/`.

## Frontend

1. Instala dependencias con `npm install` en `Frontend_Biblioteca/`.
2. Ejecuta `npm run dev`.
3. Si tu backend usa otra URL, define `VITE_API_URL` antes de arrancar Vite.

## API

- `GET /api/health`
- `GET /api/motivos`
- `GET /api/maestros`
- `GET /api/alumnos/:matricula`
- `GET /api/entradas`
- `POST /api/entradas`
- `POST /api/salidas`