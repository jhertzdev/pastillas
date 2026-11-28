<template>
  <q-dialog v-model="visible" persistent>
    <q-card style="width: 560px; max-width: 95vw">
      <q-card-section>
        <div class="text-h6">
          {{ receta ? 'Editar receta' : 'Nueva receta' }}
        </div>
      </q-card-section>

      <q-card-section class="q-pt-none">
        <q-select
          v-model="form.pacienteId"
          :options="pacienteOpciones"
          label="Paciente"
          filled
          emit-value
          map-options
          class="q-mb-sm"
        />

        <q-select
          v-model="form.medicamentoId"
          :options="medicamentoOpciones"
          label="Medicamento"
          filled
          emit-value
          map-options
          class="q-mb-sm"
        />

        <!-- Horarios -->
        <div class="text-subtitle2 q-mb-sm">Horarios</div>
        <div v-for="(h, i) in form.horarios" :key="h.id" class="q-mb-md">
          <div class="row items-center q-mb-xs">
            <div class="text-caption text-grey-7">Toma {{ i + 1 }}</div>
            <q-space />
            <q-btn
              v-if="form.horarios.length > 1"
              dense
              flat
              round
              icon="delete"
              color="negative"
              @click="quitarHorario(i)"
            />
          </div>

          <div class="row items-center q-gutter-x-sm q-mb-xs">
            <q-btn-toggle
              v-model="h.diasSemana"
              :options="diaOpciones"
              multiple
              dense
              unelevated
              color="primary"
              toggle-color="primary"
              text-color="grey-7"
            />
            <q-btn
              dense
              flat
              size="sm"
              :label="todosSeleccionados(h) ? 'Ninguno' : 'Todos'"
              @click="toggleTodos(h)"
            />
          </div>

          <div class="row q-col-gutter-sm">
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
                label="Tabletas por toma"
                filled
                min="1"
              />
            </div>
          </div>
        </div>

        <q-btn
          dense
          outline
          color="primary"
          icon="add"
          label="Agregar horario"
          class="q-mb-md"
          @click="agregarHorario"
        />

        <q-input
          v-model.number="form.umbralStockBajo"
          type="number"
          label="Avisar si el stock baja de (umbral)"
          filled
          min="0"
          class="q-mb-sm"
        />

        <q-input
          v-model="form.observaciones"
          label="Observaciones"
          filled
          type="textarea"
          autogrow
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn flat label="Cancelar" color="grey" @click="cerrar" />
        <q-btn
          flat
          label="Guardar"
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
import { TODOS_LOS_DIAS, DIAS_SEMANA_ABREV } from '@/services/fechas';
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

const diaOpciones = DIAS_SEMANA_ABREV.map((label, i) => ({
  label,
  value: i,
}));

interface FormHorario {
  id: string;
  diasSemana: DiaSemana[];
  hora: string;
  tabletasPorToma: number;
}

const form = reactive<{
  pacienteId: number | null;
  medicamentoId: number | null;
  horarios: FormHorario[];
  umbralStockBajo: number;
  observaciones: string;
}>({
  pacienteId: null,
  medicamentoId: null,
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
    form.horarios.length > 0 &&
    form.horarios.every((h) => h.tabletasPorToma > 0),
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

function todosSeleccionados(h: FormHorario): boolean {
  return h.diasSemana.length === TODOS_LOS_DIAS.length;
}

function toggleTodos(h: FormHorario) {
  h.diasSemana = todosSeleccionados(h) ? [] : [...TODOS_LOS_DIAS];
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
    } else {
      form.pacienteId = store.pacientes[0]?.id ?? null;
      form.medicamentoId = store.medicamentos[0]?.id ?? null;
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
