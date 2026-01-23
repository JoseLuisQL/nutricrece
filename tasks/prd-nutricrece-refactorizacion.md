# PRD: NutriCrece - Refactorizacion UI y Nuevas Funcionalidades

## Overview

Refactorizacion integral de la interfaz de usuario de NutriCrece (movil y web) para lograr un diseno profesional, elegante y minimalista siguiendo ISO 25010 y buenas practicas de React Native/React. Incluye implementacion de nuevos modulos: gestion de usuarios/roles (web admin), gestion de modelos de IA, y funcionalidad offline completa con sincronizacion inteligente.

## Goals

- Refactorizar todos los modulos UI para lograr consistencia visual profesional entre movil y web
- Implementar saludo personalizado con apellido del usuario logueado
- Crear modulo completo de gestion de usuarios y roles (solo admin)
- Implementar gestion de modelos de IA con soporte multi-formato (ONNX, TFLite, Keras, SavedModel)
- Desarrollar funcionalidad offline robusta con cola de sincronizacion y modelo TFLite local
- Cumplir con ISO 25010 en usabilidad y accesibilidad

## Quality Gates

Estos comandos deben pasar para cada user story:
- `npm run typecheck` - Verificacion de tipos TypeScript
- `npm run lint` - Linting frontend
- `cd api && ruff check .` - Linting Python
- `cd api && pytest` - Tests backend

## User Stories

### Epica 1: Refactorizacion UI - Modulo Home

#### US-001: Refactorizar pantalla de inicio con saludo personalizado
**Descripcion:** Como usuario, quiero ver un saludo elegante con mi apellido "Hola, Familia [Apellido]!" para sentir una experiencia personalizada.

**Acceptance Criteria:**
- [ ] Obtener `last_name` del usuario logueado desde el store/API
- [ ] Mostrar "Hola, Familia [Apellido]!" con tipografia profesional
- [ ] Diseno limpio y minimalista con espaciado adecuado
- [ ] Funciona en version movil y web
- [ ] Cards de acciones principales bien ordenadas y con iconos consistentes

#### US-002: Redisenar cards de acciones principales en Home
**Descripcion:** Como usuario, quiero ver las acciones principales (Registrar Nino, Nuevo Estudio, etc.) de forma ordenada y profesional.

**Acceptance Criteria:**
- [ ] Cards con sombras sutiles y bordes redondeados consistentes
- [ ] Iconos uniformes y bien alineados
- [ ] Espaciado consistente entre elementos
- [ ] Responsive para movil y web
- [ ] Animaciones suaves al interactuar

---

### Epica 2: Refactorizacion UI - Modulo Mis Ninos

#### US-003: Redisenar listado de ninos registrados
**Descripcion:** Como usuario, quiero ver la lista de mis ninos de forma ordenada y profesional.

**Acceptance Criteria:**
- [ ] Cards de ninos con layout consistente (icono genero, nombre, edad)
- [ ] Indicadores de genero claros y elegantes
- [ ] Espaciado uniforme entre cards
- [ ] Eliminar funciones innecesarias del componente
- [ ] Funciona en version movil y web

#### US-004: Mejorar header y contador de ninos
**Descripcion:** Como usuario, quiero ver claramente cuantos ninos tengo registrados con un diseno limpio.

**Acceptance Criteria:**
- [ ] Header "Mis Ninos" con contador elegante
- [ ] Boton "+" para agregar nino bien posicionado
- [ ] Tipografia jerarquica clara
- [ ] Consistente entre movil y web

---

### Epica 3: Refactorizacion UI - Modulo Resultados/Historial

#### US-005: Redisenar vista de historial de evaluaciones
**Descripcion:** Como usuario, quiero ver el historial de evaluaciones de forma compacta, ordenada y profesional.

**Acceptance Criteria:**
- [ ] Cards de evaluacion compactas con informacion esencial
- [ ] Indicadores de riesgo (Alto/Medio/Bajo) con colores claros
- [ ] Porcentaje de probabilidad bien visible
- [ ] Fecha formateada correctamente
- [ ] Scroll suave y eficiente

#### US-006: Corregir grafico de tendencia de probabilidad
**Descripcion:** Como usuario, quiero ver el grafico de tendencia sin elementos superpuestos y bien ordenado.

**Acceptance Criteria:**
- [ ] Titulo "Tendencia de Probabilidad" sin superposicion
- [ ] Leyenda de colores clara y bien posicionada
- [ ] Ejes con labels legibles
- [ ] Puntos de datos con tooltips informativos
- [ ] Responsive para diferentes tamanos de pantalla

#### US-007: Mejorar filtros de evaluaciones
**Descripcion:** Como usuario, quiero filtrar evaluaciones por nino de forma facil e intuitiva.

**Acceptance Criteria:**
- [ ] Chips de filtro bien espaciados y scrolleables
- [ ] Estado activo claramente visible
- [ ] Filtro "Todos" siempre disponible
- [ ] Actualizacion de lista fluida al cambiar filtro
- [ ] Cumple ISO 25010 en usabilidad

#### US-008: Redisenar estadisticas resumidas
**Descripcion:** Como usuario, quiero ver el resumen de evaluaciones (Total, Bajo, Medio, Alto) de forma clara.

**Acceptance Criteria:**
- [ ] Cards de estadisticas con numeros prominentes
- [ ] Colores semanticos (verde=bajo, amarillo=medio, rojo=alto)
- [ ] Layout horizontal bien distribuido
- [ ] Consistente entre movil y web

---

### Epica 4: Refactorizacion UI - Modulo Evaluaciones

#### US-009: Redisenar vista principal de nueva evaluacion
**Descripcion:** Como usuario, quiero ver la pantalla de nueva evaluacion con diseno moderno, limpio y minimalista.

**Acceptance Criteria:**
- [ ] Eliminar boton "volver" innecesario de vista principal
- [ ] Icono de ojo centrado y elegante
- [ ] Texto descriptivo conciso y claro
- [ ] Boton "COMENZAR EVALUACION" prominente
- [ ] Seccion "Como funciona?" bien estructurada
- [ ] Funciona en movil y web

#### US-010: Agregar busqueda en tiempo real en seleccion de nino
**Descripcion:** Como usuario, quiero buscar rapidamente entre mis ninos al seleccionar uno para evaluar.

**Acceptance Criteria:**
- [ ] Campo de busqueda profesional en la parte superior
- [ ] Busqueda en tiempo real (debounce 300ms)
- [ ] Filtra por nombre del nino
- [ ] Mensaje cuando no hay resultados
- [ ] Funciona en movil y web

#### US-011: Agregar boton crear nuevo nino en seleccion (movil)
**Descripcion:** Como usuario movil, quiero poder crear un nuevo nino directamente desde la pantalla de seleccion.

**Acceptance Criteria:**
- [ ] Boton "Agregar Nino" visible en version movil
- [ ] Navega al flujo de registro de nino
- [ ] Estilo consistente con el resto de la UI
- [ ] Posicionado de forma intuitiva

---

### Epica 5: Refactorizacion UI - Modulo Configuracion

#### US-012: Redisenar vista principal de configuracion
**Descripcion:** Como usuario, quiero ver mis opciones de configuracion de forma organizada, elegante y compacta.

**Acceptance Criteria:**
- [ ] Secciones agrupadas logicamente (Cuenta, Recursos, etc.)
- [ ] Cards de opciones con iconos consistentes
- [ ] Avatar de usuario bien posicionado
- [ ] Espaciado uniforme y minimalista
- [ ] Funciona en movil y web

#### US-013: Corregir carga de datos en Editar Nombre
**Descripcion:** Como usuario, quiero que mis datos actuales se carguen al entrar a Editar Nombre.

**Acceptance Criteria:**
- [ ] Campos pre-poblados con nombre y apellido actual
- [ ] Loading state mientras carga datos
- [ ] Manejo de errores si falla la carga
- [ ] Funciona en movil y web

#### US-014: Refactorizar vista Cambiar Contrasena
**Descripcion:** Como usuario, quiero cambiar mi contrasena con un formulario profesional y claro.

**Acceptance Criteria:**
- [ ] Campos: contrasena actual, nueva, confirmar nueva
- [ ] Validacion en tiempo real
- [ ] Indicador de fortaleza de contrasena
- [ ] Mensajes de error claros
- [ ] Funciona en movil y web

#### US-015: Redisenar vista Informacion sobre Anemia
**Descripcion:** Como usuario, quiero leer informacion sobre anemia en un formato atractivo y bien organizado.

**Acceptance Criteria:**
- [ ] Contenido estructurado con secciones claras
- [ ] Tipografia legible con jerarquia visual
- [ ] Imagenes/iconos ilustrativos si aplica
- [ ] Scroll suave en contenido largo
- [ ] Diseno profesional especialmente en movil

---

### Epica 6: Modulo Gestion de Usuarios (Web Admin)

#### US-016: Crear modelo y migracion para permisos de roles
**Descripcion:** Como sistema, necesito almacenar los permisos fijos por rol en la base de datos.

**Acceptance Criteria:**
- [ ] Tabla `role_permissions` con permisos por rol
- [ ] Permisos: manage_users, manage_children, manage_evaluations, manage_models, view_reports, admin_settings
- [ ] Migracion Alembic creada y aplicable
- [ ] Roles existentes tienen permisos asignados por defecto

#### US-017: Crear endpoints API para gestion de usuarios
**Descripcion:** Como admin, necesito endpoints para listar, crear, editar y gestionar usuarios.

**Acceptance Criteria:**
- [ ] GET /api/v1/admin/users - Listar usuarios con paginacion y filtros
- [ ] POST /api/v1/admin/users - Crear usuario
- [ ] GET /api/v1/admin/users/{id} - Detalle de usuario
- [ ] PUT /api/v1/admin/users/{id} - Editar usuario
- [ ] DELETE /api/v1/admin/users/{id} - Soft delete usuario
- [ ] PUT /api/v1/admin/users/{id}/role - Cambiar rol
- [ ] Solo accesible para usuarios con rol admin

#### US-018: Crear vista web de listado de usuarios
**Descripcion:** Como admin, quiero ver la lista de usuarios tecnicos y nutricionistas en tablas separadas.

**Acceptance Criteria:**
- [ ] Tabla "Usuarios Tecnicos" con columnas: Nombre, Rol, Ultimo Acceso, Rol (dropdown), Acciones
- [ ] Tabla "Nutricionistas" con mismas columnas
- [ ] Boton "+ Crear Nuevo Usuario"
- [ ] Boton "Editar" por cada fila
- [ ] Paginacion si hay muchos usuarios
- [ ] Solo visible para admin

#### US-019: Crear formulario de creacion/edicion de usuario
**Descripcion:** Como admin, quiero crear y editar usuarios desde un formulario profesional.

**Acceptance Criteria:**
- [ ] Modal o vista con campos: nombre, email, rol, contrasena (solo creacion)
- [ ] Validacion de campos
- [ ] Selector de rol con opciones disponibles
- [ ] Feedback de exito/error
- [ ] Funciona para crear y editar

#### US-020: Implementar cambio de rol inline
**Descripcion:** Como admin, quiero cambiar el rol de un usuario directamente desde la tabla.

**Acceptance Criteria:**
- [ ] Dropdown de rol funcional en cada fila
- [ ] Cambio se guarda automaticamente
- [ ] Confirmacion visual del cambio
- [ ] No permite cambiar rol de otros admins (proteccion)

---

### Epica 7: Modulo Gestion de Modelos de IA (Admin)

#### US-021: Crear modelo y migracion para modelos de IA
**Descripcion:** Como sistema, necesito almacenar la configuracion de modelos de IA.

**Acceptance Criteria:**
- [ ] Tabla `ml_models` con campos: id, name, format (onnx/tflite/keras/savedmodel), file_path, config_json, is_active, is_mobile_offline, created_at, updated_at
- [ ] Solo un modelo puede estar activo para servidor
- [ ] Solo un modelo puede estar activo para mobile offline
- [ ] Migracion Alembic creada

#### US-022: Crear endpoints API para gestion de modelos
**Descripcion:** Como admin, necesito endpoints para gestionar modelos de IA.

**Acceptance Criteria:**
- [ ] GET /api/v1/admin/models - Listar modelos
- [ ] POST /api/v1/admin/models - Crear/subir modelo
- [ ] PUT /api/v1/admin/models/{id} - Editar configuracion
- [ ] DELETE /api/v1/admin/models/{id} - Eliminar modelo
- [ ] PUT /api/v1/admin/models/{id}/activate - Activar modelo servidor
- [ ] PUT /api/v1/admin/models/{id}/activate-mobile - Activar modelo mobile offline
- [ ] POST /api/v1/admin/models/{id}/test - Testear modelo con imagen
- [ ] Solo accesible para admin

#### US-023: Crear vista web de gestion de modelos
**Descripcion:** Como admin, quiero ver y gestionar mis modelos de IA desde el panel web.

**Acceptance Criteria:**
- [ ] Lista de modelos con: nombre, formato, estado (activo/inactivo), tipo (servidor/mobile)
- [ ] Indicador visual de modelo activo
- [ ] Boton "Subir Nuevo Modelo"
- [ ] Acciones: Editar, Activar, Testear, Eliminar
- [ ] Solo visible para admin

#### US-024: Crear formulario de subida de modelo
**Descripcion:** Como admin, quiero subir nuevos modelos de IA con su configuracion.

**Acceptance Criteria:**
- [ ] Campos: nombre, formato (selector), archivo del modelo, configuracion JSON
- [ ] Validacion de formato de archivo segun tipo seleccionado
- [ ] Progress bar durante subida
- [ ] Checkbox para marcar como modelo mobile offline (solo TFLite)
- [ ] Feedback de exito/error

#### US-025: Implementar testeo de modelo desde panel
**Descripcion:** Como admin, quiero probar un modelo subiendo una imagen y viendo el resultado.

**Acceptance Criteria:**
- [ ] Boton "Testear" abre modal
- [ ] Permite subir imagen de prueba
- [ ] Muestra resultado: prediccion, confianza, tiempo de inferencia
- [ ] Compara con modelo activo actual si es diferente
- [ ] Manejo de errores claro

---

### Epica 8: Funcionalidad Offline - Deteccion y Estado

#### US-026: Implementar detector de estado de conexion
**Descripcion:** Como usuario movil, quiero que la app detecte automaticamente cuando pierdo conexion.

**Acceptance Criteria:**
- [ ] Hook `useNetworkStatus` que monitorea conectividad
- [ ] Detecta conexion a internet y conexion al servidor API
- [ ] Actualiza estado en tiempo real
- [ ] Funciona en background

#### US-027: Mostrar banner de estado offline
**Descripcion:** Como usuario, quiero ver un banner elegante cuando pierdo conexion.

**Acceptance Criteria:**
- [ ] Banner aparece al perder conexion
- [ ] Mensaje claro: "Sin conexion a internet" o "Sin conexion al servidor"
- [ ] Diseno elegante y no intrusivo
- [ ] Desaparece automaticamente al recuperar conexion
- [ ] Animacion suave de entrada/salida

#### US-028: Mantener sesion activa en modo offline
**Descripcion:** Como usuario logueado, quiero seguir usando la app offline si no cierro sesion.

**Acceptance Criteria:**
- [ ] Datos de sesion persisten localmente (SecureStore)
- [ ] Al abrir app sin conexion, mantiene sesion si no expiro
- [ ] Si intenta login sin conexion, muestra mensaje apropiado
- [ ] Al cerrar sesion, requiere conexion para nuevo login

---

### Epica 9: Funcionalidad Offline - Cache de Datos

#### US-029: Implementar cache local de datos cargados
**Descripcion:** Como usuario, quiero que los datos que ya cargue esten disponibles offline.

**Acceptance Criteria:**
- [ ] Cache de lista de ninos en AsyncStorage/MMKV
- [ ] Cache de historial de evaluaciones
- [ ] Cache de datos de perfil de usuario
- [ ] Datos se actualizan cuando hay conexion
- [ ] Indicador visual cuando se muestran datos cacheados

#### US-030: Manejar intentos de actualizacion offline
**Descripcion:** Como usuario offline, quiero un mensaje claro si intento refrescar datos.

**Acceptance Criteria:**
- [ ] Pull-to-refresh muestra toast "Sin conexion, mostrando datos guardados"
- [ ] No muestra error generico, mensaje amigable
- [ ] Sugiere reintentar cuando haya conexion

---

### Epica 10: Funcionalidad Offline - Cola de Sincronizacion

#### US-031: Crear sistema de cola para capturas pendientes
**Descripcion:** Como sistema, necesito almacenar capturas de evaluacion cuando no hay conexion.

**Acceptance Criteria:**
- [ ] Modelo local para cola: id, child_id, image_base64, created_at, status
- [ ] Almacenamiento en AsyncStorage/SQLite local
- [ ] Maximo de items en cola configurable
- [ ] Metadatos de cada captura preservados

#### US-032: Implementar flujo de captura offline con confirmacion
**Descripcion:** Como usuario offline, quiero confirmar si deseo guardar la captura en cola.

**Acceptance Criteria:**
- [ ] Al capturar imagen sin conexion, mostrar dialogo elegante
- [ ] Mensaje: "Sin conexion. La captura se guardara localmente y se procesara cuando se restablezca la conexion."
- [ ] Botones: "Aceptar" (guarda en cola) y "Cancelar" (descarta)
- [ ] Si acepta, confirmar que se guardo exitosamente
- [ ] Si cancela, volver a camara sin guardar

#### US-033: Crear vista de cola de sincronizacion pendiente
**Descripcion:** Como usuario, quiero ver cuantas capturas tengo pendientes de sincronizar.

**Acceptance Criteria:**
- [ ] Indicador en Home o Configuracion con numero de pendientes
- [ ] Vista detallada con lista de capturas en cola
- [ ] Muestra: miniatura, nino, fecha de captura
- [ ] Opcion de eliminar items de la cola

#### US-034: Implementar sincronizacion automatica al recuperar conexion
**Descripcion:** Como sistema, necesito procesar la cola automaticamente cuando hay conexion.

**Acceptance Criteria:**
- [ ] Detectar cuando se recupera conexion
- [ ] Verificar configuracion admin (auto vs manual)
- [ ] Si es auto: procesar cola en background
- [ ] Notificar progreso y resultados al usuario
- [ ] Manejar errores individuales sin detener cola

#### US-035: Crear configuracion admin para modo sincronizacion
**Descripcion:** Como admin, quiero configurar si la sincronizacion es automatica o manual para los usuarios.

**Acceptance Criteria:**
- [ ] Opcion en Configuracion del Sistema (web admin)
- [ ] Toggle: "Sincronizacion automatica de capturas offline"
- [ ] Si desactivado, usuarios deben sincronizar manualmente
- [ ] Configuracion se aplica a todos los usuarios no-admin

#### US-036: Implementar sincronizacion manual desde app
**Descripcion:** Como usuario con sync manual, quiero poder sincronizar mi cola cuando yo decida.

**Acceptance Criteria:**
- [ ] Boton "Sincronizar Ahora" en vista de cola
- [ ] Solo visible si hay items pendientes y hay conexion
- [ ] Progress bar durante sincronizacion
- [ ] Resumen al finalizar: exitosos, fallidos

---

### Epica 11: Funcionalidad Offline - Modelo TFLite Local

#### US-037: Implementar descarga de modelo TFLite para offline
**Descripcion:** Como usuario movil, quiero descargar el modelo TFLite para evaluaciones sin conexion.

**Acceptance Criteria:**
- [ ] Endpoint GET /api/v1/models/mobile-offline para descargar modelo activo
- [ ] App detecta si hay modelo mobile configurado
- [ ] Descarga modelo cuando hay WiFi disponible
- [ ] Almacena modelo en filesystem local
- [ ] Indicador de modelo descargado en Configuracion

#### US-038: Integrar inferencia TFLite en app movil
**Descripcion:** Como sistema movil, necesito ejecutar inferencia con modelo TFLite local.

**Acceptance Criteria:**
- [ ] Usar react-native-tflite o similar para inferencia
- [ ] Cargar modelo desde filesystem local
- [ ] Preprocesar imagen segun configuracion del modelo
- [ ] Ejecutar inferencia y obtener resultado
- [ ] Mismo formato de resultado que API servidor

#### US-039: Implementar fallback automatico a modelo local
**Descripcion:** Como usuario sin conexion, quiero que la evaluacion use el modelo local automaticamente.

**Acceptance Criteria:**
- [ ] Si no hay conexion y hay modelo local, usar TFLite
- [ ] Resultado marcado como `processed_locally: true`
- [ ] Si no hay modelo local, ofrecer guardar en cola
- [ ] Transicion transparente para el usuario
- [ ] Mostrar indicador sutil de "Procesado localmente"

#### US-040: Sincronizar resultados locales con servidor
**Descripcion:** Como sistema, necesito enviar al servidor las evaluaciones procesadas localmente.

**Acceptance Criteria:**
- [ ] Al recuperar conexion, enviar resultados locales
- [ ] Servidor almacena con flag `processed_offline: true`
- [ ] Opcionalmente re-procesar con modelo servidor para comparar
- [ ] Mantener historial consistente entre local y servidor

---

### Epica 12: Configuracion del Sistema (Admin)

#### US-041: Agregar seccion Gestion de Modelos en Configuracion web
**Descripcion:** Como admin, quiero acceder a la gestion de modelos desde Configuracion del Sistema.

**Acceptance Criteria:**
- [ ] Nueva seccion "Modelos de IA" en Configuracion del Sistema
- [ ] Link a vista completa de gestion de modelos
- [ ] Resumen: modelo activo servidor, modelo activo mobile
- [ ] Solo visible para admin

#### US-042: Agregar configuracion de sincronizacion offline
**Descripcion:** Como admin, quiero configurar el comportamiento de sincronizacion offline.

**Acceptance Criteria:**
- [ ] Toggle "Sincronizacion automatica" en Configuracion del Sistema
- [ ] Descripcion clara de cada opcion
- [ ] Cambio se aplica inmediatamente
- [ ] Solo visible para admin

---

## Functional Requirements

- FR-1: El sistema debe mostrar el apellido del usuario logueado en el saludo del Home
- FR-2: Todos los modulos UI deben ser consistentes entre version movil y web
- FR-3: Solo usuarios con rol admin pueden acceder a gestion de usuarios y modelos
- FR-4: El sistema debe soportar modelos en formatos: ONNX, TFLite, Keras, SavedModel
- FR-5: Solo un modelo puede estar activo para servidor y uno para mobile offline
- FR-6: La app movil debe detectar estado de conexion en tiempo real
- FR-7: Las capturas offline deben guardarse en cola con confirmacion del usuario
- FR-8: La sincronizacion puede ser automatica o manual segun configuracion admin
- FR-9: El modelo TFLite debe descargarse automaticamente cuando hay WiFi
- FR-10: La sesion debe mantenerse activa offline si el usuario no cierra sesion
- FR-11: Todos los componentes UI deben cumplir con ISO 25010 en usabilidad

## Non-Goals (Out of Scope)

- Permisos editables por admin (se usan permisos fijos por rol)
- Deteccion automatica de tema del sistema (dark mode)
- Notificaciones push
- Modelo CoreML para iOS especifico
- Comparacion lado a lado de multiples modelos
- Exportacion de datos a formatos externos
- Multi-idioma (solo espanol por ahora)

## Technical Considerations

- Usar MMKV o AsyncStorage para cache offline (evaluar performance)
- react-native-tflite para inferencia local en movil
- NetInfo de @react-native-community para deteccion de red
- Considerar limite de tamano para cola offline (ej: 50 capturas max)
- Modelo TFLite debe ser < 50MB para descarga eficiente
- Usar React Query para cache y sincronizacion de datos
- Implementar retry logic con exponential backoff para sincronizacion

## Success Metrics

- Todos los modulos UI pasan revision visual de consistencia
- Tiempo de carga de listas < 500ms
- Sincronizacion offline completa sin perdida de datos
- Inferencia TFLite local < 2 segundos
- 0 errores de TypeScript y linting
- Tests del backend pasan al 100%

## Open Questions

- Cual es el tamano maximo aceptable para el modelo TFLite mobile?
- Se requiere encriptacion adicional para el modelo TFLite almacenado localmente?
- Cuanto tiempo debe mantenerse la sesion offline antes de expirar?
