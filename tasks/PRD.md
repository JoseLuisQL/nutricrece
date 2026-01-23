# PRD: Refactorización UI del Módulo de Configuraciones

## 1. Resumen Ejecutivo

### Objetivo
Refactorizar el diseño visual del módulo de configuraciones (profile) de NutriCrece para lograr consistencia con el diseño profesional establecido en otros módulos de la aplicación, manteniendo la funcionalidad existente sin agregar nuevas características.

### Alcance
- **Móvil (React Native/Expo)**: Prioridad alta - implementar primero
- **Web**: Prioridad media - implementar después siguiendo el mismo patrón

### Tipo de Cambio
Refactorización visual mínima - sin cambios funcionales, solo mejoras de UI/UX.

---

## 2. Contexto y Justificación

### Estado Actual
El módulo de configuraciones (`app/(app)/(tabs)/profile/`) presenta inconsistencias visuales respecto a otros módulos:
- Falta el header curvo verde característico de la app
- Los MenuItems tienen un estilo básico sin el diseño de tarjetas elevadas
- Ausencia de animaciones de entrada (FadeIn, FadeInDown)
- Iconos sin el estilo circular con fondo de color
- Spacing y tipografía no alineados con el sistema de diseño

### Patrones de Diseño Establecidos (Referencia)
Basado en el análisis de `home/index.tsx`, `children/index.tsx`, `evaluations/index.tsx`:

1. **Header Curvo Verde**: Fondo `#2B8B7B` con `borderBottomLeftRadius: 30, borderBottomRightRadius: 30`
2. **Tarjeta Flotante Blanca**: `backgroundColor: white`, `borderRadius: 20`, sombra con `shadowOffset`, `elevation: 8`
3. **Iconos Circulares**: Contenedor circular con fondo de color pastel y icono centrado
4. **Animaciones**: `FadeIn`, `FadeInDown` con delays escalonados (100ms, 200ms, 300ms)
5. **Paleta de Colores**: Primario `#2B8B7B`, fondo claro `#E8F5F0`, textos `#1a1a1a`, secundario `#666`

---

## 3. User Stories

### US-001: Header con Avatar Grande
**Como** usuario de la aplicación  
**Quiero** ver mi información de perfil en un header curvo verde prominente  
**Para** tener una experiencia visual consistente con el resto de la app

**Criterios de Aceptación:**
- [ ] Header curvo verde (`#2B8B7B`) con `borderBottomLeftRadius: 30`
- [ ] Avatar circular grande (80-100px) centrado o alineado
- [ ] Nombre del usuario visible debajo del avatar
- [ ] Badge de rol del usuario (parent, health_tech, etc.)
- [ ] Animación FadeInDown al cargar la pantalla

**Archivos a Modificar:**
- `app/(app)/(tabs)/profile/index.tsx`

---

### US-002: Tarjeta Flotante de Opciones
**Como** usuario  
**Quiero** ver las opciones de configuración en una tarjeta blanca elevada  
**Para** tener consistencia visual con las tarjetas de otros módulos

**Criterios de Aceptación:**
- [ ] Contenedor blanco con `borderRadius: 20` y sombra
- [ ] Separación visual entre secciones (Cuenta, Recursos)
- [ ] Títulos de sección con estilo consistente (`fontSize: 16`, `fontWeight: 600`)
- [ ] Margen negativo para efecto de superposición sobre el header

**Archivos a Modificar:**
- `app/(app)/(tabs)/profile/index.tsx`

---

### US-003: MenuItems con Estilo de Tarjeta
**Como** usuario  
**Quiero** que cada opción del menú tenga iconos circulares con fondo de color  
**Para** una navegación más visual y atractiva

**Criterios de Aceptación:**
- [ ] Cada MenuItem con icono en contenedor circular (40px)
- [ ] Fondo de color pastel para cada icono (variando por ítem)
- [ ] Flecha de navegación (`chevron-right`) alineada a la derecha
- [ ] Efecto hover/press con `opacity: 0.8` o similar
- [ ] Animación FadeInDown con delay escalonado por ítem

**Colores sugeridos para iconos:**
- Editar nombre: `#E8F5F0` (verde claro)
- Cambiar contraseña: `#FFF3E0` (naranja claro)
- Información educativa: `#E3F2FD` (azul claro)
- Términos: `#F3E5F5` (púrpura claro)
- Cerrar sesión: `#FFEBEE` (rojo claro)

**Archivos a Modificar:**
- `app/(app)/(tabs)/profile/index.tsx`

---

### US-004: Animaciones de Entrada
**Como** usuario  
**Quiero** ver animaciones suaves al entrar a la pantalla de configuraciones  
**Para** una experiencia fluida consistente con otros módulos

**Criterios de Aceptación:**
- [ ] Header con animación `FadeIn` (duration: 500ms)
- [ ] Avatar con `FadeInDown` (delay: 100ms)
- [ ] Tarjeta principal con `FadeInDown` (delay: 200ms)
- [ ] Cada MenuItem con `FadeInDown` (delay escalonado: 100ms * index)
- [ ] Usar `react-native-reanimated` (ya instalado en el proyecto)

**Archivos a Modificar:**
- `app/(app)/(tabs)/profile/index.tsx`

---

### US-005: Pantalla Editar Nombre - Consistencia Visual
**Como** usuario  
**Quiero** que la pantalla de editar nombre siga el mismo patrón de diseño  
**Para** una experiencia consistente en todo el módulo

**Criterios de Aceptación:**
- [ ] Header curvo verde con título "Editar Nombre"
- [ ] Formulario en tarjeta blanca flotante
- [ ] Input con estilo consistente (`borderRadius: 12`, borde sutil)
- [ ] Botón guardar con estilo primario (`#2B8B7B`, `borderRadius: 25`)
- [ ] Animaciones de entrada

**Archivos a Modificar:**
- `app/(app)/(tabs)/profile/edit-name.tsx`

---

### US-006: Pantalla Cambiar Contraseña - Consistencia Visual
**Como** usuario  
**Quiero** que la pantalla de cambiar contraseña tenga el diseño actualizado  
**Para** mantener la coherencia visual del módulo

**Criterios de Aceptación:**
- [ ] Header curvo verde con título "Cambiar Contraseña"
- [ ] Formulario en tarjeta blanca con campos de contraseña
- [ ] Iconos de mostrar/ocultar contraseña estilizados
- [ ] Indicador de fortaleza de contraseña (si existe)
- [ ] Botón de acción con estilo primario
- [ ] Animaciones de entrada

**Archivos a Modificar:**
- `app/(app)/(tabs)/profile/change-password.tsx`

---

### US-007: Pantalla Educación - Consistencia Visual
**Como** usuario  
**Quiero** que la pantalla de información educativa tenga el diseño consistente  
**Para** una experiencia unificada

**Criterios de Aceptación:**
- [ ] Header curvo verde con título "Información Educativa"
- [ ] Contenido en tarjetas blancas
- [ ] Tipografía y spacing consistentes
- [ ] Animaciones de entrada

**Archivos a Modificar:**
- `app/(app)/(tabs)/profile/education.tsx`

---

### US-008: Adaptación Web - Pantalla Principal
**Como** usuario de la versión web  
**Quiero** ver el módulo de configuraciones con diseño responsivo  
**Para** una experiencia consistente en todas las plataformas

**Criterios de Aceptación:**
- [ ] Layout centrado con `maxWidth: 600px` en web
- [ ] Tarjeta con padding amplio (`padding: 32`)
- [ ] Hover states en MenuItems
- [ ] Sombras más sutiles para web
- [ ] Responsivo para diferentes tamaños de pantalla

**Dependencias:**
- Completar US-001 a US-004 primero

**Archivos a Modificar:**
- `app/(app)/(tabs)/profile/index.tsx` (condicionales Platform.OS)

---

### US-009: Adaptación Web - Subpantallas
**Como** usuario web  
**Quiero** que las subpantallas del módulo sean responsivas  
**Para** poder gestionar mi configuración desde cualquier dispositivo

**Criterios de Aceptación:**
- [ ] Editar nombre responsivo
- [ ] Cambiar contraseña responsivo
- [ ] Educación responsiva
- [ ] Consistencia con el diseño mobile adaptado

**Dependencias:**
- Completar US-005 a US-007 primero

**Archivos a Modificar:**
- `app/(app)/(tabs)/profile/edit-name.tsx`
- `app/(app)/(tabs)/profile/change-password.tsx`
- `app/(app)/(tabs)/profile/education.tsx`

---

## 4. Especificaciones Técnicas

### Componentes a Reutilizar
```typescript
// De src/components/ui/
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { Card } from '@components/ui/Card';

// Animaciones
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
```

### Constantes de Estilo (Sugeridas)
```typescript
const COLORS = {
  primary: '#2B8B7B',
  background: '#E8F5F0',
  white: '#FFFFFF',
  text: '#1a1a1a',
  textSecondary: '#666666',
};

const SHADOWS = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
};

const BORDER_RADIUS = {
  header: 30,
  card: 20,
  button: 25,
  input: 12,
  iconContainer: 20,
};
```

### Estructura de MenuItem Refactorizado
```typescript
interface MenuItemProps {
  icon: string;
  iconBackground: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  delay?: number;
}
```

---

## 5. Criterios de Aceptación Global

- [ ] Todas las pantallas del módulo profile siguen el patrón de diseño establecido
- [ ] Animaciones funcionan correctamente en iOS y Android
- [ ] No hay regresiones en la funcionalidad existente
- [ ] El código pasa `npm run typecheck` sin errores
- [ ] El código pasa `npm run lint` sin errores
- [ ] La versión web es responsiva y funcional
- [ ] Los colores y espaciados son consistentes con `tamagui.config.ts`

---

## 6. Orden de Implementación

### Fase 1: Móvil - Pantalla Principal
1. US-001: Header con Avatar Grande
2. US-002: Tarjeta Flotante de Opciones
3. US-003: MenuItems con Estilo de Tarjeta
4. US-004: Animaciones de Entrada

### Fase 2: Móvil - Subpantallas
5. US-005: Pantalla Editar Nombre
6. US-006: Pantalla Cambiar Contraseña
7. US-007: Pantalla Educación

### Fase 3: Web
8. US-008: Adaptación Web - Pantalla Principal
9. US-009: Adaptación Web - Subpantallas

---

## 7. Archivos Afectados

| Archivo | Tipo de Cambio |
|---------|----------------|
| `app/(app)/(tabs)/profile/index.tsx` | Refactorización mayor |
| `app/(app)/(tabs)/profile/edit-name.tsx` | Refactorización menor |
| `app/(app)/(tabs)/profile/change-password.tsx` | Refactorización menor |
| `app/(app)/(tabs)/profile/education.tsx` | Refactorización menor |

---

## 8. Riesgos y Mitigaciones

| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|---------|------------|
| Inconsistencias con Tamagui | Baja | Medio | Usar tokens de `tamagui.config.ts` |
| Animaciones laggy en Android | Media | Bajo | Usar `useNativeDriver: true` |
| Breaking changes en layout | Baja | Alto | Testing manual en ambas plataformas |

---

## 9. Definición de Terminado

- Código mergeado a la rama principal
- Sin errores de TypeScript ni ESLint
- Probado en iOS, Android y Web
- Visualmente consistente con módulos home, children y evaluations