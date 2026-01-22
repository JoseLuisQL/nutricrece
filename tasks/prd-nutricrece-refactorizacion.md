# NutriCrece - Refactorización UI y Nuevos Módulos

## Overview

Refactorización completa del diseño UI manteniendo el estilo minimalista y profesional, implementación del módulo de usuarios para admin (solo web), módulo de educación CRUD completo, y funcionalidades pendientes del backlog de desarrollo.

## User Stories

### US-001: Refactorizar módulo de Niños (Lista)

**As a** padre/madre
**I want** ver una lista de mis niños con un diseño moderno y profesional
**So that** tenga una mejor experiencia visual y acceso rápido a la información

#### Acceptance Criteria

- [ ] El listado de niños muestra cards con avatares mejorados usando colores por género (azul niño, rosa niña)
- [ ] Cada card muestra: nombre, edad, género y fecha de última evaluación
- [ ] Diseño responsive funciona correctamente en mobile y web
- [ ] Animaciones suaves al cargar y al hacer hover/press en las cards
- [ ] Se mantienen los colores del tema: primary #2B8B7B, background #E8F5F0
- [ ] Empty state muestra ilustración y CTA para agregar niño
- [ ] Pull-to-refresh funciona en mobile
- [ ] Layout web muestra grid de cards

---

### US-002: Refactorizar Detalle de Niño + Historial de Evaluaciones

**As a** padre/madre
**I want** ver el detalle de mi niño con un diseño profesional y tener acceso rápido a su historial de evaluaciones
**So that** pueda hacer seguimiento ordenado de su salud

#### Acceptance Criteria

- [ ] Vista de detalle muestra información expandida del niño (nombre, edad, fecha nacimiento, género)
- [ ] Botón prominente "Ver Historial de Evaluaciones" visible en la vista de detalle
- [ ] Nueva vista de historial por niño con timeline visual de evaluaciones
- [ ] Gráfico de evolución temporal de probabilidad de anemia
- [ ] Filtros por fecha y resultado (positivo/negativo)
- [ ] Diferenciación visual entre evaluaciones reales y simulaciones
- [ ] Opción para exportar historial a PDF
- [ ] Diseño consistente mobile y web

---

### US-003: Refactorizar Vista de Nuevo Niño

**As a** padre/madre
**I want** un formulario de registro de niño con validaciones visuales claras
**So that** tenga una experiencia de usuario moderna

#### Acceptance Criteria

- [ ] Formulario con validaciones en tiempo real (feedback visual inmediato)
- [ ] Selector de fecha nativo mejorado con restricciones de edad (2-18 años)
- [ ] Selector de género con cards visuales (niño/niña)
- [ ] Preview de datos antes de guardar
- [ ] Animaciones de transición suaves
- [ ] Diseño responsive para web con layout de dos columnas
- [ ] Mensajes de error descriptivos y amigables
- [ ] Loading state durante el guardado

---

### US-004: Refactorizar Módulo de Resultados

**As a** padre/madre
**I want** visualizar los resultados de las evaluaciones de manera clara con indicadores visuales de riesgo
**So that** pueda entender fácilmente el estado de salud de mi hijo

#### Acceptance Criteria

- [ ] Cards con animaciones de entrada usando react-native-reanimated
- [ ] Visualización de probabilidad con gauge/gráfico circular animado
- [ ] Colores según nivel de riesgo: very_low (verde), low (verde claro), medium (amarillo), high (rojo)
- [ ] Iconos descriptivos según el nivel de riesgo
- [ ] Badge visible para modo simulación
- [ ] Disclaimer ético visible sobre evaluación preventiva
- [ ] Botón para compartir resultado (generar imagen/PDF)
- [ ] Recomendaciones según nivel de riesgo
- [ ] Diseño consistente mobile y web

---

### US-005: Rediseñar pantalla principal de Configuraciones

**As a** usuario
**I want** una pantalla de configuraciones con diseño profesional organizada en secciones claras
**So that** pueda navegar fácilmente las opciones disponibles

#### Acceptance Criteria

- [ ] Layout profesional manteniendo estilo de otros módulos
- [ ] Secciones visibles: Cuenta, Seguridad, Recursos, Acerca de
- [ ] Cards con iconos de Ionicons consistentes con el resto de la app
- [ ] Header con información del usuario (avatar, nombre, email, rol)
- [ ] Navegación clara a cada subsección
- [ ] Botón de cerrar sesión prominente pero con confirmación
- [ ] Diseño responsive para web
- [ ] Transiciones suaves entre secciones

---

### US-006: Refactorizar Editar Nombre de Usuario

**As a** usuario
**I want** editar mi nombre y apellido con una interfaz moderna
**So that** tenga feedback visual del guardado

#### Acceptance Criteria

- [ ] Modal/Vista con diseño moderno y limpio
- [ ] Campos de nombre y apellido con validación en tiempo real
- [ ] Feedback visual de caracteres mínimos/máximos
- [ ] Botón de guardar deshabilitado si no hay cambios
- [ ] Loading spinner durante el guardado
- [ ] Mensaje de éxito/error con toast notification
- [ ] Animación de cierre del modal suave

---

### US-007: Refactorizar Cambiar Contraseña

**As a** usuario
**I want** cambiar mi contraseña con validaciones de seguridad visuales
**So that** tenga confirmación segura del cambio

#### Acceptance Criteria

- [ ] Campos: contraseña actual, nueva contraseña, confirmar contraseña
- [ ] Indicador visual de fortaleza de contraseña (débil/media/fuerte)
- [ ] Validación de coincidencia de contraseñas en tiempo real
- [ ] Requisitos de contraseña visibles (mínimo 8 caracteres)
- [ ] Opción de mostrar/ocultar contraseña
- [ ] Mensaje de error si contraseña actual es incorrecta
- [ ] Confirmación de éxito con logout opcional

---

### US-008: Refactorizar sección Recursos

**As a** usuario
**I want** acceder a recursos educativos sobre anemia
**So that** tenga un diseño accesible y atractivo

#### Acceptance Criteria

- [ ] Diseño con cards accesibles y legibles
- [ ] Sección de información sobre anemia con iconos descriptivos
- [ ] Links a recursos externos se abren en navegador
- [ ] FAQ interactivo con acordeones expandibles
- [ ] Disclaimer profesional sobre consulta médica
- [ ] Diseño responsive para web con sidebar opcional
- [ ] Carga lazy de contenido si es necesario

---

### US-009: Verificar modelo User para gestión de permisos

**As a** desarrollador
**I want** verificar que el modelo User tiene todos los campos necesarios
**So that** la gestión completa de usuarios por admin funcione correctamente

#### Acceptance Criteria

- [ ] Modelo User tiene campos: id, email, password_hash, first_name, last_name, role, is_active, consent_given, consent_date, created_at, updated_at, deleted_at
- [ ] Enum UserRole incluye: parent, health_tech, nutritionist, researcher, admin
- [ ] Campo is_active permite desactivar usuarios sin eliminarlos
- [ ] Campo deleted_at permite soft delete
- [ ] Índices de base de datos optimizados para búsquedas por email y role

---

### US-010: Verificar API de gestión de usuarios (Admin)

**As a** desarrollador
**I want** verificar que la API de admin tiene todos los endpoints CRUD necesarios
**So that** la gestión de usuarios funcione correctamente

#### Acceptance Criteria

- [ ] Endpoint POST /api/v1/admin/users crea usuarios técnicos
- [ ] Endpoint GET /api/v1/admin/users lista usuarios con paginación y filtros
- [ ] Endpoint GET /api/v1/admin/users/{id} obtiene detalle de usuario
- [ ] Endpoint PUT /api/v1/admin/users/{id} actualiza usuario
- [ ] Endpoint DELETE /api/v1/admin/users/{id} realiza soft delete
- [ ] Todos los endpoints requieren rol admin
- [ ] Respuestas incluyen todos los campos necesarios para el frontend
- [ ] Filtros funcionan: role, is_active, include_deleted, search

---

### US-011: Crear vista web de listado de usuarios (Admin)

**As a** administrador
**I want** ver una lista de todos los usuarios del sistema con opciones de filtrado y búsqueda
**So that** pueda gestionar los usuarios (solo disponible en web)

#### Acceptance Criteria

- [ ] Vista solo visible para usuarios con rol admin
- [ ] Vista solo disponible en modo web (no mobile)
- [ ] Tabla con columnas: nombre, email, rol, estado, fecha creación
- [ ] Paginación funcional con controles de página
- [ ] Campo de búsqueda por nombre o email
- [ ] Filtros por rol y estado (activo/inactivo)
- [ ] Toggle para mostrar/ocultar usuarios eliminados
- [ ] Badges de colores para cada rol
- [ ] Indicador visual de estado activo/inactivo
- [ ] Acciones rápidas: ver, editar, eliminar en cada fila

---

### US-012: Crear formulario de creación de usuario (Admin)

**As a** administrador
**I want** crear nuevos usuarios técnicos asignando rol y credenciales
**So that** pueda agregar personal al sistema

#### Acceptance Criteria

- [ ] Modal o vista dedicada para crear usuario
- [ ] Campos: email, contraseña, nombre, apellido, rol
- [ ] Selector de rol con opciones: health_tech, nutritionist, researcher, admin
- [ ] Validaciones en tiempo real (email válido, contraseña segura)
- [ ] Generador de contraseña temporal opcional
- [ ] Confirmación antes de crear
- [ ] Mensaje de éxito con opción de crear otro usuario
- [ ] Actualización automática de la lista tras crear

---

### US-013: Crear vista de detalle de usuario (Admin)

**As a** administrador
**I want** ver la información completa de un usuario incluyendo su historial de actividad
**So that** pueda gestionar usuarios de manera informada

#### Acceptance Criteria

- [ ] Vista con información completa: nombre, email, rol, estado, fechas
- [ ] Sección de historial de actividad (audit logs) del usuario
- [ ] Información de último acceso si está disponible
- [ ] Botones de acción: editar, desactivar/activar, eliminar
- [ ] Breadcrumb de navegación
- [ ] Diseño consistente con el resto del panel admin

---

### US-014: Implementar edición de usuario (Admin)

**As a** administrador
**I want** editar la información de usuarios existentes incluyendo cambio de rol
**So that** pueda mantener los datos actualizados

#### Acceptance Criteria

- [ ] Modal o vista para editar datos del usuario
- [ ] Campos editables: nombre, apellido, email, rol, estado activo
- [ ] Confirmación para cambio de rol
- [ ] No permitir desactivar la propia cuenta del admin
- [ ] Validación de email único (excluyendo el actual)
- [ ] Guardado con feedback visual
- [ ] Actualización de la lista tras editar

---

### US-015: Implementar eliminación de usuario (Admin)

**As a** administrador
**I want** eliminar usuarios con soft delete y confirmación de seguridad
**So that** pueda remover usuarios de manera segura

#### Acceptance Criteria

- [ ] Modal de confirmación antes de eliminar
- [ ] No permitir eliminar la propia cuenta del admin
- [ ] Soft delete (marcar deleted_at, desactivar usuario)
- [ ] Mensaje de éxito tras eliminar
- [ ] Usuario eliminado aparece en lista solo con filtro include_deleted
- [ ] Opción de restaurar usuario eliminado (opcional, post-MVP)

---

### US-016: Tests para módulo de usuarios

**As a** desarrollador
**I want** tests completos para el módulo de gestión de usuarios
**So that** garantice la calidad del código

#### Acceptance Criteria

- [ ] Tests unitarios backend para endpoints de admin/users
- [ ] Tests de permisos: verificar que solo admin puede acceder
- [ ] Tests de validaciones: email duplicado, auto-eliminación bloqueada
- [ ] Tests de soft delete y restauración
- [ ] Tests de filtros y paginación
- [ ] Cobertura mínima 80% para el módulo

---

### US-017: Crear modelo EducationalContent en base de datos

**As a** desarrollador
**I want** crear el modelo SQLAlchemy para el contenido educativo
**So that** pueda almacenar información educativa

#### Acceptance Criteria

- [ ] Modelo EducationalContent con campos: id (UUID), title, content, category, media_type, media_url, display_order, is_published, created_by, created_at, updated_at
- [ ] Enum ContentCategory: anemia, nutrition, prevention, symptoms, general
- [ ] Enum MediaType: text, video, image, link
- [ ] Relación con User (created_by)
- [ ] Campos content soporta markdown/HTML
- [ ] Validaciones de modelo apropiadas

---

### US-018: Migración Alembic para EducationalContent

**As a** desarrollador
**I want** crear la migración de base de datos para la tabla de contenido educativo
**So that** pueda desplegar el módulo de educación

#### Acceptance Criteria

- [ ] Migración Alembic crea tabla educational_contents
- [ ] Índices para category e is_published para consultas rápidas
- [ ] Índice para display_order para ordenamiento
- [ ] Foreign key a users para created_by
- [ ] Migración reversible (downgrade funcional)
- [ ] Seeds opcionales con contenido inicial sobre anemia

---

### US-019: Crear API CRUD de Educación

**As a** desarrollador
**I want** crear los endpoints REST para gestionar contenido educativo
**So that** el frontend pueda consumir y gestionar la información

#### Acceptance Criteria

- [ ] GET /api/v1/education - Lista contenido publicado (acceso: todos los usuarios autenticados)
- [ ] GET /api/v1/education/{id} - Detalle de contenido (acceso: todos los usuarios autenticados)
- [ ] GET /api/v1/education/categories - Lista categorías disponibles
- [ ] POST /api/v1/education - Crear contenido (solo admin)
- [ ] PUT /api/v1/education/{id} - Actualizar contenido (solo admin)
- [ ] DELETE /api/v1/education/{id} - Eliminar contenido (solo admin)
- [ ] PUT /api/v1/education/reorder - Reordenar contenido (solo admin)
- [ ] Filtros por category y search en listado
- [ ] Paginación en listado

---

### US-020: Crear vista de Educación para Padres (Mobile + Web)

**As a** padre/madre
**I want** acceder a contenido educativo sobre anemia infantil
**So that** tenga un diseño atractivo y fácil de leer

#### Acceptance Criteria

- [ ] Vista accesible desde el menú principal o perfil
- [ ] Diseño con cards de contenido atractivas
- [ ] Categorías con iconos descriptivos (tabs o filtros)
- [ ] Soporte para contenido con video (reproductor embebido)
- [ ] Soporte para contenido con imágenes (galería/lightbox)
- [ ] Soporte para links externos (se abren en navegador)
- [ ] Búsqueda de contenido
- [ ] Pull-to-refresh en mobile
- [ ] Diseño responsive para web
- [ ] Loading skeletons mientras carga
- [ ] Empty state si no hay contenido

---

### US-021: Crear panel de gestión de Educación (Admin Web)

**As a** administrador
**I want** gestionar el contenido educativo con un editor completo
**So that** pueda mantener actualizada la información (solo web)

#### Acceptance Criteria

- [ ] Vista solo para admin en modo web
- [ ] Lista de todo el contenido (publicado y no publicado)
- [ ] CRUD completo: crear, editar, eliminar contenido
- [ ] Editor de texto para contenido (soporta markdown básico)
- [ ] Selector de categoría y tipo de media
- [ ] Campo para URL de video/imagen/link
- [ ] Toggle de publicado/borrador
- [ ] Drag and drop para reordenar contenido (opcional)
- [ ] Preview del contenido antes de publicar
- [ ] Confirmación antes de eliminar

---

### US-022: Tests para módulo de Educación

**As a** desarrollador
**I want** tests completos para el módulo de educación
**So that** garantice la calidad del código

#### Acceptance Criteria

- [ ] Tests unitarios backend para endpoints de education
- [ ] Tests de permisos: parent puede leer, solo admin puede crear/editar/eliminar
- [ ] Tests de filtros y paginación
- [ ] Tests de validación de datos
- [ ] Cobertura mínima 80% para el módulo

---

### US-023: Historial de evaluaciones por niño (HU-14)

**As a** padre/madre
**I want** ver el historial completo de evaluaciones de un niño específico con gráficos de evolución
**So that** pueda hacer seguimiento temporal de su salud

#### Acceptance Criteria

- [ ] Vista accesible desde el detalle del niño
- [ ] Lista cronológica de todas las evaluaciones del niño
- [ ] Gráfico de línea mostrando evolución de probabilidad en el tiempo
- [ ] Diferenciación visual entre evaluaciones reales y simulaciones
- [ ] Filtros por rango de fechas
- [ ] Detalle de cada evaluación al hacer tap/click
- [ ] Exportación del historial a PDF con gráfico incluido
- [ ] Empty state si el niño no tiene evaluaciones

---

### US-024: Información educativa dinámica (HU-13)

**As a** usuario
**I want** ver información educativa dinámica cargada desde el backend
**So that** tenga contenido actualizado en lugar de estático

#### Acceptance Criteria

- [ ] Sección "Acerca del Método" carga contenido desde API
- [ ] FAQ dinámico con preguntas/respuestas desde backend
- [ ] Fallback a contenido estático si API no disponible
- [ ] Cache local del contenido para modo offline
- [ ] Indicador de última actualización del contenido

---

### US-025: Dashboard de uso para Admin (HU-23)

**As a** administrador
**I want** ver métricas de uso del sistema con gráficos visuales
**So that** pueda monitorear la adopción de la aplicación

#### Acceptance Criteria

- [ ] Vista solo para admin en modo web
- [ ] Métricas anonimizadas de uso
- [ ] Gráfico de evaluaciones por día/semana/mes
- [ ] Distribución de resultados (positivo/negativo)
- [ ] Conteo de usuarios por rol
- [ ] Conteo de niños registrados
- [ ] Filtros por rango de fechas
- [ ] Exportación de métricas a CSV (opcional)

---

## Quality Gates

These commands must pass for every user story:

- `npm run typecheck` - Type checking
- `npm run lint` - Linting
- `npm run test` - Unit tests (frontend)
- `cd api && pytest` - Unit tests (backend)
- `cd api && ruff check .` - Python linting

---

## Design Guidelines

- **Primary Color**: #2B8B7B
- **Primary Hover**: #247A6B
- **Primary Light**: #B8E0D4
- **Background**: #E8F5F0
- **Style**: Minimalista, profesional, limpio
- **Icons**: Ionicons (consistente en toda la app)
- **Animations**: React Native Reanimated para transiciones suaves
