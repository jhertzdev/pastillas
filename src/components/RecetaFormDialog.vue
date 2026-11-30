<template>
  <q-dialog v-model="visible" persistent>
    <q-card class="receta-card">
      <q-card-section class="receta-head">
        <div class="receta-title">{{ receta ? 'Editar receta' : 'Nueva receta' }}</div>
        <div class="receta-sub">Paciente, medicamento y horarios de cada toma</div>
      </q-card-section>

      <q-card-section class="q-pt-none receta-body">
        <div class="field-row">
          <q-select
            v-model="form.pacienteId"
            :options="pacienteOpciones"
            label="Paciente"
            filled
            emit-value
            map-options
          />
          <q-select
            v-model="form.medicamentoId"
            :options="medicamentoOpciones"
            label="Medicamento"
            filled
            emit-value
            map-options
          />
        </div>

        <q-input
          v-model="form.fechaInicio"
          label="Empezó a tomarse el"
          type="date"
          filled
          class="q-mt-sm"
          hint="El conteo automático descuenta desde esta fecha"
        />

        <div class="section-label">
          <span>Horarios</span>
          <span class="section-hint">elige los días y la hora de cada toma</span>
        </div>

        <div
          v-for="(h, i) in form.horarios"
          :key="h.id"
          class="toma"
          :class="{ 'toma--invalid': h.diasSemana.length === 0 }"
        >
          <div class="toma__head">
            <div class="toma__title">Toma {{ i + 1 }}</div>
            <div class="toma__summary">{{ diasResumen(h) }}</div>
            <q-space />
            <q-btn
              v-if="form.horarios.length > 1"
              flat
              dense
              round
              icon="close"
              color="grey-7"
              aria-label="Quitar toma"
              @click="quitarHorario(i)"
            />
          </div>

          <div class="days" role="group" aria-label="Días de la semana">
            <button
              v-for="d in DIAS_ORDEN"
              :key="d.value"
              type="button"
              class="day"
              :class="{ 'day--on': h.diasSemana.includes(d.value) }"
              :aria-pressed="h.diasSemana.includes(d.value)"
              @click="toggleDia(h, d.value)"
            >
              {{ d.label }}
            </button>
          </div>

          <div class="days-quick">
            <button type="button" class="linkbtn" @click="toggleTodos(h)">
              {{ todosSeleccionados(h) ? 'Quitar todos' : 'Todos los días' }}
            </button>
            <span class="days-count">{{ h.diasSemana.length }} de 7 días</span>
            <span v-if="h.diasSemana.length === 0" class="days-warn">Elige al menos un día</span>
          </div>

          <div class="row q-col-gutter-sm q-mt-sm">
            <div class="col-5">
              <q-input
                v-model="h.hora"
                label="Hora"
                filled
                mask="time"
                fill-mask
              >
                <template #append><q-icon name="schedule" /></template>
              </q-input>
            </div>
            <div class="col-7">
              <q-input
                v-model.number="h.tabletasPorToma"
                type="number"
                label="Tabletas en esta toma"
                filled
                min="1"
              />
            </div>
          </div>
        </div>

        <q-btn
          outline
          no-caps
          color="primary"
          icon="add"
          label="Agregar otra toma"
          class="q-mb-lg"
          @click="agregarHorario"
        />

        <q-input
          v-model.number="form.umbralStockBajo"
          type="number"
          label="Avisar si el stock baja de"
          filled
          min="0"
          hint="Ej.: 10 tabletas"
          class="q-mb-sm"
        />

        <q-input
          v-model="form.observaciones"
          label="Observaciones"
          filled
          type="textarea"
          autogrow
          hint="Ej.: en ayunas, con el desayuno"
        />
      </q-card-section>

      <q-card-actions class="receta-actions">
        <q-btn flat no-caps label="Cancelar" color="grey" @click="cerrar" />
        <q-btn
          unelevated
          no-caps
          label="Guardar receta"
          color="primary"
          :disable="!esValido"
          @click="guardar"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import { usePastillasStore } from '@/stores/pastillas';
import { TODOS_LOS_DIAS, hoyISO, sumarDias } from '@/services/fechas';
import type { Receta, Horario, DiaSemana } from '@/types';

const props = defineProps<{
  modelValue: boolean;
  receta: Receta | null;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'saved'): void;
}>();

const store = usePastillasStore();

const visible = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});

// Lunes primero, luego el domingo (orden natural de una semana de tomas)
const DIAS_ORDEN: { value: DiaSemana; label: string }[] = [
  { value: 1, label: 'Lun' },
  { value: 2, label: 'Mar' },
  { value: 3, label: 'Mié' },
  { value: 4, label: 'Jue' },
  { value: 5, label: 'Vie' },
  { value: 6, label: 'Sáb' },
  { value: 0, label: 'Dom' },
];

interface FormHorario {
  id: string;
  diasSemana: DiaSemana[];
  hora: string;
  tabletasPorToma: number;
}

const form = reactive<{
  pacienteId: number | null;
  medicamentoId: number | null;
  fechaInicio: string;
  horarios: FormHorario[];
  umbralStockBajo: number;
  observaciones: string;
}>({
  pacienteId: null,
  medicamentoId: null,
  fechaInicio: sumarDias(hoyISO(), 1),
  horarios: [],
  umbralStockBajo: 10,
  observaciones: '',
});

const pacienteOpciones = computed(() =>
  store.pacientes.map((p) => ({ label: p.nombre, value: p.id })),
);
const medicamentoOpciones = computed(() =>
  store.medicamentos.map((m) => ({
    label: store.nombreMedicamento(m),
    value: m.id,
  })),
);

const esValido = computed(
  () =>
    form.pacienteId != null &&
    form.medicamentoId != null &&
    form.fechaInicio !== '' &&
    form.horarios.length > 0 &&
    form.horarios.every(
      (h) => h.diasSemana.length > 0 && h.tabletasPorToma > 0,
    ),
);

function nuevoHorario(): FormHorario {
  return {
    id: crypto.randomUUID(),
    diasSemana: [...TODOS_LOS_DIAS],
    hora: '08:00',
    tabletasPorToma: 1,
  };
}

function agregarHorario() {
  form.horarios.push(nuevoHorario());
}

function quitarHorario(i: number) {
  form.horarios.splice(i, 1);
}

function toggleDia(h: FormHorario, value: DiaSemana) {
  const idx = h.diasSemana.indexOf(value);
  if (idx >= 0) h.diasSemana.splice(idx, 1);
  else h.diasSemana.push(value);
}

function todosSeleccionados(h: FormHorario): boolean {
  return h.diasSemana.length === TODOS_LOS_DIAS.length;
}

function toggleTodos(h: FormHorario) {
  h.diasSemana = todosSeleccionados(h) ? [] : [...TODOS_LOS_DIAS];
}

function diasResumen(h: FormHorario): string {
  if (h.diasSemana.length === 0) return 'Sin días';
  if (h.diasSemana.length === 7) return 'Todos los días';
  return DIAS_ORDEN.filter((d) => h.diasSemana.includes(d.value))
    .map((d) => d.label)
    .join(' · ');
}

watch(
  () => props.modelValue,
  (abierto) => {
    if (!abierto) return;

    if (props.receta) {
      form.pacienteId = props.receta.pacienteId;
      form.medicamentoId = props.receta.medicamentoId;
      form.horarios = props.receta.horarios.map((h) => ({
        id: h.id,
        diasSemana: [...h.diasSemana],
        hora: h.hora,
        tabletasPorToma: h.tabletasPorToma,
      }));
      form.umbralStockBajo = props.receta.umbralStockBajo;
      form.observaciones = props.receta.observaciones ?? '';
      form.fechaInicio = props.receta.fechaInicio;
    } else {
      form.pacienteId = null;
      form.medicamentoId = null;
      form.fechaInicio = sumarDias(hoyISO(), 1);
      form.horarios = [nuevoHorario()];
      form.umbralStockBajo = 10;
      form.observaciones = '';
    }
  },
);

function cerrar() {
  visible.value = false;
}

async function guardar() {
  const datos = {
    pacienteId: form.pacienteId!,
    medicamentoId: form.medicamentoId!,
    observaciones: form.observaciones,
    fechaInicio: form.fechaInicio,
    estado: props.receta ? props.receta.estado : 'activo',
    fechaReactivacion: props.receta ? props.receta.fechaReactivacion : null,
    umbralStockBajo: form.umbralStockBajo,
    horarios: form.horarios.map((h) => ({
      id: h.id,
      diasSemana: [...h.diasSemana],
      hora: h.hora,
      tabletasPorToma: h.tabletasPorToma,
    })) as Horario[],
  };

  if (props.receta?.id != null) {
    await store.actualizarReceta({ ...datos, id: props.receta.id });
  } else {
    await store.agregarReceta(datos);
  }
  emit('saved');
  cerrar();
}
</script>

<style scoped>
.receta-card {
  width: 600px;
  max-width: 96vw;
  border-radius: var(--radius);
}
.receta-head {
  padding-bottom: 4px;
}
.receta-title {
  font-size: 1.25rem;
  font-weight: 650;
  color: var(--ink);
}
.receta-sub {
  font-size: 0.8125rem;
  color: var(--ink-soft);
  margin-top: 2px;
}
.receta-body {
  max-height: 70vh;
  overflow-y: auto;
}
.field-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.section-label {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin: 18px 0 8px;
  font-weight: 650;
  color: var(--ink);
}
.section-hint {
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--ink-faint);
}
.toma {
  background: var(--surface-sunken);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 12px;
  margin-bottom: 12px;
}
.toma--invalid {
  border-color: var(--warn);
}
.toma__head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 10px;
}
.toma__title {
  font-weight: 650;
  font-size: 0.9375rem;
  color: var(--ink);
}
.toma__summary {
  font-size: 0.75rem;
  color: var(--ink-soft);
}
.days {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.day {
  min-width: 44px;
  height: 44px;
  padding: 0 8px;
  border-radius: 10px;
  border: 1px solid var(--line-strong);
  background: var(--surface);
  color: var(--ink-soft);
  font-weight: 600;
  font-size: 0.8125rem;
  cursor: pointer;
  transition: background 120ms var(--ease), color 120ms var(--ease),
    border-color 120ms var(--ease);
}
.day:hover {
  border-color: var(--primary);
  color: var(--primary);
}
.day--on,
.day--on:hover {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
}
.days-quick {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
}
.linkbtn {
  background: none;
  border: 0;
  padding: 0;
  color: var(--primary);
  font-weight: 600;
  font-size: 0.8125rem;
  cursor: pointer;
}
.linkbtn:hover {
  text-decoration: underline;
}
.days-count {
  font-size: 0.75rem;
  color: var(--ink-faint);
}
.days-warn {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--warn);
}
.receta-actions {
  padding: 12px 16px;
  border-top: 1px solid var(--line);
  justify-content: flex-end;
  gap: 8px;
}
@media (max-width: 600px) {
  .field-row {
    grid-template-columns: 1fr;
  }
}
</style>
