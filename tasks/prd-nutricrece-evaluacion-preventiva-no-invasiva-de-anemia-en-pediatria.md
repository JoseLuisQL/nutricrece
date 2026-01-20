# PRD: NutriCrece - Evaluacion Preventiva No Invasiva de Anemia en Pediatria

## 1. Vision General del Producto

### 1.1 Descripcion
NutriCrece es una aplicacion movil (iOS/Android) con panel administrativo web que permite realizar evaluaciones preventivas no invasivas de anemia en ninos de 2 a 18 anos mediante analisis de imagenes con inteligencia artificial. La aplicacion funciona en modo offline-first, procesando imagenes localmente en el dispositivo con fallback al backend cuando hay conectividad.

### 1.2 Objetivos del Producto
- Democratizar el acceso a evaluaciones preventivas de anemia en zonas con acceso limitado a servicios de salud
- Proporcionar una herramienta no invasiva que empodere a padres y profesionales de salud
- Mantener la privacidad y seguridad de datos sensibles de menores
- Cumplir con regulaciones GDPR/RGPD para proteccion de datos

### 1.3 Usuarios Objetivo
| Rol | Descripcion | Funcionalidades Principales |
|-----|-------------|----------------------------|
| Padre/Madre | Usuario principal, registra hijos y realiza evaluaciones | Registro, captura imagenes, ver resultados, historial |
| Tecnico de Salud | Profesional que realiza capturas y analisis | Gestion pacientes, capturas, evaluaciones |
| Nutricionista | Especialista que genera recomendaciones | Ver evaluaciones, agregar recomendaciones |
| Investigador | Acceso read-only a datos anonimizados | Dashboard analitico, exportacion datos |
| Administrador | Control total del sistema | Gestion usuarios, configuracion, auditoria |

### 1.4 Metricas de Exito
- Tiempo de evaluacion completa: < 2 minutos
- Precision del modelo ML: > 85% (objetivo inicial)
- Disponibilidad offline: 100% funcionalidad core
- Sincronizacion exitosa: > 99%
- Adopcion: 1000 usuarios activos en 6 meses post-lanzamiento

---

## 2. Arquitectura Tecnica

### 2.1 Stack Tecnologico

#### Frontend (Mobile/Web)
| Tecnologia | Version | Proposito |
|------------|---------|-----------|
| React Native | 0.76+ | Framework base multiplataforma |
| Expo | v54 | Toolchain y servicios |
| TypeScript | 5.x | Tipado estatico |
| Tamagui | 1.x | UI Components / Design System |
| Expo Router | 4.x | Navegacion file-based |
| Zustand | 5.x | Estado global |
| TanStack React Query | 5.x | Cache y sync de datos |
| React Native Maps | 1.x | Mapas (ubicacion centros salud) |
| React Native Reanimated | 3.x | Animaciones fluidas |
| ONNX Runtime React Native | - | Inferencia ML on-device |

#### Backend (API)
| Tecnologia | Version | Proposito |
|------------|---------|-----------|
| Python | 3.12+ | Lenguaje base |
| FastAPI | 0.115+ | Framework API REST |
| SQLAlchemy | 2.x (async) | ORM |
| Alembic | 1.x | Migraciones BD |
| Pydantic | 2.x | Validacion datos |
| Redis | 7.x | Cache, sesiones, refresh tokens |
| ONNX Runtime | 1.x | ML inference (fallback) |
| NumPy + Pillow | - | Procesamiento imagenes |
| Uvicorn | 0.32+ | Servidor ASGI |
| Python-Jose | - | JWT handling |

#### Base de Datos
| Tecnologia | Version | Proposito |
|------------|---------|-----------|
| PostgreSQL | 17 | Base de datos principal |
| uuid-ossp | ext | Generacion UUIDs |
| pg_trgm | ext | Busqueda por texto/trigrams |

#### Testing y Herramientas
| Tecnologia | Proposito |
|------------|-----------|
| Jest + React Testing Library | Tests frontend |
| Pytest + pytest-asyncio | Tests backend |
| ESLint + Prettier | Linting/formato JS/TS |
| Ruff + Black + MyPy | Linting/formato/tipos Python |

### 2.2 Estructura del Proyecto

```
nutricrece/
├── app/                          # Expo Router (mobile + web)
│   ├── (auth)/                   # Rutas autenticacion
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── forgot-password.tsx
│   ├── (app)/                    # Rutas autenticadas
│   │   ├── (tabs)/               # Navegacion principal
│   │   │   ├── home/
│   │   │   ├── children/
│   │   │   ├── evaluations/
│   │   │   ├── history/
│   │   │   └── profile/
│   │   └── _layout.tsx
│   ├── (admin)/                  # Panel administrativo (web)
│   │   ├── dashboard/
│   │   ├── users/
│   │   ├── config/
│   │   └── audit/
│   ├── _layout.tsx
│   └── index.tsx
├── src/
│   ├── components/               # Componentes reutilizables
│   │   ├── ui/                   # Componentes base Tamagui
│   │   ├── forms/                # Formularios
│   │   ├── camera/               # Componentes camara
│   │   ├── results/              # Visualizacion resultados
│   │   └── charts/               # Graficos historial
│   ├── features/                 # Modulos por dominio
│   │   ├── auth/
│   │   ├── children/
│   │   ├── evaluations/
│   │   ├── history/
│   │   └── admin/
│   ├── hooks/                    # Custom hooks
│   ├── services/                 # API clients
│   ├── stores/                   # Zustand stores
│   ├── utils/                    # Utilidades
│   ├── constants/                # Constantes
│   ├── types/                    # Tipos TypeScript
│   ├── i18n/                     # Internacionalizacion (futuro)
│   └── ml/                       # Logica modelo ONNX
├── api/                          # Backend FastAPI
│   ├── app/
│   │   ├── main.py               # Entry point
│   │   ├── config.py             # Configuracion
│   │   ├── database.py           # Conexion BD
│   │   ├── auth/                 # Modulo autenticacion
│   │   │   ├── router.py
│   │   │   ├── service.py
│   │   │   ├── schemas.py
│   │   │   ├── models.py
│   │   │   └── dependencies.py
│   │   ├── users/                # Modulo usuarios
│   │   ├── patients/             # Modulo pacientes (ninos)
│   │   ├── evaluations/          # Modulo evaluaciones
│   │   ├── admin/                # Modulo administracion
│   │   ├── ml/                   # Modulo ML (fallback)
│   │   └── shared/               # Utilidades compartidas
│   │       ├── security.py
│   │       ├── exceptions.py
│   │       └── middleware.py
│   ├── alembic/                  # Migraciones
│   │   ├── versions/
│   │   └── env.py
│   ├── tests/                    # Tests backend
│   ├── requirements.txt
│   └── pyproject.toml
├── assets/                       # Assets estaticos
│   ├── images/
│   ├── fonts/
│   └── ml-models/                # Modelos ONNX
├── ui-prototype/                 # Prototipos UI (referencia)
├── docs/                         # Documentacion
├── scripts/                      # Scripts utilidad
├── .claude/
│   └── agents/                   # Definicion agentes
├── tamagui.config.ts
├── app.json
├── package.json
├── tsconfig.json
└── README.md
```

### 2.3 Configuracion Base de Datos

**Conexion PostgreSQL:**
```
DATABASE_URL=postgresql+asyncpg://postgres:luis789JLQL%40@localhost:5432/nutricrece_db
```

**Extensiones requeridas:**
- uuid-ossp
- pg_trgm

---

## 3. Modelo de Datos

### 3.1 Diagrama Entidad-Relacion

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│     users       │     │    children     │     │  evaluations    │
├─────────────────┤     ├─────────────────┤     ├─────────────────┤
│ id (UUID) PK    │────<│ id (UUID) PK    │────<│ id (UUID) PK    │
│ email           │     │ parent_id FK    │     │ child_id FK     │
│ password_hash   │     │ name            │     │ user_id FK      │
│ first_name      │     │ birth_date      │     │ image_path      │
│ last_name       │     │ gender          │     │ diagnosis       │
│ role            │     │ photo_path      │     │ probability     │
│ is_active       │     │ consent_given   │     │ confidence      │
│ is_verified     │     │ is_active       │     │ model_version   │
│ consent_given   │     │ created_at      │     │ is_simulation   │
│ created_at      │     │ updated_at      │     │ recommendation  │
│ updated_at      │     └─────────────────┘     │ processed_at    │
│ last_login      │                             │ created_at      │
└─────────────────┘                             └─────────────────┘
         │
         │     ┌─────────────────┐     ┌─────────────────┐
         │     │  audit_logs     │     │ system_config   │
         │     ├─────────────────┤     ├─────────────────┤
         └────<│ id (UUID) PK    │     │ id (UUID) PK    │
               │ user_id FK      │     │ key             │
               │ action          │     │ value           │
               │ entity_type     │     │ description     │
               │ entity_id       │     │ updated_by FK   │
               │ old_values      │     │ updated_at      │
               │ new_values      │     └─────────────────┘
               │ ip_address      │
               │ user_agent      │     ┌─────────────────┐
               │ created_at      │     │ refresh_tokens  │
               └─────────────────┘     ├─────────────────┤
                                       │ id (UUID) PK    │
                                       │ user_id FK      │
                                       │ token_hash      │
                                       │ device_info     │
                                       │ expires_at      │
                                       │ created_at      │
                                       │ revoked_at      │
                                       └─────────────────┘
```

### 3.2 Tablas Detalladas

#### users
| Campo | Tipo | Restricciones | Descripcion |
|-------|------|---------------|-------------|
| id | UUID | PK, DEFAULT uuid_generate_v4() | Identificador unico |
| email | VARCHAR(255) | UNIQUE, NOT NULL | Correo electronico |
| password_hash | VARCHAR(255) | NOT NULL | Hash bcrypt de contrasena |
| first_name | VARCHAR(100) | NOT NULL | Nombre |
| last_name | VARCHAR(100) | NOT NULL | Apellido |
| role | ENUM | NOT NULL | 'parent', 'health_tech', 'nutritionist', 'researcher', 'admin' |
| is_active | BOOLEAN | DEFAULT TRUE | Usuario activo |
| is_verified | BOOLEAN | DEFAULT FALSE | Email verificado |
| consent_given | BOOLEAN | DEFAULT FALSE | Consentimiento GDPR |
| consent_date | TIMESTAMP | | Fecha consentimiento |
| created_at | TIMESTAMP | DEFAULT NOW() | Fecha creacion |
| updated_at | TIMESTAMP | | Fecha actualizacion |
| last_login | TIMESTAMP | | Ultimo acceso |
| deleted_at | TIMESTAMP | | Soft delete |

#### children
| Campo | Tipo | Restricciones | Descripcion |
|-------|------|---------------|-------------|
| id | UUID | PK | Identificador unico |
| parent_id | UUID | FK users(id) | Padre/madre asociado |
| created_by | UUID | FK users(id) | Usuario que creo el registro |
| name | VARCHAR(100) | NOT NULL | Nombre del nino |
| birth_date | DATE | NOT NULL | Fecha nacimiento |
| gender | ENUM | NOT NULL | 'male', 'female', 'other' |
| photo_path | VARCHAR(500) | | Ruta foto identificacion |
| consent_given | BOOLEAN | NOT NULL | Consentimiento para evaluacion |
| is_active | BOOLEAN | DEFAULT TRUE | Registro activo |
| created_at | TIMESTAMP | DEFAULT NOW() | |
| updated_at | TIMESTAMP | | |
| deleted_at | TIMESTAMP | | Soft delete |

#### evaluations
| Campo | Tipo | Restricciones | Descripcion |
|-------|------|---------------|-------------|
| id | UUID | PK | Identificador unico |
| child_id | UUID | FK children(id), NOT NULL | Nino evaluado |
| user_id | UUID | FK users(id), NOT NULL | Usuario que realizo evaluacion |
| image_path | VARCHAR(500) | NOT NULL | Ruta imagen original |
| processed_image_path | VARCHAR(500) | | Ruta imagen procesada |
| diagnosis | ENUM | NOT NULL | 'positive', 'negative' |
| probability | DECIMAL(5,2) | NOT NULL | Probabilidad 0-100 |
| confidence | DECIMAL(5,2) | NOT NULL | Confianza del modelo 0-100 |
| risk_level | ENUM | NOT NULL | 'very_low', 'low', 'medium', 'high' |
| model_version | VARCHAR(50) | NOT NULL | Version modelo usado |
| is_simulation | BOOLEAN | DEFAULT FALSE | Flag modo simulacion |
| recommendation | TEXT | | Recomendacion generada |
| processing_time_ms | INTEGER | | Tiempo procesamiento |
| device_info | JSONB | | Info dispositivo |
| synced_at | TIMESTAMP | | Fecha sincronizacion |
| created_at | TIMESTAMP | DEFAULT NOW() | |

#### audit_logs
| Campo | Tipo | Restricciones | Descripcion |
|-------|------|---------------|-------------|
| id | UUID | PK | Identificador unico |
| user_id | UUID | FK users(id) | Usuario que realizo accion |
| action | VARCHAR(50) | NOT NULL | Tipo accion (create, update, delete, login, etc) |
| entity_type | VARCHAR(50) | | Tipo entidad afectada |
| entity_id | UUID | | ID entidad afectada |
| old_values | JSONB | | Valores anteriores |
| new_values | JSONB | | Valores nuevos |
| ip_address | INET | | IP del cliente |
| user_agent | TEXT | | User agent |
| created_at | TIMESTAMP | DEFAULT NOW() | |

#### system_config
| Campo | Tipo | Restricciones | Descripcion |
|-------|------|---------------|-------------|
| id | UUID | PK | Identificador unico |
| key | VARCHAR(100) | UNIQUE, NOT NULL | Clave configuracion |
| value | JSONB | NOT NULL | Valor configuracion |
| description | TEXT | | Descripcion del parametro |
| updated_by | UUID | FK users(id) | Usuario que actualizo |
| updated_at | TIMESTAMP | | |

#### refresh_tokens
| Campo | Tipo | Restricciones | Descripcion |
|-------|------|---------------|-------------|
| id | UUID | PK | Identificador unico |
| user_id | UUID | FK users(id), NOT NULL | Usuario propietario |
| token_hash | VARCHAR(255) | NOT NULL | Hash del refresh token |
| device_info | JSONB | | Informacion dispositivo |
| expires_at | TIMESTAMP | NOT NULL | Fecha expiracion |
| created_at | TIMESTAMP | DEFAULT NOW() | |
| revoked_at | TIMESTAMP | | Fecha revocacion |

---

## 4. Backlog de Desarrollo por Epicas

### Sprint 1: Fundamentos (Semanas 1-2)
| ID | Historia de Usuario | Puntos | Prioridad |
|----|---------------------|--------|-----------|
| SETUP-01 | Configuracion proyecto base (monorepo, linting, CI) | 8 | ALTA |
| SETUP-02 | Configuracion base de datos y migraciones iniciales | 5 | ALTA |
| SETUP-03 | Configuracion Tamagui y tema base | 5 | ALTA |
| HU-19 | Encriptacion de datos sensibles | 8 | ALTA |
| HU-01 | Registro de padre/madre de familia | 5 | ALTA |

### Sprint 2: Autenticacion Core (Semanas 3-4)
| ID | Historia de Usuario | Puntos | Prioridad |
|----|---------------------|--------|-----------|
| HU-02 | Inicio de sesion | 5 | ALTA |
| HU-05 | Registrar nino | 4 | ALTA |
| HU-20 | Control de consentimiento | 6 | ALTA |
| HU-10 | Simular resultados de evaluacion | 5 | ALTA |

### Sprint 3: Captura de Imagenes (Semanas 5-6)
| ID | Historia de Usuario | Puntos | Prioridad |
|----|---------------------|--------|-----------|
| HU-06 | Listar y seleccionar ninos | 3 | ALTA |
| HU-07 | Captura de imagen guiada | 8 | ALTA |
| HU-08 | Preprocesar imagen | 8 | ALTA |
| HU-03 | Creacion de usuarios tecnicos | 5 | MEDIA |

### Sprint 4: Evaluacion Core (Semanas 7-8)
| ID | Historia de Usuario | Puntos | Prioridad |
|----|---------------------|--------|-----------|
| HU-09 | Ejecutar evaluacion preventiva | 13 | ALTA |
| HU-11 | Visualizar resultados preventivos | 6 | ALTA |
| HU-12 | Mostrar accion recomendada | 5 | ALTA |
| HU-21 | Sincronizacion de datos offline | 10 | MEDIA |

### Sprint 5: Administracion (Semanas 9-10)
| ID | Historia de Usuario | Puntos | Prioridad |
|----|---------------------|--------|-----------|
| HU-04 | Gestion de usuarios y roles | 6 | MEDIA |
| HU-17 | Configurar parametros del sistema | 6 | MEDIA |
| HU-13 | Consultar informacion educativa | 5 | MEDIA |

### Sprint 6: Historial y Auditoria (Semanas 11-12)
| ID | Historia de Usuario | Puntos | Prioridad |
|----|---------------------|--------|-----------|
| HU-14 | Consultar historial preventivo | 8 | MEDIA |
| HU-18 | Auditoria y logging | 5 | MEDIA |

### Post-MVP (Sprints 7+)
| ID | Historia de Usuario | Puntos | Prioridad |
|----|---------------------|--------|-----------|
| HU-15 | Integrar modelo CNN entrenado | 13 | BAJA |
| HU-16 | Actualizar modelo entrenado | 8 | BAJA |
| HU-22 | Pruebas automatizadas (continuo) | 13 | MEDIA |
| HU-23 | Dashboard de uso | 8 | BAJA |

---

## 5. Equipo de Agentes Especializados

### 5.1 Definicion de Agentes

```yaml
# .claude/agents/team.yaml

agents:
  director:
    name: "Director de Proyecto"
    role: "Coordinacion general y toma de decisiones"
    responsibilities:
      - Coordinar trabajo entre agentes
      - Resolver conflictos de dependencias
      - Validar entregables finales
      - Gestionar prioridades

  architect:
    name: "Arquitecto de Software"
    role: "Diseno de arquitectura y patrones"
    responsibilities:
      - Definir estructura de modulos
      - Establecer patrones de diseno
      - Revisar decisiones tecnicas
      - Documentar arquitectura
    tools:
      - Read, Glob, Grep
      - Task (Explore, Plan)

  backend_dev:
    name: "Desarrollador Backend"
    role: "Implementacion API FastAPI"
    responsibilities:
      - Implementar endpoints REST
      - Crear servicios y repositorios
      - Integrar con base de datos
      - Implementar autenticacion JWT
    tools:
      - Read, Write, Edit
      - Bash (pytest, alembic)
    skills:
      - FastAPI, SQLAlchemy, Pydantic
      - Python async/await

  frontend_dev:
    name: "Desarrollador Frontend"
    role: "Implementacion React Native/Expo"
    responsibilities:
      - Implementar componentes UI
      - Integrar con API
      - Implementar navegacion
      - Manejar estado con Zustand
    tools:
      - Read, Write, Edit
      - Bash (jest, expo)
    skills:
      - react-native-best-practices
      - vercel-react-best-practices
      - web-design-guidelines

  dba:
    name: "Administrador de Base de Datos"
    role: "Diseno y mantenimiento BD"
    responsibilities:
      - Disenar esquema de datos
      - Crear migraciones Alembic
      - Optimizar queries
      - Crear seeds iniciales
    tools:
      - Read, Write, Edit
      - Bash (alembic, psql)

  qa_tester:
    name: "QA Tester"
    role: "Aseguramiento de calidad"
    responsibilities:
      - Escribir tests unitarios
      - Escribir tests de integracion
      - Ejecutar pruebas E2E
      - Reportar bugs y regresiones
    tools:
      - Read, Write, Edit
      - Bash (pytest, jest)
    standards:
      - Cobertura minima 80%
      - ISO 25010 compliance

  security_auditor:
    name: "Auditor de Seguridad"
    role: "Revision de seguridad"
    responsibilities:
      - Revisar vulnerabilidades OWASP Top 10
      - Validar encriptacion de datos
      - Auditar autenticacion/autorizacion
      - Verificar cumplimiento GDPR
    tools:
      - Read, Grep
      - Bash (security scanners)

  performance_engineer:
    name: "Ingeniero de Rendimiento"
    role: "Optimizacion de rendimiento"
    responsibilities:
      - Optimizar tiempos de carga
      - Reducir tamano de bundle
      - Optimizar queries BD
      - Mejorar FPS en animaciones
    tools:
      - Read, Grep
      - Bash (profilers)
    standards:
      - TTI < 3 segundos
      - FPS > 55 en animaciones
      - Bundle size < 10MB
```

### 5.2 Flujo de Trabajo por Modulo

```
┌─────────────┐
│  Director   │ ──── Asigna modulo y prioridad
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Architect  │ ──── Define estructura y contratos
└──────┬──────┘
       │
       ├───────────────┬───────────────┐
       ▼               ▼               ▼
┌─────────────┐ ┌─────────────┐ ┌─────────────┐
│     DBA     │ │ Backend Dev │ │Frontend Dev │
│  (esquema)  │ │   (API)     │ │    (UI)     │
└──────┬──────┘ └──────┬──────┘ └──────┬──────┘
       │               │               │
       └───────────────┴───────────────┘
                       │
                       ▼
              ┌─────────────┐
              │  QA Tester  │ ──── Tests unitarios e integracion
              └──────┬──────┘
                     │
       ┌─────────────┴─────────────┐
       ▼                           ▼
┌─────────────┐           ┌─────────────┐
│  Security   │           │ Performance │
│   Auditor   │           │  Engineer   │
└──────┬──────┘           └──────┬──────┘
       │                         │
       └───────────┬─────────────┘
                   ▼
           ┌─────────────┐
           │  Director   │ ──── Aprueba y cierra modulo
           └─────────────┘
```

---

## 6. Configuracion Inicial del Proyecto

### 6.1 Scripts de Inicializacion

#### package.json (raiz)
```json
{
  "name": "nutricrece",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "start": "expo start",
    "android": "expo start --android",
    "ios": "expo start --ios",
    "web": "expo start --web",
    "test": "jest",
    "test:coverage": "jest --coverage",
    "lint": "eslint . --ext .ts,.tsx",
    "lint:fix": "eslint . --ext .ts,.tsx --fix",
    "format": "prettier --write \"**/*.{ts,tsx,json}\"",
    "typecheck": "tsc --noEmit",
    "api:dev": "cd api && uvicorn app.main:app --reload",
    "api:test": "cd api && pytest",
    "db:migrate": "cd api && alembic upgrade head",
    "db:seed": "cd api && python -m app.seeds.run"
  }
}
```

#### api/pyproject.toml
```toml
[project]
name = "nutricrece-api"
version = "1.0.0"
requires-python = ">=3.12"

[tool.ruff]
line-length = 88
select = ["E", "F", "I", "N", "W", "UP"]

[tool.black]
line-length = 88
target-version = ["py312"]

[tool.mypy]
python_version = "3.12"
strict = true
ignore_missing_imports = true

[tool.pytest.ini_options]
asyncio_mode = "auto"
testpaths = ["tests"]
```

### 6.2 Variables de Entorno

#### .env.example
```bash
# Base de datos
DATABASE_URL=postgresql+asyncpg://postgres:luis789JLQL%40@localhost:5432/nutricrece_db

# Redis
REDIS_URL=redis://localhost:6379/0

# JWT
JWT_SECRET_KEY=tu-clave-secreta-super-segura-cambiar-en-produccion
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7

# Encriptacion
ENCRYPTION_KEY=clave-encriptacion-32-caracteres

# Modo desarrollo
DEBUG=true
SIMULATION_MODE=true

# ML Model
ML_MODEL_PATH=./assets/ml-models/anemia_detector_v1.onnx
ML_FALLBACK_TO_API=true
```

---

## 7. Estandares de Calidad (ISO 25010)

### 7.1 Caracteristicas de Calidad

| Caracteristica | Subcaracteristica | Metricas |
|----------------|-------------------|----------|
| Funcionalidad | Completitud | 100% HU implementadas |
| | Correccion | < 5 bugs criticos en produccion |
| Rendimiento | Tiempo respuesta | API < 200ms, UI < 100ms |
| | Uso recursos | RAM < 150MB, CPU < 30% |
| Compatibilidad | Coexistencia | iOS 14+, Android 10+ |
| Usabilidad | Accesibilidad | WCAG 2.1 AA |
| | Aprendibilidad | < 5 min primera evaluacion |
| Fiabilidad | Disponibilidad | 99.5% uptime |
| | Tolerancia fallos | Offline 100% funcional |
| Seguridad | Confidencialidad | AES-256, HTTPS |
| | Autenticidad | JWT + refresh tokens |
| Mantenibilidad | Modularidad | Componentes independientes |
| | Testeabilidad | Cobertura > 80% |
| Portabilidad | Adaptabilidad | iOS, Android, Web |

### 7.2 Checklist de Seguridad

- [ ] Validacion de entrada en todos los endpoints
- [ ] Sanitizacion de salida (XSS prevention)
- [ ] Parametrizacion de queries (SQL injection prevention)
- [ ] Rate limiting en endpoints sensibles
- [ ] HTTPS obligatorio en produccion
- [ ] Headers de seguridad (CORS, CSP, etc.)
- [ ] Encriptacion de datos sensibles en reposo
- [ ] Logs sin datos sensibles
- [ ] Tokens con expiracion corta
- [ ] Refresh token rotation

---

## 8. Prototipos UI

Los prototipos de interfaz se encuentran en la carpeta `ui-prototype/`. Cada pantalla debe implementarse siguiendo exactamente el diseno, colores y disposicion de los prototipos.

### Paleta de Colores (extraer de prototipos)
| Nombre | Uso |
|--------|-----|
| Primary | Botones principales, enlaces |
| Secondary | Acentos, iconos |
| Success | Estados positivos, bajo riesgo |
| Warning | Alertas, riesgo medio |
| Danger | Errores, alto riesgo |
| Background | Fondo de pantallas |
| Surface | Tarjetas, modales |
| Text | Texto principal |
| TextSecondary | Texto secundario |

### Componentes Base a Implementar
1. Button (primary, secondary, outline, danger)
2. Input (text, email, password, date)
3. Card (elevation, border)
4. Avatar (image, initials)
5. Badge (status indicators)
6. Modal (confirmation, info)
7. Toast (success, error, warning)
8. ProgressBar (evaluacion, probabilidad)
9. Chart (linea de tiempo, historial)
10. Camera overlay (guias de captura)

---

## 9. Deployment y Produccion

### 9.1 Infraestructura Self-Hosted (VPS)

```
┌─────────────────────────────────────────────────────────┐
│                      VPS (Ubuntu 22.04)                 │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │
│  │   Nginx     │  │   Docker    │  │   Docker    │     │
│  │  (Reverse   │──│  FastAPI    │  │ PostgreSQL  │     │
│  │   Proxy)    │  │   + Redis   │  │     17      │     │
│  └─────────────┘  └─────────────┘  └─────────────┘     │
│         │                                               │
│         ▼                                               │
│  ┌─────────────┐                                        │
│  │ Let's Encrypt                                        │
│  │ (SSL/TLS)   │                                        │
│  └─────────────┘                                        │
└─────────────────────────────────────────────────────────┘

Mobile App ──────► Expo Build ──────► App Store / Play Store
```

### 9.2 CI/CD Pipeline

```yaml
# .github/workflows/ci.yml
name: CI/CD

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Setup Python
        uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      - name: Install dependencies
        run: |
          cd api
          pip install -r requirements.txt
          pip install -r requirements-dev.txt
      - name: Lint
        run: |
          cd api
          ruff check .
          mypy .
      - name: Test
        run: |
          cd api
          pytest --cov=app --cov-report=xml

  test-frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '20'
      - name: Install dependencies
        run: npm ci
      - name: Lint
        run: npm run lint
      - name: Type check
        run: npm run typecheck
      - name: Test
        run: npm run test:coverage
```

---

## 10. Cronograma de Alto Nivel

| Fase | Duracion | Entregables |
|------|----------|-------------|
| Setup Inicial | Semana 1 | Proyecto configurado, BD lista, CI/CD |
| Sprint 1-2 | Semanas 2-4 | Auth completo, registro ninos |
| Sprint 3-4 | Semanas 5-8 | Captura, evaluacion, resultados |
| Sprint 5-6 | Semanas 9-12 | Admin, historial, auditoria |
| QA & Polish | Semanas 13-14 | Tests completos, optimizacion |
| Beta | Semanas 15-16 | Testing con usuarios reales |
| Release | Semana 17 | Publicacion stores |

---

## 11. Riesgos y Mitigaciones

| Riesgo | Probabilidad | Impacto | Mitigacion |
|--------|--------------|---------|------------|
| Modelo ML no listo | Media | Alto | Modo simulacion completo |
| Problemas offline sync | Media | Medio | Testing exhaustivo, conflict resolution |
| Rechazo en stores | Baja | Alto | Cumplir guidelines, pre-revision |
| Performance en dispositivos bajos | Media | Medio | Optimizacion, testing en gama baja |
| Vulnerabilidades seguridad | Baja | Critico | Auditorias, penetration testing |

---

## 12. Glosario

| Termino | Definicion |
|---------|------------|
| Evaluacion Preventiva | Analisis no invasivo que indica probabilidad de condicion, NO es diagnostico medico |
| ROI | Region of Interest - Area de la imagen relevante para analisis |
| Offline-first | Arquitectura que prioriza funcionamiento sin conexion |
| Soft Delete | Eliminacion logica que marca registro como inactivo sin borrarlo |
| Refresh Token | Token de larga duracion para renovar access tokens |