<template>
  <q-page class="page-in">
    <div class="page">
      <header class="page-head">
        <div>
          <h1>Qué toca hoy</h1>
          <div class="page-sub">{{ fechaLegible }}</div>
        </div>
        <q-btn
          outline
          no-caps
          color="primary"
          icon="add_shopping_cart"
          label="Registrar compra"
          @click="$router.push('/inventario')"
        />
      </header>

      <!-- Estado del día (compacto, sin hero-metric) -->
      <div class="dayline">
        <span class="dayline__item">
          <b class="num">{{ recetasHoy.length }}</b> recetas activas hoy
        </span>
        <span class="dayline__dot" aria-hidden="true">·</span>
        <span class="dayline__item">
          <b class="num">{{ totalTomasHoy }}</b> tomas programadas
        </span>
        <span class="dayline__dot" aria-hidden="true">·</span>
        <span class="dayline__item" :class="{ 'dayline__item--alerta': avisosCount }">
          <b class="num">{{ avisosCount }}</b> avisos de stock
        </span>
      </div>

      <!-- Firma: hoja de administración del día -->
      <section aria-label="Hoja de administración de hoy">
        <div class="section-title">
          <h2>Hoja de administración</h2>
          <span class="text-faint section-note">tomas del día · la hora es informativa</span>
        </div>

        <template v-if="recetasHoy.length">
          <div class="table-scroll">
            <table class="mar data-table">
              <thead>
                <tr>
                  <th class="mar__med">Medicamento</th>
                  <th>Paciente</th>
                  <th v-for="slot in slots" :key="slot" class="mar__slot">
                    {{ slot }}
                  </th>
                  <th class="mar__total">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in recetasHoy" :key="r.id">
                  <td class="mar__med">
                    <div class="med-name">{{ nombreMedicamentoPorId(r.medicamentoId) }}</div>
                  </td>
                  <td class="text-soft">{{ pacienteNombre(r.pacienteId) }}</td>
                  <td v-for="slot in slots" :key="slot" class="mar__cell">
                    <span
                      v-if="tabletasEnSlot(r, slot) > 0"
                      class="dose"
                    >{{ tabletasEnSlot(r, slot) }}</span>
                    <span v-else class="dose dose--none" aria-hidden="true">—</span>
                  </td>
                  <td class="mar__total num">{{ totalReceta(r) }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="card-list">
            <div v-for="r in recetasHoy" :key="r.id" class="mcard">
              <div class="mcard__head">
                <span class="med-name">{{ nombreMedicamentoPorId(r.medicamentoId) }}</span>
                <span class="text-faint">{{ pacienteNombre(r.pacienteId) }}</span>
              </div>
              <div class="sched">
                <span v-for="(t, i) in tomasHoy(r)" :key="i" class="sched__chip">
                  {{ t.hora }} · {{ t.tabletas }}
                </span>
              </div>
              <div class="mcard__total">Total del día <b class="num">{{ totalReceta(r) }}</b></div>
            </div>
          </div>
        </template>

        <div v-else class="empty">
          <q-icon name="event_available" size="22px" />
          <p>No hay recetas activas para hoy.</p>
        </div>
      </section>

      <!-- Inventario: valor medido vs. rango de referencia -->
      <section aria-label="Inventario del día">
        <div class="section-title">
          <h2>Inventario del día</h2>
          <span class="text-faint section-note">stock actual</span>
        </div>

        <div v-if="relevantes.length" class="ledger">
          <div v-for="m in relevantes" :key="m.id" class="ledger__row">
            <div class="ledger__id">
              <span class="med-name">{{ nombreMedicamento(m) }}</span>
              <span class="ledger__flow text-faint">{{ contextoHoy(m.id) }}</span>
            </div>

            <div class="range" :class="'range--' + estadoStock(m.id)">
              <div class="range__track">
                <div class="range__fill" :style="{ width: pctStock(m.id) + '%' }"></div>
                <div class="range__mark" :style="{ left: umbralPct(m.id) + '%' }"></div>
              </div>
              <div class="range__scale text-faint">
                <span>0</span>
                <span>umbral {{ umbralDe(m.id) }}</span>
              </div>
            </div>

            <div class="ledger__nums">
              <span class="ledger__cierre num">{{ cierreDe(m.id) }}</span>
              <span class="text-faint ledger__stock-label">en stock</span>
            </div>

            <span class="status" :class="'status--' + estadoStock(m.id)">{{ estadoLabel(m.id) }}</span>

            <div class="ledger__actions">
              <q-btn
                v-if="tocaHoy(m.id)"
                flat
                dense
                round
                :color="saltadoHoy(m.id) ? 'primary' : 'grey-7'"
                :aria-label="saltadoHoy(m.id) ? 'Reanudar la dosis de hoy' : 'Saltar la dosis de hoy'"
                @click="alternarSaltar(m.id)"
              >
                <IconStepOver v-if="!saltadoHoy(m.id)" class="skip-ico" />
                <q-icon v-else name="undo" size="22px" />
                <q-tooltip>
                  {{
                    saltadoHoy(m.id)
                      ? 'Reanudar la dosis de hoy'
                      : 'Saltar la dosis de hoy (registra 0)'
                  }}
                </q-tooltip>
              </q-btn>
              <q-btn
                flat
                dense
                round
                icon="fact_check"
                color="primary"
                aria-label="Contar stock real"
                @click="abrirConteo(m)"
              >
                <q-tooltip>Contar stock real</q-tooltip>
              </q-btn>
            </div>
          </div>
        </div>

        <div v-else class="empty">
          <q-icon name="inventory_2" size="22px" />
          <p>No hay medicamentos todavía. Registra compras en Inventario.</p>
        </div>
      </section>

      <!-- Diálogo de conteo -->
      <q-dialog v-model="conteoAbierto">
        <q-card v-if="medicamentoConteo" class="count-card">
          <q-card-section>
            <div class="text-soft text-caption">Conteo real</div>
            <div class="count-card__title">{{ nombreMedicamento(medicamentoConteo) }}</div>
            <p class="text-soft count-card__hint">
              Debería haber <b class="num">{{ cierreDe(medicamentoConteo.id) }}</b>.
            </p>

            <div
              v-if="deltaConteo !== null"
              class="count-delta"
              :class="deltaConteo === 0 ? 'count-delta--ok' : 'count-delta--warn'"
            >
              <template v-if="deltaConteo === 0">Cuadra exacto</template>
              <template v-else-if="deltaConteo > 0">Sobran {{ deltaConteo }}</template>
              <template v-else>Faltan {{ Math.abs(deltaConteo) }}</template>
            </div>

            <q-input
              v-model.number="conteoValor"
              type="number"
              label="Tabletas reales"
              filled
              min="0"
              inputmode="numeric"
              autofocus
            />
            <q-input
              v-model="conteoNota"
              label="Nota (opcional)"
              filled
              class="q-mt-sm"
            />
          </q-card-section>

          <q-card-actions align="right">
            <q-btn flat no-caps label="Cancelar" color="grey" v-close-popup />
            <q-btn
              unelevated
              no-caps
              label="Guardar conteo"
              color="primary"
              :disable="conteoValor == null"
              @click="guardarConteo"
            />
          </q-card-actions>
        </q-card>
      </q-dialog>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQuasar } from 'quasar';
import { usePastillasStore } from '@/stores/pastillas';
import { hoyISO, diaSemana, parseISO } from '@/services/fechas';
import IconStepOver from '@/components/IconStepOver.vue';
import type { Medicamento, Receta } from '@/types';

const $q = useQuasar();
const store = usePastillasStore();

const hoy = hoyISO();
const fechaLegible = (() => {
  const s = new Date().toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  return s.charAt(0).toUpperCase() + s.slice(1);
})();
const dsHoy = diaSemana(hoy);

// Medicamentos relevantes: tienen compra o receta
const relevantes = computed<Medicamento[]>(() => {
  const ids = new Set<number>();
  for (const c of store.compras) ids.add(c.medicamentoId);
  for (const r of store.recetas) ids.add(r.medicamentoId);
  return store.medicamentos.filter((m) => ids.has(m.id));
});

const avisosCount = computed(
  () =>
    relevantes.value.filter((m) => {
      const e = estadoStock(m.id);
      return e === 'warn' || e === 'bad';
    }).length,
);

function nombreMedicamento(m: Medicamento | null): string {
  return m ? store.nombreMedicamento(m) : '—';
}
function nombreMedicamentoPorId(id: number): string {
  const m = store.medicamentoPorId(id);
  return m ? store.nombreMedicamento(m) : '—';
}
function pacienteNombre(id: number): string {
  return store.pacientePorId(id)?.nombre ?? '—';
}

// ---- MAR: recetas y tomas de hoy ----
function totalReceta(r: Receta): number {
  let total = 0;
  for (const h of r.horarios) {
    if (h.diasSemana.length === 0 || h.diasSemana.includes(dsHoy)) total += h.tabletasPorToma;
  }
  return total;
}
function tabletasEnSlot(r: Receta, slot: string): number {
  let total = 0;
  for (const h of r.horarios) {
    const aplica = h.diasSemana.length === 0 || h.diasSemana.includes(dsHoy);
    if (aplica && h.hora === slot) total += h.tabletasPorToma;
  }
  return total;
}

function tomasHoy(r: Receta): { hora: string; tabletas: number }[] {
  return r.horarios
    .filter((h) => h.diasSemana.length === 0 || h.diasSemana.includes(dsHoy))
    .sort((a, b) => a.hora.localeCompare(b.hora))
    .map((h) => ({ hora: h.hora, tabletas: h.tabletasPorToma }));
}

const recetasHoy = computed<Receta[]>(() => {
  return store.recetasActivas.filter((r) => totalReceta(r) > 0);
});

const slots = computed<string[]>(() => {
  const set = new Set<string>();
  for (const r of recetasHoy.value) {
    for (const h of r.horarios) {
      if (h.diasSemana.length === 0 || h.diasSemana.includes(dsHoy)) set.add(h.hora);
    }
  }
  return Array.from(set).sort();
});

const totalTomasHoy = computed(() => {
  let n = 0;
  for (const r of recetasHoy.value) {
    for (const h of r.horarios) {
      if (h.diasSemana.length === 0 || h.diasSemana.includes(dsHoy)) n += 1;
    }
  }
  return n;
});

// ---- Inventario: número y rango ----
function consumoDe(id: number): number {
  return store.consumoHoy.get(id) ?? 0;
}
function cierreDe(id: number): number {
  return store.stock.get(id)?.teorico ?? 0;
}

// ¿Este medicamento tiene una dosis programada para hoy?
function tocaHoy(id: number): boolean {
  return recetasHoy.value.some((r) => r.medicamentoId === id);
}
// ¿Ya se saltó (0 manual) la dosis de hoy?
function saltadoHoy(id: number): boolean {
  return store.consumo.some(
    (c) =>
      c.medicamentoId === id &&
      c.fecha === hoy &&
      c.origen === 'manual' &&
      c.tabletas === 0,
  );
}
async function alternarSaltar(id: number) {
  await store.saltarHoy(id, !saltadoHoy(id));
}

// Umbral: el menor entre las recetas activas del medicamento
function umbralDe(id: number): number {
  const rs = store.recetasActivas.filter((r) => r.medicamentoId === id);
  if (!rs.length) return 0;
  return Math.min(...rs.map((r) => r.umbralStockBajo));
}
function escalaDe(id: number): number {
  const u = umbralDe(id);
  const c = Math.max(cierreDe(id), 0);
  return Math.max(u * 3, c, 1);
}
function pctStock(id: number): number {
  return Math.min(100, Math.max(0, (Math.max(cierreDe(id), 0) / escalaDe(id)) * 100));
}
function umbralPct(id: number): number {
  return Math.min(100, Math.max(0, (umbralDe(id) / escalaDe(id)) * 100));
}

function tieneRecetaActiva(id: number): boolean {
  return store.recetasActivas.some((r) => r.medicamentoId === id);
}
// 'muted' = sin receta activa (pausada/suspendida): no es una alarma roja
function estadoStock(id: number): 'ok' | 'warn' | 'bad' | 'muted' {
  if (!tieneRecetaActiva(id)) return 'muted';
  const c = cierreDe(id);
  if (c <= 0) return 'bad';
  if (c <= umbralDe(id)) return 'warn';
  return 'ok';
}
function estadoLabel(id: number): string {
  const e = estadoStock(id);
  if (e === 'muted') return 'Sin receta activa';
  if (e === 'bad') return 'Agotado';
  if (e === 'warn') return 'Bajo stock';
  return 'Disponible';
}

function diasDesde(fecha: string): number {
  const a = parseISO(hoyISO());
  const b = parseISO(fecha);
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}
// Cuánto confiar en el número: hace cuánto fue el último conteo
function confianza(id: number): string {
  const uc = store.stock.get(id)?.ultimoConteo;
  if (!uc) return 'sin contar';
  const d = diasDesde(uc.fecha);
  return d <= 0 ? 'contado hoy' : `contado hace ${d} d`;
}

// Línea de contexto: toma de hoy + confianza del conteo (sin signos negativos)
function contextoHoy(id: number): string {
  const partes: string[] = [];
  if (saltadoHoy(id)) {
    partes.push('Sin toma');
  } else if (consumoDe(id) > 0) {
    partes.push(`Toma ${consumoDe(id)}`);
  }
  partes.push(confianza(id));
  return partes.join(' · ');
}

// ---- Conteo ----
const conteoAbierto = ref(false);
const medicamentoConteo = ref<Medicamento | null>(null);
const conteoValor = ref<number | null>(null);
const conteoNota = ref('');

function abrirConteo(m: Medicamento) {
  medicamentoConteo.value = m;
  conteoValor.value = null;
  conteoNota.value = '';
  conteoAbierto.value = true;
}

const deltaConteo = computed<number | null>(() => {
  if (conteoValor.value == null || !medicamentoConteo.value) return null;
  return Math.round(conteoValor.value) - cierreDe(medicamentoConteo.value.id);
});

async function guardarConteo() {
  if (medicamentoConteo.value && conteoValor.value != null) {
    const id = medicamentoConteo.value.id;
    const esperado = cierreDe(id);
    const real = Math.max(0, Math.round(conteoValor.value));
    await store.registrarConteo(id, real, conteoNota.value);
    const diff = real - esperado;
    $q.notify({
      type: diff === 0 ? 'positive' : 'warning',
      message:
        diff === 0
          ? `Conteo guardado: ${real} · cuadra con lo esperado`
          : `Conteo guardado: ${real} · esperado ${esperado} · ${diff > 0 ? '+' : ''}${diff}`,
      position: 'top',
    });
  }
  conteoAbierto.value = false;
}
</script>

<style scoped>
.dayline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  color: var(--ink-soft);
  font-size: 0.875rem;
}
.dayline__item--alerta {
  color: var(--warn);
}
.dayline__dot {
  color: var(--line-strong);
}
.section-note {
  font-size: 0.75rem;
}
.table-scroll {
  overflow-x: auto;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow-1);
}
.mar {
  min-width: 520px;
}
.mar th,
.mar td {
  vertical-align: middle;
}
.mar__med {
  min-width: 150px;
}
.mar__slot {
  text-align: center;
  width: 84px;
}
.mar__cell {
  text-align: center;
}
.mar__total {
  text-align: right;
  font-weight: 650;
  color: var(--ink);
}
.med-name {
  font-weight: 600;
  color: var(--ink);
}
.dose {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 26px;
  padding: 0 8px;
  border-radius: 8px;
  background: var(--primary-soft);
  color: var(--primary-soft-ink);
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
.dose--none {
  background: transparent;
  color: var(--line-strong);
  font-weight: 400;
}
.ledger {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ledger__row {
  display: grid;
  grid-template-columns: minmax(150px, 1.4fr) minmax(160px, 1fr) auto auto auto;
  align-items: center;
  gap: 16px;
  padding: 12px 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow-1);
}
.ledger__id {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.ledger__flow {
  font-size: 0.75rem;
}
.ledger__nums {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  font-size: 0.75rem;
  line-height: 1.1;
}
.ledger__actions {
  display: flex;
  align-items: center;
  gap: 2px;
}
.skip-ico {
  font-size: 22px;
}
.ledger__cierre {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--ink);
}
.ledger__stock-label {
  font-size: 0.6875rem;
}
.range {
  min-width: 0;
}
.range__track {
  position: relative;
  height: 8px;
  border-radius: 999px;
  background: var(--surface-sunken);
  overflow: hidden;
}
.range__fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 999px;
  background: var(--ok);
  transition: width 300ms var(--ease);
}
.range--warn .range__fill {
  background: var(--warn);
}
.range--bad .range__fill {
  background: var(--bad);
}
.range--muted .range__fill {
  background: var(--line-strong);
}
.range__mark {
  position: absolute;
  top: -2px;
  bottom: -2px;
  width: 2px;
  background: var(--ink-faint);
}
.range__scale {
  display: flex;
  justify-content: space-between;
  font-size: 0.6875rem;
  margin-top: 4px;
}
.empty {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 22px;
  background: var(--surface);
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius);
  color: var(--ink-soft);
}
.empty p {
  margin: 0;
  font-size: 0.875rem;
}
.count-card {
  width: 340px;
  max-width: 92vw;
  border-radius: var(--radius);
}
.count-card__title {
  font-size: 1.125rem;
  font-weight: 650;
  color: var(--ink);
}
.count-card__hint {
  font-size: 0.875rem;
  margin: 4px 0 14px;
}
.count-delta {
  display: inline-flex;
  align-items: center;
  font-size: 0.8125rem;
  font-weight: 650;
  padding: 4px 10px;
  border-radius: 999px;
  margin-bottom: 12px;
}
.count-delta--ok {
  background: var(--ok-soft);
  color: var(--ok);
}
.count-delta--warn {
  background: var(--warn-soft);
  color: var(--warn);
}

@media (max-width: 720px) {
  .ledger__row {
    grid-template-columns: 1fr auto;
    grid-template-areas:
      'id state'
      'range range'
      'nums action';
    gap: 10px 12px;
  }
  .ledger__id {
    grid-area: id;
  }
  .ledger__nums {
    grid-area: nums;
    flex-direction: row;
    align-items: baseline;
    gap: 8px;
  }
  .range {
    grid-area: range;
  }
  .ledger__row > .status {
    grid-area: state;
    justify-self: end;
  }
  .ledger__row > .ledger__actions {
    grid-area: action;
    justify-self: end;
  }
}
</style>
