# Ralph Progress Log

This file tracks progress across iterations. It's automatically updated
after each iteration and included in agent prompts for context.

## Codebase Patterns (Study These First)

### Visual Design Pattern (Results Module Style)
The results module establishes the visual design language for the app:

**Mobile Layout:**
- Curved green header with logo (`backgroundColor: #2B8B7B`, `borderBottomLeftRadius: 32`, `borderBottomRightRadius: 32`)
- Floating white card with shadow overlapping header (`marginTop: -24`, `borderRadius: 24`, `shadowOpacity: 0.1`)
- Primary buttons with pill shape (`borderRadius: 28`, `paddingVertical: 14`)

**Web Layout:**
- Light green background (`#E8F5F0`)
- Centered white card (`maxWidth: 520-800px`, `borderRadius: 24`, `padding: 40`)
- Grid layout for cards

**Color Palette:**
```typescript
const COLORS = {
  primary: '#2B8B7B',        // Verde principal
  primaryDark: '#1E6B5E',    // Verde oscuro (hover)
  primaryLight: '#E8F5F0',   // Fondo verde claro
  white: '#FFFFFF',
  textPrimary: '#1F2937',    // Texto principal
  textSecondary: '#6B7280',  // Texto secundario
  grayLight: '#F3F4F6',      // Fondo cards internas
  border: '#E5E7EB',
};
```

**Animations:**
- Use `react-native-reanimated` for smooth animations
- `FadeIn`, `FadeInDown` with staggered delays for list items
- `Layout.springify()` for layout animations

---

## 2026-01-22 - US-001
- What was implemented: Redesigned children list to match results module visual style
- Files changed:
  - `app/(app)/(tabs)/children/index.tsx` - Complete redesign
- **Learnings:**
  - The results module at `app/(app)/(tabs)/evaluations/results.tsx` is the reference for visual design
  - Mobile uses curved header + floating card pattern
  - Web uses centered card with grid layout
  - Animations use react-native-reanimated's declarative API (FadeIn, FadeInDown, Layout)
  - Child cards use layered avatar design (outer light color bg + inner solid color with icon)
  - Info tips use primaryLight background with primary icon and primaryDark text
---

