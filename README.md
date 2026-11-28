# Pastillas

App para gestionar las pastillas de mis padres. Quasar v2 + Vue 3 + Vite +
TypeScript, PWA, datos locales en IndexedDB (Dexie), estado con Pinia.

## Cómo correr

```bash
npm install        # instalar dependencias
npm run dev        # modo desarrollo (SPA) en http://localhost:9000
npm run dev:pwa    # modo desarrollo con PWA
npm run build      # compilar SPA a dist/spa
npm run build:pwa  # compilar PWA a dist/pwa
npm run typecheck  # revisar tipos (vue-tsc)
```

## Funcionalidades

- **Pacientes**: nombres de quienes toman los medicamentos.
- **Inventario**: registrar compras (varias cajas) con tabletas por caja, precio
  unitario y total (con conversión Bs ↔ $ usando la tasa BCV), laboratorio y
  farmacia. Ver detalle de cada compra.
- **Recetas**: paciente, medicamento, horarios (días de la semana + hora +
  tabletas por toma), observaciones, umbral de stock bajo y estado.
- **Consumo diario automático**: cada día se descuentan de una vez todas las
  tomas de las recetas activas. Los horarios (hora) son solo informativos; el
  cálculo es por **día completo** (apertura / cierre).
- **Reconciliación real vs. teórico**: conteo manual para verificar cuánto hay
  realmente frente a cuánto debería haber.
- **Avisos de stock bajo** al abrir la app.
- **Respaldo**: exportar/importar en JSON desde *Ajustes*.

## Estados de una receta

- **Activa**: consume a diario.
- **Pausada** (inactiva con fecha de reactivación): deja de tomar desde mañana y
  se reactiva automáticamente en la fecha indicada.
- **Inactiva** (sin fecha): suspendida indefinidamente.

Internamente solo hay dos estados (`activo` / `inactivo`); la fecha de
reactivación convierte un inactivo en pausa.

## Notas de diseño

- El consumo se procesa hacia adelante y es idempotente: al abrir la app se
  procesan los días pendientes hasta hoy. Al crear/editar una receta se
  recalcula únicamente el día actual; los días pasados no se modifican.
- Si al pausar/suspender una receta el día de hoy ya se había procesado, la
  pausa aplica desde mañana. Cualquier diferencia se corrige con el conteo real.
- El stock teórico = compras − consumo + ajustes (conteos).

## Pendiente antes de publicar la PWA

- Generar los íconos (128/192/256/384/512) con `quasar icongenie generate`
  (requiere una imagen de origen de 1024×1024). Sin íconos la PWA compila pero
  no es instalable.
- Subir `dist/pwa` a un hosting estático (Netlify / Vercel / GitHub Pages).
