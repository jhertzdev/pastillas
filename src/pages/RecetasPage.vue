<template>
  <q-page class="page-in">
    <div class="page">
      <header class="page-head">
        <div>
          <h1>Recetas</h1>
        </div>
        <q-btn
          color="primary"
          unelevated
          no-caps
          icon="add"
          label="Nueva receta"
          @click="abrirNueva"
        />
      </header>

      <div class="filters">
        <q-btn-toggle
          v-model="filtro"
          no-caps
          unelevated
          toggle-color="primary"
          color="white"
          text-color="grey-8"
          :options="[
            { label: 'Todas', value: 'todas' },
            { label: 'Activas', value: 'activas' },
            { label: 'Pausadas / Inactivas', value: 'inactivas' }
          ]"
        />
      </div>

      <template v-if="recetasFiltradas.length">
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Paciente</th>
              <th>Medicamento</th>
              <th>Horarios</th>
              <th>Estado</th>
              <th class="num-c">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in recetasFiltradas" :key="r.id">
              <td class="text-soft">{{ pacienteNombre(r.pacienteId) }}</td>
              <td>
                <span class="med-name">{{ nombreMedicamento(r.medicamentoId) }}</span>
              </td>
              <td>
                <div class="sched">
                  <span v-for="(h, i) in r.horarios" :key="i" class="sched__chip">
                    {{ diasTexto(h.diasSemana) }} · {{ h.hora }} · {{ h.tabletasPorToma }}
                  </span>
                </div>
                <div v-if="r.observaciones" class="text-faint obs">{{ r.observaciones }}</div>
                <div v-if="r.fechaInicio" class="text-faint obs">desde el {{ fechaCorta(r.fechaInicio) }}</div>
              </td>
              <td>
                <span class="status" :class="estadoClase(r)">{{ estadoTexto(r) }}</span>
                <span v-if="r.fechaReactivacion" class="text-faint rea">
                  reactiva {{ r.fechaReactivacion }}
                </span>
              </td>
              <td class="num-c">
                <div class="row-actions">
                  <q-btn v-if="r.estado === 'activo'" flat dense round icon="pause" color="warning" aria-label="Pausar" @click="abrirPausar(r)">
                    <q-tooltip>Pausar (con fecha de reactivación)</q-tooltip>
                  </q-btn>
                  <q-btn v-if="r.estado === 'activo'" flat dense round icon="stop_circle" color="grey-8" aria-label="Suspender" @click="suspender(r)">
                    <q-tooltip>Suspender indefinidamente</q-tooltip>
                  </q-btn>
                  <q-btn v-if="r.estado === 'inactivo'" flat dense round icon="play_arrow" color="positive" aria-label="Activar" @click="activar(r)">
                    <q-tooltip>Activar</q-tooltip>
                  </q-btn>
                  <q-btn flat dense round icon="edit" color="primary" aria-label="Editar" @click="abrirEditar(r)">
                    <q-tooltip>Editar</q-tooltip>
                  </q-btn>
                  <q-btn flat dense round icon="delete" color="negative" aria-label="Eliminar" @click="eliminar(r)">
                    <q-tooltip>Eliminar</q-tooltip>
                  </q-btn>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

        <div class="card-list">
          <div v-for="r in recetasFiltradas" :key="r.id" class="mcard">
            <div class="mcard__head">
              <span class="med-name">{{ nombreMedicamento(r.medicamentoId) }}</span>
              <span class="status" :class="estadoClase(r)">{{ estadoTexto(r) }}</span>
            </div>
            <div class="text-faint">{{ pacienteNombre(r.pacienteId) }}</div>
            <div class="sched" style="margin-top: 6px">
              <span v-for="(h, i) in r.horarios" :key="i" class="sched__chip">
                {{ diasTexto(h.diasSemana) }} · {{ h.hora }} · {{ h.tabletasPorToma }}
              </span>
            </div>
            <div v-if="r.fechaReactivacion" class="text-faint rea">reactiva {{ r.fechaReactivacion }}</div>
            <div v-if="r.fechaInicio" class="text-faint rea">desde el {{ fechaCorta(r.fechaInicio) }}</div>
            <div class="mcard__actions">
              <q-btn v-if="r.estado === 'activo'" flat dense round icon="pause" color="warning" aria-label="Pausar" @click="abrirPausar(r)" />
              <q-btn v-if="r.estado === 'activo'" flat dense round icon="stop_circle" color="grey-8" aria-label="Suspender" @click="suspender(r)" />
              <q-btn v-if="r.estado === 'inactivo'" flat dense round icon="play_arrow" color="positive" aria-label="Activar" @click="activar(r)" />
              <q-btn flat dense round icon="edit" color="primary" aria-label="Editar" @click="abrirEditar(r)" />
              <q-btn flat dense round icon="delete" color="negative" aria-label="Eliminar" @click="eliminar(r)" />
            </div>
          </div>
        </div>
      </template>

      <div v-else class="empty">
        <q-icon name="medication" size="22px" />
        <p>No hay recetas.</p>
      </div>
    </div>

    <!-- Diálogo pausar -->
    <q-dialog v-model="pausarAbierto">
      <q-card style="min-width: 320px">
        <q-card-section>
          <div class="text-h6">Pausar receta</div>
          <div class="text-caption text-grey-7 q-mb-md">
            Dejará de tomarse mañana y se reactivará automáticamente en la fecha
            indicada.
          </div>
          <q-input
            v-model="pausarFecha"
            label="Fecha de reactivación"
            filled
            type="date"
          />
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Cancelar" color="grey" v-close-popup />
          <q-btn
            flat
            label="Pausar"
            color="orange"
            :disable="!pausarFecha"
            @click="confirmarPausar"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <RecetaFormDialog v-model="formAbierto" :receta="recetaEditando" @saved="formAbierto = false" />
  </q-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQuasar } from 'quasar';
import { usePastillasStore } from '@/stores/pastillas';
import { DIAS_SEMANA_ABREV, aISO, fechaCorta } from '@/services/fechas';
import RecetaFormDialog from '@/components/RecetaFormDialog.vue';
import type { Receta } from '@/types';

const $q = useQuasar();
const store = usePastillasStore();

const filtro = ref('todas');

const recetasFiltradas = computed(() => {
  if (filtro.value === 'activas') return store.recetas.filter((r) => r.estado === 'activo');
  if (filtro.value === 'inactivas') return store.recetas.filter((r) => r.estado === 'inactivo');
  return store.recetas;
});

function pacienteNombre(id: number): string {
  return store.pacientePorId(id)?.nombre ?? '—';
}
function nombreMedicamento(id: number): string {
  const m = store.medicamentoPorId(id);
  return m ? store.nombreMedicamento(m) : '—';
}

function diasTexto(dias: number[]): string {
  if (dias.length === 0 || dias.length === 7) return 'Todos los días';
  return dias
    .slice()
    .sort((a, b) => a - b)
    .map((d) => DIAS_SEMANA_ABREV[d])
    .join(', ');
}

function estadoTexto(r: Receta): string {
  if (r.estado === 'activo') return 'Activa';
  if (r.fechaReactivacion) return 'Pausada';
  return 'Inactiva';
}

function estadoClase(r: Receta): string {
  if (r.estado === 'activo') return 'status--ok';
  if (r.fechaReactivacion) return 'status--warn';
  return 'status--muted';
}

// Formulario
const formAbierto = ref(false);
const recetaEditando = ref<Receta | null>(null);

function abrirNueva() {
  recetaEditando.value = null;
  formAbierto.value = true;
}
function abrirEditar(r: Receta) {
  recetaEditando.value = r;
  formAbierto.value = true;
}

// Pausar
const pausarAbierto = ref(false);
const pausarReceta = ref<Receta | null>(null);
const pausarFecha = ref('');

function abrirPausar(r: Receta) {
  pausarReceta.value = r;
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  pausarFecha.value = aISO(d);
  pausarAbierto.value = true;
}

async function confirmarPausar() {
  if (pausarReceta.value && pausarFecha.value) {
    await store.pausarReceta(pausarReceta.value.id, pausarFecha.value);
  }
  pausarAbierto.value = false;
}

async function suspender(r: Receta) {
  await store.suspenderReceta(r.id);
}

async function activar(r: Receta) {
  await store.activarReceta(r.id);
}

function eliminar(r: Receta) {
  $q.dialog({
    title: 'Eliminar receta',
    message: '¿Eliminar esta receta y su historial de consumo?',
    ok: { label: 'Eliminar', color: 'negative' },
    cancel: { label: 'Cancelar', color: 'grey' },
  }).onOk(() => {
    void store.eliminarReceta(r.id);
  });
}
</script>
