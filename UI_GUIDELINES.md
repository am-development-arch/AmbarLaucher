# Guías de Diseño UI/UX - AmbarLauncher

Este documento sirve como referencia estricta para el diseño y desarrollo de futuras pantallas y componentes dentro del frontend de AmbarLauncher.

## Stack
- **Frameworks:** Tauri + React 18 + TypeScript + Vite
- **Estilos:** Tailwind CSS 3 (Uso exclusivo de tokens semánticos, NO hex sueltos en componentes)
- **Animaciones:** Framer Motion (Animaciones reutilizables)
- **Iconografía:** Lucide React
- **Tipografía:** Inter (400–800)

## Reglas Estrictas
1. **No inventes colores.** Usa tokens semánticos de Tailwind o clases utilitarias ya definidas. Prohibido usar colores como `#161412`, `bg-neutral-800`, o `text-amber-400` directamente, salvo casos excepcionales y debidamente documentados.
2. **No dupliques configs de animación.** Importa variantes de `src/lib/motion.ts`.
3. **Iconos estandarizados:** Todos los iconos deben instanciarse usando `iconProps` y `iconClass` de `src/lib/icons.ts` con un stroke único de `1.75`.
4. **Respeto al Layout:** `TitleBar` (h-8) + `Sidebar` (w-64) + `main` + `FooterBar` (h-10). Las pantallas viven dentro de `<main className="flex-1 overflow-y-auto p-6">`.
5. **Dark Mode Fijo:** La identidad visual se basa en tonos ámbar/dorado cálido sobre negros profundos.

---

## Tokens de Color (Tailwind → CSS var)

### Fondos (Profundidad, de oscuro a elevado)
| Clase | Uso |
|-------|-----|
| `bg-surface-base` | Fondo raíz de la app |
| `bg-surface` | Sidebar, footer, paneles |
| `bg-surface-elevated` | Cards, inputs, modales |
| `bg-surface-muted` | Chips, badges, áreas secundarias |
| `bg-surface-overlay` | Overlays, dropdowns flotantes |
| `bg-surface-hover` | Hover de filas/botones ghost |

### Marca y Acciones
| Clase | Uso |
|-------|-----|
| `bg-primary` / `text-primary` | CTA principal, acentos activos |
| `bg-primary-hover` / `hover:bg-primary-hover` | Hover de botón primario |
| `bg-primary-active` / `active:bg-primary-active` | Pressed |
| `bg-primary-subtle` | Fondo suave ámbar (nav activo, hover secundario) |
| `bg-primary-muted` | Fondo ámbar más visible (badges) |
| `text-primary-foreground` | Texto sobre botón primario (oscuro #0F0F0F) |

### Escala Ámbar Cruda (Excepciones)
`amber-50` … `amber-950` — *Se deben preferir los tokens semánticos detallados arriba.*

### Texto
| Clase | Uso |
|-------|-----|
| `text-content-primary` | Títulos, texto principal |
| `text-content-secondary` | Subtítulos, labels |
| `text-content-muted` | Hints, metadata, placeholders |
| `text-content-disabled` | Deshabilitado |

### Bordes
| Clase | Uso |
|-------|-----|
| `border-border-subtle` | Cards, separadores suaves |
| `border-border` / `border-border-default` | Inputs, contenedores |
| `border-border-strong` | Énfasis, dividers fuertes |

### Estado
| Clase | Uso |
|-------|-----|
| `text-game-success` / `bg-game-success` | OK, online, completado |
| `text-game-danger` / `bg-game-danger` | Error, eliminar, cerrar ventana |
| `text-game-warning` | Advertencias |

### Sombras
| Clase | Uso |
|-------|-----|
| `shadow-card` | Cards estándar |
| `shadow-elevated` | Modales, dropdowns, hover elevado |
| `shadow-glow` / `drop-shadow-glow` | Glow ámbar en logo/CTA destacado |

---

## Clases Utilitarias Predefinidas (`src/index.css`)
Usar directamente, no reimplementar:
- `.btn-primary` — CTA principal (Jugar, Confirmar, Crear)
- `.btn-ghost` — Acciones secundarias / cancelar
- `.card` — Contenedor estático
- `.card-interactive` — Card clickeable con hover
- `.nav-item` / `.nav-item-active` — Items de navegación (referencia Sidebar)
- `.input-base` — Inputs y selects

---

## Iconos (`src/lib/icons.ts`)
Siempre usar la utilidad proveída para iconos:
```tsx
import { Play, X } from 'lucide-react';
import { iconProps, iconClass } from '../../lib/icons';

<Play {...iconProps('md')} className={iconClass('md')} />
<X {...iconProps('sm')} className={`${iconClass('sm')} text-content-muted`} />
```
*Tamaños:* xs=14px, sm=16px, md=20px (default), lg=24px, xl=28px. *Stroke fijo:* 1.75. No uses strokeWidth manual ni tamaños arbitrarios.

---

## Animaciones (`src/lib/motion.ts`)
```tsx
import { motion } from 'framer-motion';
import { fadeIn, fadeInUp, hoverScale, staggerContainer, staggerItem } from '../../lib/motion';

// Página / modal / overlay
<motion.div variants={fadeIn} initial="hidden" animate="visible" exit="exit" />

// Listas, cards, dropdowns
<motion.div variants={fadeInUp} initial="hidden" animate="visible" />

// Botón o card interactiva
<motion.button variants={hoverScale} initial="rest" whileHover="hover" whileTap="tap" />

// Grid de items
<motion.div variants={staggerContainer} initial="hidden" animate="visible">
  {items.map(i => <motion.div key={i.id} variants={staggerItem}>...</motion.div>)}
</motion.div>
```
*Duraciones:* duration-fast (150ms), duration-base (200ms), duration-slow (300ms). *Easing:* ease-smooth. Sin animaciones exageradas.

---

## Jerarquía Tipográfica y Espaciado Sugerido

- **Page title:** `text-2xl font-bold text-content-primary`
- **Section title:** `text-lg font-semibold text-content-primary`
- **Body:** `text-sm text-content-secondary`
- **Caption/meta:** `text-xs text-content-muted uppercase tracking-wider font-bold` (labels de sección)
- **Border radius:** `rounded-xl` (botones/inputs), `rounded-2xl` (cards/modales)
- **Espaciado en main:** padding `p-6`, gaps entre secciones `gap-6`, entre cards `gap-4`

---

## Checklist Antes de Entregar
- [ ] Cero hex hardcodeados en className
- [ ] Iconos con `iconProps()` + `iconClass()`
- [ ] Animaciones desde `lib/motion.ts`
- [ ] Cards usan `.card` o `.card-interactive`
- [ ] CTAs usan `.btn-primary` / `.btn-ghost`
- [ ] Contraste legible (texto claro sobre fondo oscuro)
