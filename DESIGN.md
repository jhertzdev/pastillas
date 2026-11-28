# Design

<!-- impeccable:design-schema 1 -->

## Visual world — "Hoja de administración (MAR)"

La app toma la hoja de administración de medicamentos que usa enfermería: una
grilla reglada donde las filas son las recetas y las columnas son las tomas del
día. El mundo aporta solo **tipografía, paleta, densidad y un gesto firma**; la
navegación y los controles siguen siendo los estándar de producto (modo:
Operate). Nombre: "Pastillas". Dirección visual confirmada: clínico, limpio,
profesional; violeta/índigo; solo claro.

## Paleta

| Token | Hex | Uso |
| --- | --- | --- |
| primary | `#5b4fe0` | acciones, nav activo, chips de dosis |
| secondary | `#7c3aed` | acciones secundarias |
| accent | `#0e9f9a` | acento de medición, reservado |
| ok | `#15803d` / `#e7f5ec` | stock sano |
| warn | `#b45309` / `#fdf1df` | stock en/bajo el umbral |
| bad | `#b91c1c` / `#fbe9e9` | stock agotado |
| ink | `#1e1b2e` | texto principal |
| ink-soft | `#5b5876` | texto secundario |
| ink-faint | `#6b6880` | captions (≥ 4.5:1 sobre paper) |
| paper | `#f6f5fb` | fondo de la app |
| surface | `#ffffff` | paneles, tablas |
| surface-sunken | `#f0eef8` | hover, chips |
| line | `#e6e3f1` | separadores |

Colores de estado (ok/warn/bad) solo donde significan algo; nunca decorativos.

## Tipografía

- Familia: **Source Sans 3** (variable, self-hosteada) con fallback de sistema.
- `h1`: `clamp(1.5rem, 1.2rem + 1.4vw, 2rem)`, 650, tracking `-0.02em`.
- `h2` de sección: `1.0625rem`, 650.
- Cuerpo `1rem / 1.5`; captions `0.75–0.875rem` en ink-soft/ink-faint.
- Números con cifras tabulares (clase `.num`).
- Sin eyebrows/kickers sobre los títulos (ban del craft-floor).

## Forma, profundidad y movimiento

- Radios: `--radius: 12px`, `--radius-sm: 9px` (botones 9, diálogos 12).
- Sombras: offset + blur suave (`--shadow-1`, `--shadow-2`). Sin sombras duras ni
  barras de un solo lado.
- Movimiento: una sola entrada de página (`page-in`, 420ms,
  `cubic-bezier(.16,1,.3,1)`); respeta `prefers-reduced-motion`.
- Superficies del navegador tematizadas: selección, foco, scrollbars, tabulares.

## Componentes

- **Shell**: header blanco con marca; drawer en escritorio; barra inferior en móvil.
- **Página**: ancho máximo 1120px, regla bajo el header, `h1` + subtítulo opcional.
- **Tabla** (`.data-table`): encabezados a la izquierda, celdas 14px, hover
  hundido, cifras tabulares.
- **Grilla MAR** (`.mar`): tomas como columnas, medicamentos como filas; chips
  `.dose` para la cantidad.
- **Barra de rango** (`.range`): stock vs. umbral, color ok/warn/bad, marca del umbral.
- **Chip de estado** (`.status--ok|warn|bad|muted|now`).
- **Vacío** (`.empty`): caja punteada con ícono y una frase de acción.

## Gesto firma

La **grilla MAR diaria**: filas = recetas activas, columnas = horas de toma del
día, y el inventario leído como **valor medido contra un rango de referencia**
(umbral), con estado ok/bajo/agotado.

## Guardrails

Sin eyebrows sobre títulos, sin tarjetas anidadas, sin texto con gradiente, sin
barras de un solo lado, sin sombras duras; controles estándar de producto.
