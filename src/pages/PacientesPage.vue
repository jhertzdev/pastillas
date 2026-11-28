<template>
  <q-page class="page-in">
    <div class="page">
      <header class="page-head">
        <div>
          <h1>Pacientes</h1>
        </div>
        <q-btn
          color="primary"
          unelevated
          no-caps
          icon="add"
          label="Agregar paciente"
          @click="abrir(null)"
        />
      </header>

      <div v-if="store.pacientes.length" class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Paciente</th>
              <th>Recetas</th>
              <th class="num-c">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in store.pacientes" :key="p.id">
              <td><span class="med-name">{{ p.nombre }}</span></td>
              <td class="text-soft num">{{ recetasDe(p.id) }}</td>
              <td class="num-c">
                <div class="row-actions">
                  <q-btn flat dense round icon="edit" color="primary" aria-label="Editar" @click="abrir(p)" />
                  <q-btn flat dense round icon="delete" color="negative" aria-label="Eliminar" @click="eliminar(p)" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="empty">
        <q-icon name="people" size="22px" />
        <p>No hay pacientes.</p>
      </div>
    </div>

    <q-dialog v-model="abierto">
      <q-card style="min-width: 320px">
        <q-card-section>
          <div class="text-h6">{{ editando ? 'Editar paciente' : 'Nuevo paciente' }}</div>
        </q-card-section>
        <q-card-section class="q-pt-none">
          <q-input v-model="nombre" label="Nombre" filled autofocus />
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Cancelar" color="grey" v-close-popup />
          <q-btn
            flat
            label="Guardar"
            color="primary"
            :disable="!nombre.trim()"
            @click="guardar"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useQuasar } from 'quasar';
import { usePastillasStore } from '@/stores/pastillas';
import type { Paciente } from '@/types';

const $q = useQuasar();
const store = usePastillasStore();

const abierto = ref(false);
const editando = ref<Paciente | null>(null);
const nombre = ref('');

function recetasDe(id: number): number {
  return store.recetas.filter((r) => r.pacienteId === id).length;
}

function abrir(p: Paciente | null) {
  editando.value = p;
  nombre.value = p?.nombre ?? '';
  abierto.value = true;
}

async function guardar() {
  if (editando.value) {
    await store.actualizarPaciente(editando.value.id, nombre.value.trim());
  } else {
    await store.agregarPaciente(nombre.value.trim());
  }
  abierto.value = false;
}

function eliminar(p: Paciente) {
  $q.dialog({
    title: 'Eliminar paciente',
    message: `¿Eliminar a ${p.nombre}?`,
    ok: { label: 'Eliminar', color: 'negative' },
    cancel: { label: 'Cancelar', color: 'grey' },
  }).onOk(() => {
    void store.eliminarPaciente(p.id);
  });
}
</script>
