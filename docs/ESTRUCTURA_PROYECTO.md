# Estructura del Proyecto - Diamante Motors

## 📁 Organización de Directorios

```
Diamante-Motors/
├── 📁 src/                      # Backend (Express.js)
│   ├── config/                  # Configuración (BD, auth, etc.)
│   ├── controllers/             # Controladores de rutas
│   ├── models/                  # Modelos de datos
│   ├── routes/                  # Definición de rutas API
│   ├── middleware/              # Middlewares (auth, validación)
│   └── app.js                   # Punto de entrada del servidor
│
├── 📁 frontend/                 # Frontend (React + Vite)
│   ├── src/
│   │   ├── components/          # Componentes React
│   │   ├── pages/              # Páginas principales
│   │   ├── api/                # Cliente API
│   │   ├── config/             # Configuración frontend
│   │   └── App.jsx             # Componente raíz
│   ├── vite.config.js          # Configuración Vite
│   └── package.json            # Dependencias frontend
│
├── 📁 scripts/                  # Scripts de utilidad
│   ├── database/               # Verificación y análisis de BD
│   ├── migrations/             # Sistema de migraciones
│   ├── seed/                   # Datos de prueba
│   └── ssl/                    # Generación de certificados
│
├── 📁 docs/                     # Documentación
│   ├── sessions/               # Notas de sesiones de trabajo
│   ├── CRONOGRAMA_OFICIAL.md
│   ├── SEMANA_8_COMPLETADA.md
│   └── ESTRUCTURA_PROYECTO.md  # Este archivo
│
├── 📁 uploads/                  # Archivos subidos (fotos, etc.)
├── 📁 certs/                    # Certificados SSL desarrollo
├── 📁 node_modules/             # Dependencias (auto-generado)
│
├── 📄 .env                      # Variables de entorno
├── 📄 .gitignore               # Archivos excluidos de Git
├── 📄 package.json             # Dependencias backend
├── 📄 package-lock.json        # Versiones exactas (auto)
└── 📄 README.md                # Documentación principal

```

## 🗂️ Descripción de Carpetas

### `/src/` - Backend
Código del servidor Express.js que maneja la lógica de negocio, autenticación, y comunicación con PostgreSQL.

### `/frontend/` - Frontend
Aplicación React con Vite que proporciona la interfaz de usuario para el sistema de citas y servicios.

### `/scripts/` - Scripts Auxiliares
Herramientas de desarrollo, mantenimiento y configuración:
- **database/** - Verificación de conexiones, análisis de esquemas
- **migrations/** - Sistema de migraciones de base de datos
- **seed/** - Generación de datos de prueba
- **ssl/** - Certificados HTTPS para desarrollo local

### `/docs/` - Documentación
Toda la documentación del proyecto:
- Cronogramas de desarrollo
- Notas detalladas de sesiones de trabajo
- Guías técnicas y decisiones arquitectónicas

### `/uploads/` - Almacenamiento
Archivos subidos por usuarios (fotos de vehículos, documentos).
> ⚠️ Excluido de Git excepto el archivo `.gitkeep`

### `/certs/` - Certificados SSL
Certificados autofirmados para HTTPS en desarrollo local.
> ⚠️ Excluido de Git por seguridad

## 📋 Archivos Raíz Importantes

- **`.env`** - Credenciales de BD, secretos JWT, configuración de entorno
- **`.gitignore`** - Previene que archivos sensibles se suban a Git
- **`package.json`** - Dependencias y scripts del backend
- **`README.md`** - Documentación general y guía de inicio rápido

## 🚀 Comandos Rápidos

```bash
# Backend (desde raíz)
npm start                          # Iniciar servidor backend

# Frontend (desde /frontend)
cd frontend && npm run dev        # Iniciar servidor desarrollo

# Scripts de utilidad (desde raíz)
node scripts/database/check_db.js  # Verificar conexión BD
node scripts/migrations/migrate.js # Ejecutar migraciones
node scripts/seed/seed.js          # Poblar datos de prueba
```

## 🔒 Archivos Sensibles

Estos archivos **NUNCA** deben subirse a Git:
- `.env` - Credenciales y secretos
- `certs/*` - Certificados SSL privados
- `uploads/*` - Archivos de usuarios
- `node_modules/` - Dependencias (se regeneran con `npm install`)

## 📦 Gestión de Dependencias

```bash
# Instalar dependencias backend
npm install

# Instalar dependencias frontend
cd frontend && npm install

# Actualizar dependencias
npm update
cd frontend && npm update
```

## 🔄 Flujo de Trabajo Git

```bash
# Ver estado actual
git status

# Agregar cambios específicos
git add src/routes/nuevaRuta.js

# Commit con mensaje descriptivo
git commit -m "feat: agregar ruta de X funcionalidad"

# Subir cambios
git push origin main
```

---

**Última actualización:** 2026-11-18  
**Versión del proyecto:** Semana 8 completada
