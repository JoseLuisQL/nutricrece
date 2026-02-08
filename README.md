<p align="center">
  <img src="imagenes/logo.png" alt="NutriCrece Logo" width="120" height="120">
</p>

<h1 align="center">NutriCrece</h1>

<p align="center">
  <strong>Evaluación Preventiva No Invasiva de Anemia en Pediatría</strong>
</p>

<p align="center">
  <a href="#características">Características</a> •
  <a href="#tecnologías">Tecnologías</a> •
  <a href="#requisitos-previos">Requisitos</a> •
  <a href="#instalación">Instalación</a> •
  <a href="#-generar-apk-android">Generar APK</a> •
  <a href="#api-endpoints">API</a>
</p>

---

## 📋 Descripción

**NutriCrece** es una aplicación móvil (iOS/Android) con panel de administración web para la evaluación preventiva no invasiva de anemia en niños de 2 a 18 años utilizando análisis de imágenes con inteligencia artificial.

La aplicación permite a padres, técnicos de salud, nutricionistas e investigadores realizar evaluaciones rápidas y no invasivas para detectar posibles signos de anemia, facilitando la intervención temprana y el seguimiento del estado nutricional infantil.

---

## ✨ Características

- 📱 **Aplicación Móvil**: Compatible con iOS y Android
- 🔬 **Análisis con IA**: Detección no invasiva mediante análisis de imágenes
- 👨‍👩‍👧 **Gestión de Niños**: Registro y seguimiento de múltiples niños por usuario
- 📊 **Historial de Evaluaciones**: Seguimiento temporal del estado nutricional
- 📚 **Contenido Educativo**: Videos, FAQs y recursos sobre prevención de anemia
- 🔐 **Seguridad**: Autenticación JWT, encriptación AES-256-GCM
- 👥 **Roles de Usuario**: Parent, Health Tech, Nutritionist, Researcher, Admin
- 📈 **Reportes**: Exportación en Excel y PDF
- 🌐 **Panel Web Admin**: Gestión completa del sistema

---

## 🛠️ Tecnologías

### Frontend (Aplicación Móvil)
| Tecnología | Versión | Descripción |
|------------|---------|-------------|
| React Native | 0.81 | Framework móvil |
| Expo SDK | 54 | Plataforma de desarrollo |
| Expo Router | 6 | Navegación basada en archivos |
| Tamagui | 1.144 | Componentes UI y temas |
| Zustand | 5 | Gestión de estado |
| TanStack Query | 5 | Estado del servidor |
| TypeScript | 5.7 | Tipado estático |

### Backend (API)
| Tecnología | Versión | Descripción |
|------------|---------|-------------|
| Python | 3.12+ | Lenguaje de programación |
| FastAPI | 0.115+ | Framework web async |
| SQLAlchemy | 2.0 | ORM async |
| PostgreSQL | 16 | Base de datos |
| Redis | 7 | Caché y sesiones |
| Alembic | 1.14 | Migraciones de BD |
| ONNX Runtime | 1.16+ | Inferencia de modelos ML |

---

## 📦 Requisitos Previos

### Para Instalación con Docker (Recomendado)
- **Docker Desktop** (incluye Docker Compose)
  - [Windows](https://docs.docker.com/desktop/install/windows-install/)
  - [macOS](https://docs.docker.com/desktop/install/mac-install/)
  - [Linux (Ubuntu)](https://docs.docker.com/engine/install/ubuntu/)

### Para Instalación Manual
- **Node.js** 20.x LTS o superior
- **Python** 3.12 o superior
- **PostgreSQL** 16 o superior
- **Redis** 7 o superior
- **Git**

---

## 🚀 Instalación

### Opción A: Con Docker (Recomendado)

#### 1. Clonar el repositorio
```bash
git clone https://github.com/tu-usuario/nutricrece.git
cd nutricrece
```

#### 2. Configurar variables de entorno
```bash
# Crear archivo .env en la raíz (opcional, tiene valores por defecto)
cp .env.example .env

# Editar si es necesario
# JWT_SECRET_KEY=tu-clave-secreta-segura
# SIMULATION_MODE=true
```

#### 3. Iniciar todos los servicios
```bash
# Modo producción
docker-compose up -d

# Modo desarrollo (con hot-reload)
docker-compose -f docker-compose.dev.yml up -d
```

#### 4. Ejecutar migraciones de base de datos
```bash
docker-compose exec api alembic upgrade head
```

#### 5. Ejecutar seeders iniciales
```bash
docker-compose exec api python -m app.seeds.run
```

#### 6. Verificar que todo funciona
```bash
# Ver logs
docker-compose logs -f api

# Verificar salud del API
curl http://localhost:8000/health
```

**Servicios disponibles:**
- API Backend: http://localhost:8000
- PostgreSQL: localhost:5432
- Redis: localhost:6379

---

### Opción B: Instalación Manual

#### 1. Clonar el repositorio
```bash
git clone https://github.com/tu-usuario/nutricrece.git
cd nutricrece
```

#### 2. Configurar PostgreSQL

```sql
-- Conectar a PostgreSQL y crear la base de datos
CREATE DATABASE nutricrece_db;
CREATE USER nutricrece_user WITH PASSWORD 'tu_password_seguro';
GRANT ALL PRIVILEGES ON DATABASE nutricrece_db TO nutricrece_user;
```

#### 3. Configurar el Backend (API)

```bash
# Ir al directorio del API
cd api

# Crear entorno virtual
python -m venv venv

# Activar entorno virtual
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Instalar dependencias
pip install -r requirements.txt

# Crear archivo .env
cp .env.example .env
```

Editar `api/.env` con tu configuración:
```env
# Database
DATABASE_URL=postgresql+asyncpg://postgres:password@localhost:5432/nutricrece_db

# Redis
REDIS_URL=redis://localhost:6379/0

# JWT - CAMBIAR EN PRODUCCIÓN
JWT_SECRET_KEY=tu-clave-secreta-muy-segura-cambiar-en-produccion
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_DAYS=7

# App
DEBUG=true
SIMULATION_MODE=true

# ML Model
ML_MODEL_PATH=./assets/ml-models/anemia_detector_v1.onnx
ML_FALLBACK_TO_API=true
```

#### 4. Ejecutar Migraciones de Base de Datos

```bash
# Desde el directorio api/ con el entorno virtual activado
alembic upgrade head
```

Esto ejecutará las siguientes migraciones en orden:
1. `001_create_users_table.py` - Tabla de usuarios
2. `002_create_children_table.py` - Tabla de niños
3. `003_create_evaluations_table.py` - Tabla de evaluaciones
4. `004_create_support_tables.py` - Tablas de soporte (audit_log, system_config, refresh_token)
5. `005_create_ml_models_tables.py` - Tablas de modelos ML
6. `006_create_password_reset_table.py` - Tabla de reset de contraseñas
7. `007_create_education_content_tables.py` - Tablas de contenido educativo

#### 5. Ejecutar Seeders Iniciales

```bash
# Desde el directorio api/ con el entorno virtual activado
python -m app.seeds.run
```

Esto creará:
- **Usuario Administrador**
  - Email: `admin@gmail.com`
  - Contraseña: `admin123`
  - Rol: `admin`

> ⚠️ **IMPORTANTE**: Cambiar la contraseña del administrador en producción.

#### 6. Iniciar el Backend

```bash
# Desde el directorio api/
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### 7. Configurar el Frontend

```bash
# Volver a la raíz del proyecto
cd ..

# Instalar dependencias de Node.js
npm install

# Crear archivo .env
echo "EXPO_PUBLIC_API_URL=http://localhost:8000" > .env
```

#### 8. Iniciar el Frontend

```bash
# Iniciar servidor de desarrollo Expo
npm start

# O para plataformas específicas:
npm run android    # Android
npm run ios        # iOS (solo macOS)
npm run web        # Navegador web
```

---

## 💻 Comandos Disponibles

### Frontend (npm)
| Comando | Descripción |
|---------|-------------|
| `npm start` | Iniciar servidor Expo |
| `npm run android` | Ejecutar en Android |
| `npm run ios` | Ejecutar en iOS |
| `npm run web` | Ejecutar en navegador |
| `npm run typecheck` | Verificar tipos TypeScript |
| `npm run lint` | Ejecutar ESLint |
| `npm run lint:fix` | ESLint con auto-fix |
| `npm run format` | Formatear con Prettier |
| `npm test` | Ejecutar tests Jest |
| `npm run test:coverage` | Tests con cobertura |

### Backend (desde directorio api/)
| Comando | Descripción |
|---------|-------------|
| `uvicorn app.main:app --reload` | Iniciar API con hot-reload |
| `alembic upgrade head` | Aplicar migraciones |
| `alembic downgrade -1` | Revertir última migración |
| `alembic revision --autogenerate -m "mensaje"` | Crear nueva migración |
| `python -m app.seeds.run` | Ejecutar seeders |
| `pytest` | Ejecutar tests |
| `pytest -v` | Tests con detalle |
| `ruff check .` | Linting Python |
| `ruff check . --fix` | Auto-fix linting |
| `mypy app/` | Verificar tipos Python |

### Docker
| Comando | Descripción |
|---------|-------------|
| `docker-compose up -d` | Iniciar todos los servicios |
| `docker-compose down` | Detener todos los servicios |
| `docker-compose logs -f api` | Ver logs del API |
| `docker-compose exec api alembic upgrade head` | Migraciones en Docker |
| `docker-compose exec api python -m app.seeds.run` | Seeders en Docker |
| `docker-compose -f docker-compose.dev.yml up -d` | Modo desarrollo |

---

## 📁 Estructura del Proyecto

```
nutricrece/
├── api/                          # Backend FastAPI
│   ├── alembic/                  # Migraciones de base de datos
│   │   └── versions/             # Archivos de migración
│   ├── app/
│   │   ├── admin/                # Endpoints de administración
│   │   ├── auth/                 # Autenticación (login, register, refresh)
│   │   ├── children/             # Gestión de niños
│   │   ├── education/            # Contenido educativo
│   │   ├── evaluations/          # Evaluaciones de anemia
│   │   ├── ml/                   # Integración de modelos ML
│   │   ├── ml_models/            # Gestión de versiones de modelos
│   │   ├── models/               # Modelos SQLAlchemy
│   │   ├── reports/              # Generación de reportes
│   │   ├── seeds/                # Datos iniciales
│   │   ├── shared/               # Utilidades compartidas (security.py)
│   │   ├── users/                # Gestión de usuarios
│   │   ├── config.py             # Configuración Pydantic
│   │   ├── database.py           # Conexión async a BD
│   │   └── main.py               # Punto de entrada FastAPI
│   ├── tests/                    # Tests pytest
│   ├── uploads/                  # Archivos subidos
│   ├── .env.example              # Variables de entorno ejemplo
│   ├── Dockerfile                # Imagen Docker del API
│   └── requirements.txt          # Dependencias Python
│
├── app/                          # Pantallas Expo Router
│   ├── (admin)/                  # Panel de administración web
│   ├── (app)/                    # Pantallas protegidas
│   │   └── (tabs)/               # Navegación por tabs
│   │       ├── home/             # Inicio
│   │       ├── children/         # Gestión de niños
│   │       ├── evaluations/      # Evaluaciones
│   │       ├── history/          # Historial
│   │       └── profile/          # Perfil de usuario
│   ├── (auth)/                   # Login y registro
│   └── _layout.tsx               # Layout raíz
│
├── src/                          # Código fuente frontend
│   ├── components/               # Componentes reutilizables
│   │   ├── ui/                   # Componentes base (Button, Input, Card)
│   │   ├── camera/               # Componentes de cámara
│   │   ├── charts/               # Gráficos y visualizaciones
│   │   ├── forms/                # Formularios
│   │   └── results/              # Resultados de evaluaciones
│   ├── constants/                # Constantes de la aplicación
│   ├── features/                 # Código específico por feature
│   ├── hooks/                    # Custom hooks
│   ├── services/                 # Clientes API
│   ├── stores/                   # Estados Zustand
│   ├── types/                    # Tipos TypeScript
│   └── utils/                    # Utilidades
│
├── assets/                       # Recursos estáticos
├── scripts/                      # Scripts de utilidad
├── docker-compose.yml            # Orquestación Docker
├── docker-compose.dev.yml        # Docker para desarrollo
├── package.json                  # Dependencias Node.js
├── tamagui.config.ts             # Configuración de temas
└── tsconfig.json                 # Configuración TypeScript
```

---

## 🔌 API Endpoints

Base URL: `http://localhost:8000/api/v1`

### Autenticación
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/auth/register` | Registrar nuevo usuario |
| POST | `/auth/login` | Iniciar sesión |
| POST | `/auth/refresh` | Renovar access token |
| POST | `/auth/logout` | Cerrar sesión |

### Usuarios
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/users/me` | Obtener usuario actual |
| PUT | `/users/me` | Actualizar perfil |

### Niños
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/children` | Listar niños del usuario |
| POST | `/children` | Registrar nuevo niño |
| GET | `/children/{id}` | Obtener niño por ID |
| PUT | `/children/{id}` | Actualizar niño |
| DELETE | `/children/{id}` | Eliminar niño (soft delete) |

### Evaluaciones
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/evaluations` | Listar evaluaciones |
| POST | `/evaluations` | Crear nueva evaluación |
| GET | `/evaluations/{id}` | Obtener evaluación |
| GET | `/evaluations/child/{child_id}` | Evaluaciones por niño |

### Contenido Educativo
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/education/videos` | Listar videos educativos |
| GET | `/education/faqs` | Preguntas frecuentes |
| GET | `/education/glossary` | Glosario de términos |
| GET | `/education/sources` | Fuentes y referencias |

### Reportes
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/reports/evaluations/excel` | Exportar a Excel |
| GET | `/reports/evaluations/pdf` | Exportar a PDF |

### Administración (Solo Admin)
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/admin/users` | Listar todos los usuarios |
| GET | `/admin/stats` | Estadísticas del sistema |
| GET | `/admin/audit-logs` | Logs de auditoría |

### ML Models
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/ml-models` | Listar modelos disponibles |
| POST | `/ml-models` | Subir nuevo modelo |
| PUT | `/ml-models/{id}/activate` | Activar modelo |

---

## 👥 Roles de Usuario

| Rol | Descripción | Permisos |
|-----|-------------|----------|
| `parent` | Padre/Madre/Tutor | Gestionar sus niños, ver evaluaciones propias |
| `health_tech` | Técnico de salud | Realizar evaluaciones, ver reportes |
| `nutritionist` | Nutricionista | Acceso a evaluaciones, recomendaciones |
| `researcher` | Investigador | Acceso a datos anonimizados, estadísticas |
| `admin` | Administrador | Acceso total al sistema |

---

## 🔒 Seguridad

- **Autenticación**: JWT con access tokens (60 min) y refresh tokens (7 días)
- **Contraseñas**: Hash con bcrypt
- **Datos Sensibles**: Encriptación AES-256-GCM
- **GDPR**: Tracking de consentimiento (consent_given, consent_date)
- **Auditoría**: Registro de acciones en audit_log
- **Soft Delete**: Los datos no se eliminan permanentemente

---

## 📱 Generar APK (Android)

Esta sección explica cómo generar el archivo APK para instalar la aplicación en dispositivos Android.

### Requisitos Previos

1. **Cuenta de Expo**: Crear una cuenta gratuita en [expo.dev](https://expo.dev)
2. **EAS CLI**: Instalar la herramienta de línea de comandos

### Instalación de EAS CLI

```bash
# Instalar EAS CLI globalmente
npm install -g eas-cli

# Verificar instalación
eas --version
```

### Configuración Inicial (Solo la primera vez)

```bash
# 1. Iniciar sesión en Expo
eas login

# 2. Vincular el proyecto con tu cuenta Expo
eas init

# 3. Configurar el proyecto (si es necesario)
eas build:configure
```

### Perfiles de Build Disponibles

El archivo `eas.json` contiene tres perfiles preconfigurados:

| Perfil | Tipo | Uso | URL del Backend |
|--------|------|-----|-----------------|
| `development` | APK Debug | Testing local con dev client | IP local (ej: `192.168.1.100:8000`) |
| `preview` | APK Release | Testing interno / QA | IP local o servidor de pruebas |
| `production` | AAB (Bundle) | Google Play Store | URL pública del backend |

### Generar APK para Testing Local

```bash
# APK para desarrollo (incluye herramientas de debug)
eas build -p android --profile development

# APK para preview/testing interno (optimizado, sin debug)
eas build -p android --profile preview
```

> ⚠️ **IMPORTANTE**: Los perfiles `development` y `preview` usan la IP local configurada en `eas.json`. 
> El APK solo funcionará en dispositivos conectados a la **misma red WiFi** que el backend.

### Configurar IP del Backend Local

Antes de generar el APK para testing local, actualiza la IP en `eas.json`:

```json
{
  "build": {
    "development": {
      "env": {
        "EXPO_PUBLIC_API_URL": "http://TU_IP_LOCAL:8000"
      }
    },
    "preview": {
      "env": {
        "EXPO_PUBLIC_API_URL": "http://TU_IP_LOCAL:8000"
      }
    }
  }
}
```

Para obtener tu IP local:
```bash
# Windows
ipconfig

# Linux/macOS
ifconfig | grep inet
# o
ip addr show
```

### Generar APK/AAB para Producción

```bash
# Para Google Play Store (genera .aab)
eas build -p android --profile production
```

> **Nota**: Para producción, configura `EXPO_PUBLIC_API_URL` con la URL pública de tu backend desplegado.

### Descargar el APK Generado

```bash
# Ver lista de builds recientes
eas build:list --platform android --limit 5

# Ver detalles de un build específico (incluye link de descarga)
eas build:view --build-id <BUILD_ID>

# O descargar directamente el último build
eas build:list --platform android --limit 1 --json
```

También puedes descargar el APK desde el [dashboard de Expo](https://expo.dev) en la sección "Builds".

### Flujo Completo de Ejemplo

```bash
# 1. Instalar EAS CLI
npm install -g eas-cli

# 2. Iniciar sesión
eas login

# 3. Vincular proyecto (solo primera vez)
eas init

# 4. Configurar tu IP local en eas.json
# Editar: "EXPO_PUBLIC_API_URL": "http://192.168.X.X:8000"

# 5. Generar APK para testing
eas build -p android --profile preview

# 6. Esperar a que termine el build (~10-15 min)
# 7. Descargar APK desde el link proporcionado
# 8. Instalar en dispositivo Android
```

### Actualizar la Aplicación

Cuando realices cambios en el código, debes generar un nuevo APK:

```bash
# Para testing
eas build -p android --profile preview

# Para producción
eas build -p android --profile production
```

### Generar para iOS

```bash
# Simulador (desarrollo)
eas build -p ios --profile development

# TestFlight (preview)
eas build -p ios --profile preview

# App Store
eas build -p ios --profile production
```

> **Nota**: Para iOS necesitas una cuenta de Apple Developer ($99/año) y un Mac para algunas configuraciones.

### Comandos EAS Útiles

| Comando | Descripción |
|---------|-------------|
| `eas login` | Iniciar sesión en Expo |
| `eas logout` | Cerrar sesión |
| `eas whoami` | Ver usuario actual |
| `eas build:list` | Listar builds |
| `eas build:cancel` | Cancelar build en progreso |
| `eas build:view` | Ver detalles de un build |
| `eas device:list` | Listar dispositivos registrados |
| `eas device:create` | Registrar nuevo dispositivo (iOS) |

### Solución de Problemas

**Error: "No Expo account"**
```bash
eas login
```

**Error: "Project not linked"**
```bash
eas init
```

**El APK no conecta al backend:**
1. Verificar que el dispositivo esté en la misma red WiFi
2. Verificar que la IP en `eas.json` sea correcta
3. Verificar que el backend esté corriendo en `0.0.0.0:8000`
4. Verificar firewall/antivirus no bloquee el puerto 8000

**Build falla:**
```bash
# Ver logs detallados
eas build:view --build-id <ID>

# Limpiar caché y reintentar
npx expo prebuild --clean
eas build -p android --profile preview --clear-cache
```

---

## 🧪 Testing

### Backend
```bash
cd api
pytest                        # Ejecutar todos los tests
pytest -v                     # Con detalle
pytest tests/test_auth.py     # Test específico
pytest --cov=app              # Con cobertura
```

### Frontend
```bash
npm test                      # Ejecutar tests Jest
npm run test:coverage         # Con cobertura
```

---

## 🐳 Docker - Comandos Rápidos

```bash
# Construir e iniciar
docker-compose up -d --build

# Ver estado de los contenedores
docker-compose ps

# Ver logs en tiempo real
docker-compose logs -f

# Ejecutar comando en contenedor
docker-compose exec api bash

# Detener y eliminar
docker-compose down

# Eliminar volúmenes (¡borra datos!)
docker-compose down -v
```

---

## 📝 Variables de Entorno

### Backend (api/.env)
| Variable | Descripción | Valor por defecto |
|----------|-------------|-------------------|
| `DATABASE_URL` | URL de conexión PostgreSQL | `postgresql+asyncpg://...` |
| `REDIS_URL` | URL de conexión Redis | `redis://localhost:6379/0` |
| `JWT_SECRET_KEY` | Clave secreta para JWT | - |
| `JWT_ALGORITHM` | Algoritmo JWT | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Expiración access token | `60` |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Expiración refresh token | `7` |
| `DEBUG` | Modo debug | `true` |
| `SIMULATION_MODE` | Modo simulación ML | `true` |
| `ML_MODEL_PATH` | Ruta al modelo ONNX | `./assets/ml-models/...` |

### Frontend (.env)
| Variable | Descripción | Valor por defecto |
|----------|-------------|-------------------|
| `EXPO_PUBLIC_API_URL` | URL del backend | `http://localhost:8000` |

---

## 🤝 Contribución

1. Fork el repositorio
2. Crear rama feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit cambios (`git commit -m 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Crear Pull Request

### Estándares de Código
- **Python**: Seguir PEP 8, usar ruff para linting
- **TypeScript**: Seguir configuración ESLint del proyecto
- **Commits**: Mensajes descriptivos en español o inglés

---

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo [LICENSE](LICENSE) para más detalles.

---

## 📞 Soporte

Para soporte técnico o consultas:
- Crear un [Issue](https://github.com/tu-usuario/nutricrece/issues) en GitHub
- Email: soporte@nutricrece.com

---

<p align="center">
  Desarrollado con ❤️ para la salud infantil
</p>
