# 🚗 Diamante Motors — Sistema Integral

## Stack
- **Frontend:** React + Vite
- **Backend:** Node.js + Express
- **Base de datos:** PostgreSQL

---

## 🚀 Cómo correr el proyecto

### 1. Configura la base de datos
- Abre pgAdmin o psql
- Crea una base de datos llamada `diamante_motors`
- Ejecuta el archivo `schema_v2.sql`

### 2. Configura el archivo `.env`
Edita `.env` en la raíz del proyecto:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=diamante_motors
DB_USER=postgres
DB_PASSWORD=tu_password
```

### 3. Corre el backend
```bash
# Desde la raíz del proyecto
npm run dev
# Corre en http://localhost:3000
```

### 4. Corre el frontend
```bash
# En otra terminal
cd frontend
npm run dev
# Corre en http://localhost:5173
```

---

## 📁 Estructura
```
Diamante-Motors/
├── src/                    # Backend
│   ├── app.js              # Servidor Express
│   ├── config/db.js        # Conexión PostgreSQL
│   ├── routes/             # Rutas API
│   └── controllers/        # Lógica de negocio
├── frontend/               # React + Vite
│   └── src/
│       ├── api/            # Llamadas al backend
│       ├── pages/          # Páginas principales
│       └── components/     # Componentes reutilizables
├── .env                    # Variables de entorno
└── package.json
```

## 🔗 Endpoints disponibles
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | /api/refacciones | Listar refacciones (con filtros) |
| GET | /api/refacciones/:id | Obtener una refacción |
| POST | /api/refacciones | Crear refacción |
| PUT | /api/refacciones/:id | Actualizar refacción |
| DELETE | /api/refacciones/:id | Eliminar refacción |
| GET | /api/refacciones/categorias | Listar categorías únicas |
