<template>
  <q-dialog v-model="visible">
    <q-card class="hist-card">
      <q-card-section class="hist-head">
        <div class="text-soft text-caption">Historial</div>
        <div class="hist-title">{{ nombre }}</div>
      </q-card-section>

      <q-tabs v-model="tab" dense class="hist-tabs" active-color="primary" indicator-color="primary">
        <q-tab name="consumo" label="Consumo" no-caps />
        <q-tab name="ajustes" label="Ajustes" no-caps />
      </q-tabs>

      <q-tab-panels v-model="tab" animated class="hist-panels">
        <!-- Consumo -->
        <q-tab-panel name="consumo" class="q-pa-none">
          <div class="hist-toolbar">
            <q-btn dense outline no-caps color="primary" icon="add" label="Agregar" @click="abrirFormDia(null)" />
            <q-btn
              v-if="tocaHoy"
              dense
              :outline="!saltadoHoy"
              :unelevated="saltadoHoy"
              no-caps
              :color="saltadoHoy ? 'primary' : 'grey-8'"
              @click="alternarSaltar"
            >
              <IconStepOver v-if="!saltadoHoy" class="btn-ico" />
              <q-icon v-else name="undo" size="22px" class="btn-ico" />
              <span>{{ saltadoHoy ? 'Reanudar hoy' : 'Saltar hoy' }}</span>
              <q-tooltip>
                {{ saltadoHoy ? 'Vuelve a contar la dosis de hoy según la receta' : 'Registra 0 tabletas hoy (salta la dosis)' }}
              </q-tooltip>
            </q-btn>
            <q-btn dense outline no-caps color="negative" icon="restart_alt" label="Reiniciar" @click="confirmarReiniciar">
              <q-tooltip>Borra todo el consumo de este medicamento</q-tooltip>
            </q-btn>
          </div>

          <div v-if="meses.length" class="hist-list">
            <template v-for="m in meses" :key="m.mes">
              <div class="hist-month">
                <span class="hist-month__label">{{ m.label }}</span>
                <span class="num text-faint">{{ m.total }} {{ m.total === 1 ? 'tableta' : 'tabletas' }}</span>
              </div>
              <div v-for="d in m.dias" :key="d.fecha" class="hist-day">
                <span class="num hist-day__fecha">{{ fechaCorta(d.fecha) }}</span>
                <span class="num hist-day__total">{{ d.total }}</span>
                <span v-if="d.manual" class="hist-day__manual">manual</span>
                <span v-if="d.detalle.length > 1" class="hist-day__detalle">
                  <span v-for="(x, i) in d.detalle" :key="i" class="sched__chip">
                    {{ x.paciente }} · {{ x.tabletas }}
                  </span>
                </span>
                <q-space />
                <q-btn dense flat round icon="edit" color="primary" aria-label="Editar consumo" @click="abrirFormDia(d.fecha)" />
                <q-btn dense flat round icon="delete" color="negative" aria-label="Eliminar consumo" @click="eliminarDia(d.fecha)" />
              </div>
            </template>
          </div>
          <div v-else class="empty">
            <q-icon name="event_busy" size="22px" />
            <p>Sin consumo registrado.</p>
          </div>
        </q-tab-panel>

        <!-- Ajustes -->
        <q-tab-panel name="ajustes" class="q-pa-none">
          <div class="hist-toolbar">
            <q-btn dense outline no-caps color="negative" icon="restart_alt" label="Reiniciar" @click="confirmarReiniciar">
              <q-tooltip>Borra el consumo y los conteos de este medicamento</q-tooltip>
            </q-btn>
          </div>

          <div v-if="ajustes.length" class="hist-list">
            <div v-for="a in ajustes" :key="a.id" class="hist-day hist-day--ajuste">
              <span class="num hist-day__fecha">{{ fechaCorta(a.fecha) }}</span>
              <span class="num text-faint">esperado {{ a.esperado }}</span>
              <span class="num">real {{ a.real }}</span>
              <span
                class="hist-day__dif"
                :class="a.diferencia === 0 ? 'text-faint' : a.diferencia > 0 ? 'dif--ok' : 'dif--warn'"
              >
                {{ a.diferencia === 0 ? 'cuadra' : (a.diferencia > 0 ? '+' : '') + a.diferencia }}
              </span>
              <span v-if="a.nota" class="text-faint hist-day__nota">{{ a.nota }}</span>
            </div>
          </div>
          <div v-else class="empty">
            <q-icon name="fact_check" size="22px" />
            <p>Sin conteos registrados.</p>
          </div>
        </q-tab-panel>
      </q-tab-panels>

      <q-card-actions class="hist-actions">
        <q-btn flat no-caps label="Cerrar" color="grey" v-close-popup />
      </q-card-actions>
    </q-card>

    <!-- Formulario de consumo -->
    <q-dialog v-model="formAbierto" persistent>
      <q-card class="form-card">
        <q-card-section>
          <div class="text-h6">{{ formDia ? 'Editar consumo' : 'Agregar consumo' }}</div>
          <div class="text-caption text-grey-7">{{ nombre }}</div>
        </q-card-section>
        <q-card-section class="q-pt-none">
          <q-input v-model="formFecha" label="Día" type="date" filled class="q-mb-sm" />
          <q-input
            v-model.number="formTabletas"
            label="Tabletas consumidas ese día"
            type="number"
            filled
            min="0"
          />
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat no-caps label="Cancelar" color="grey" v-close-popup />
          <q-btn
            unelevated
            no-caps
            label="Guardar"
            color="primary"
            :disable="!formFecha || formTabletas == null || formTabletas <= 0"
            @click="guardarDia"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Reiniciar consumo: elegir desde dónde recalcular -->
    <q-dialog v-model="reiniciarAbierto">
      <q-card class="reiniciar-card">
        <q-card-section>
          <div class="text-h6">Reiniciar consumo</div>
          <p class="text-soft reiniciar-msg">
            Se borra TODO el consumo y los conteos de este medicamento (manual y
            automático) y el stock queda "sin contar". ¿Desde dónde recalculamos?
          </p>
        </q-card-section>
        <q-card-section class="q-pt-none">
          <q-list class="reiniciar-opciones" separator>
            <q-item clickable v-ripple @click="reiniciar('hoy')">
              <q-item-section avatar>
                <q-icon name="today" color="primary" />
              </q-item-section>
              <q-item-section>
                <q-item-label>Reiniciar desde hoy</q-item-label>
                <q-item-label caption>Solo se recalcula la dosis de hoy.</q-item-label>
              </q-item-section>
              <q-item-section side>
                <q-icon name="chevron_right" color="grey-6" />
              </q-item-section>
            </q-item>
            <q-item clickable v-ripple @click="reiniciar('inicio')">
              <q-item-section avatar>
                <q-icon name="event_repeat" color="primary" />
              </q-item-section>
              <q-item-section>
                <q-item-label>Reiniciar desde el inicio</q-item-label>
                <q-item-label caption>
                  Recalcula el consumo desde el inicio de cada receta activa.
                </q-item-label>
              </q-item-section>
              <q-item-section side>
                <q-icon name="chevron_right" color="grey-6" />
              </q-item-section>
            </q-item>
          </q-list>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat no-caps label="Cancelar" color="grey" v-close-popup />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQuasar } from 'quasar';
import { usePastillasStore } from '@/stores/pastillas';
import { fechaCorta, hoyISO, diaSemana, parseISO } from '@/services/fechas';
import IconStepOver from '@/components/IconStepOver.vue';
import type { Medicamento } from '@/types';

const props = defineProps<{
  modelValue: boolean;
  medicamento: Medicamento | null;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
}>();

const $q = useQuasar();
const store = usePastillasStore();

const visible = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});

const tab = ref('consumo');

const nombre = computed(() =>
  props.medicamento ? store.nombreMedicamento(props.medicamento) : '',
);

const id = computed(() => props.medicamento?.id ?? -1);

interface DiaConsumo {
  fecha: string;
  total: number;
  manual: boolean;
  detalle: { paciente: string; tabletas: number }[];
}

const dias = computed<DiaConsumo[]>(() => {
  const map = new Map<string, DiaConsumo>();
  for (const c of store.consumo) {
    if (c.medicamentoId !== id.value) continue;
    const receta = c.recetaId != null ? store.recetaPorId(c.recetaId) : undefined;
    const paciente = receta
      ? store.pacientePorId(receta.pacienteId)?.nombre ?? '—'
      : '—';
    let d = map.get(c.fecha);
    if (!d) {
      d = { fecha: c.fecha, total: 0, manual: false, detalle: [] };
      map.set(c.fecha, d);
    }
    d.total += c.tabletas;
    if (c.origen === 'manual') d.manual = true;
    const det = d.detalle.find((x) => x.paciente === paciente);
    if (det) det.tabletas += c.tabletas;
    else d.detalle.push({ paciente, tabletas: c.tabletas });
  }
  return Array.from(map.values()).sort((a, b) => b.fecha.localeCompare(a.fecha));
});

const meses = computed(() => {
  const out: {
    mes: string;
    label: string;
    total: number;
    dias: DiaConsumo[];
  }[] = [];
  for (const d of dias.value) {
    const mes = d.fecha.slice(0, 7);
    let m = out.find((x) => x.mes === mes);
    if (!m) {
      m = { mes, label: mesLabel(mes), total: 0, dias: [] };
      out.push(m);
    }
    m.total += d.total;
    m.dias.push(d);
  }
  return out;
});

const ajustes = computed(() =>
  store.ajustes
    .filter((a) => a.medicamentoId === id.value)
    .slice()
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id),
);

function mesLabel(mes: string): string {
  const s = parseISO(`${mes}-01`).toLocaleDateString('es-ES', {
    month: 'long',
    year: 'numeric',
  });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function totalDe(fecha: string): number {
  return dias.value.find((d) => d.fecha === fecha)?.total ?? 0;
}

// ---- Saltar la dosis de hoy ----
const tocaHoy = computed(() => {
  const ds = diaSemana(hoyISO());
  return store.recetasActivas.some(
    (r) =>
      r.medicamentoId === id.value &&
      r.horarios.some(
        (h) =>
          (h.diasSemana.length === 0 || h.diasSemana.includes(ds)) &&
          h.tabletasPorToma > 0,
      ),
  );
});

const saltadoHoy = computed(() =>
  store.consumo.some(
    (c) =>
      c.medicamentoId === id.value &&
      c.fecha === hoyISO() &&
      c.origen === 'manual' &&
      c.tabletas === 0,
  ),
);

async function alternarSaltar() {
  await store.saltarHoy(id.value, !saltadoHoy.value);
}

// ---- Consumo manual ----
const formAbierto = ref(false);
const formDia = ref<string | null>(null);
const formFecha = ref('');
const formTabletas = ref<number | null>(null);

function abrirFormDia(fecha: string | null) {
  formDia.value = fecha;
  formFecha.value = fecha ?? hoyISO();
  formTabletas.value = fecha ? totalDe(fecha) : null;
  formAbierto.value = true;
}

async function guardarDia() {
  const f = formFecha.value;
  const t = Math.round(Number(formTabletas.value) || 0);
  if (!f || t <= 0) return;
  await store.guardarConsumoDia(id.value, f, t);
  formAbierto.value = false;
}

function eliminarDia(fecha: string) {
  $q.dialog({
    title: 'Eliminar consumo',
    message: `¿Eliminar el consumo del ${fechaLarga(fecha)}?`,
    ok: { label: 'Eliminar', color: 'negative' },
    cancel: { label: 'Cancelar', color: 'grey' },
  }).onOk(() => {
    void store.eliminarConsumoDia(id.value, fecha);
  });
}

const reiniciarAbierto = ref(false);

function confirmarReiniciar() {
  reiniciarAbierto.value = true;
}

async function reiniciar(desde: 'hoy' | 'inicio') {
  reiniciarAbierto.value = false;
  await store.reiniciarConsumo(id.value, desde);
}

function fechaLarga(fecha: string): string {
  return parseISO(fecha).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
  });
}
</script>

<style scoped>
.hist-card {
  width: 460px;
  max-width: 94vw;
  border-radius: var(--radius);
}
.hist-head {
  padding-bottom: 8px;
}
.hist-title {
  font-size: 1.125rem;
  font-weight: 650;
  color: var(--ink);
}
.hist-tabs {
  border-bottom: 1px solid var(--line);
}
.hist-panels {
  max-height: 60vh;
  overflow-y: auto;
  background: var(--surface);
}
.hist-toolbar {
  display: flex;
  gap: 12px;
  padding: 12px 14px 0;
}
.btn-ico {
  font-size: 22px;
  margin-right: 6px;
}
.hist-panels .empty {
  margin: 12px 14px;
}
.hist-list {
  padding: 10px 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.hist-month {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding-top: 10px;
  margin-top: 2px;
  border-top: 1px solid var(--line);
}
.hist-month:first-child {
  border-top: 0;
  padding-top: 0;
  margin-top: 0;
}
.hist-month__label {
  font-size: 0.8125rem;
  font-weight: 650;
  color: var(--ink);
}
.hist-day {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 0.875rem;
}
.hist-day__fecha {
  min-width: 56px;
  color: var(--ink-soft);
}
.hist-day__total {
  font-weight: 650;
  color: var(--ink);
}
.hist-day__manual {
  font-size: 0.6875rem;
  font-weight: 600;
  color: var(--primary-soft-ink);
  background: var(--primary-soft);
  padding: 1px 7px;
  border-radius: 999px;
}
.hist-day__detalle {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
.hist-day__dif {
  font-weight: 650;
}
.dif--ok {
  color: var(--ok);
}
.dif--warn {
  color: var(--warn);
}
.hist-day__nota {
  font-size: 0.75rem;
}
.hist-actions {
  border-top: 1px solid var(--line);
  justify-content: flex-end;
}
.form-card {
  width: 340px;
  max-width: 92vw;
  border-radius: var(--radius);
}
.reiniciar-card {
  width: 420px;
  max-width: 94vw;
  border-radius: var(--radius);
}
.reiniciar-msg {
  font-size: 0.875rem;
  margin: 6px 0 12px;
}
.reiniciar-opciones {
  border: 1px solid var(--line);
  border-radius: 10px;
  overflow: hidden;
}
</style>
