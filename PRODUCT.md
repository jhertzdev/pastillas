# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Un único cuidador (el hijo/a adulto de los pacientes) administra la app: registra
compras, define recetas y horarios, y hace el conteo diario de inventario. Los
padres son los **pacientes** y no operan la app. Se usa tanto en teléfono como en
computadora.

## Product Purpose

Gestionar el inventario de pastillas y las recetas de los padres para no quedarse
sin medicación y mantener el inventario físico cuadrado con el teórico. El éxito
es abrir la app cada día y saber, sin dudar, cuántas pastillas hay de verdad, qué
toca tomar y cuándo comprar.

## Positioning

App local-first (sin servidor) que reconcilia el inventario físico contra un
stock teórico calculado como compras − consumo diario + ajustes, con consumo por
**día completo**, recetas que se **pausan y reactivan** (tratamientos tipo "un mes
sí, un mes no") y registro de compras en bolívares/dólares con la tasa BCV.

## Operating Context

- Contexto de Venezuela: precios en Bs y en USD; la tasa BCV (Bs por dólar) se
  actualiza y se usa al registrar compras.
- Ritual diario: contar pastillas y comparar "real" contra "debería haber".
- Compras frecuentes de varias cajas a la vez (ej. 5 cajas × 30 tabletas).
- Tratamientos intermitentes: se desactivan al terminarse las pastillas y se
  fija una fecha de reactivación futura.
- Datos en el dispositivo (IndexedDB), offline, con respaldo exportable en JSON.
- Sin servidor, sin cuentas, sin notificaciones push: los avisos de stock bajo se
  ven al abrir la app.

## Capabilities and Constraints

- Entidades: pacientes, medicamentos (nombre + mg), compras (cajas), recetas
  (horarios, estado, fecha de reactivación, umbral de stock bajo), consumo diario
  y ajustes de stock (conteos).
- Consumo por día completo: no hay estados intra-día; la hora de cada toma es
  solo informativa.
- Estatus de receta: activo / inactivo. Inactivo con fecha de reactivación =
  pausado; inactivo sin fecha = suspendido.
- Stock teórico = compras − consumo + ajustes; "real" = último conteo manual.
- Compra: cantidad de cajas, tabletas por caja, precio unitario y total (en USD,
  con conversión desde Bs vía tasa BCV), laboratorio, farmacia, fecha.
- Aviso de stock bajo configurable por receta; solo visible, sin push.
- Tecnología: Quasar v2 + Vue 3 + Vite + TypeScript, Pinia, Dexie (IndexedDB),
  PWA instalable. Idioma: español.
- Pendiente por decisión: modo oscuro (no por ahora), notificaciones push (no por
  ahora), resumen de gasto por medicamento (opcional).

## Brand Commitments

- Nombre: "Pastillas".
- Idioma: español.
- Dirección visual confirmada por el usuario: clínico, limpio y profesional;
  acento violeta/índigo; solo modo claro. (La ejecución visual pertenece a
  new-work.)

## Evidence on Hand

- No hay assets de marca, logo, testimonios, imágenes ni casos de éxito. No
  inventarlos.
- Existen datos reales de uso (compras, recetas, conteos) pero son privados y
  locales al dispositivo del usuario.

## Product Principles

1. Todo se calcula por día completo: nada de estados intra-día.
2. El inventario es real vs. teórico; el conteo manual es el ritual central que
   reconcilia ambos.
3. Local-first y privado: los datos viven en el dispositivo, sin servidor, con
   respaldo exportable.
4. Las recetas se pausan y reactivan; el sistema respeta la pausa y la fecha de
   reactivación.
5. Registrar una compra es rápido: varias cajas de una vez, precio unitario y
   total, con conversión Bs ↔ USD.

## Accessibility & Inclusion

Legibilidad estándar. No se pidió un estándar de accesibilidad específico. Se usa
en teléfono y en computadora.
